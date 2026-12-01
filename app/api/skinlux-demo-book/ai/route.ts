import { NextRequest, NextResponse } from "next/server";
import { aiAuthOk } from "@/lib/skinlux-ai";
import { skinluxHqReqOk } from "@/lib/skinlux-hq-gate";
import {
  BookErr, CLINIC_NAME, DClinic, ampm, book, dayFrom, findService, findSlots, loadState, nextOpen, niceDay, parseTime, today, toMin, update,
} from "@/lib/skinlux-demobook";

/**
 * Skinlux Bookings DEMO, the actions an AI receptionist calls. Same shape as the
 * live agent's actions (POST, JSON in, a plain "answer" out for the AI to say),
 * so a GoHighLevel agent can point at these URLs as they are.
 * Auth: Bearer SKINLUX_AI_KEY, or the HQ sign in (the AI receptionist test in HQ).
 *   POST ?op=availability  { clinic?, treatment, day?, part_of_day?, staff? }
 *   POST ?op=book          { clinic, treatment, day, time, staff?, first_name, last_name?, phone, email?, notes? }
 *   POST ?op=find          { phone }
 *   POST ?op=reschedule    { ref, phone, day, time }
 *   POST ?op=cancel        { ref, phone }
 * Booking is safe to repeat: the same client, treatment and time returns the
 * first booking. A time that's gone comes back with the nearest free times.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
type B = Record<string, unknown>;
const s = (v: unknown, n = 120) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const out = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

function clinicOf(b: B): DClinic | "" {
  const c = s(b.clinic, 30).toLowerCase();
  return c.includes("leeder") ? "leederville" : c.includes("boora") ? "booragoon" : "";
}

export async function POST(req: NextRequest) {
  if (!aiAuthOk(req) && !(await skinluxHqReqOk(req))) return out({ ok: false, error: "Not allowed" }, 401);
  const op = req.nextUrl.searchParams.get("op") || "";
  const b = ((await req.json().catch(() => null)) || {}) as B;
  const src = req.nextUrl.searchParams.get("src") === "call" ? "ai-phone" : "ai-chat";
  try {
    const st = await loadState();
    const staffName = (id: string) => st.staff.find((p) => p.id === id)?.name || "the team";
    const clinic = clinicOf(b);

    if (op === "availability" || op === "book") {
      if (!clinic) return out({ ok: false, answer: "Ask which clinic suits them: Booragoon or Leederville." });
      const treatment = s(b.treatment);
      if (!treatment) return out({ ok: false, answer: "Ask which treatment they'd like." });
      const m = findService(st, treatment);
      if (!m.best) return out({ ok: false, answer: `"${treatment}" isn't on the menu. Ask them to describe it another way, or offer a complimentary skin consult.` });
      const svc = m.best;
      const staffWanted = s(b.staff, 30).toLowerCase().replace(/^(with|nurse)\s+/, "");
      const staff = staffWanted && !/any|no pref|whoever/.test(staffWanted) ? st.staff.find((p) => p.name.toLowerCase().replace("nurse ", "").startsWith(staffWanted))?.id || "" : "";
      const day = dayFrom(s(b.day, 40));
      const what = svc.injectable ? "a cosmetic consultation with a nurse" : svc.name;
      const price = svc.injectable ? "" : ` (${svc.priceText}${svc.deposit ? `, $${svc.deposit} deposit to secure it` : ""})`;
      const list = (days: ReturnType<typeof nextOpen>) => days.map((d) => `${niceDay(d.date)}: ${Array.from(new Set(d.times.map((t) => `${ampm(t.start)} with ${staffName(t.staff)}`))).slice(0, 6).join(", ")}`);

      if (op === "availability") {
        const days = nextOpen(st, clinic, svc, day, 3, staff, s(b.part_of_day, 20).toLowerCase());
        return out({ ok: true, clinic: CLINIC_NAME[clinic], treatment: what, duration_minutes: svc.mins, free_times: list(days),
          answer: days.length ? `Free times at ${CLINIC_NAME[clinic]} for ${what}${price}: ${list(days).join(". ")}.` : `Nothing free at ${CLINIC_NAME[clinic]} for ${what} in the next few weeks. Offer the other clinic or the waitlist.` });
      }

      // book
      const missing = [!s(b.first_name, 40) && "first name", s(b.phone, 30).replace(/\D/g, "").length < 9 && "mobile number", !s(b.time, 20) && "time"].filter(Boolean);
      if (missing.length) return out({ ok: false, answer: `Before booking, ask for their ${missing.join(" and ")}.` });
      const time = parseTime(s(b.time, 20));
      if (!time) return out({ ok: false, answer: "Ask what time suits, for example 10:30am." });
      // the same client asking again for the same booking (a retry, a repeat): say it's done
      const ph9 = s(b.phone, 30).replace(/\D/g, "").slice(-9);
      const dup = st.appts.find((x) => x.client.phone.replace(/\D/g, "").slice(-9) === ph9 && x.svc === svc.id && x.date === day && x.start === time && x.clinic === clinic && x.status !== "cancelled" && x.status !== "noshow");
      if (dup) return out({ ok: true, booked: true, again: true, ref: dup.ref, date: dup.date, time: dup.start, staff: staffName(dup.staff), deposit: dup.deposit,
        answer: `Already booked: ${what} at ${CLINIC_NAME[clinic]}, ${niceDay(dup.date)} at ${ampm(dup.start)} with ${staffName(dup.staff)}. Reference ${dup.ref}.` });
      const free = findSlots(st, clinic, svc, day, staff);
      if (!free.some((t) => t.start === time)) {
        const near = free.slice().sort((x, y) => Math.abs(toMin(x.start) - toMin(time)) - Math.abs(toMin(y.start) - toMin(time))).slice(0, 3);
        const later = near.length ? [] : nextOpen(st, clinic, svc, day, 2, staff);
        return out({ ok: false, booked: false,
          answer: near.length ? `${ampm(time)} on ${niceDay(day)} isn't free. Closest free times that day: ${near.map((t) => `${ampm(t.start)} with ${staffName(t.staff)}`).join(", ")}. Offer these, then book the one they pick.`
            : later.length ? `Nothing free on ${niceDay(day)}. Next free: ${list(later).join(". ")}.` : `Nothing free for ${what} soon at ${CLINIC_NAME[clinic]}. Offer the other clinic.` });
      }
      const r = await book({ clinic, service: svc.id, date: day, time, staff: staff || undefined, first: s(b.first_name, 40), last: s(b.last_name, 40), phone: s(b.phone, 30), email: s(b.email), notes: s(b.notes, 400), src });
      const a = r.appt;
      return out({ ok: true, booked: true, ref: a.ref, again: r.again, date: a.date, time: a.start, staff: staffName(a.staff), deposit: a.deposit,
        answer: `${r.again ? "Already booked" : "Booked"}: ${what} at ${CLINIC_NAME[clinic]}, ${niceDay(a.date)} at ${ampm(a.start)} with ${staffName(a.staff)}. Reference ${a.ref}.` +
          (a.deposit ? ` Tell them a $${a.deposit} non-refundable deposit secures the spot and comes off the treatment; the clinic sends the payment link.` : " Tell them they'll get a confirmation text.") });
    }

    const phone = s(b.phone, 30).replace(/\D/g, "").slice(-9);
    if (op === "find") {
      if (phone.length < 9) return out({ ok: false, answer: "Ask for the mobile number the booking is under." });
      const mine = st.appts.filter((a) => a.client.phone.replace(/\D/g, "").slice(-9) === phone && a.date >= today() && a.status !== "cancelled" && a.status !== "noshow");
      const svcName = (id: string) => st.services.find((x) => x.id === id)?.name || "treatment";
      return out({ ok: true, bookings: mine.map((a) => ({ ref: a.ref, clinic: CLINIC_NAME[a.clinic], date: a.date, time: a.start, staff: staffName(a.staff), treatment: svcName(a.svc), deposit_paid: a.paid })),
        answer: mine.length ? `They have: ${mine.map((a) => `${svcName(a.svc)} on ${niceDay(a.date)} at ${ampm(a.start)} with ${staffName(a.staff)} at ${CLINIC_NAME[a.clinic]} (ref ${a.ref})`).join("; ")}.` : "No upcoming bookings under that number." });
    }
    if (op === "cancel" || op === "reschedule") {
      const refId = s(b.ref, 10).toUpperCase();
      const a = st.appts.find((x) => (refId ? x.ref === refId : true) && x.client.phone.replace(/\D/g, "").slice(-9) === phone && x.date >= today() && x.status !== "cancelled");
      if (!a) return out({ ok: false, answer: "No upcoming booking matches that. Check the reference or mobile number." });
      const hoursAway = (Date.parse(`${a.date}T${a.start}:00+08:00`) - Date.now()) / 3600_000;
      if (hoursAway < st.settings.cancelHours) return out({ ok: false, answer: `That booking is less than ${st.settings.cancelHours} hours away, so the team handles it. Offer to pass the message on.` });
      if (op === "cancel") {
        await update(a.id, { status: "cancelled", by: src === "ai-phone" ? "AI phone" : "AI chat" });
        return out({ ok: true, answer: `Cancelled ${niceDay(a.date)} at ${ampm(a.start)}. ${a.paid && a.deposit ? "The deposit is non-refundable, but the team can move it to a new booking." : ""}`.trim() });
      }
      const time = parseTime(s(b.time, 20)), day = dayFrom(s(b.day, 40));
      if (!time) return out({ ok: false, answer: "Ask which day and time they'd like instead." });
      const svc = st.services.find((x) => x.id === a.svc);
      // same person if they're free then, otherwise anyone who can do it
      const free = svc ? findSlots(st, a.clinic, svc, day, "", false, a.id) : [];
      const pick = free.find((t) => t.start === time && t.staff === a.staff) || free.find((t) => t.start === time);
      if (!pick) {
        const near = free.slice().sort((x, y) => Math.abs(toMin(x.start) - toMin(time)) - Math.abs(toMin(y.start) - toMin(time))).slice(0, 3);
        return out({ ok: false, answer: near.length ? `${ampm(time)} on ${niceDay(day)} isn't free. Closest that day: ${near.map((t) => `${ampm(t.start)} with ${staffName(t.staff)}`).join(", ")}. Offer these.` : `Nothing free on ${niceDay(day)}. Ask for another day.` });
      }
      const x = await update(a.id, { date: day, time, staff: pick.staff, by: src === "ai-phone" ? "AI phone" : "AI chat" });
      return out({ ok: true, answer: `Moved to ${niceDay(x.date)} at ${ampm(x.start)} with ${staffName(x.staff)}. Reference ${x.ref}.` });
    }
    return out({ ok: false, error: "Unknown op" }, 400);
  } catch (e) {
    if (e instanceof BookErr) return out({ ok: false, answer: e.message });
    console.error("skinlux demo ai:", e instanceof Error ? e.message : e);
    return out({ ok: false, answer: "The diary didn't answer. Offer to have the team call them back." });
  }
}

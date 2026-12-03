import { NextRequest, NextResponse } from "next/server";
import { skinluxHqReqOk } from "@/lib/skinlux-hq-gate";
import { getFile, storeConfigured } from "@/lib/skinlux-store";
import { saveDataUrl } from "@/lib/skinlux-team";

const SVCPHOTO = /^svcphoto\/[a-z0-9]+\.(jpg|png)$/;
import {
  BookErr, CLINICS, DClinic, DStatus, book, dayFrom, externalEvents, findService, findSlots, loadState, primeCalendars, mutate, nextOpen, publicView, resetDemo, update, ampm, addDays, canDo, svcExtras, PHOTOS,
} from "@/lib/skinlux-demobook";
import { calOn } from "@/lib/skinlux-ghlcal";
import { findClient, lookupAllowed } from "@/lib/skinlux-lookup";

/**
 * Skinlux Bookings DEMO (the booking platform offered as a Timely replacement).
 * Public (the online booking page):
 *   GET  ?view=public                                  menu, team, hours
 *   GET  ?view=slots&clinic=&service=&date=&staff=     free times that day, plus the next open days
 *   POST { action: "book", clinic, service, date, time, staff?, first, last?, phone, email?, notes? }
 *   POST { action: "lookup", phone, dob }             existing client: first name, visits, balances, upcoming
 *   POST { action: "pay", ref, phone }                 demo deposit payment, no card involved
 *   POST { action: "cancel", ref, phone }
 * HQ password:
 *   GET  ?view=all                                     everything (diary, clients, settings)
 *   POST { action: "desk-book" | "update" | "service" | "staff" | "settings" | "reset", ... }
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
type B = Record<string, unknown>;
const str = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);

export async function GET(req: NextRequest) {
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  const u = req.nextUrl.searchParams, view = u.get("view") || "public";
  try {
    const st = await loadState();
    if (view === "public") return out(200, { ok: true, ...publicView(st) });
    if (view === "photo") {
      // treatment photos the team uploaded in HQ; public, like the rest of the booking page
      const path = str(u.get("p"), 60);
      if (!SVCPHOTO.test(path)) return out(400, { ok: false });
      const f = await getFile(path).catch(() => null);
      if (!f) return out(404, { ok: false });
      return new NextResponse(f, { headers: { "content-type": path.endsWith(".png") ? "image/png" : "image/jpeg", "cache-control": "public, max-age=86400" } });
    }
    if (view === "slots") {
      const clinic = u.get("clinic") as DClinic;
      if (!CLINICS.includes(clinic)) return out(400, { ok: false, error: "Pick a clinic" });
      const svc = findService(st, str(u.get("service"))).best;
      if (!svc) return out(400, { ok: false, error: "Pick a treatment" });
      const date = dayFrom(str(u.get("date"), 20)), staff = str(u.get("staff"), 20);
      const name = (id: string) => st.staff.find((p) => p.id === id)?.name || "";
      const times = findSlots(st, clinic, svc, date, staff);
      // one row per start time: the first free person, plus how many others
      const byStart: Record<string, { start: string; staff: string; name: string; more: number }> = {};
      for (const t of times) { if (byStart[t.start]) byStart[t.start].more++; else byStart[t.start] = { start: t.start, staff: t.staff, name: name(t.staff), more: 0 }; }
      const next = nextOpen(st, clinic, svc, date, 6, staff).map((d) => ({ date: d.date, n: d.times.length }));
      return out(200, { ok: true, date, service: svc, times: Object.values(byStart), next });
    }
    if (view === "plan") {
      // the next 4 weeks at a glance: free times per day (any or one therapist), and each therapist's next free time
      const clinic = u.get("clinic") as DClinic;
      if (!CLINICS.includes(clinic)) return out(400, { ok: false, error: "Pick a clinic" });
      const svc = findService(st, str(u.get("service"))).best;
      if (!svc) return out(400, { ok: false, error: "Pick a treatment" });
      const staff = str(u.get("staff"), 20), t0 = dayFrom("");
      const days: { date: string; n: number; am: number; pm: number }[] = [];
      for (let i = 0; i < 28; i++) {
        const d = addDays(t0, i), list = findSlots(st, clinic, svc, d, staff);
        days.push({ date: d, n: list.length, am: list.filter((x) => x.start < "12:00").length, pm: list.filter((x) => x.start >= "12:00").length });
      }
      const team = st.staff.filter((p) => p.days[clinic].length && canDo(p, svc)).map((p) => {
        const nx = nextOpen(st, clinic, svc, t0, 1, p.id)[0];
        return { id: p.id, name: p.name, role: p.role, color: p.color, next: nx ? { date: nx.date, time: nx.times[0].start } : null };
      });
      return out(200, { ok: true, days, team });
    }
    if (view === "all") {
      if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
      if (u.get("fresh")) await primeCalendars(true);
      return out(200, { ok: true, state: { ...st, photos: PHOTOS, services: st.services.map((s) => ({ ...s, ...svcExtras(s) })), ext: externalEvents(st), gcal: calOn() } });
    }
  } catch (e) {
    return out(502, { ok: false, error: e instanceof Error ? e.message : "Couldn't load the diary" });
  }
  return out(400, { ok: false, error: "Unknown view" });
}

export async function POST(req: NextRequest) {
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  const b = (await req.json().catch(() => null)) as B | null;
  if (!b) return out(400, { ok: false, error: "Bad request" });
  const action = str(b.action, 20);
  try {
    if (action === "lookup") {
      // existing client: mobile plus date of birth must both match one client
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
      if (!lookupAllowed(ip)) return out(429, { ok: false, error: "Too many tries. Please call the clinic." });
      const c = await findClient(str(b.phone, 30), str(b.dob, 10)).catch(() => null);
      if (!c) return out(200, { ok: true, found: false });
      return out(200, { ok: true, found: true, client: c });
    }
    if (action === "book" || action === "desk-book") {
      const desk = action === "desk-book";
      if (desk && !(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
      if (!desk && b.website) return out(200, { ok: true }); // honeypot
      const r = await book({ clinic: str(b.clinic, 20), service: str(b.service), date: dayFrom(str(b.date, 20)), time: str(b.time, 5), staff: str(b.staff, 30) || undefined,
        first: str(b.first, 40), last: str(b.last, 40), phone: str(b.phone, 30), email: str(b.email), notes: str(b.notes, 400), src: desk ? "desk" : b.kiosk ? "kiosk" : "online" });
      return out(200, { ok: true, appt: r.appt, again: r.again,
        message: `${r.svc.name}, ${ampm(r.appt.start)} on ${r.appt.date}. Ref ${r.appt.ref}.${r.appt.deposit ? ` A $${r.appt.deposit} deposit secures it.` : ""}` });
    }
    if (action === "checkin") {
      // reception tablet: a client with a booking today taps in with their mobile
      const clinic = str(b.clinic, 20) as DClinic, phone = str(b.phone, 30).replace(/\D/g, "").slice(-9);
      if (!CLINICS.includes(clinic) || phone.length < 9) return out(400, { ok: false, error: "Type the mobile your booking is under" });
      const st = await loadState(), t0 = dayFrom("");
      const a = st.appts.filter((x) => x.clinic === clinic && x.date === t0 && x.client.phone.replace(/\D/g, "").slice(-9) === phone && (x.status === "confirmed" || x.status === "pending" || x.status === "arrived"))
        .sort((x, y) => (x.start < y.start ? -1 : 1))[0];
      if (!a) return out(404, { ok: false, error: "We couldn't find a booking today under that number. Please see the front desk." });
      const x = a.status === "arrived" ? a : await update(a.id, { status: "arrived", by: "Reception tablet" });
      const svc = st.services.find((s) => s.id === x.svc), p = st.staff.find((s) => s.id === x.staff);
      return out(200, { ok: true, first: x.client.first, time: x.start, treatment: svc ? svc.name : "", staff: p ? p.name : "", deposit: x.deposit && !x.paid ? x.deposit : 0 });
    }
    if (action === "pay" || action === "cancel") {
      const refId = str(b.ref, 10).toUpperCase(), phone = str(b.phone, 30).replace(/\D/g, "").slice(-9);
      const st = await loadState();
      const a = st.appts.find((x) => x.ref === refId);
      if (!a || a.client.phone.replace(/\D/g, "").slice(-9) !== phone) return out(404, { ok: false, error: "We couldn't find that booking" });
      const x = action === "pay" ? await update(a.id, { paid: true, by: "Client (demo payment)" }) : await update(a.id, { status: "cancelled", by: "Client online" });
      return out(200, { ok: true, appt: x });
    }

    if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
    if (action === "update") {
      const st = ["pending", "confirmed", "arrived", "done", "noshow", "cancelled"].includes(str(b.status, 12)) ? (str(b.status, 12) as DStatus) : undefined;
      const x = await update(str(b.id, 30), { status: st, paid: typeof b.paid === "boolean" ? b.paid : undefined, date: str(b.date, 10) || undefined, time: str(b.time, 5) || undefined,
        staff: str(b.staff, 20) || undefined, notes: typeof b.notes === "string" ? b.notes : undefined, by: str(b.by, 30) });
      return out(200, { ok: true, appt: x });
    }
    if (action === "service-photo") {
      // the team's own photo for a treatment or offer (jpg or png, under 3 MB), shown on the booking page
      const id = str(b.id, 20);
      const f = await saveDataUrl("svcphoto", String(b.file || ""), 3_000_000);
      if (!f.path || f.type === "application/pdf") return out(400, { ok: false, error: "Use a JPG or PNG photo under 3 MB" });
      const s = await mutate((st) => {
        const x = st.services.find((y) => y.id === id);
        if (!x) throw new BookErr("No such service");
        x.photo = f.path;
        return x;
      });
      return out(200, { ok: true, service: s });
    }
    if (action === "service-remove") {
      // only treatments added in HQ (ids sNNNNN from a timestamp); the copied Timely menu is switched off instead
      const id = str(b.id, 20);
      if (!/^s[a-z0-9]{6,}$/.test(id)) return out(400, { ok: false, error: "Menu items copied from Timely can't be removed. Untick Online to hide it." });
      await mutate((st) => {
        if (st.appts.some((a) => a.svc === id && a.status !== "cancelled")) throw new BookErr("It has bookings. Untick Online to hide it instead.");
        st.services = st.services.filter((y) => y.id !== id);
        return true;
      });
      return out(200, { ok: true });
    }
    if (action === "service-add") {
      const name = str(b.name, 120).trim(), cat = str(b.cat, 60).trim() || "Other treatments";
      if (name.length < 3) return out(400, { ok: false, error: "Give the treatment a name" });
      const s = await mutate((st) => {
        const like = st.services.find((y) => y.cat === cat);
        const p = Number(b.price), w = Number(b.was);
        const x = { id: "s" + Date.now().toString(36), cat, name, mins: Math.max(15, Math.min(480, Math.round((Number(b.mins) || 60) / 15) * 15)),
          price: p > 0 ? Math.round(p) : null, priceText: p > 0 ? `$${Math.round(p)}` : "Varies", deposit: 100, injectable: false,
          res: like ? like.res : "", online: true, offer: b.offer === true, was: w > 0 ? Math.round(w) : null, feat: Math.max(0, Math.min(99, Math.round(Number(b.feat) || 0))) };
        st.services.push(x);
        return x;
      });
      return out(200, { ok: true, service: s });
    }
    if (action === "service") {
      const id = str(b.id, 20);
      const s = await mutate((st) => {
        const x = st.services.find((y) => y.id === id);
        if (!x) throw new BookErr("No such service");
        if (typeof b.online === "boolean") x.online = b.online;
        if (b.deposit !== undefined) x.deposit = Math.max(0, Math.min(2000, Math.round(Number(b.deposit) || 0)));
        if (b.mins !== undefined) x.mins = Math.max(15, Math.min(480, Math.round((Number(b.mins) || 15) / 15) * 15));
        if (b.price !== undefined && !x.injectable) { const p = Number(b.price); x.price = p > 0 ? Math.round(p) : null; x.priceText = p > 0 ? `$${Math.round(p)}` : "Varies"; }
        if (b.name !== undefined) { const n = str(b.name, 120).trim(); if (n.length < 3) throw new BookErr("Give the treatment a name"); x.name = n; }
        if (b.cat !== undefined && str(b.cat, 60).trim()) x.cat = str(b.cat, 60).trim();
        if (typeof b.offer === "boolean") x.offer = b.offer;
        if (b.was !== undefined) { const w = Number(b.was); x.was = w > 0 ? Math.round(w) : null; }
        if (b.feat !== undefined) x.feat = Math.max(0, Math.min(99, Math.round(Number(b.feat) || 0)));
        if (b.photo !== undefined) { const ph = str(b.photo, 60); if (ph && !PHOTOS.includes(ph) && !SVCPHOTO.test(ph)) throw new BookErr("Pick a photo from the list"); x.photo = ph || undefined; }
        return x;
      });
      return out(200, { ok: true, service: s });
    }
    if (action === "staff") {
      const id = str(b.id, 20);
      const p = await mutate((st) => {
        const x = st.staff.find((y) => y.id === id);
        if (!x) throw new BookErr("No such team member");
        const days = b.days as Record<string, number[]> | undefined;
        if (days) for (const c of CLINICS) if (Array.isArray(days[c])) x.days[c] = days[c].map(Number).filter((d) => d >= 0 && d <= 6);
        if (/^\d{2}:\d{2}$/.test(str(b.start, 5))) x.start = str(b.start, 5);
        if (/^\d{2}:\d{2}$/.test(str(b.end, 5))) x.end = str(b.end, 5);
        return x;
      });
      return out(200, { ok: true, staff: p });
    }
    if (action === "settings") {
      const s = await mutate((st) => {
        if (typeof b.ghlSync === "boolean") st.settings.ghlSync = b.ghlSync;
        if (b.leadMins !== undefined) st.settings.leadMins = Math.max(0, Math.min(2880, Number(b.leadMins) || 0));
        if (b.flatDeposit !== undefined) st.settings.flatDeposit = Math.max(0, Math.min(1000, Math.round(Number(b.flatDeposit) || 0)));
        if (b.cancelHours !== undefined) st.settings.cancelHours = Math.max(0, Math.min(168, Math.round(Number(b.cancelHours) || 0)));
        return st.settings;
      });
      return out(200, { ok: true, settings: s });
    }
    if (action === "reset") { await resetDemo(); return out(200, { ok: true }); }
  } catch (e) {
    if (e instanceof BookErr) return out(409, { ok: false, error: e.message });
    console.error("skinlux demo book:", e instanceof Error ? e.message : e);
    return out(502, { ok: false, error: "Something went wrong. Please try again." });
  }
  return out(400, { ok: false, error: "Unknown action" });
}

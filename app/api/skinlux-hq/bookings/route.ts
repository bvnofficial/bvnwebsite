import { NextRequest, NextResponse } from "next/server";
import { skinluxHqReqOk } from "@/lib/skinlux-hq-gate";
import { actOnBooking, loadBookings, matchTimely } from "@/lib/skinlux-bookings";
import { timelyDiary } from "@/lib/skinlux-timely-feed";
import { availability, startDay } from "@/lib/skinlux-timely-public";
import { loadSettings } from "@/lib/skinlux-settings";
import { addNote, addTags } from "@/lib/skinlux-ghl";
import { addTeamPost } from "@/lib/skinlux-team";
import { logEvent, storeConfigured } from "@/lib/skinlux-store";

/**
 * Skinlux HQ, Bookings (HQ password): booking requests from the AI phone and chat.
 *   GET                                         the queue (open first), the team, Timely matches
 *   GET ?times=1&clinic=&treatment=&day=        live open times from Timely's booking page
 *   POST { action: approve|assign|decline|booked|paid|deposit|reopen|remove, id, by, slot?, staff?, reason? }
 *   (deposit: slot carries the amount the Timely menu names for that treatment)
 * Every decision is written onto the GoHighLevel contact as a note and a tag,
 * so the team sees it there too. Nothing is booked in Timely from here
 * (Timely has no public API): the team enters it, then HQ spots it in the diary.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function GET(req: NextRequest) {
  if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
  const u = req.nextUrl.searchParams;
  if (u.get("times")) {
    const clinic = u.get("clinic") === "leederville" ? "leederville" : "booragoon";
    const treatment = String(u.get("treatment") || "").slice(0, 120);
    if (!treatment) return out(400, { ok: false, error: "No treatment" });
    try {
      const a = await availability(clinic, treatment, startDay(String(u.get("day") || "")), 5);
      if (!a.ok) return out(200, { ok: false, error: `No treatment on the Timely menu matched "${treatment}"` });
      return out(200, { ok: true, treatment: a.treatment, mins: a.duration_minutes, price: a.price || "", deposit: a.deposit || 0, days: a.days || [], others: a.other_matches || [] });
    } catch {
      return out(200, { ok: false, error: "Timely's booking page didn't answer. Try again in a minute." });
    }
  }
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  try {
    const [all, st] = await Promise.all([loadBookings(), loadSettings()]);
    const diary = await timelyDiary().catch(() => null);
    if (diary && diary.on) await matchTimely(all, diary.appts.filter((a) => a.at > Date.now() - 3600_000));
    const order: Record<string, number> = { new: 0, assigned: 1, approved: 2, booked: 3, declined: 4 };
    const reqs = all.filter((r) => r.status !== "booked" && r.status !== "declined" || Date.now() - (r.doneAt || r.at) < 30 * 86400_000)
      .sort((a, b) => order[a.status] - order[b.status] || b.at - a.at).slice(0, 300);
    return out(200, { ok: true, reqs, team: st.team, timely: !!(diary && diary.on), booking: st.booking });
  } catch {
    return out(502, { ok: false, error: "Couldn't load booking requests just now" });
  }
}

export async function POST(req: NextRequest) {
  if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
  const b = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!b || !b.id || !b.action) return out(400, { ok: false, error: "Bad request" });
  const r = await actOnBooking({ action: b.action, id: b.id, by: b.by, slot: b.slot, staff: b.staff, reason: b.reason }).catch(() => null);
  if (!r) return out(502, { ok: false, error: "Couldn't save that just now" });
  if (!r.ok) return out(400, r);
  const x = r.row, by = String(b.by || "HQ").slice(0, 40);
  if (x.contactId && b.action !== "remove" && b.action !== "deposit") {
    const note: Record<string, string> = {
      approve: `Booking approved in Skinlux HQ by ${by}: ${x.what}, ${x.slot}. Enter it in Timely and text ${x.first} to confirm.`,
      assign: `Booking request assigned to ${x.assignedTo} in Skinlux HQ: ${x.what}, ${x.slot || x.when}.`,
      decline: `Booking request declined in Skinlux HQ by ${by}${x.reason ? `: ${x.reason}` : ""}. Asked for ${x.what}, ${x.when}.`,
      paid: `Deposit paid for ${x.what}${x.slot ? `, ${x.slot}` : ""} (marked in Skinlux HQ by ${by}).`,
      booked: `Booked in Timely (marked in Skinlux HQ by ${by}): ${x.what}${x.slot ? `, ${x.slot}` : ""}.`,
      reopen: `Booking request opened again in Skinlux HQ by ${by}.`,
    };
    const tag: Record<string, string> = { approve: "booking-approved", decline: "booking-declined", booked: "booking-booked", paid: "deposit-paid" };
    await Promise.all([
      note[b.action] ? addNote(x.clinic, x.contactId, note[b.action]) : Promise.resolve(false),
      tag[b.action] ? addTags(x.clinic, x.contactId, [tag[b.action]]) : Promise.resolve(false),
    ]).catch(() => null);
  }
  if (b.action === "assign" && x.assignedTo) {
    await addTeamPost(by, x.clinic, `${x.assignedTo}: please book ${x.first} ${x.last} in Timely for ${x.what}, ${x.slot || x.when}, then text them to confirm. Mobile ${x.phone}. It's in the staff app under Messages.`).catch(() => null);
  }
  if (b.action === "approve" || b.action === "booked") {
    await logEvent({ k: "ai_booking", c: x.clinic, n: `${x.first} ${x.last.slice(0, 1)}`.trim(), i: x.what, s: b.action, cid: x.contactId, inj: x.inj ? 1 : undefined });
  }
  return out(200, { ok: true, row: x });
}

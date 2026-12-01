// Skinlux: booking requests from the AI phone receptionist and the AI chat.
// Timely has no public API (Timely Support, 30 Nov 2026), so the AI can see
// open times but can't book them. Every request lands here and in Skinlux HQ
// (Bookings), where Jellie approves it (with a time), declines it, or assigns
// it to someone on the team. The person who enters it in Timely marks it
// booked, or HQ spots it in the Timely diary feed and marks it booked itself.
import { readDoc, writeDoc } from "@/lib/skinlux-store";
import { newId } from "@/lib/skinlux-apps";
import type { TimelyAppt } from "@/lib/skinlux-timely-feed";

export type BookingStatus = "new" | "approved" | "assigned" | "booked" | "declined";
export type BookingReq = {
  id: string; at: number; clinic: "booragoon" | "leederville"; src: "ai-chat" | "ai-call";
  contactId: string; first: string; last: string; phone: string; email: string;
  asked: string;      // treatment as the client said it
  what: string;       // what to book (injectables: a nurse consult)
  when: string;       // the time the client asked for, in words
  notes: string; inj: boolean;
  status: BookingStatus;
  slot?: string;      // the time Jellie approved, in words ("Sat 5 Dec 10:30am with Leo")
  assignedTo?: string;
  reason?: string;    // why it was declined
  by?: string; doneAt?: number;
  timely?: string;    // the matching Timely booking, once HQ sees it
  pending?: boolean;  // Timely shows it as pending: the deposit isn't paid yet
  paid?: boolean;     // the team marked the deposit as paid
  deposit?: number;   // the deposit the Timely menu names for this treatment, 0 = not stated
  log: { at: number; by: string; text: string }[];
};

const DOC = "bookingreqs";
const cut = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function loadBookings(): Promise<BookingReq[]> {
  const d = await readDoc<{ reqs: BookingReq[] }>(DOC).catch(() => null);
  return d && Array.isArray(d.reqs) ? d.reqs : [];
}
async function save(all: BookingReq[]): Promise<void> {
  await writeDoc(DOC, { reqs: all.slice(0, 1500) });
}

export async function addBooking(r: Omit<BookingReq, "id" | "at" | "status" | "log">): Promise<BookingReq> {
  const all = await loadBookings();
  // the same client asking twice for the same thing within a day: update, don't duplicate
  const dup = all.find((x) => x.phone === r.phone && x.what === r.what && (x.status === "new" || x.status === "assigned") && Date.now() - x.at < 86400_000);
  if (dup) {
    Object.assign(dup, { when: r.when, notes: r.notes || dup.notes, email: r.email || dup.email, contactId: r.contactId || dup.contactId });
    dup.log.push({ at: Date.now(), by: "AI", text: `Asked again: ${r.when}` });
    await save(all);
    return dup;
  }
  const row: BookingReq = { ...r, id: newId(), at: Date.now(), status: "new", log: [{ at: Date.now(), by: r.src === "ai-call" ? "AI phone" : "AI chat", text: `Asked for ${r.what}, ${r.when}` }] };
  all.unshift(row);
  await save(all);
  return row;
}

export type BookingAction = { action: string; id: string; by?: string; slot?: string; staff?: string; reason?: string };

export async function actOnBooking(a: BookingAction): Promise<{ ok: true; row: BookingReq } | { ok: false; error: string }> {
  const all = await loadBookings();
  const r = all.find((x) => x.id === a.id);
  if (!r) return { ok: false, error: "That request isn't there any more" };
  const by = cut(a.by, 40) || "HQ";
  const now = Date.now();
  if (a.action === "approve") {
    const slot = cut(a.slot, 120) || r.when;
    r.status = "approved"; r.slot = slot; r.by = by; r.doneAt = now;
    r.log.push({ at: now, by, text: `Approved: ${slot}` });
  } else if (a.action === "assign") {
    const staff = cut(a.staff, 40);
    if (!staff) return { ok: false, error: "Pick who should book it" };
    r.status = r.status === "approved" ? "approved" : "assigned"; r.assignedTo = staff; r.by = by;
    if (a.slot) r.slot = cut(a.slot, 120);
    r.log.push({ at: now, by, text: `Assigned to ${staff}` });
  } else if (a.action === "decline") {
    r.status = "declined"; r.reason = cut(a.reason, 200); r.by = by; r.doneAt = now;
    r.log.push({ at: now, by, text: `Declined${r.reason ? `: ${r.reason}` : ""}` });
  } else if (a.action === "booked") {
    r.status = "booked"; r.by = by; r.doneAt = now;
    r.log.push({ at: now, by, text: "Booked in Timely" });
  } else if (a.action === "paid") {
    r.paid = true; r.pending = false;
    r.log.push({ at: now, by, text: "Deposit paid" });
  } else if (a.action === "deposit") {
    r.deposit = Math.max(0, Math.round(Number(a.slot) || 0));
  } else if (a.action === "reopen") {
    r.status = r.assignedTo ? "assigned" : "new"; r.reason = undefined;
    r.log.push({ at: now, by, text: "Opened again" });
  } else if (a.action === "remove") {
    // spam, a duplicate or a system test
    all.splice(all.indexOf(r), 1);
    await save(all);
    return { ok: true, row: r };
  } else return { ok: false, error: "Unknown action" };
  r.log = r.log.slice(-20);
  await save(all);
  return { ok: true, row: r };
}

const key = (n: string) => {
  const p = String(n || "").toLowerCase().replace(/[^a-z\s]/g, " ").trim().split(/\s+/);
  return p[0] ? p[0] + " " + (p.length > 1 ? p[p.length - 1] : "") : "";
};

/** Open requests whose client now has a future booking in Timely (same clinic,
 *  made after the request) get marked booked. Returns how many changed. */
export async function matchTimely(all: BookingReq[], appts: TimelyAppt[]): Promise<number> {
  let n = 0;
  for (const r of all) {
    // a first name alone could match the wrong client, so only full names count
    // booked ones stay in the loop while Timely still shows them as pending (deposit not paid)
    if (r.status === "declined" || !r.last || (r.status === "booked" && (!r.timely || !r.pending || r.paid))) continue;
    const k = key(`${r.first} ${r.last}`);
    const hit = appts.find((a) => a.at > Date.now() - 3600_000 && (!a.c || a.c === r.clinic) && a.n && key(a.n) === k);
    if (!hit) continue;
    if (r.status === "booked" && r.timely) {
      if (!hit.p) { r.pending = false; r.paid = true; r.log.push({ at: Date.now(), by: "Timely", text: "Confirmed in Timely (deposit paid)" }); n++; }
      continue;
    }
    const when = new Date(hit.at).toLocaleString("en-AU", { timeZone: "Australia/Perth", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    r.timely = `${when} with ${hit.s}, ${hit.tr}`;
    r.status = "booked"; r.doneAt = Date.now(); r.pending = hit.p; if (!hit.p) r.paid = true;
    r.log.push({ at: Date.now(), by: "Timely", text: `Found in Timely: ${r.timely}${hit.p ? " (pending, deposit not paid yet)" : ""}` });
    n++;
  }
  if (n) await save(all);
  return n;
}

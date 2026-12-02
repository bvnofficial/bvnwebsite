import { NextRequest, NextResponse } from "next/server";
import { skinluxStaffMember, skinluxStaffReqOk } from "@/lib/skinlux-staff-gate";
import { storeConfigured } from "@/lib/skinlux-store";
import { BookErr, DStatus, addDays, ampm, externalEvents, loadState, update } from "@/lib/skinlux-demobook";

/**
 * Staff app "My day" (booking system DEMO on the team's GoHighLevel calendars).
 *   GET  ?clinic=&me=&date=        that person's appointments for the day, in time order
 *   POST { id, status }            Arrived, Done or No show from the staff app
 * Signed in with a PIN, the app always shows that person's own day.
 */
export const dynamic = "force-dynamic";
const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
const perthToday = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
/** "Sharon Kim", "Jellie P", "Nurse Maria" -> the diary's staff id. */
const staffId = (name: string) => name.toLowerCase().replace(/^nurse\s+/, "").split(/\s+/)[0].replace(/[^a-z]/g, "");

export async function GET(req: NextRequest) {
  if (!(await skinluxStaffReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  const u = req.nextUrl.searchParams;
  const me = (await skinluxStaffMember(req)) || String(u.get("me") || "");
  const clinic = u.get("clinic") === "leederville" ? "leederville" : "booragoon";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(u.get("date") || "") ? String(u.get("date")) : perthToday();
  if (!me) return out(200, { ok: true, date, list: [], who: "" });
  const st = await loadState();
  const p = st.staff.find((x) => x.id === staffId(me));
  if (!p) return out(200, { ok: true, date, list: [], who: me, note: `${me} has no diary in the booking demo yet.` });
  const svcName = (id: string) => st.services.find((s) => s.id === id)?.name || "Appointment";
  const room = (id: string) => st.resources.find((r) => r.id === id)?.name || "";
  const list = [
    ...st.appts.filter((a) => a.staff === p.id && a.clinic === clinic && a.date === date && a.status !== "cancelled").map((a) => ({
      id: a.id, start: a.start, time: ampm(a.start), mins: a.mins, client: `${a.client.first} ${a.client.last || ""}`.trim(), phone: a.client.phone,
      what: svcName(a.svc), room: room(a.res), status: a.status, deposit: a.deposit, paid: a.paid, notes: a.notes, sample: a.src === "sample", ghl: false })),
    ...externalEvents(st).filter((x) => x.staff === p.id && x.clinic === clinic && x.date === date).map((x) => ({
      id: "", start: x.start, time: ampm(x.start), mins: x.mins, client: "", phone: "", what: x.title, room: "", status: "confirmed", deposit: 0, paid: false, notes: "", sample: false, ghl: true })),
  ].sort((a, b) => a.start.localeCompare(b.start));
  const tomorrow = st.appts.filter((a) => a.staff === p.id && a.clinic === clinic && a.date === addDays(date, 1) && a.status !== "cancelled").length;
  return out(200, { ok: true, date, who: p.name, list, tomorrow });
}

export async function POST(req: NextRequest) {
  if (!(await skinluxStaffReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
  const b = (await req.json().catch(() => null)) as { id?: string; status?: string } | null;
  const ok: DStatus[] = ["arrived", "done", "noshow", "confirmed"];
  if (!b || !b.id || !ok.includes(b.status as DStatus)) return out(400, { ok: false, error: "Bad request" });
  const me = (await skinluxStaffMember(req)) || "Staff app";
  try {
    const a = await update(String(b.id).slice(0, 20), { status: b.status as DStatus, by: me });
    return out(200, { ok: true, status: a.status });
  } catch (e) {
    if (e instanceof BookErr) return out(409, { ok: false, error: e.message });
    return out(502, { ok: false, error: "That didn't save. Try again." });
  }
}

// Skinlux Bookings, a DEMO booking platform BVN can offer Skinlux as a way out
// of Timely. Everything Timely does for the clinic, in one place: the service
// menu (copied from Skinlux's own Timely menu, with prices, times and
// deposits), team members with their days and clinics, treatment rooms and
// machines, a diary with real clash checks, online booking with a deposit
// step, clients, and reports. Each booking is written to GoHighLevel (tag
// demo-booking-app, plus a note that says DEMO) so HQ and the workflows see it.
//
// It is a showcase. Nothing here touches Timely, no card is charged and no
// client is texted. Data lives in the private Supabase bucket (doc demobook).
import { readDoc, writeDoc } from "@/lib/skinlux-store";
import { timelyServices, matchService, startDay, INJECTABLE_RE } from "@/lib/skinlux-timely-public";
import { addNote, upsertContact } from "@/lib/skinlux-ghl";
import { normPhone } from "@/lib/skinlux-events";
import { CalEvent, dropAppts, forgetEvents, pushAppt, teamEvents } from "@/lib/skinlux-ghlcal";

export type DClinic = "booragoon" | "leederville";
export const CLINICS: DClinic[] = ["booragoon", "leederville"];
export const CLINIC_NAME: Record<DClinic, string> = { booragoon: "Booragoon", leederville: "Leederville" };

export type DService = { id: string; cat: string; name: string; mins: number; price: number | null; priceText: string; deposit: number; injectable: boolean; res: string; online: boolean;
  /** set by Jellie in HQ (3 Dec): offer badge, usual price, Featured position (0 = not featured) */
  offer?: boolean; was?: number | null; feat?: number; photo?: string };
export const PHOTOS = ["analysis", "body", "carbon", "clinic", "consult", "couch", "dermal", "duo", "facial", "glow", "hifu", "inject", "laser", "led", "mask", "needle", "peel", "reception", "rf", "team", "touch"];

/** Jellie's default Featured order (3 Dec): HIFU offers, Carbon offer, Advanced skin consult with treatment, Cosmetic treatment consultation. */
function defaultFeat(name: string): number {
  if (/^\$/.test(name) && /hifu/i.test(name)) return 1;
  if (/^\$/.test(name) && /carbon/i.test(name)) return 2;
  if (/^advanced skin consult w\/ treatment/i.test(name)) return 3;
  if (/cosmetic treatment consultation/i.test(name)) return 4;
  return 0;
}
/** Offer, usual price and Featured spot: what Jellie set in HQ, else read from the Timely name. */
export function svcExtras(s: DService): { offer: boolean; was: number | null; feat: number } {
  const m = /Usually \$([\d,]+)/i.exec(s.name);
  return {
    offer: typeof s.offer === "boolean" ? s.offer : /^\$/.test(s.name),
    was: s.was !== undefined ? s.was : m ? Number(m[1].replace(/,/g, "")) : null,
    feat: typeof s.feat === "number" ? s.feat : defaultFeat(s.name),
  };
}
export type DStaff = { id: string; name: string; role: string; color: string; nurse: boolean; days: Record<DClinic, number[]>; start: string; end: string };
export type DResource = { id: string; clinic: DClinic; name: string; type: string };
export type DClient = { first: string; last: string; phone: string; email: string };
export type DStatus = "pending" | "confirmed" | "arrived" | "done" | "noshow" | "cancelled";
export type DAppt = {
  id: string; ref: string; clinic: DClinic; staff: string; res: string; svc: string; date: string; start: string; mins: number;
  client: DClient; status: DStatus; price: number | null; deposit: number; paid: boolean;
  src: "online" | "ai-phone" | "ai-chat" | "desk" | "kiosk" | "sample"; notes: string; created: number; ghl?: string; gcal?: string; log: string[];
};
export type DState = {
  v: 1; seededAt: number; services: DService[]; staff: DStaff[]; resources: DResource[];
  hours: Record<DClinic, ([string, string] | null)[]>; // index 0 = Sunday
  closures: { from: string; to: string; label: string }[];
  settings: { ghlSync: boolean; leadMins: number; cancelHours: number; injectableDeposit: number; flatDeposit?: number };
  appts: DAppt[];
};

const DOC = "demobook";
export class BookErr extends Error {}
const cut = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const nowPerth = () => new Date(Date.now() + 8 * 3600_000);
export const today = () => nowPerth().toISOString().slice(0, 10);
export const nowHM = () => nowPerth().toISOString().slice(11, 16);
export const toMin = (hm: string) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
export const toHM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const addDays = (d: string, n: number) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const weekday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay();
export const niceDay = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const ampm = (hm: string) => { const [h, m] = hm.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""}${h < 12 ? "am" : "pm"}`; };
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ref = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

/* ---------- seed: the menu from Timely, the team, the rooms ---------- */

function catOf(n: string): string {
  if (INJECTABLE_RE.test(n) || /cosmetic (treatment|injection)/i.test(n)) return "Cosmetic injections";
  if (/hifu/i.test(n)) return "HIFU";
  if (/carbon/i.test(n)) return "Carbon laser peel";
  if (/consult/i.test(n)) return "Consultations";
  if (/needling|exosome/i.test(n)) return "Skin needling";
  if (/hair removal|brazilian|underarm|bikini|\bshr\b|full legs|half legs/i.test(n)) return "IPL hair removal";
  if (/ipl|photorejuv|vascular|pigment|acne/i.test(n)) return "IPL skin correction";
  if (/bright|diamond|polar|rf\b|fractional/i.test(n)) return "RF and skin tightening";
  if (/tattoo/i.test(n)) return "Tattoo removal";
  if (/ems|sculpt|body|cellulite/i.test(n)) return "Body";
  if (/peel|facial|dermaplan|led|cosmelan/i.test(n)) return "Clinical facials and peels";
  return "Other treatments";
}
function resOf(n: string): string {
  if (/hifu/i.test(n)) return "HIFU";
  if (/carbon|tattoo/i.test(n)) return "Laser";
  if (/ipl|photorejuv|vascular|pigment|hair removal|brazilian|underarm|bikini|\bshr\b|acne/i.test(n)) return "IPL";
  if (/needling|exosome|fractional/i.test(n)) return "Needling";
  if (/bright|diamond|polar/i.test(n)) return "Diamond Polar";
  if (/ems|sculpt/i.test(n)) return "EMS";
  return "Room";
}
const FALLBACK: [string, number, number, number][] = [
  ["$174 HIFU Double Chin Area Offer (Usually $990)", 60, 174, 0], ["$247 Carbon Laser Peel Full Face + LED + Consult Offer (Usually $560)", 60, 247, 0],
  ["Skin Needling (Full Face)", 60, 330, 0], ["Photorejuvenation (Full Face)", 60, 240, 0], ["Dermaplaning + Enzyme or PHA Peel + LED", 60, 245, 0],
  ["Resurfacing Peel + LED", 50, 220, 0], ["LED Treatment", 30, 60, 0], ["Advanced Skin Consult w/ treatment", 75, 0, 100],
  ["Cosmetic Treatment Consultation (NEW CLIENTS)", 45, 100, 100], ["IPL test patch", 30, 0, 50],
];

async function seed(): Promise<DState> {
  let menu: { name: string; mins: number; price: string; deposit: number; injectable: boolean }[] = [];
  try { menu = await timelyServices("booragoon"); } catch { menu = []; }
  if (!menu.length) menu = FALLBACK.map(([name, mins, p, deposit]) => ({ name, mins, price: p ? `$${p}` : "Varies", deposit, injectable: INJECTABLE_RE.test(name) }));
  const services: DService[] = menu.map((m, i) => {
    const num = Number((/\$\s?([\d,]+)/.exec(m.price) || [])[1]?.replace(/,/g, "") || NaN);
    const inj = m.injectable || /cosmetic (treatment|injection)/i.test(m.name);
    return {
      id: "s" + i.toString(36), cat: catOf(m.name), name: m.name, mins: Math.max(15, m.mins || 30),
      price: inj || isNaN(num) ? null : num, priceText: inj ? "Price at consult" : m.price || "Varies",
      deposit: m.deposit || (inj ? 100 : 0), injectable: inj, res: resOf(m.name), online: true,
    };
  });
  const R = (clinic: DClinic, list: [string, string][]) => list.map(([name, type], i): DResource => ({ id: `${clinic.slice(0, 1)}r${i}`, clinic, name, type }));
  const resources = [
    ...R("booragoon", [["HIFU 1", "HIFU"], ["HIFU 2", "HIFU"], ["HIFU 3", "HIFU"], ["IPL 1", "IPL"], ["IPL / Carbon", "Laser"], ["EMS 1", "EMS"], ["Diamond Polar 1", "Diamond Polar"], ["Diamond Polar 2", "Diamond Polar"], ["Skin Needling 1", "Needling"], ["Skin Needling 2", "Needling"], ["LED room", "Room"], ["Room 2", "Room"], ["Room 3", "Room"]]),
    ...R("leederville", [["HIFU 1", "HIFU"], ["IPL 1", "IPL"], ["IPL / Carbon", "Laser"], ["Diamond Polar 1", "Diamond Polar"], ["Skin Needling 1", "Needling"], ["EMS 1", "EMS"], ["LED room", "Room"], ["Room 2", "Room"]]),
  ];
  const staff: DStaff[] = [
    { id: "sharon", name: "Sharon", role: "Advanced Skin Therapist", color: "#b98b6e", nurse: false, days: { booragoon: [1, 2, 3, 4, 5], leederville: [] }, start: "09:00", end: "17:30" },
    { id: "jellie", name: "Jellie", role: "Advanced Skin Therapist, owner", color: "#7d5a50", nurse: false, days: { booragoon: [2, 4, 6], leederville: [1, 3, 5] }, start: "09:30", end: "17:00" },
    { id: "shakira", name: "Shakira", role: "Advanced Skin Therapist", color: "#c9a27e", nurse: false, days: { booragoon: [6], leederville: [2, 3, 4, 5] }, start: "09:00", end: "18:00" },
    { id: "maria", name: "Nurse Maria", role: "Cosmetic Nurse", color: "#6f8f8a", nurse: true, days: { booragoon: [4, 5], leederville: [3, 6] }, start: "10:00", end: "18:00" },
    { id: "leo", name: "Nurse Leo", role: "Aesthetic Nurse", color: "#5f7186", nurse: true, days: { booragoon: [1, 3, 6], leederville: [] }, start: "09:00", end: "17:00" },
  ];
  const wk = (sat: [string, string] | null): ([string, string] | null)[] => [null, ["09:00", "18:00"], ["09:00", "18:00"], ["09:00", "18:00"], ["09:00", "19:30"], ["09:00", "18:00"], sat];
  const st: DState = {
    v: 1, seededAt: Date.now(), services, staff, resources,
    hours: { booragoon: wk(["09:00", "16:00"]), leederville: wk(["09:00", "15:00"]) },
    closures: [{ from: "2026-12-20", to: "2027-01-05", label: "Christmas closure" }],
    settings: { ghlSync: true, leadMins: 60, cancelHours: 24, injectableDeposit: 100 },
    appts: [],
  };
  sampleDiary(st);
  return st;
}

/** A believable sample diary: last week and the next ten days, never GHL synced. */
function sampleDiary(st: DState) {
  const names = ["Olivia Chen", "Mia Thompson", "Ava Nguyen", "Grace Wilson", "Chloe Patel", "Ella Martin", "Sophie Kelly", "Ruby Walker", "Zara Hughes", "Isla Brown", "Amelia Scott", "Hannah Lee", "Lily Evans", "Jasmine Tan", "Emily Clarke", "Charlotte Ryan", "Holly Morgan", "Sienna Young", "Maya Reid", "Tahlia Ward"];
  let seedN = 7;
  const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };
  const t0 = today();
  const nonInj = st.services.filter((s) => !s.injectable && s.price), inj = st.services.filter((s) => s.injectable);
  for (let d = -7; d <= 10; d++) {
    const date = addDays(t0, d);
    if (closed(st, date)) continue;
    for (const c of CLINICS) {
      for (const p of st.staff) {
        if (!p.days[c].includes(weekday(date))) continue;
        const n = 2 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          const pool = p.nurse && inj.length && rnd() < 0.5 ? inj : nonInj;
          const svc = pool[Math.floor(rnd() * pool.length)];
          if (!svc) continue;
          const free = findSlots(st, c, svc, date, p.id, true);
          if (!free.length) continue;
          const pick = free[Math.floor(rnd() * free.length)];
          const [first, last] = names[Math.floor(rnd() * names.length)].split(" ");
          const past = date < t0;
          st.appts.push({
            id: rid() + k, ref: ref(), clinic: c, staff: p.id, res: pick.res, svc: svc.id, date, start: pick.start, mins: svc.mins,
            client: { first, last, phone: "", email: "" },
            status: past ? (rnd() < 0.08 ? "noshow" : "done") : svc.deposit && rnd() < 0.3 ? "pending" : "confirmed",
            price: svc.price, deposit: svc.deposit, paid: past || !svc.deposit || rnd() < 0.7,
            src: "sample", notes: "", created: Date.now(), log: ["Sample booking"],
          });
        }
      }
    }
  }
}

/* ---------- load and save, with a re-check after every write ---------- */

/** Appointments on the team's GoHighLevel calendars. Ones HQ didn't make (added straight
 *  in GoHighLevel) block that person's time and show in the HQ diary. */
let ext: CalEvent[] = [];
export function externalEvents(st: DState): CalEvent[] {
  const mine = new Set(st.appts.map((a) => a.gcal).filter(Boolean));
  return ext.filter((e) => !mine.has(e.id) && e.status !== "cancelled" && e.status !== "invalid");
}
export async function primeCalendars(fresh = false): Promise<void> { ext = await teamEvents(fresh).catch(() => ext); }

export async function loadState(): Promise<DState> {
  await primeCalendars();
  const d = await readDoc<DState>(DOC).catch(() => null);
  if (d && d.v === 1 && Array.isArray(d.appts)) return house(d);
  const s = house(await seed());
  await writeDoc(DOC, s);
  return s;
}

/** Jellie's rules (3 Dec 2026): every treatment takes a $100 non refundable deposit,
 *  used on the day (settings.flatDeposit, 0 turns it off); Shakira has left the team. */
const LEFT = ["shakira"];
function house(d: DState): DState {
  if (d.settings.flatDeposit === undefined) d.settings.flatDeposit = 100;
  const fd = d.settings.flatDeposit;
  if (fd > 0) d.services.forEach((s) => { s.deposit = fd; });
  d.staff = d.staff.filter((p) => !LEFT.includes(p.id));
  return d;
}

let chain: Promise<unknown> = Promise.resolve();
/** Runs fn on the newest state and saves it. If another write landed at the same
 *  moment and our change is missing afterwards, it runs again (up to 3 times). */
export function mutate<T>(fn: (s: DState) => T, check?: (s: DState, r: T) => boolean): Promise<T> {
  const run = async () => {
    for (let i = 0; i < 3; i++) {
      const s = await loadState();
      const r = fn(s);
      s.appts = s.appts.filter((a) => a.date >= addDays(today(), -120)).slice(-3000);
      await writeDoc(DOC, s);
      if (!check) return r;
      const after = await readDoc<DState>(DOC).catch(() => null);
      if (after && check(after, r)) return r;
    }
    throw new BookErr("The diary was busy. Please try again.");
  };
  const p = chain.then(run, run);
  chain = p.catch(() => null);
  return p;
}

export async function resetDemo(): Promise<DState> {
  const old = await readDoc<DState>(DOC).catch(() => null);
  const ids = old ? old.appts.map((a) => a.gcal || "").filter(Boolean) : [];
  if (ids.length) { await dropAppts(ids); forgetEvents(); }
  const s = await seed();
  await writeDoc(DOC, s);
  return s;
}

/* ---------- availability ---------- */

export function closed(st: DState, date: string, clinic?: DClinic): string {
  const c = st.closures.find((x) => date >= x.from && date <= x.to);
  if (c) return c.label;
  if (clinic && !st.hours[clinic][weekday(date)]) return "Closed that day";
  return "";
}
const live = (a: DAppt) => a.status !== "cancelled" && a.status !== "noshow";
const overlaps = (a: DAppt, date: string, s: number, e: number) => a.date === date && live(a) && toMin(a.start) < e && toMin(a.start) + a.mins > s;

export function canDo(p: DStaff, svc: DService): boolean { return svc.injectable ? p.nurse : true; }

export type Slot = { start: string; staff: string; res: string };
function extBusy(st: DState, staff: string, date: string, s: number, e: number, skipId: string): boolean {
  if (!ext.length) return false;
  const skip = skipId ? st.appts.find((a) => a.id === skipId)?.gcal : "";
  return externalEvents(st).some((x) => x.id !== skip && x.staff === staff && x.date === date && toMin(x.start) < e && toMin(x.start) + x.mins > s);
}
/** Every free start time for a service on a date at a clinic (15 minute steps). */
export function findSlots(st: DState, clinic: DClinic, svc: DService, date: string, staffId = "", ignoreLead = false, skipId = ""): Slot[] {
  if (closed(st, date, clinic)) return [];
  const open = st.hours[clinic][weekday(date)]!;
  const out: Slot[] = [];
  const rooms = st.resources.filter((r) => r.clinic === clinic && r.type === svc.res);
  const roomList = rooms.length ? rooms : st.resources.filter((r) => r.clinic === clinic && r.type === "Room");
  const earliest = !ignoreLead && date === today() ? toMin(nowHM()) + st.settings.leadMins : 0;
  for (const p of st.staff) {
    if (staffId && p.id !== staffId) continue;
    if (!p.days[clinic].includes(weekday(date)) || !canDo(p, svc)) continue;
    const from = Math.max(toMin(open[0]), toMin(p.start), earliest), to = Math.min(toMin(open[1]), toMin(p.end));
    for (let s = Math.ceil(from / 15) * 15; s + svc.mins <= to; s += 15) {
      const e = s + svc.mins;
      const busy = st.appts.some((a) => a.id !== skipId && a.staff === p.id && overlaps(a, date, s, e)) || extBusy(st, p.id, date, s, e, skipId);
      if (busy) continue;
      const room = roomList.find((r) => !st.appts.some((a) => a.id !== skipId && a.res === r.id && overlaps(a, date, s, e)));
      if (!room) continue;
      out.push({ start: toHM(s), staff: p.id, res: room.id });
    }
  }
  return out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
}

/** The next open days with times, for the AI and the booking page. */
export function nextOpen(st: DState, clinic: DClinic, svc: DService, from: string, days = 3, staffId = "", part = ""): { date: string; times: Slot[] }[] {
  const out: { date: string; times: Slot[] }[] = [];
  for (let i = 0; i < 60 && out.length < days; i++) {
    const date = addDays(from < today() ? today() : from, i);
    let t = findSlots(st, clinic, svc, date, staffId);
    if (/morn/.test(part)) t = t.filter((x) => toMin(x.start) < 720);
    else if (/after|arvo/.test(part)) t = t.filter((x) => toMin(x.start) >= 720 && toMin(x.start) < 1020);
    else if (/even|night|late/.test(part)) t = t.filter((x) => toMin(x.start) >= 1020);
    if (t.length) out.push({ date, times: t });
  }
  return out;
}

export function findService(st: DState, text: string): { best: DService | null; others: DService[] } {
  const byId = st.services.find((s) => s.id === text);
  if (byId) return { best: byId, others: [] };
  const list = st.services.filter((s) => s.online).map((s) => ({ ...s, price: s.priceText, d: s }));
  const r = matchService(list, text);
  return { best: r.best ? r.best.d : null, others: r.others.map((x) => x.d) };
}

/** "10:30am", "2pm", "14:15", "half past ten" (rough) to HH:MM, "" if none. */
export function parseTime(text: string): string {
  const t = String(text || "").toLowerCase();
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/.exec(t);
  if (!m) return /noon|midday/.test(t) ? "12:00" : "";
  let h = Number(m[1]); const min = Number(m[2] || 0);
  const ap = m[3] ? m[3][0] : "";
  if (ap === "p" && h < 12) h += 12;
  if (ap === "a" && h === 12) h = 0;
  if (!ap && h >= 1 && h <= 7) h += 12; // "at 3" means 3pm in a clinic
  if (h > 23 || min > 59 || min % 5) return "";
  return toHM(h * 60 + min);
}

/* ---------- booking ---------- */

export type BookIn = { clinic: string; service: string; date: string; time: string; staff?: string; first: string; last?: string; phone: string; email?: string; notes?: string; src: DAppt["src"]; any?: boolean };

/** Books a time after checking it is still free. Same client, service and time
 *  again (a retry, a double tap, the AI asking twice) returns the first booking. */
export async function book(input: BookIn): Promise<{ appt: DAppt; svc: DService; again: boolean }> {
  const clinic = (CLINICS.includes(input.clinic as DClinic) ? input.clinic : "") as DClinic;
  if (!clinic) throw new BookErr("Which clinic: Booragoon or Leederville?");
  const first = cut(input.first, 40), last = cut(input.last, 40), phone = normPhone(cut(input.phone, 30)), email = cut(input.email, 120).toLowerCase();
  if (!first) throw new BookErr("A first name is needed.");
  if (phone.replace(/\D/g, "").length < 9) throw new BookErr("A mobile number is needed.");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new BookErr("That email doesn't look right.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) throw new BookErr("Pick a day and time.");
  if (input.date < today() || (input.date === today() && toMin(input.time) <= toMin(nowHM()))) throw new BookErr("That time has already passed.");
  const o: { svc: DService | null; again: boolean; tried: string } = { svc: null, again: false, tried: "" };
  const appt = await mutate((st) => {
    // a retry after a clash: drop what the first try wrote
    if (o.tried) st.appts = st.appts.filter((a) => a.id !== o.tried);
    const svc = findService(st, input.service).best;
    if (!svc) throw new BookErr("That treatment isn't on the menu.");
    o.svc = svc;
    const dup = st.appts.find((a) => live(a) && a.client.phone === phone && a.svc === svc.id && a.date === input.date && a.start === input.time && a.clinic === clinic);
    if (dup) { o.again = true; return dup; }
    const why = closed(st, input.date, clinic);
    if (why) throw new BookErr(`${CLINIC_NAME[clinic]} is closed on ${niceDay(input.date)} (${why}).`);
    const staffId = input.staff ? (st.staff.find((p) => p.id === input.staff || p.name.toLowerCase() === String(input.staff).toLowerCase() || p.name.toLowerCase().replace("nurse ", "") === String(input.staff).toLowerCase())?.id || "") : "";
    if (input.staff && !staffId && !input.any) throw new BookErr(`There's no ${input.staff} on the team.`);
    const slot = findSlots(st, clinic, svc, input.date, staffId).find((s) => s.start === input.time);
    if (!slot) throw new BookErr("That time was just taken or isn't free.");
    const a: DAppt = {
      id: rid(), ref: ref(), clinic, staff: slot.staff, res: slot.res, svc: svc.id, date: input.date, start: slot.start, mins: svc.mins,
      client: { first, last, phone, email }, status: svc.deposit ? "pending" : "confirmed", price: svc.price, deposit: svc.deposit, paid: false,
      src: input.src, notes: cut(input.notes, 400), created: Date.now(), log: [`Booked (${input.src})`],
    };
    st.appts.push(a);
    o.tried = a.id;
    return a;
  }, (after, a) => after.appts.some((x) => x.id === a.id) && !after.appts.some((x) => x.id !== a.id && live(x) && x.date === a.date && (x.staff === a.staff || x.res === a.res) && overlaps(x, a.date, toMin(a.start), toMin(a.start) + a.mins) && x.created < a.created));
  const svc = o.svc as DService;
  if (!o.again) await syncGhl(appt, svc, "booked");
  return { appt, svc, again: o.again };
}

/** Desk actions: status, deposit, move, cancel, notes. */
export async function update(id: string, ch: { status?: DStatus; paid?: boolean; date?: string; time?: string; staff?: string; notes?: string; by?: string }): Promise<DAppt> {
  const o: { svc: DService | null } = { svc: null };
  const a = await mutate((st) => {
    const x = st.appts.find((y) => y.id === id || y.ref === id);
    if (!x) throw new BookErr("That booking isn't there any more.");
    const svc = st.services.find((s) => s.id === x.svc) || null;
    o.svc = svc;
    const by = cut(ch.by, 30) || "Desk";
    if (ch.date || ch.time || ch.staff) {
      const date = ch.date || x.date, time = ch.time || x.start;
      const slot = svc ? findSlots(st, x.clinic, svc, date, ch.staff || x.staff, true, x.id).find((s) => s.start === time) : null;
      if (!slot) throw new BookErr("That time isn't free for that person.");
      Object.assign(x, { date, start: time, staff: slot.staff, res: slot.res });
      x.log.push(`Moved to ${niceDay(date)} ${ampm(time)} by ${by}`);
    }
    if (ch.paid !== undefined) { x.paid = !!ch.paid; if (x.paid && x.status === "pending") x.status = "confirmed"; x.log.push(`Deposit ${x.paid ? "paid" : "marked unpaid"} (${by})`); }
    if (ch.status) { x.status = ch.status; x.log.push(`${ch.status} (${by})`); }
    if (ch.notes !== undefined) x.notes = cut(ch.notes, 400);
    x.log = x.log.slice(-15);
    return x;
  });
  if (o.svc && (ch.status || ch.paid || ch.date || ch.time || ch.staff)) await syncGhl(a, o.svc, ch.status === "cancelled" ? "cancelled" : ch.status ? ch.status : ch.paid ? "deposit paid" : "moved");
  return a;
}

/** Writes the booking onto the GoHighLevel contact, clearly marked DEMO. */
async function syncGhl(a: DAppt, svc: DService, what: string): Promise<void> {
  if (a.src === "sample") return;
  try {
    const st = await loadState();
    if (!st.settings.ghlSync) return;
    const staff = st.staff.find((p) => p.id === a.staff);
    const id = a.ghl || await upsertContact(a.clinic, { first_name: a.client.first, last_name: a.client.last || undefined, phone: a.client.phone, email: a.client.email || undefined,
      source: "demo-booking-app", tags: ["demo-booking-app", `clinic-${a.clinic}`] });
    if (!id) return;
    const gcal = await pushAppt(a, id, `${svc.name}: ${a.client.first} ${a.client.last || ""}`.trim(), `Ref ${a.ref}. Booked by ${a.src}.${a.deposit ? ` Deposit $${a.deposit} ${a.paid ? "paid" : "due"}.` : ""}${a.notes ? " Notes: " + a.notes : ""}`);
    if (gcal && gcal !== a.gcal) await mutate((s) => { const x = s.appts.find((y) => y.id === a.id); if (x) x.gcal = gcal; return gcal; });
    if (gcal) forgetEvents();
    await addNote(a.clinic, id, `DEMO booking app (not in Timely): ${what}. ${svc.name}, ${niceDay(a.date)} ${ampm(a.start)} with ${staff ? staff.name : "the team"} at ${CLINIC_NAME[a.clinic]}. Ref ${a.ref}.${a.deposit ? ` Deposit ${a.paid ? "paid" : "due"}: $${a.deposit}.` : ""}`);
    if (!a.ghl) await mutate((s) => { const x = s.appts.find((y) => y.id === a.id); if (x) x.ghl = id; return id; });
  } catch { /* GoHighLevel down: the booking still stands */ }
}

export function dayFrom(text: string): string {
  const t = String(text || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : startDay(t);
}

/** What the public booking page may see: the menu, the team, opening hours. */
export function publicView(st: DState) {
  return {
    services: st.services.filter((s) => s.online).map((s) => ({ id: s.id, cat: s.cat, name: s.name, mins: s.mins, priceText: s.priceText, deposit: s.deposit, injectable: s.injectable, photo: s.photo || "", ...svcExtras(s) })),
    deposit: st.settings.flatDeposit ?? 100, cancelHours: st.settings.cancelHours,
    staff: st.staff.map((p) => ({ id: p.id, name: p.name, role: p.role, color: p.color, nurse: p.nurse, clinics: CLINICS.filter((c) => p.days[c].length) })),
    hours: st.hours, closures: st.closures, today: today(),
  };
}

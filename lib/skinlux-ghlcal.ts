// Skinlux team diary on GoHighLevel calendars (owner approved 2 Dec 2026).
// One GoHighLevel calendar per team member per clinic, made by
// _local/SKINLUX/code/ai-agent/team_calendars.py. Every booking HQ makes (desk,
// online, reception tablet, AI) is written to that person's calendar as a real
// appointment on the client's contact, and moved or cancelled there too.
// Appointments someone adds straight in GoHighLevel block that time in HQ and
// show in the HQ diary. GoHighLevel's own calendar notifications are off and
// every write sends toNotify: false, so a booking never messages a client by itself.
import { ghlKeys } from "@/lib/skinlux-ghl";

const GHL = "https://services.leadconnectorhq.com";
const V = "2021-04-15";
// eslint-disable-next-line
type J = Record<string, any>;

/** "staffId|clinic" -> GoHighLevel calendar id. Ids aren't secret; env SKINLUX_GHL_CALENDARS (JSON) overrides. */
const BUILT_IN: Record<string, string> = {
  "sharon|booragoon": "oK1bwOwExvezUC91T5gk", "jellie|booragoon": "EwP12yReLsu3X6YANNPD", "jellie|leederville": "1x2kbS9R36NpC5SISbYH",
  "shakira|booragoon": "57Y77947b4jqhgHU4j8D", "shakira|leederville": "KmDi1Pge6PBTas9w6H5s", "maria|booragoon": "paJRb0mslTXZfwudujpl",
  "maria|leederville": "ZAWrRq5FdiJ2PHcR6FqE", "leo|booragoon": "Dfxfbar7bkZm4ZOp6wgN", "sharon|leederville": "I0A4OlsOcRI7J2vjuZqr",
};
export function calendars(): Record<string, string> {
  try { const e = process.env.SKINLUX_GHL_CALENDARS; if (e) return { ...BUILT_IN, ...JSON.parse(e) }; } catch { /* bad env: use built in */ }
  return BUILT_IN;
}
export const calFor = (staff: string, clinic: string): string => calendars()[`${staff}|${clinic}`] || "";
export const calOn = (): boolean => !!ghlKeys("booragoon") && process.env.SKINLUX_GHL_DIARY !== "0";

async function req(method: string, path: string, body?: J): Promise<J | null> {
  const k = ghlKeys("booragoon");
  if (!k) return null;
  const r = await fetch(GHL + path.replace("{loc}", k.loc), {
    method, cache: "no-store", body: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: `Bearer ${k.token}`, Version: V, Accept: "application/json", "Content-Type": "application/json" },
  }).catch(() => null);
  if (!r) return null;
  if (!r.ok) { console.error("ghl calendar", method, path.split("?")[0], r.status, (await r.text().catch(() => "")).slice(0, 200)); return null; }
  return (await r.json().catch(() => ({}))) as J;
}

/** Perth wall clock to an ISO time with the +08:00 offset GoHighLevel expects. */
const iso = (date: string, hm: string, addMin = 0) => {
  const t = new Date(`${date}T${hm}:00+08:00`).getTime() + addMin * 60_000;
  return new Date(t + 8 * 3600_000).toISOString().slice(0, 19) + "+08:00";
};
const STATUS: Record<string, string> = { pending: "new", confirmed: "confirmed", arrived: "confirmed", done: "showed", noshow: "noshow", cancelled: "cancelled" };

export type CalAppt = { gcal?: string; staff: string; clinic: string; date: string; start: string; mins: number; status: string; ref: string };
/** Creates or updates the appointment on the person's calendar. Returns the GoHighLevel event id, or "" if it couldn't. */
export async function pushAppt(a: CalAppt, contactId: string, title: string, notes: string): Promise<string> {
  if (!calOn()) return "";
  const calendarId = calFor(a.staff, a.clinic);
  if (!calendarId || !contactId) return "";
  const k = ghlKeys("booragoon")!;
  const body: J = {
    calendarId, locationId: k.loc, contactId, title, appointmentStatus: STATUS[a.status] || "confirmed",
    startTime: iso(a.date, a.start), endTime: iso(a.date, a.start, a.mins),
    ignoreFreeSlotValidation: true, ignoreDateRange: true, toNotify: false, description: notes.slice(0, 900),
  };
  if (a.gcal) {
    const r = await req("PUT", `/calendars/events/appointments/${a.gcal}`, body);
    if (r) return a.gcal;
  }
  const r = await req("POST", "/calendars/events/appointments", body);
  return r ? String(r.id || (r.appointment && r.appointment.id) || r.event?.id || "") : "";
}

/** Removes appointments (used when the demo diary is reset). */
export async function dropAppts(ids: string[]): Promise<number> {
  let n = 0;
  for (const id of ids) if (await req("DELETE", `/calendars/events/${id}`)) n++;
  return n;
}

export type CalEvent = { id: string; staff: string; clinic: string; date: string; start: string; mins: number; title: string; status: string; contactId: string };
let cache: { at: number; list: CalEvent[] } | null = null;
/** Every appointment on the team calendars from yesterday to 90 days ahead. Cached 60 seconds. */
export async function teamEvents(fresh = false): Promise<CalEvent[]> {
  if (!calOn()) return [];
  if (!fresh && cache && Date.now() - cache.at < 60_000) return cache.list;
  const from = Date.now() - 864e5, to = Date.now() + 90 * 864e5, out: CalEvent[] = [];
  await Promise.all(Object.entries(calendars()).map(async ([key, cid]) => {
    const [staff, clinic] = key.split("|");
    const q = `?locationId={loc}&calendarId=${cid}&startTime=${from}&endTime=${to}`;
    // appointments, plus blocked time (leave, breaks) someone set in GoHighLevel
    const [d, bl] = await Promise.all([req("GET", `/calendars/events${q}`), req("GET", `/calendars/blocked-slots${q}`)]);
    const blocks: J[] = (((bl && bl.events) || []) as J[]).map((e): J => ({ ...e, appointmentStatus: "blocked", title: e.title || "Blocked time" }));
    for (const e of [...(((d && d.events) || []) as J[]), ...blocks]) {
      if (e.deleted) continue;
      const s = new Date(e.startTime).getTime(), en = new Date(e.endTime).getTime();
      if (!s) continue;
      const p = new Date(s + 8 * 3600_000).toISOString();
      out.push({ id: String(e.id), staff, clinic, date: p.slice(0, 10), start: p.slice(11, 16), mins: Math.max(15, Math.round((en - s) / 60_000) || 30),
        title: String(e.title || "Appointment"), status: String(e.appointmentStatus || e.status || "confirmed"), contactId: String(e.contactId || "") });
    }
  }));
  cache = { at: Date.now(), list: out };
  return out;
}
export function forgetEvents(): void { cache = null; }

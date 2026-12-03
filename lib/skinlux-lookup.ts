// Skinlux online booking: "I've been here before". An existing client types their
// mobile and date of birth (Jellie's rule, 3 Dec 2026). If both match one GoHighLevel
// contact we return what the booking page needs: first name, past and upcoming visits,
// and any open Timely balance. Nothing else leaves the server (no email, address or notes).
import { ghl, fieldIds } from "@/lib/skinlux-ghl";
import { normPhone } from "@/lib/skinlux-events";

// eslint-disable-next-line
type J = Record<string, any>;

export type Found = {
  id: string; first: string; last: string; emailHint: string; clinic: string;
  visits: number | null; lastVisit: string; lastService: string; lastTherapist: string;
  credit: number; voucher: number; packages: string;
  upcoming: { date: string; time: string; title: string }[];
};

// best effort limit per address: 8 tries in 15 minutes (stops guessing birthdays)
const tries: Record<string, number[]> = {};
export function lookupAllowed(ip: string): boolean {
  const now = Date.now(), list = (tries[ip] || []).filter((t) => now - t < 900_000);
  list.push(now); tries[ip] = list;
  return list.length <= 8;
}

const day = (v: unknown) => String(v || "").slice(0, 10);
const mask = (e: string) => { const [u, d] = e.split("@"); return d ? `${u.slice(0, 1)}***@${d}` : ""; };

export async function findClient(phoneIn: string, dobIn: string): Promise<Found | null> {
  const phone = normPhone(phoneIn), dob = day(dobIn);
  if (phone.replace(/\D/g, "").length < 9 || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const s = await ghl("booragoon", `/contacts/?locationId={loc}&query=${encodeURIComponent(phone)}&limit=20`);
  // the search result has no date of birth, so read each phone match in full (at most 3)
  const byPhone: J[] = ((s && s.contacts) || []).filter((c: J) => normPhone(String(c.phone || "")) === phone).slice(0, 3);
  const fulls = await Promise.all(byPhone.map((c) => ghl("booragoon", `/contacts/${c.id}`)));
  const list: J[] = fulls.map((f) => (f && f.contact) || null).filter((c): c is J => !!c && day(c.dateOfBirth) === dob);
  if (list.length !== 1) return null;
  const c: J = list[0];
  const [ids, ap] = await Promise.all([fieldIds("booragoon"), ghl("booragoon", `/contacts/${c.id}/appointments`)]);
  const byId: Record<string, string> = Object.fromEntries(Object.entries(ids).map(([n, i]) => [i, n]));
  const f: Record<string, string> = {};
  for (const x of c.customFields || []) f[byId[x.id] || x.id] = Array.isArray(x.value) ? x.value.join(", ") : String(x.value ?? "");
  const tags: string[] = c.tags || [];
  const now = new Date().toISOString();
  const upcoming = ((ap && ap.events) || [])
    .filter((e: J) => String(e.startTime || "") >= now.slice(0, 10) && !/cancel/i.test(String(e.appointmentStatus || e.status || "")))
    .slice(0, 5)
    .map((e: J) => { const t = String(e.startTime || ""); return { date: t.slice(0, 10), time: t.slice(11, 16), title: String(e.title || "").replace(/:.*$/, "") }; });
  return {
    id: String(c.id), first: String(c.firstName || ""), last: String(c.lastName || ""), emailHint: mask(String(c.email || "")),
    clinic: tags.includes("clinic-leederville") ? "leederville" : tags.includes("clinic-booragoon") ? "booragoon" : "",
    visits: f["Timely visits"] ? Number(f["Timely visits"]) : null,
    lastVisit: day(f["Timely last visit"]), lastService: f["Timely last service"] || "", lastTherapist: f["Timely last therapist"] || "",
    credit: Number(f["Timely credit balance"] || 0) || 0, voucher: Number(f["Timely voucher balance"] || 0) || 0, packages: f["Timely packages"] || "",
    upcoming,
  };
}

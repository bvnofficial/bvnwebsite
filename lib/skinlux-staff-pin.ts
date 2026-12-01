// Staff PIN sign in for the Skinlux staff app, the way Timely does it: tap your
// name, type your 4 digit PIN. Jellie sets each person's PIN in HQ Settings,
// Team. Only a salted hash is stored (in the settings), never the PIN.
// Server side only (node crypto).
import { createHash, timingSafeEqual } from "crypto";

const secret = () => process.env.SKINLUX_STAFF_PASSWORD || "";

export const validPin = (pin: string) => /^\d{4}$/.test(pin);

export function hashPin(name: string, pin: string): string {
  return createHash("sha256").update(`skinlux-pin-v1:${secret()}:${name.trim().toLowerCase()}:${pin}`).digest("hex");
}

export function pinMatches(name: string, pin: string, stored: string | undefined): boolean {
  if (!stored || !validPin(pin) || !secret()) return false;
  const a = Buffer.from(hashPin(name, pin)), b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

// wrong PIN limit: 8 tries per device address in 10 minutes
const tries = new Map<string, { n: number; until: number }>();
export function pinLocked(ip: string): boolean {
  const t = tries.get(ip);
  return !!t && t.n >= 8 && Date.now() < t.until;
}
export function pinFailed(ip: string): void {
  const t = tries.get(ip);
  if (!t || Date.now() > t.until) tries.set(ip, { n: 1, until: Date.now() + 10 * 60_000 });
  else t.n++;
}
export function pinOk(ip: string): void { tries.delete(ip); }

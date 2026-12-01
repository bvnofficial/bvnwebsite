import { NextRequest, NextResponse } from "next/server";
import { SKINLUX_STAFF_COOKIE, SKINLUX_STAFF_HOME, checkStaffPassword, skinluxMemberCookie, skinluxStaffToken } from "@/lib/skinlux-staff-gate";
import { loadSettings } from "@/lib/skinlux-settings";
import { pinFailed, pinLocked, pinMatches, pinOk } from "@/lib/skinlux-staff-pin";

/**
 * Staff app sign in.
 *   GET  ?team=1                 names for the lock screen (name, clinics, has a PIN); no PINs
 *   POST { member, pin }         a team member's 4 digit PIN (JSON), sets the cookie
 *   POST form password=...       the clinic password (fallback)
 *   DELETE                       sign out (lock)
 */
export const dynamic = "force-dynamic";
const COOKIE = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };

export async function GET(req: NextRequest) {
  if (!req.nextUrl.searchParams.get("team")) return NextResponse.json({ ok: false }, { status: 400 });
  const st = await loadSettings().catch(() => null);
  const team = (st ? st.team : []).map((m) => ({ name: m.name, clinics: m.clinics, pin: !!m.pin }));
  return NextResponse.json({ ok: true, team }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if ((req.headers.get("content-type") || "").includes("application/json")) {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
    const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
    if (pinLocked(ip)) return out(429, { ok: false, error: "Too many tries. Wait 10 minutes or ask Jellie." });
    const b = (await req.json().catch(() => ({}))) as { member?: string; pin?: string };
    const st = await loadSettings().catch(() => null);
    const m = st && st.team.find((x) => x.name === String(b.member || ""));
    await new Promise((r) => setTimeout(r, 300));
    if (!m || !pinMatches(m.name, String(b.pin || ""), m.pin)) { pinFailed(ip); return out(401, { ok: false, error: "Wrong PIN, try again" }); }
    pinOk(ip);
    const res = out(200, { ok: true, member: m.name });
    res.cookies.set(SKINLUX_STAFF_COOKIE, (await skinluxMemberCookie(m.name)) || "", { ...COOKIE, maxAge: 60 * 60 * 14 }); // one working day
    return res;
  }
  const form = await req.formData();
  if (checkStaffPassword(String(form.get("password") || ""))) {
    const res = NextResponse.redirect(new URL(SKINLUX_STAFF_HOME, req.url), 303);
    res.cookies.set(SKINLUX_STAFF_COOKIE, (await skinluxStaffToken()) || "", { ...COOKIE, maxAge: 60 * 60 * 24 * 90 });
    return res;
  }
  const back = new URL(SKINLUX_STAFF_HOME, req.url);
  back.searchParams.set("st", "bad");
  return NextResponse.redirect(back, 303);
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  res.cookies.set(SKINLUX_STAFF_COOKIE, "", { ...COOKIE, maxAge: 0 });
  return res;
}

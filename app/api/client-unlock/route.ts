import { NextRequest, NextResponse } from "next/server";
import { CG_COOKIE_PREFIX, cgCheckPassword, cgCookieValue } from "@/lib/client-gate";

// Takes the password from the private page gate (lib/client-gate.ts), sets the
// access cookie for that client (or for all of them with the master password)
// and sends the visitor back to the page they asked for.
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const group = String(form.get("g") || "");
  const password = String(form.get("password") || "");
  let next = String(form.get("next") || "/");
  if (!next.startsWith("/") || next.startsWith("//")) next = "/";

  const opened = await cgCheckPassword(group, password);
  const url = new URL(next, req.url);
  if (!opened) {
    url.searchParams.set("cg", "bad");
    return NextResponse.redirect(url, 303);
  }
  url.searchParams.delete("cg");
  const res = NextResponse.redirect(url, 303);
  res.cookies.set(CG_COOKIE_PREFIX + opened, await cgCookieValue(opened), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return res;
}

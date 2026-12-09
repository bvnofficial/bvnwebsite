import { NextRequest, NextResponse } from "next/server";
import { ensureSubscriptions, m365Configured } from "@/lib/rm-m365";

/**
 * Daily Vercel cron: keeps the Microsoft Graph subscriptions on Jim's Inbox and
 * Sent Items alive (Graph ends them after 7 days). Creates them on the first run.
 * Needs Authorization: Bearer CRON_SECRET when CRON_SECRET is set (Vercel sends it).
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const cron = process.env.CRON_SECRET;
  if (cron && req.headers.get("authorization") !== `Bearer ${cron}`) return NextResponse.json({ ok: false }, { status: 401 });
  if (!m365Configured()) return NextResponse.json({ ok: true, skipped: "Microsoft 365 not connected yet" });
  const r = await ensureSubscriptions();
  return NextResponse.json({ ok: r.ok, error: r.error, count: r.subs.length }, { status: r.ok ? 200 : 502 });
}

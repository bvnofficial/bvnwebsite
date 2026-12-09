import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { ensureSubscriptions, m365Configured, recordMessage } from "@/lib/rm-m365";

/**
 * Microsoft Graph change notifications for Revolution HQ (public URL, no sign in:
 * Microsoft calls it). Every notification must carry our MS_RM_CLIENT_STATE
 * secret or it is ignored. Answers at once (Graph wants a reply within 3
 * seconds) and records the email in GoHighLevel in the background.
 *
 * Validation: Graph first calls with ?validationToken=..., which we echo back
 * as plain text.
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export const maxDuration = 60;

// eslint-disable-next-line
type J = Record<string, any>;

const echo = (req: NextRequest) => {
  const t = req.nextUrl.searchParams.get("validationToken");
  return t !== null ? new NextResponse(t.slice(0, 2000), { status: 200, headers: { "content-type": "text/plain" } }) : null;
};

export async function GET(req: NextRequest) {
  return echo(req) || new NextResponse("ok", { status: 200, headers: { "content-type": "text/plain" } });
}

export async function POST(req: NextRequest) {
  const v = echo(req);
  if (v) return v;
  if (!m365Configured()) return new NextResponse(null, { status: 202 });
  const body = (await req.json().catch(() => null)) as J | null;
  const items = ((body && body.value) || []) as J[];
  const secret = process.env.MS_RM_CLIENT_STATE;
  const mine = items.filter((n) => n && n.clientState === secret);

  const jobs: Promise<unknown>[] = [];
  let renew = false;
  for (const n of mine) {
    if (n.lifecycleEvent) { renew = true; continue; } // reauthorizationRequired, subscriptionRemoved, missed
    if (n.changeType === "created" && typeof n.resource === "string") jobs.push(recordMessage(n.resource).catch(() => null));
  }
  if (renew) jobs.push(ensureSubscriptions().catch(() => null));
  if (jobs.length) waitUntil(Promise.all(jobs));
  return new NextResponse(null, { status: 202 });
}

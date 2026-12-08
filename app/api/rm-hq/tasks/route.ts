import { NextRequest, NextResponse } from "next/server";
import { rmHqReqOk } from "@/lib/rm-hq-gate";

/**
 * Every open follow up task in Revolution Materials' GoHighLevel account,
 * for the Tasks page and the Overview on Revolution HQ. Tasks are created and
 * ticked per customer through /api/rm-hq/contact; this list only reads.
 *
 * GET (cookie or key) ?done=1 also returns tasks ticked in the last 14 days.
 * -> { ok, tasks: [{ id, title, body, due, done, c }] }
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

const GHL = "https://services.leadconnectorhq.com";
const V = "2021-07-28";
const NOSTORE = { "cache-control": "no-store" };

// eslint-disable-next-line
type J = Record<string, any>;
const ms = (v: unknown) => (typeof v === "number" ? v : Date.parse(String(v || "")) || 0);

async function search(token: string, L: string, completed: boolean): Promise<J[] | null> {
  const out: J[] = [];
  let after: unknown = undefined;
  for (let page = 0; page < 10; page++) {
    const body: J = { completed, limit: 100 };
    if (after) body.searchAfter = after;
    const res = await fetch(`${GHL}/locations/${L}/tasks/search`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Version: V, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    }).catch(() => null);
    if (!res || !res.ok) return page ? out : null;
    const d = (await res.json().catch(() => null)) as J | null;
    const xs: J[] = (d && d.tasks) || [];
    out.push(...xs.filter((t) => !t.deleted));
    if (xs.length < 100) break;
    after = xs[xs.length - 1].searchAfter;
    if (!after) break;
  }
  return out;
}

export async function GET(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return NextResponse.json({ ok: false, error: "Sign in again." }, { status: 401, headers: NOSTORE });
  const token = process.env.GHL_RM_TOKEN, L = process.env.GHL_RM_LOCATION;
  if (!token || !L) return NextResponse.json({ ok: false, error: "GoHighLevel is not connected on the server." }, { status: 503, headers: NOSTORE });
  const withDone = req.nextUrl.searchParams.get("done") === "1";
  const [open, done] = await Promise.all([search(token, L, false), withDone ? search(token, L, true) : Promise.resolve([] as J[])]);
  if (!open) return NextResponse.json({ ok: false, error: "Could not load tasks from GoHighLevel." }, { status: 502, headers: NOSTORE });
  const cut = Date.now() - 14 * 86400000;
  const map = (t: J) => ({ id: t._id || t.id, title: String(t.title || "Task"), body: String(t.body || ""), due: ms(t.dueDate), done: !!t.completed, c: t.contactId || "", changed: ms(t.dateUpdated || t.updatedAt) });
  const tasks = [...open.map(map), ...(done || []).map(map).filter((t) => t.changed > cut)].sort((a, b) => Number(a.done) - Number(b.done) || a.due - b.due);
  return NextResponse.json({ ok: true, tasks }, { headers: NOSTORE });
}

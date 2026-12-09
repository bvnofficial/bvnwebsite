import { NextRequest, NextResponse } from "next/server";
import { rmHqReqOk } from "@/lib/rm-hq-gate";
import {
  contactByEmail, ensureSubscriptions, ghl, graph, graphError, isAutomated, isInternal,
  m365Configured, mailboxes, recordMessage,
} from "@/lib/rm-m365";

/**
 * Revolution HQ: the Microsoft 365 (Outlook) connection, for the dashboard.
 *
 * GET                                   { ok, connected, mailboxes, subs, error?, senders: [...] }
 *     senders = people who emailed Jim in the last 14 days and are not customers in GHL yet
 * POST { action: "connect" }            create / renew the Graph subscriptions now
 * POST { action: "history", id, offset } copy past emails with that customer into GHL, 25 a time
 *                                     (newest first; returns next = offset for the next batch, 0 when done)
 * POST { action: "add", email, name }   make a new sender a customer in GHL, then copy their history
 * All need the Revolution HQ sign in (cookie or key).
 */

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export const maxDuration = 60;

// eslint-disable-next-line
type J = Record<string, any>;

const NOSTORE = { "cache-control": "no-store" };
const bad = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status, headers: NOSTORE });
const ID = /^[A-Za-z0-9_-]{6,64}$/;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const HISTORY_BATCH = 25;

let SENDERS: { t: number; data: J[] } | null = null;

async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

async function newSenders(): Promise<J[]> {
  if (SENDERS && Date.now() - SENDERS.t < 120_000) return SENDERS.data;
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const by = new Map<string, J>();
  for (const mb of mailboxes()) {
    const r = await graph("GET", `/users/${mb}/mailFolders('Inbox')/messages?$top=100&$select=from,subject,receivedDateTime,webLink&$filter=receivedDateTime ge ${since}&$orderby=receivedDateTime desc`);
    if (!r.ok) throw new Error(graphError(r));
    for (const m of ((r.data && r.data.value) || []) as J[]) {
      const a = String(m.from?.emailAddress?.address || "").toLowerCase();
      if (!a || isInternal(a) || isAutomated(a)) continue;
      const cur = by.get(a);
      if (cur) { cur.count++; continue; }
      by.set(a, { email: a, name: String(m.from?.emailAddress?.name || ""), subject: String(m.subject || "(no subject)"), at: Date.parse(m.receivedDateTime) || 0, link: m.webLink || "", count: 1 });
    }
  }
  const list = Array.from(by.values()).slice(0, 40);
  const known = await pool(list, 5, async (s) => !!(await contactByEmail(s.email)));
  const data = list.filter((_, k) => !known[k]);
  SENDERS = { t: Date.now(), data };
  return data;
}

async function history(email: string, offset: number): Promise<{ found: number; recorded: number; next: number }> {
  const ids: string[] = [];
  for (const mb of mailboxes()) {
    const q = encodeURIComponent(`"participants:${email}"`);
    let url: string | null = `/users/${mb}/messages?$search=${q}&$top=100&$select=id,isDraft`;
    for (let page = 0; url && page < 5 && ids.length < 500; page++) {
      const r = await graph("GET", url, undefined, { ConsistencyLevel: "eventual" });
      if (!r.ok) throw new Error(graphError(r));
      for (const m of ((r.data && r.data.value) || []) as J[]) if (!m.isDraft) ids.push(`users/${mb}/messages/${m.id}`);
      url = (r.data && r.data["@odata.nextLink"]) || null;
    }
  }
  const start = Math.max(0, Math.min(offset, ids.length));
  const batch = ids.slice(start, start + HISTORY_BATCH);
  const res = await pool(batch, 3, (res) => recordMessage(res).catch(() => null));
  const recorded = res.filter((x) => x && x.recorded.length).length;
  const next = start + batch.length < ids.length ? start + batch.length : 0;
  return { found: ids.length, recorded, next };
}

export async function GET(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in to Revolution HQ first.", 401);
  if (!m365Configured()) return NextResponse.json({ ok: true, connected: false, mailboxes: mailboxes(), subs: [], senders: [] }, { headers: NOSTORE });
  const subs = await graph("GET", "/subscriptions");
  if (!subs.ok) return NextResponse.json({ ok: true, connected: false, error: graphError(subs), mailboxes: mailboxes(), subs: [], senders: [] }, { headers: NOSTORE });
  const list = (((subs.data && subs.data.value) || []) as J[]).map((s) => ({ resource: s.resource, expires: s.expirationDateTime }));
  let senders: J[] = [], error = "";
  try { senders = await newSenders(); } catch (e) { error = String((e as Error).message || e); }
  return NextResponse.json({ ok: true, connected: list.length > 0, mailboxes: mailboxes(), subs: list, senders, ...(error ? { error } : {}) }, { headers: NOSTORE });
}

export async function POST(req: NextRequest) {
  if (!(await rmHqReqOk(req))) return bad("Sign in to Revolution HQ first.", 401);
  if (!m365Configured()) return bad("Microsoft 365 is not connected yet.", 503);
  const b = (await req.json().catch(() => null)) as J | null;
  if (!b) return bad("Nothing was sent.");

  if (b.action === "connect") {
    const r = await ensureSubscriptions();
    return r.ok ? NextResponse.json({ ok: true, subs: r.subs }, { headers: NOSTORE }) : bad(r.error || "Could not connect.", 502);
  }

  if (b.action === "history") {
    const id = String(b.id || "");
    if (!ID.test(id)) return bad("That customer is not valid.");
    const c = await ghl("GET", `/contacts/${id}`);
    const contact = c.ok && c.data && c.data.contact;
    if (!contact || contact.locationId !== process.env.GHL_RM_LOCATION) return bad("That customer is no longer in GoHighLevel.", 404);
    const email = String(contact.email || "").toLowerCase();
    if (!EMAIL.test(email)) return bad("That customer has no email address in GoHighLevel.");
    try { return NextResponse.json({ ok: true, ...(await history(email, Math.max(0, Number(b.offset) || 0))) }, { headers: NOSTORE }); }
    catch (e) { return bad(String((e as Error).message || e), 502); }
  }

  if (b.action === "add") {
    const email = String(b.email || "").trim().toLowerCase();
    if (!EMAIL.test(email) || isInternal(email)) return bad("That email address is not valid.");
    const existing = await contactByEmail(email);
    let id = existing?.id as string | undefined;
    if (!id) {
      const name = String(b.name || "").replace(/[<>"]/g, "").trim().slice(0, 120);
      const [firstName, ...rest] = name ? name.split(/\s+/) : [email.split("@")[0]];
      const r = await ghl("POST", "/contacts/", { locationId: process.env.GHL_RM_LOCATION, email, firstName, lastName: rest.join(" ") || undefined, source: "Outlook (Revolution HQ)" });
      id = r.data?.contact?.id;
      if (!r.ok || !id) return bad("GoHighLevel would not add that customer. Please try again.", 502);
    }
    SENDERS = null;
    try { return NextResponse.json({ ok: true, id, ...(await history(email, 0)) }, { headers: NOSTORE }); }
    catch (e) { return NextResponse.json({ ok: true, id, found: 0, recorded: 0, next: 0, error: String((e as Error).message || e) }, { headers: NOSTORE }); }
  }

  return bad("Unknown action.");
}

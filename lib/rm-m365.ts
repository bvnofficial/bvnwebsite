// Revolution HQ: Microsoft 365 (Outlook) connection for Revolution Materials.
//
// Reads Jim's mailbox through Microsoft Graph (app only, client credentials,
// read only) and records every email to or from a GoHighLevel customer in that
// customer's conversation in GHL, in the right direction (incoming / outgoing),
// with the original date. Nothing is ever sent: GHL's "add message" endpoint only
// records. Emails from people who are not customers yet are not copied; HQ lists
// them as "New senders" straight from Outlook.
//
// Env (Vercel, Production):
//   MS_RM_TENANT_ID, MS_RM_CLIENT_ID, MS_RM_CLIENT_SECRET  app registration in Jim's tenant
//   MS_RM_MAILBOXES      comma list of mailboxes to watch, default jpicot@revolutionmaterials.com.au
//   MS_RM_CLIENT_STATE   random secret Graph echoes on every notification
//   RM_INTERNAL_DOMAINS  comma list of the business's own domains (never recorded as customers)
//   RM_HQ_BASE_URL       public base URL for Graph notifications (falls back to the Vercel production URL)
//   GHL_RM_TOKEN, GHL_RM_LOCATION  as for the rest of HQ
//
// Microsoft side (see the admin guide): the app has NO Mail.Read grant in Entra;
// Exchange RBAC for Applications gives it "Application Mail.Read" scoped to the
// watched mailbox only.

const GRAPH = "https://graph.microsoft.com/v1.0";
const GHL = "https://services.leadconnectorhq.com";
const GHL_V = "2021-07-28";
const MAX_HTML = 120_000;

// eslint-disable-next-line
export type J = Record<string, any>;

export const m365Configured = () =>
  !!(process.env.MS_RM_TENANT_ID && process.env.MS_RM_CLIENT_ID && process.env.MS_RM_CLIENT_SECRET && process.env.MS_RM_CLIENT_STATE);

export const mailboxes = () =>
  (process.env.MS_RM_MAILBOXES || "jpicot@revolutionmaterials.com.au").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

const internalDomains = () =>
  (process.env.RM_INTERNAL_DOMAINS || "revolutionmaterials.com.au,revolutionmaterials.au").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export const isInternal = (addr: string) => {
  const a = addr.toLowerCase();
  if (mailboxes().includes(a)) return true;
  const d = a.split("@")[1] || "";
  return internalDomains().some((x) => d === x || d.endsWith("." + x));
};

export const isAutomated = (addr: string) =>
  /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|bounce|notifications?|alerts?|news(letter)?|marketing)[@+._-]/i.test(addr);

export function baseUrl(): string {
  const b = process.env.RM_HQ_BASE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "");
  return b.replace(/\/+$/, "");
}

// ---------- Microsoft Graph ----------

let TOKEN: { v: string; exp: number } | null = null;

export async function graphToken(): Promise<string> {
  if (TOKEN && TOKEN.exp > Date.now() + 60_000) return TOKEN.v;
  const t = process.env.MS_RM_TENANT_ID, id = process.env.MS_RM_CLIENT_ID, sec = process.env.MS_RM_CLIENT_SECRET;
  if (!t || !id || !sec) throw new Error("not-configured");
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(t)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: sec, scope: "https://graph.microsoft.com/.default" }),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as J;
  if (!res.ok || !j.access_token) throw new Error("signin:" + (j.error_description || j.error || res.status));
  TOKEN = { v: j.access_token, exp: Date.now() + Number(j.expires_in || 3000) * 1000 };
  return TOKEN.v;
}

export async function graph(method: string, path: string, body?: J, headers?: Record<string, string>): Promise<{ ok: boolean; status: number; data: J | null }> {
  try {
    const tok = await graphToken();
    const res = await fetch(path.startsWith("http") ? path : GRAPH + path, {
      method,
      headers: { Authorization: `Bearer ${tok}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}), ...(headers || {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = res.status === 204 ? {} : ((await res.json().catch(() => null)) as J | null);
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 503, data: { error: { message: String((e as Error).message || e) } } };
  }
}

// ---------- GoHighLevel ----------

export async function ghl(method: string, path: string, body?: J): Promise<{ ok: boolean; status: number; data: J | null }> {
  const token = process.env.GHL_RM_TOKEN;
  if (!token) return { ok: false, status: 503, data: null };
  try {
    const res = await fetch(GHL + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, Version: GHL_V, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    return { ok: res.ok, status: res.status, data: (await res.json().catch(() => null)) as J | null };
  } catch {
    return { ok: false, status: 502, data: null };
  }
}

const loc = () => process.env.GHL_RM_LOCATION || "";

/** GHL contact for an email address (case insensitive), or null. */
export async function contactByEmail(email: string): Promise<J | null> {
  const r = await ghl("GET", `/contacts/search/duplicate?locationId=${encodeURIComponent(loc())}&email=${encodeURIComponent(email)}`);
  const c = r.ok && r.data && r.data.contact;
  return c && c.locationId === loc() ? c : null;
}

// ---------- Recording one email ----------

const addr = (r: J | undefined) => String(r?.emailAddress?.address || "").trim().toLowerCase();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
const size = (b: number) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");

function cleanHtml(h: string) {
  return h
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .slice(0, MAX_HTML);
}

/** Is this email already in the contact's GHL conversation? Matches subject,
 *  direction and the original send time (to the second). */
async function alreadyRecorded(contactId: string, subject: string, dir: string, at: number): Promise<{ dup: boolean; conversationId?: string }> {
  const s = await ghl("GET", `/conversations/search?locationId=${encodeURIComponent(loc())}&contactId=${encodeURIComponent(contactId)}&limit=5`);
  const convs = ((s.ok && s.data && s.data.conversations) || []) as J[];
  for (const c of convs) {
    const m = await ghl("GET", `/conversations/${c.id}/messages?limit=100`);
    const list = ((m.data && m.data.messages && m.data.messages.messages) || []) as J[];
    for (const x of list) {
      if (!/EMAIL/i.test(String(x.messageType || ""))) continue;
      const subj = String(x.meta?.email?.subject ?? "");
      const when = Date.parse(String(x.dateAdded || "")) || 0;
      if (subj === subject && String(x.direction) === dir && Math.abs(when - at) < 1500) return { dup: true, conversationId: c.id };
    }
  }
  return { dup: false, conversationId: convs[0]?.id };
}

// Emails recorded by this server instance in the last hour (GHL's search can
// lag a few seconds behind a new conversation, so a quick repeat would slip past
// the check above).
const RECENT = new Map<string, number>();
const recentKey = (contactId: string, m: J, dir: string, at: number) => `${contactId}|${m.internetMessageId || m.subject}|${dir}|${at}`;
function seen(k: string) {
  const t = Date.now();
  RECENT.forEach((v, key) => { if (t - v > 3600_000) RECENT.delete(key); });
  if (RECENT.has(k)) return true;
  RECENT.set(k, t);
  return false;
}

export type RecordResult = { recorded: string[]; skipped: string; unknown: string[] };

/** Record one Outlook message (by Graph resource path or mailbox + id) on every
 *  matching GHL customer. Safe to call twice: duplicates are detected. */
export async function recordMessage(resource: string): Promise<RecordResult> {
  const out: RecordResult = { recorded: [], skipped: "", unknown: [] };
  const sel = "$select=subject,from,toRecipients,ccRecipients,receivedDateTime,sentDateTime,body,hasAttachments,internetMessageId,webLink,isDraft";
  const g = await graph("GET", `/${resource.replace(/^\/+/, "")}?${sel}`, undefined, { Prefer: 'outlook.body-content-type="html"' });
  if (!g.ok || !g.data) { out.skipped = "graph " + g.status; return out; }
  const m = g.data;
  if (m.isDraft) { out.skipped = "draft"; return out; }

  const from = addr(m.from);
  const to = ((m.toRecipients || []) as J[]).map(addr).filter(Boolean);
  const cc = ((m.ccRecipients || []) as J[]).map(addr).filter(Boolean);
  const outgoing = mailboxes().includes(from) || isInternal(from);
  const dir = outgoing ? "outbound" : "inbound";
  const people = Array.from(new Set(outgoing ? [...to, ...cc] : [from])).filter((a) => a && !isInternal(a));
  if (!people.length) { out.skipped = "internal only"; return out; }

  const at = Date.parse(String(outgoing ? m.sentDateTime || m.receivedDateTime : m.receivedDateTime || m.sentDateTime)) || Date.now();
  const subject = String(m.subject || "(no subject)").slice(0, 300);

  // attachments: listed with sizes and a link back to Outlook (no size limit this way)
  let foot = "";
  if (m.hasAttachments) {
    const a = await graph("GET", `/${resource.replace(/^\/+/, "")}/attachments?$select=name,size,isInline`);
    const files = ((a.data && a.data.value) || []) as J[];
    const real = files.filter((f) => !f.isInline);
    if (real.length) foot += `<p><b>Attachments in Outlook:</b> ${real.map((f) => `${esc(String(f.name || "file"))} (${size(Number(f.size) || 0)})`).join(", ")}</p>`;
  }
  if (m.webLink) foot += `<p><a href="${esc(String(m.webLink))}" target="_blank" rel="noopener">Open this email in Outlook</a></p>`;
  const bodyHtml = cleanHtml(String(m.body?.content || "")) + (foot ? `<hr>${foot}` : "");

  for (const p of people) {
    const c = await contactByEmail(p);
    if (!c) { out.unknown.push(p); continue; }
    const key = recentKey(c.id, m, dir, at);
    if (seen(key)) continue;
    const d = await alreadyRecorded(c.id, subject, dir, at);
    if (d.dup) continue;
    const r = await ghl("POST", "/conversations/messages/inbound", {
      type: "Email",
      ...(d.conversationId ? { conversationId: d.conversationId } : { contactId: c.id }),
      direction: dir,
      subject,
      html: bodyHtml,
      emailFrom: from || mailboxes()[0],
      emailTo: (outgoing ? p : to[0] || mailboxes()[0]) || mailboxes()[0],
      ...(cc.length ? { emailCc: cc } : {}),
      altId: String(m.internetMessageId || "").slice(0, 300) || undefined,
      date: new Date(at).toISOString(),
    });
    if (r.ok) out.recorded.push(p);
    else RECENT.delete(key);
  }
  return out;
}

// ---------- Subscriptions (Graph change notifications) ----------

const SUB_MINUTES = 10_000; // Graph's limit for mail is 10,080 minutes (just under 7 days)
const RENEW_BELOW_MS = 3 * 24 * 3600 * 1000;

const folderResources = () =>
  mailboxes().flatMap((mb) => [`users/${mb}/mailFolders('Inbox')/messages`, `users/${mb}/mailFolders('SentItems')/messages`]);

/** Create missing subscriptions and renew ones that expire within 3 days. */
export async function ensureSubscriptions(): Promise<{ ok: boolean; error?: string; subs: { resource: string; expires: string; id: string }[] }> {
  const notify = baseUrl() + "/api/rm-hq/m365/notify";
  if (!baseUrl()) return { ok: false, error: "No public URL set (RM_HQ_BASE_URL).", subs: [] };
  const list = await graph("GET", "/subscriptions");
  if (!list.ok) return { ok: false, error: graphError(list), subs: [] };
  const mine = ((list.data && list.data.value) || []) as J[];
  const expires = new Date(Date.now() + SUB_MINUTES * 60_000).toISOString();
  const subs: { resource: string; expires: string; id: string }[] = [];
  let error = "";
  for (const res of folderResources()) {
    const have = mine.find((s) => String(s.resource || "").toLowerCase() === res.toLowerCase() && s.notificationUrl === notify);
    if (have && Date.parse(have.expirationDateTime) - Date.now() > RENEW_BELOW_MS) {
      subs.push({ resource: res, expires: have.expirationDateTime, id: have.id });
      continue;
    }
    const r = have
      ? await graph("PATCH", `/subscriptions/${have.id}`, { expirationDateTime: expires })
      : await graph("POST", "/subscriptions", {
          changeType: "created",
          notificationUrl: notify,
          lifecycleNotificationUrl: notify,
          resource: res,
          expirationDateTime: expires,
          clientState: process.env.MS_RM_CLIENT_STATE,
        });
    if (r.ok && r.data) subs.push({ resource: res, expires: r.data.expirationDateTime || expires, id: r.data.id || have?.id });
    else error = graphError(r);
  }
  return { ok: !error, ...(error ? { error } : {}), subs };
}

export function graphError(r: { status: number; data: J | null }): string {
  const msg = String(r.data?.error?.message || "");
  if (msg.startsWith("not-configured")) return "Microsoft 365 is not connected yet.";
  if (msg.startsWith("signin:")) return "Microsoft refused the sign in. Check the tenant ID, client ID and secret (the secret may have expired).";
  if (r.status === 401 || r.status === 403) return "Microsoft refused access to the mailbox. If the admin guide was only just finished, wait up to 2 hours (Microsoft takes that long to apply the access), then try again. Otherwise check the Exchange role assignment in the admin guide.";
  if (r.status === 404) return "Microsoft could not find that mailbox or message.";
  return msg ? `Microsoft said: ${msg.slice(0, 200)}` : `Microsoft 365 error ${r.status}.`;
}

import { NextRequest, NextResponse } from "next/server";
import { skinluxHqRole } from "@/lib/skinlux-hq-gate";
import { ghlKeys } from "@/lib/skinlux-ghl";
import { readEvents, storeConfigured } from "@/lib/skinlux-store";
import { timelyDiary } from "@/lib/skinlux-timely-feed";
import { loadBookings } from "@/lib/skinlux-bookings";
import { loadPay, digits } from "@/lib/skinlux-demopay";
import { loadState } from "@/lib/skinlux-demobook";
import { loadClientPhotos } from "@/lib/skinlux-team";

/**
 * Skinlux HQ client profile (HQ password). Everything about one client in one place.
 *   GET ?q=jess        search every client in GoHighLevel by name, mobile or email (up to 25)
 *   GET ?id=<contact>  the full profile: details, every field, tags, a timeline that merges
 *                      Timely diary visits, staff app taps, shop orders, forms, messages,
 *                      notes, tasks, AI booking requests, and the booking and payment demos.
 * The manager login gets no dollar values.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const GHL = "https://services.leadconnectorhq.com";
// eslint-disable-next-line
type J = Record<string, any>;
const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
const clean = (s: unknown) => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const ms = (v: unknown) => (typeof v === "number" ? v : Date.parse(String(v || "")) || 0);

async function get(path: string, version = "2021-07-28"): Promise<J | null> {
  const k = ghlKeys("booragoon");
  if (!k) return null;
  const r = await fetch(GHL + path.replace("{loc}", k.loc), { headers: { Authorization: `Bearer ${k.token}`, Version: version, Accept: "application/json" }, cache: "no-store" }).catch(() => null);
  if (!r || !r.ok) return null;
  return (await r.json().catch(() => null)) as J | null;
}

type Item = { at: number; k: string; t: string; d?: string; v?: number; who?: string; file?: string };
const KIND_LABEL: Record<string, string> = {
  treatment_done: "Treatment done", product_sold: "Product bought", new_lead: "New enquiry", booking_made: "Booked", incomplete_booking: "Started a booking but didn't pay",
  intake: "Intake form", waitlist: "Joined the waitlist", offer_claim: "Claimed an offer", client_app: "Client app",
};

export async function GET(req: NextRequest) {
  const role = await skinluxHqRole(req);
  if (!role) return out(401, { ok: false, error: "Not signed in" });
  const k = ghlKeys("booragoon");
  if (!k) return out(503, { ok: false, error: "GoHighLevel isn't connected" });
  const u = req.nextUrl.searchParams, q = clean(u.get("q")).slice(0, 60), id = clean(u.get("id")).slice(0, 40);
  const mgr = role === "manager";

  if (q) {
    const d = await get(`/contacts/?locationId={loc}&query=${encodeURIComponent(q)}&limit=25`);
    const list = ((d && d.contacts) || []).filter((c: J) => !/^\(example\)|bvnsystem/i.test(String(c.contactName || c.firstName || ""))).map((c: J) => ({
      id: c.id, name: clean(c.contactName || [c.firstName, c.lastName].filter(Boolean).join(" ")) || clean(c.email) || clean(c.phone) || "Unnamed",
      phone: clean(c.phone), email: clean(c.email), tags: (c.tags || []).slice(0, 6), added: ms(c.dateAdded),
      clinic: (c.tags || []).includes("clinic-leederville") ? "leederville" : (c.tags || []).includes("clinic-booragoon") ? "booragoon" : "",
    }));
    return out(200, { ok: true, results: list });
  }
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return out(400, { ok: false, error: "Pick a client" });

  const [cd, cf, notes, tasks, appts, convs, opps] = await Promise.all([
    get(`/contacts/${id}`), get(`/locations/{loc}/customFields`), get(`/contacts/${id}/notes`), get(`/contacts/${id}/tasks`), get(`/contacts/${id}/appointments`),
    get(`/conversations/search?locationId={loc}&contactId=${id}&limit=10`, "2021-04-15"), get(`/opportunities/search?location_id={loc}&contact_id=${id}&limit=20`),
  ]);
  const c = cd && cd.contact;
  if (!c) return out(404, { ok: false, error: "That client isn't in GoHighLevel" });
  const fname: Record<string, string> = {};
  ((cf && cf.customFields) || []).forEach((f: J) => (fname[f.id] = String(f.name || "")));
  const fields = (c.customFields || []).map((f: J) => ({ n: fname[f.id] || "", v: clean(Array.isArray(f.value) ? f.value.join(", ") : f.value) }))
    .filter((f: { n: string; v: string }) => f.n && f.v && !/password|token|signature/i.test(f.n));
  const name = clean(c.contactName || [c.firstName, c.lastName].filter(Boolean).join(" ")) || "Unnamed";
  const first = clean(c.firstName).toLowerCase(), last = clean(c.lastName).toLowerCase(), ph = digits(clean(c.phone));
  const tags: string[] = (c.tags || []).map((t: string) => String(t).toLowerCase());
  const items: Item[] = [];

  // messages
  const conv = ((convs && convs.conversations) || []) as J[];
  const msgs = await Promise.all(conv.slice(0, 3).map((v) => get(`/conversations/${v.id}/messages?limit=40`, "2021-04-15")));
  msgs.forEach((m) => ((m && m.messages && m.messages.messages) || []).forEach((x: J) => {
    const text = clean(x.body) || clean(x.activity && x.activity.title);
    if (!text) return;
    const type = String(x.messageType || "").replace(/^TYPE_/, "").toLowerCase().replace(/_/g, " ");
    const inbound = x.direction === "inbound";
    items.push({ at: ms(x.dateAdded), k: "msg", t: (inbound ? "Message from client" : "Message to client") + (type ? ` (${type})` : ""), d: text.slice(0, 400), who: inbound ? "client" : x.userId ? "team" : "automatic" });
  }));
  ((notes && notes.notes) || []).forEach((n: J) => items.push({ at: ms(n.dateAdded), k: "note", t: "Note", d: clean(n.body).slice(0, 600) }));
  ((tasks && tasks.tasks) || []).forEach((t: J) => items.push({ at: ms(t.dateAdded || t.dueDate), k: "task", t: `Task: ${clean(t.title)}${t.completed ? " (done)" : ""}`, d: clean(t.body).slice(0, 300) }));
  ((appts && appts.events) || []).forEach((a: J) => items.push({ at: ms(a.startTime), k: "visit", t: `GoHighLevel appointment: ${clean(a.title) || "booking"}`, d: clean(a.appointmentStatus) }));
  ((opps && opps.opportunities) || []).forEach((o: J) => items.push({ at: ms(o.createdAt), k: "lead", t: `Lead card: ${clean(o.name)}`, d: clean(o.status), v: Number(o.monetaryValue) || undefined }));
  if (c.dateAdded) items.push({ at: ms(c.dateAdded), k: "start", t: "Added to GoHighLevel", d: clean(c.source) ? `Source: ${clean(c.source)}` : "" });

  // staff app, shop, forms, quiz, skin check (event log)
  if (storeConfigured()) {
    const ev = await readEvents().catch(() => []);
    ev.filter((e) => e.cid === id).forEach((e) => items.push({ at: e.at || 0, k: e.k === "treatment_done" ? "visit" : e.k === "product_sold" ? "buy" : "event",
      t: `${KIND_LABEL[e.k] || e.k}${e.i ? ": " + e.i : ""}`, d: [e.t ? `with ${e.t}` : "", e.s || ""].filter(Boolean).join(". "), v: e.v }));
    const br = await loadBookings().catch(() => []);
    br.filter((b) => b.contactId === id || (ph && digits(b.phone) === ph)).forEach((b) => items.push({ at: b.at, k: "book", t: `AI booking request (${b.src === "ai-call" ? "phone" : "chat"}): ${b.what}`, d: `${b.when}. Status: ${b.status}${b.slot ? ", " + b.slot : ""}` }));
    const pay = await loadPay().catch(() => null);
    if (pay && ph) pay.payments.filter((p) => digits(p.phone) === ph).forEach((p) => items.push({ at: p.at, k: p.kind === "refund" ? "refund" : "pay", t: `${p.kind === "refund" ? "Refund" : "Payment"} (demo): ${p.item}`, d: `${p.method}${p.fee ? `, $${p.fee} service charge kept` : ""}`, v: p.amount }));
    const photos = await loadClientPhotos(id).catch(() => []);
    photos.forEach((p) => items.push({ at: p.at, k: "photo", t: `Client photo${p.by ? " by " + p.by : ""}`, d: p.note, file: p.path }));
    const demo = await loadState().catch(() => null);
    if (demo && ph) demo.appts.filter((a) => digits(a.client.phone) === ph && a.src !== "sample").forEach((a) => {
      const svc = demo.services.find((s) => s.id === a.svc), st = demo.staff.find((s) => s.id === a.staff);
      items.push({ at: Date.parse(`${a.date}T${a.start}:00+08:00`), k: "book", t: `Booking system demo: ${svc ? svc.name : "booking"}`, d: `${st ? st.name : ""}, ${a.status}` });
    });
  }

  // Timely diary (matched by full name, since the feed carries names)
  let timely = { on: false, count: 0, next: "" };
  try {
    const td = await timelyDiary();
    if (td.on && first) {
      const mine = td.appts.filter((a) => { const n = a.n.toLowerCase(); return n.includes(first) && (!last || n.includes(last)); });
      mine.forEach((a) => items.push({ at: a.at, k: "visit", t: `Timely: ${a.tr}`, d: `${a.s}, ${a.c ? a.c.charAt(0).toUpperCase() + a.c.slice(1) : ""}${a.p ? ", not confirmed yet" : ""}`, v: a.v || undefined }));
      const nx = mine.filter((a) => a.at > Date.now()).sort((a, b) => a.at - b.at)[0];
      timely = { on: true, count: mine.filter((a) => a.at <= Date.now()).length, next: nx ? `${nx.tr}, ${new Date(nx.at).toLocaleString("en-AU", { timeZone: "Australia/Perth", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} with ${nx.s}` : "" };
    }
  } catch { /* Timely feed down: the rest still shows */ }

  items.sort((a, b) => b.at - a.at);
  const spent = items.filter((i) => (i.k === "visit" || i.k === "buy") && i.at <= Date.now() && i.v).reduce((a, i) => a + (i.v || 0), 0);
  const result = items.filter((i) => i.at).slice(0, 300).map((i) => (mgr ? { ...i, v: undefined } : i));
  return out(200, {
    ok: true, role,
    client: {
      id, name, first: clean(c.firstName), last: clean(c.lastName), phone: clean(c.phone), email: clean(c.email), dob: c.dateOfBirth ? String(c.dateOfBirth).slice(0, 10) : "",
      address: [c.address1, c.city, c.state, c.postalCode].map(clean).filter(Boolean).join(", "), source: clean(c.source), added: ms(c.dateAdded),
      clinic: tags.includes("clinic-leederville") ? "leederville" : tags.includes("clinic-booragoon") ? "booragoon" : "",
      dnd: !!c.dnd, tags, fields,
      flags: {
        injectables: tags.some((t) => /^(injectable|treated-(relaxers|fillers|biostim))$/.test(t)), intakeFlag: tags.includes("intake-flag"), newsletter: tags.includes("newsletter"),
        paused: tags.includes("automation-paused"), vip: tags.includes("vip"), timelyImport: tags.includes("timely-import"),
      },
    },
    stats: { visits: items.filter((i) => i.k === "visit" && i.at <= Date.now()).length, spent: mgr ? null : Math.round(spent), lastVisit: (items.find((i) => i.k === "visit" && i.at <= Date.now()) || { at: 0 }).at, timely },
    timeline: result,
    convoId: conv[0] ? conv[0].id : "",
  });
}

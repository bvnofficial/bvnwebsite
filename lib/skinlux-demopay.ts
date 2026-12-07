// Skinlux payments and referrals, a DEMO for the booking platform pitch
// (meeting with Jellie, 2 Dec 2026). Shows how Stripe payments would work
// without Timely: online deposits with the refund policy tick box, tap to pay
// on the reception tablet, cash, refunds only where the law requires one or the owner approves (no refund policy)
// for the team, a GST and takings report, and the referral program with points.
//
// Nothing here charges a card or texts anyone. Data lives in the private
// Supabase bucket (doc demopay). Sample rows say so.
import { readDoc, writeDoc } from "@/lib/skinlux-store";

const DOC = "demopay";
export const FEE_RATE = 0; // no refund policy (7 Dec 2026): no change of mind refunds, so nothing is kept
export const POINTS_PER_REFERRAL = 500; // 500 points = $50 off
export const POINT_VALUE = 0.1; // dollars per point

export type PClinic = "booragoon" | "leederville";
export type PKind = "deposit" | "treatment" | "product" | "voucher" | "refund";
export type PMethod = "Online card" | "Tap on tablet" | "Card at desk" | "Cash" | "Points";
export type Payment = {
  id: string; at: number; clinic: PClinic; client: string; phone: string; item: string; kind: PKind; method: PMethod;
  amount: number; // dollars, negative for refunds
  fee: number; // service charge kept on a refund
  policy: boolean; // client ticked the refund policy
  ref: string; refundOf?: string; refunded?: number; by: string; sample?: boolean; note?: string;
};
export type Referral = {
  code: string; name: string; phone: string; at: number; points: number; sample?: boolean;
  friends: { name: string; at: number; status: "invited" | "booked" | "visited" }[];
};
export type PState = { v: 1; payments: Payment[]; referrals: Referral[] };

export class PayErr extends Error {}
const rid = () => Math.random().toString(36).slice(2, 10);
const ref = () => "P" + Math.random().toString(36).slice(2, 7).toUpperCase();
const cut = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const r2 = (n: number) => Math.round(n * 100) / 100;
export const digits = (p: string) => String(p || "").replace(/\D/g, "").slice(-9);

function seed(): PState {
  const now = Date.now(), d = 864e5;
  const S: [number, PClinic, string, string, string, PKind, PMethod, number][] = [
    [0.1, "booragoon", "Sample: Amelia Hart", "0400 000 101", "HIFU double chin deposit", "deposit", "Online card", 50],
    [0.2, "booragoon", "Sample: Amelia Hart", "0400 000 101", "HIFU double chin (balance)", "treatment", "Tap on tablet", 124],
    [0.3, "leederville", "Sample: Grace Lim", "0400 000 102", "Carbon Laser face, LED and consult", "treatment", "Card at desk", 247],
    [0.4, "leederville", "Sample: Grace Lim", "0400 000 102", "Vitamin C + Peptides Serum", "product", "Tap on tablet", 175.5],
    [1.1, "booragoon", "Sample: Priya Nair", "0400 000 103", "Skin needling full face", "treatment", "Tap on tablet", 330],
    [1.3, "booragoon", "Sample: Hannah Cole", "0400 000 104", "Advanced skin consult deposit", "deposit", "Online card", 100],
    [2.2, "leederville", "Sample: Sofia Reyes", "0400 000 105", "IPL skin correction", "treatment", "Cash", 250],
    [3.4, "booragoon", "Sample: Mia Brooks", "0400 000 106", "Gift voucher", "voucher", "Online card", 200],
    [4.1, "leederville", "Sample: Chloe Tan", "0400 000 107", "Dermaplaning, peel and LED", "treatment", "Tap on tablet", 189],
    [5.0, "booragoon", "Sample: Ella Moore", "0400 000 108", "HIFU full face and neck deposit", "deposit", "Online card", 100],
  ];
  const payments: Payment[] = S.map(([ago, clinic, client, phone, item, kind, method, amount]) => ({
    id: rid(), at: now - ago * d, clinic, client, phone, item, kind, method, amount, fee: 0, policy: kind === "deposit" || method === "Online card", ref: ref(), by: "Sample", sample: true,
  }));
  // one sample refund: a consumer law refund, in full
  const r = payments[9];
  payments.push({ id: rid(), at: now - 4.5 * d, clinic: r.clinic, client: r.client, phone: r.phone, item: "Refund: " + r.item, kind: "refund", method: r.method,
    amount: -r.amount, fee: 0, policy: true, ref: ref(), refundOf: r.id, by: "Sample", sample: true, note: "Consumer law refund: product faulty" });
  r.refunded = r.amount;
  const referrals: Referral[] = [
    { code: "AMELIA50", name: "Sample: Amelia Hart", phone: "0400 000 101", at: now - 20 * d, points: 1000, sample: true,
      friends: [{ name: "Sample: Jess Kerr", at: now - 12 * d, status: "visited" }, { name: "Sample: Lily Shaw", at: now - 6 * d, status: "visited" }, { name: "Sample: Zoe Park", at: now - 1 * d, status: "booked" }] },
    { code: "GRACE50", name: "Sample: Grace Lim", phone: "0400 000 102", at: now - 9 * d, points: 500, sample: true,
      friends: [{ name: "Sample: Ruby Ng", at: now - 3 * d, status: "visited" }] },
  ];
  return { v: 1, payments, referrals };
}

export async function loadPay(): Promise<PState> {
  const d = await readDoc<PState>(DOC).catch(() => null);
  if (d && d.v === 1 && Array.isArray(d.payments)) return d;
  const s = seed();
  await writeDoc(DOC, s);
  return s;
}
let chain: Promise<unknown> = Promise.resolve();
export function mutatePay<T>(fn: (s: PState) => T): Promise<T> {
  const run = async () => {
    const s = await loadPay();
    const r = fn(s);
    s.payments = s.payments.slice(-2000);
    s.referrals = s.referrals.slice(-500);
    await writeDoc(DOC, s);
    return r;
  };
  const p = chain.then(run, run);
  chain = p.catch(() => null);
  return p;
}
export async function resetPay(): Promise<PState> { const s = seed(); await writeDoc(DOC, s); return s; }

export function take(input: { clinic: string; client: string; phone?: string; item: string; kind: string; method: string; amount: number; policy?: boolean; by?: string; ref?: string }): Promise<Payment> {
  const clinic = (input.clinic === "leederville" ? "leederville" : "booragoon") as PClinic;
  const kinds: PKind[] = ["deposit", "treatment", "product", "voucher"];
  const methods: PMethod[] = ["Online card", "Tap on tablet", "Card at desk", "Cash", "Points"];
  const kind = kinds.includes(input.kind as PKind) ? (input.kind as PKind) : "treatment";
  const method = methods.includes(input.method as PMethod) ? (input.method as PMethod) : "Card at desk";
  const amount = r2(Number(input.amount) || 0);
  if (amount <= 0 || amount > 20000) throw new PayErr("Type an amount");
  if (!cut(input.client, 60)) throw new PayErr("Type the client's name");
  if (method === "Online card" && !input.policy) throw new PayErr("The client must tick the refund policy before paying online");
  return mutatePay((s) => {
    const p: Payment = { id: rid(), at: Date.now(), clinic, client: cut(input.client, 60), phone: cut(input.phone, 30), item: cut(input.item, 80) || "Payment", kind, method, amount, fee: 0,
      policy: !!input.policy, ref: cut(input.ref, 12) || ref(), by: cut(input.by, 30) || "Desk" };
    s.payments.push(p);
    return p;
  });
}

/** Works out a refund. Skinlux has a no refund policy, so refunds are only for consumer law or owner goodwill, always in full. */
export function refundQuote(p: Payment, amount: number | null, legal: boolean) {
  const left = r2(p.amount - (p.refunded || 0));
  const base = Math.min(left, amount && amount > 0 ? r2(amount) : left);
  const fee = legal ? 0 : r2(base * FEE_RATE); // FEE_RATE is 0; refund() refuses anything that isn't legal or goodwill
  return { left, base, fee, back: r2(base - fee) };
}
export function refund(id: string, opts: { amount?: number; legal?: boolean; reason?: string; by?: string }): Promise<Payment> {
  return mutatePay((s) => {
    const p = s.payments.find((x) => x.id === id);
    if (!p || p.kind === "refund") throw new PayErr("That payment isn't there");
    if (!opts.legal) throw new PayErr("No refunds for change of mind or cancelling. Refund only for a faulty product or service, or a goodwill refund the owner approved.");
    const q = refundQuote(p, opts.amount ?? null, !!opts.legal);
    if (q.left <= 0) throw new PayErr("Already refunded in full");
    const r: Payment = { id: rid(), at: Date.now(), clinic: p.clinic, client: p.client, phone: p.phone, item: "Refund: " + p.item, kind: "refund", method: p.method,
      amount: -q.back, fee: q.fee, policy: p.policy, ref: ref(), refundOf: p.id, by: cut(opts.by, 30) || "HQ",
      note: cut(opts.reason, 160) };
    p.refunded = r2((p.refunded || 0) + q.base);
    s.payments.push(r);
    return r;
  });
}

export function joinReferral(name: string, phone: string): Promise<Referral> {
  const n = cut(name, 50), ph = digits(phone);
  if (!n || ph.length < 9) throw new PayErr("Type your name and mobile");
  return mutatePay((s) => {
    const had = s.referrals.find((r) => digits(r.phone) === ph);
    if (had) return had;
    const base = n.split(/\s+/)[0].toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8) || "SKIN";
    let code = base + "50", i = 2;
    while (s.referrals.some((r) => r.code === code)) code = base + "50" + i++;
    const r: Referral = { code, name: n, phone: cut(phone, 30), at: Date.now(), points: 0, friends: [] };
    s.referrals.push(r);
    return r;
  });
}
/** A friend books with a code: the friend is listed, the referrer earns points once the friend has visited. */
export function applyReferral(code: string, friend: string, status: "booked" | "visited"): Promise<Referral> {
  const c = cut(code, 16).toUpperCase();
  return mutatePay((s) => {
    const r = s.referrals.find((x) => x.code === c);
    if (!r) throw new PayErr("That referral code isn't valid");
    const f = r.friends.find((x) => x.name.toLowerCase() === cut(friend, 50).toLowerCase());
    if (f) { if (status === "visited" && f.status !== "visited") { f.status = "visited"; r.points += POINTS_PER_REFERRAL; } }
    else { r.friends.push({ name: cut(friend, 50), at: Date.now(), status }); if (status === "visited") r.points += POINTS_PER_REFERRAL; }
    return r;
  });
}

/** Takings report for a period: totals, GST inside the totals, by method, by kind, refunds and fees kept. */
export function report(s: PState, from: number, to: number, clinic = "") {
  const rows = s.payments.filter((p) => p.at >= from && p.at < to && (!clinic || p.clinic === clinic));
  const money = rows.filter((p) => p.kind !== "refund"), refunds = rows.filter((p) => p.kind === "refund");
  const gross = r2(money.reduce((a, p) => a + p.amount, 0)), back = r2(refunds.reduce((a, p) => a - p.amount, 0));
  const net = r2(gross - back);
  const by = (key: (p: Payment) => string) => {
    const m: Record<string, number> = {};
    money.forEach((p) => { m[key(p)] = r2((m[key(p)] || 0) + p.amount); });
    return m;
  };
  return { count: money.length, gross, refunds: back, feesKept: r2(refunds.reduce((a, p) => a + p.fee, 0)), net, gst: r2(net / 11),
    byMethod: by((p) => p.method), byKind: by((p) => p.kind), byClinic: by((p) => p.clinic) };
}

import { NextRequest, NextResponse } from "next/server";
import { skinluxHqReqOk } from "@/lib/skinlux-hq-gate";
import { storeConfigured } from "@/lib/skinlux-store";
import { FEE_RATE, POINTS_PER_REFERRAL, POINT_VALUE, PayErr, digits, joinReferral, loadPay, refund, refundQuote, report, resetPay, take, applyReferral } from "@/lib/skinlux-demopay";

/**
 * Skinlux payments and referrals DEMO (no card is charged, nobody is texted).
 * Public:
 *   POST { action: "pay", clinic, client, phone, item, kind, method, amount, policy, ref }   online deposit or tablet tap
 *   POST { action: "join", name, phone }               get a referral code
 *   GET  ?view=mine&phone=                             my code, friends and points (client app demo)
 * HQ password:
 *   GET  ?view=all&from=&to=&clinic=                   payments, referrals, takings report
 *   POST { action: "sale" | "refund" | "quote" | "referral" | "reset", ... }
 */
export const dynamic = "force-dynamic";
const out = (status: number, body: object) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
type B = Record<string, unknown>;
const str = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);

export async function GET(req: NextRequest) {
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  const u = req.nextUrl.searchParams, view = u.get("view") || "";
  try {
    const s = await loadPay();
    if (view === "mine") {
      const ph = digits(str(u.get("phone"), 30));
      const r = ph.length >= 9 ? s.referrals.find((x) => digits(x.phone) === ph) : null;
      return out(200, { ok: true, referral: r ? { code: r.code, points: r.points, value: r.points * POINT_VALUE, friends: r.friends.map((f) => ({ name: f.name.replace(/^Sample:\s*/, "").split(" ")[0], status: f.status })) } : null,
        rules: { pointsPerFriend: POINTS_PER_REFERRAL, pointValue: POINT_VALUE } });
    }
    if (view === "all") {
      if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
      const to = Number(u.get("to")) || Date.now() + 60_000, from = Number(u.get("from")) || to - 30 * 864e5, clinic = str(u.get("clinic"), 20);
      return out(200, { ok: true, payments: s.payments.slice().reverse(), referrals: s.referrals, report: report(s, from, to, clinic === "both" ? "" : clinic),
        rules: { feeRate: FEE_RATE, pointsPerFriend: POINTS_PER_REFERRAL, pointValue: POINT_VALUE } });
    }
  } catch (e) {
    return out(502, { ok: false, error: e instanceof Error ? e.message : "Couldn't load payments" });
  }
  return out(400, { ok: false, error: "Unknown view" });
}

export async function POST(req: NextRequest) {
  if (!storeConfigured()) return out(503, { ok: false, error: "Storage isn't set up" });
  const b = (await req.json().catch(() => null)) as B | null;
  if (!b) return out(400, { ok: false, error: "Bad request" });
  const action = str(b.action, 20);
  try {
    if (action === "pay") {
      const method = str(b.method, 20) === "Tap on tablet" ? "Tap on tablet" : "Online card";
      const p = await take({ clinic: str(b.clinic, 20), client: str(b.client, 60), phone: str(b.phone, 30), item: str(b.item, 80), kind: "deposit", method,
        amount: Math.min(2000, Number(b.amount) || 0), policy: b.policy === true, ref: str(b.ref, 12), by: method === "Tap on tablet" ? "Reception tablet" : "Client online" });
      return out(200, { ok: true, payment: { ref: p.ref, amount: p.amount, method: p.method } });
    }
    if (action === "join") {
      const r = await joinReferral(str(b.name, 50), str(b.phone, 30));
      return out(200, { ok: true, code: r.code, points: r.points });
    }
    if (!(await skinluxHqReqOk(req))) return out(401, { ok: false, error: "Not signed in" });
    if (action === "sale") {
      const p = await take({ clinic: str(b.clinic, 20), client: str(b.client, 60), phone: str(b.phone, 30), item: str(b.item, 80), kind: str(b.kind, 12), method: str(b.method, 20),
        amount: Number(b.amount) || 0, policy: b.policy === true, by: str(b.by, 30) || "HQ" });
      return out(200, { ok: true, payment: p });
    }
    if (action === "quote" || action === "refund") {
      const s = await loadPay(), p = s.payments.find((x) => x.id === str(b.id, 20));
      if (!p) return out(404, { ok: false, error: "That payment isn't there" });
      const amt = b.amount === undefined || b.amount === "" ? null : Number(b.amount);
      if (action === "quote") return out(200, { ok: true, quote: refundQuote(p, amt, b.legal === true) });
      const r = await refund(p.id, { amount: amt ?? undefined, legal: b.legal === true, reason: str(b.reason, 160), by: str(b.by, 30) || "HQ" });
      return out(200, { ok: true, refund: r });
    }
    if (action === "referral") {
      const r = await applyReferral(str(b.code, 16), str(b.friend, 50), str(b.status, 10) === "visited" ? "visited" : "booked");
      return out(200, { ok: true, referral: r });
    }
    if (action === "reset") { await resetPay(); return out(200, { ok: true }); }
  } catch (e) {
    if (e instanceof PayErr) return out(409, { ok: false, error: e.message });
    console.error("skinlux demo pay:", e instanceof Error ? e.message : e);
    return out(502, { ok: false, error: "Something went wrong. Please try again." });
  }
  return out(400, { ok: false, error: "Unknown action" });
}

// Temporary: fetches pages and media from Skinlux's own website (which blocks the
// Philippines) so their photos can be used on the new website drafts. Key protected,
// GET only, skinluxfaceandbody.com.au hosts only. Remove once the media is copied.
import { NextRequest } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const ALLOWED = ["skinluxfaceandbody.com.au", "www.skinluxfaceandbody.com.au"];

export async function GET(req: NextRequest) {
  const key = req.headers.get("x-key") || "";
  if (!process.env.SKINLUX_AI_KEY || key !== process.env.SKINLUX_AI_KEY) {
    return new Response("unauthorised", { status: 401 });
  }
  const raw = req.nextUrl.searchParams.get("url") || "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("bad url", { status: 400 });
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") return new Response("bad url", { status: 400 });
  if (!ALLOWED.includes(target.hostname)) return new Response("host not allowed", { status: 403 });
  const r = await fetch(target.toString(), {
    headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36" },
    redirect: "follow",
  });
  const body = await r.arrayBuffer();
  return new Response(body, {
    status: r.status,
    headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" },
  });
}

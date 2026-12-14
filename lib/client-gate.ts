// Password gate for every client page on the site (owner 2026-12-10: no client
// business names that anyone can open). Covers /clients/<folder>/..., the old
// /client/regal-homes response page, /regal/* and /vcta/*.
//
// Each client has its own password; job demos and past work share one; the
// owner's master password opens all of them. Only SHA-256 hashes live here,
// the passwords themselves are kept off the repo. Web Crypto only, so the same
// code runs in middleware (edge) and in the unlock route.
//
// Pages that already have their own gate (Apex Quote, Revolution HQ, Skinlux HQ
// and staff, Raetzer) or the site login (progardfilms, regal-homes, shym-saunas)
// keep it; this gate also accepts their sign-ins for the same client's files.

export const CG_COOKIE_PREFIX = "bvn_cg_";
const COOKIE_SALT = "cg1-7f3a9c2e5b81d604";

// group -> sha256(password) hex
const HASHES: Record<string, string> = {
  all: "fa5484d45d4bed40a98b9549850a4476c0dd8074d6708eca1997efe45791de5d",
  "apex-gates": "564c989634024e34af23eb9b3144c3da15685bc8d1e28971c701c696e82b2aed",
  skinlux: "1b00313acf2e34f3a2239c04c4a3ab7b35a7f36d82842ca3b5e7cbcda7f9dc12",
  "keighran-legal": "a2f09e01d1cc6e64b86f7910a0b386744753d1b1ddf1b7bc932ac242b3e5d512",
  "legend-lending": "d560cd6ac7758be64b28768b4f190372b5f22e1c2ca84c95737e3c648e14a39c",
  "revolution-materials": "cc801c2a0b9b1892ccc80ba8069316e6d6368515554a4c28f196a7c196a8aacf",
  tintgard: "1975a61b3f7bd3239c2cab565e6361b2ebdb57052496c0a96cb74c6fa4e7e8ca",
  hypersonic: "17e812e093bd4310877dbd50d223411153d741359df9664aafbafe3c16f5c0c2",
  "tce-entertainment": "da5d7aafb7300d0807a1c340fe4d9c63cd1d21b504a8b9a78778bc4adf747eeb",
  blocktreasure: "048a386749cc995831e89ad511ba42835279cd255d54c77afbafcbfbada5673e",
  "rogalski-lawyers": "4f67d25e57e4d133132f2699b9653de9c7f3c7499b41ed82f6ebed3796741ee3",
  "sell-in-style": "5e1e2b67da2bcc7e0d61ea3c9ab4f4f5626bb8c9b3f24fdadd1344b7f5d3bec8",
  "isafe-access": "a7d395e6dd6d7af1ce5a95b6f9cf1b8f4f296c2f436da6d077d8274aff852f3d",
  "gb-patios": "19c7a40fbab07fb53ba3d1242afebea359b944edd5082a433e84e746897f55d6",
  "strategic-brokers": "040a9eb32e634dafff3adf786427a546d24308273b7ba3ba19c7d8ce8696492a",
  "regal-homes": "a7145e2c14ae0a85cd6c16dd64930a88696ee3bd1e8303a4180f086d92feaf67",
  vcta: "08adc4cdbc8b80f37bba31521980d9bce7b05b66f034580d1fc5aecb9031cda3",
  "creazione-de-mano": "6034a5f20d70013ca87429df5b1f5067dee8700bc2ee29c73b1291159fc506b6",
  "mint-furniture": "86dd96eaa760bdb93cfb5b813c977a5cb3ed443e3aa1c94b7afeef148e1c7d17",
  demos: "8b38c0be8fa79c3e52e3a5fc40b029a4ea86aaa860a2409ea50e31e5738abcfe",
};

// folders that share another folder's password
const ALIAS: Record<string, string> = {
  "strategic-brokers-website": "strategic-brokers",
};

// already behind the site login (Supabase) in middleware: leave them to it
const LOGIN_GATED = ["progardfilms", "regal-homes", "shym-saunas"];

// file types a client's live website or a customer link loads without a page
// (code, styles, fonts, video). Pages, PDFs and data stay locked.
const OPEN_ASSET = /\.(js|mjs|css|map|ttf|otf|woff2?|mp4|webm|mp3|ico|webmanifest|glb|gltf)$/i;

/** Which password group guards this path, or null if this gate does not apply. */
export function clientGateGroup(path: string): string | null {
  if (OPEN_ASSET.test(path)) return null;
  if (path === "/client" || path.startsWith("/client/")) return "regal-homes";
  if (path === "/regal" || path.startsWith("/regal/")) return "regal-homes";
  if (path === "/vcta" || path.startsWith("/vcta/")) return "vcta";
  const m = /^\/clients\/([^/]+)/.exec(path);
  if (!m) return null; // /clients itself is the command center, behind its own login
  const folder = m[1].replace(/\.html?$/, "");
  if (folder.startsWith("raetzer") || LOGIN_GATED.includes(folder)) return null;
  // the owner's public proof page (no client names on it), linked in applications
  if (folder === "how-i-build") return null;
  const g = ALIAS[folder] || folder;
  return HASHES[g] ? g : "demos";
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function cgCookieValue(group: string): Promise<string> {
  return sha256Hex(`${COOKIE_SALT}|${group}|${HASHES[group] || ""}`);
}

/** The group a password opens: "all" for the master, the client's group, or null. */
export async function cgCheckPassword(group: string, password: string): Promise<string | null> {
  const h = await sha256Hex(String(password || "").trim());
  if (h === HASHES.all) return "all";
  if (HASHES[group] && h === HASHES[group]) return group;
  return null;
}

type Req = { cookies: { get(name: string): { value: string } | undefined } };

export async function cgReqOk(req: Req, group: string): Promise<boolean> {
  const all = req.cookies.get(CG_COOKIE_PREFIX + "all")?.value;
  if (all && all === (await cgCookieValue("all"))) return true;
  const own = req.cookies.get(CG_COOKIE_PREFIX + group)?.value;
  return !!own && own === (await cgCookieValue(group));
}

/** Skinlux client app private link (?k=): same check as lib/skinlux-me.ts readToken. */
export async function skinluxMeKeyOk(k: string | null): Promise<boolean> {
  const m = /^([A-Za-z0-9]{8,40})\.([bl])\.([A-Za-z0-9_-]{16})$/.exec(String(k || ""));
  const secret = process.env.SKINLUX_CLIENT_APP_KEY || process.env.SKINLUX_EVENTS_KEY || "";
  if (!m || !secret) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`skinlux-me-v1|${m[1]}|${m[2]}`)));
  let b = "";
  sig.forEach((x) => (b += String.fromCharCode(x)));
  const want = btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "").slice(0, 16);
  return want === m[3];
}

export function clientGateHtml(group: string, next: string, showError: boolean): string {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
  const err = showError ? '<p class="err">That password was not correct. Please try again.</p>' : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Private page</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#0b1220;
    font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#e8eef8}
  .card{width:100%;max-width:380px;background:#111a2e;border:1px solid #23314f;border-radius:16px;padding:30px 26px;text-align:center}
  .mark{width:44px;height:44px;border-radius:10px;background:#f97316;color:#0b1220;display:grid;place-items:center;font-weight:800;margin:0 auto 16px}
  h1{font-size:22px;margin:0 0 6px}
  p.sub{font-size:14px;color:#9fb0cc;margin:0 0 20px;line-height:1.5}
  .err{font-size:13px;color:#f28b82;margin:0 0 12px}
  input{width:100%;font:inherit;font-size:16px;padding:12px 14px;border-radius:10px;border:1px solid #2e3f63;background:#0a1222;color:#e8eef8;margin-bottom:12px}
  button{width:100%;font:inherit;font-size:15px;font-weight:700;cursor:pointer;padding:13px;border-radius:10px;border:none;background:#f97316;color:#0b1220}
</style></head>
<body><div class="card">
  <div class="mark">BVN</div>
  <h1>Private page</h1>
  <p class="sub">This page is private. Enter the password you were given.</p>
  ${err}
  <form method="POST" action="/api/client-unlock">
    <input type="hidden" name="g" value="${esc(group)}">
    <input type="hidden" name="next" value="${esc(next)}">
    <input name="password" type="password" aria-label="Password" placeholder="Password" autocomplete="current-password" autofocus required>
    <button type="submit">Open</button>
  </form>
</div></body></html>`;
}

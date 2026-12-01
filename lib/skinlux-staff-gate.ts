// Sign in for the Skinlux staff app (/clients/skinlux/staff).
// Like Timely: the page opens on a lock screen, each person taps their name and
// types their 4 digit PIN (set by Jellie in HQ Settings, Team). The cookie then
// carries who is signed in. The old clinic password still works as a fallback.
// Env (Vercel): SKINLUX_STAFF_PASSWORD (also the key that signs the cookies).
// Fails closed when unset. A signed in HQ user (Jellie) also gets in.
import { skinluxHqReqOk } from "@/lib/skinlux-hq-gate";

export const SKINLUX_STAFF_COOKIE = "skinlux_staff_access";
export const SKINLUX_STAFF_HOME = "/clients/skinlux/staff/index.html";

export function isSkinluxStaffGated(pathname: string): boolean {
  return pathname.startsWith("/clients/skinlux/staff");
}

async function hmac(label: string): Promise<string | null> {
  const pw = process.env.SKINLUX_STAFF_PASSWORD;
  if (!pw) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(label));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The shared clinic password's cookie (fallback sign in). */
export async function skinluxStaffToken(): Promise<string | null> {
  return hmac("skinlux-staff-v1");
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => { try { return decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return ""; } };

/** Cookie value for one team member after a correct PIN: m.<name>.<signature> */
export async function skinluxMemberCookie(name: string): Promise<string | null> {
  const sig = await hmac("skinlux-staff-member-v1:" + name);
  return sig ? `m.${b64(name)}.${sig}` : null;
}

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

type Req = { headers: Headers; cookies: { get(name: string): { value: string } | undefined } };

/** The team member signed in with their PIN, or "" (clinic password, HQ, or nobody). */
export async function skinluxStaffMember(req: Req): Promise<string> {
  const c = req.cookies.get(SKINLUX_STAFF_COOKIE)?.value || "";
  const m = /^m\.([A-Za-z0-9_-]+)\.([a-f0-9]{64})$/.exec(c);
  if (!m) return "";
  const name = unb64(m[1]);
  const want = name ? await hmac("skinlux-staff-member-v1:" + name) : null;
  return want && same(want, m[2]) ? name : "";
}

export async function skinluxStaffReqOk(req: Req): Promise<boolean> {
  const c = req.cookies.get(SKINLUX_STAFF_COOKIE)?.value;
  const t = await skinluxStaffToken();
  if (t && c && same(t, c)) return true;
  if (await skinluxStaffMember(req)) return true;
  return skinluxHqReqOk(req);
}

export function checkStaffPassword(password: string): boolean {
  const expected = process.env.SKINLUX_STAFF_PASSWORD;
  return !!expected && same(password, expected);
}

/** The lock screen: pick your name, type your PIN. */
export function skinluxStaffGateHtml(showError: boolean): string {
  const err = showError ? "That password was not right. Please try again." : "";
  return `<!doctype html><html lang="en-AU"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Skinlux Staff</title>
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:#2b2420;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff}
  .wrap{width:100%;max-width:380px;text-align:center}
  .logo{width:52px;height:52px;border-radius:14px;background:#fff;color:#2b2420;display:grid;place-items:center;font-weight:800;margin:0 auto 14px}
  h1{font-size:22px;margin:0 0 4px;font-weight:700}
  .sub{font-size:14px;color:#cdbfb2;margin:0 0 18px}
  .seg{display:inline-flex;background:rgba(255,255,255,.1);border-radius:11px;padding:3px;margin-bottom:16px}
  .seg button{font:inherit;font-size:13px;font-weight:600;border:0;background:none;color:#cdbfb2;padding:7px 14px;border-radius:8px;cursor:pointer}
  .seg button.on{background:#fff;color:#2b2420}
  .ppl{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 10px}
  .p{background:none;border:0;color:#fff;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:7px;padding:4px}
  .p i{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:22px;font-weight:700;background:#7d5a50;transition:transform .15s}
  .p:active i{transform:scale(.94)}
  .p span{font-size:13px}
  .p.off{opacity:.4}
  .dots{display:flex;gap:16px;justify-content:center;margin:20px 0 8px}
  .dots i{width:15px;height:15px;border-radius:50%;border:2px solid #fff;transition:background .15s}
  .dots i.f{background:#fff}
  .shake{animation:sh .4s}
  @keyframes sh{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
  .msg{min-height:20px;font-size:13.5px;color:#f0b4a8;margin-bottom:8px}
  .pad{display:grid;grid-template-columns:repeat(3,76px);gap:14px 22px;justify-content:center}
  .k{width:76px;height:76px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:28px;cursor:pointer;transition:background .1s}
  .k:active{background:rgba(255,255,255,.28)}
  .k.t{background:none;font-size:14px}
  .me{display:flex;flex-direction:column;align-items:center;gap:8px}
  .me i{width:70px;height:70px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:26px;font-weight:700}
  .lnk{background:none;border:0;color:#cdbfb2;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer;margin-top:18px}
  form input{width:100%;font:inherit;font-size:16px;padding:13px 14px;border-radius:12px;border:0;margin-bottom:10px}
  form button{width:100%;font:inherit;font-size:15px;font-weight:700;padding:14px;border-radius:12px;border:0;background:#fff;color:#2b2420;cursor:pointer}
  [hidden]{display:none!important}
</style></head><body>
<div class="wrap">
  <div class="logo">SL</div>
  <div id="pick">
    <h1>Who's working?</h1><p class="sub">Tap your name</p>
    <div class="seg" id="seg"><button data-c="booragoon">Booragoon</button><button data-c="leederville">Leederville</button></div>
    <div class="ppl" id="ppl"></div>
  </div>
  <div id="pin" hidden>
    <div class="me" id="me"></div>
    <div class="dots" id="dots"><i></i><i></i><i></i><i></i></div>
    <div class="msg" id="msg"></div>
    <div class="pad" id="pad"></div>
  </div>
  <div id="pw" hidden>
    <h1>Clinic password</h1><p class="sub">For a shared device without PINs</p>
    <p class="msg">${err}</p>
    <form method="POST" action="/api/skinlux-staff/unlock"><input name="password" type="password" placeholder="Staff password" autocomplete="current-password" required><button type="submit">Open</button></form>
  </div>
  <button class="lnk" id="alt">Use the clinic password instead</button>
</div>
<script>
(function(){
  var COL=["#7d5a50","#b98b6e","#6f8f8a","#5f7186","#c9a27e","#8b6f9c","#4f7d6b","#a0675a"];
  var team=[],clinic="booragoon",who=null,code="",busy=false;
  try{clinic=localStorage.getItem("sl-staff-clinic")||"booragoon"}catch(e){}
  function $(i){return document.getElementById(i)}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function col(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))>>>0;return COL[h%COL.length]}
  function ini(n){return n.replace(/^Nurse\\s+/i,"").charAt(0).toUpperCase()}
  if(${showError ? "true" : "false"}){$("pick").hidden=true;$("pw").hidden=false;$("alt").textContent="Sign in with my PIN"}
  $("alt").onclick=function(){var p=!$("pw").hidden;$("pw").hidden=p;$("pick").hidden=!p;$("pin").hidden=true;this.textContent=p?"Use the clinic password instead":"Sign in with my PIN"};
  function people(){
    [].forEach.call($("seg").children,function(b){b.className=b.dataset.c===clinic?"on":""});
    var list=team.filter(function(m){return !m.clinics.length||m.clinics.indexOf(clinic)>-1});
    $("ppl").innerHTML=list.map(function(m){return'<button class="p'+(m.pin?"":" off")+'" data-n="'+esc(m.name)+'"><i style="background:'+col(m.name)+'">'+esc(ini(m.name))+'</i><span>'+esc(m.name)+'</span></button>'}).join("")||'<p class="sub">No team set up yet.</p>';
    [].forEach.call($("ppl").children,function(b){b.onclick=function(){var m=team.filter(function(x){return x.name===b.dataset.n})[0];
      if(!m.pin){alert("No PIN set for "+m.name+" yet. Ask Jellie to set it in Skinlux HQ, Settings, Team.");return}
      who=m;code="";$("pick").hidden=true;$("pin").hidden=false;$("alt").hidden=true;$("msg").textContent="";
      $("me").innerHTML='<i style="background:'+col(m.name)+'">'+esc(ini(m.name))+'</i><b>'+esc(m.name)+'</b><span class="sub" style="margin:0">Enter your PIN</span>';dots()}});
  }
  [].forEach.call($("seg").children,function(b){b.onclick=function(){clinic=b.dataset.c;try{localStorage.setItem("sl-staff-clinic",clinic)}catch(e){}people()}});
  $("pad").innerHTML=["1","2","3","4","5","6","7","8","9","back","0","del"].map(function(k){return'<button class="k'+(k.length>1?" t":"")+'" data-k="'+k+'">'+(k==="back"?"Back":k==="del"?"Delete":k)+'</button>'}).join("");
  function dots(){[].forEach.call($("dots").children,function(d,i){d.className=i<code.length?"f":""})}
  function press(k){
    if(busy)return;
    if(k==="back"){$("pin").hidden=true;$("pick").hidden=false;$("alt").hidden=false;return}
    if(k==="del"){code=code.slice(0,-1);dots();return}
    if(code.length>=4)return;code+=k;dots();
    if(code.length===4){busy=true;
      fetch("/api/skinlux-staff/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({member:who.name,pin:code,clinic:clinic}),credentials:"include"})
        .then(function(r){return r.json()}).then(function(d){
          if(d.ok){try{localStorage.setItem("sl-staff",JSON.stringify({c:clinic,t:who.name}))}catch(e){}location.replace("${SKINLUX_STAFF_HOME}");return}
          busy=false;code="";dots();$("msg").textContent=d.error||"Wrong PIN";$("dots").classList.remove("shake");void $("dots").offsetWidth;$("dots").classList.add("shake");
        }).catch(function(){busy=false;code="";dots();$("msg").textContent="No connection. Try again."})}
  }
  [].forEach.call($("pad").children,function(b){b.onclick=function(){press(b.dataset.k)}});
  document.addEventListener("keydown",function(e){if($("pin").hidden)return;if(/^\\d$/.test(e.key))press(e.key);else if(e.key==="Backspace")press("del");else if(e.key==="Escape")press("back")});
  fetch("/api/skinlux-staff/unlock?team=1",{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){team=d.team||[];people()}).catch(function(){$("ppl").innerHTML='<p class="sub">No connection.</p>'});
})();
</script>
</body></html>`;
}

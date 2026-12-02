// Skinlux website drafts: one page builder, five looks. Page order follows a premium
// Perth clinic layout (offer bar, centred logo, big hero, device strip, about, founder,
// why, concerns, consultations, offers, categories, shop, technology, contact).
// Each draft sets its colours and fonts in CSS variables and picks a hero with SITE.hero.
(function () {
  var S = window.SL, H = window.SLh, O = window.SITE || {};
  var e = H.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var css = `
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
section[id]{scroll-margin-top:80px}
body{background:var(--bg);color:var(--ink);font:var(--bodyw,400) 15.5px/1.75 var(--sans);overflow-x:hidden;-webkit-font-smoothing:antialiased}
a{color:inherit}
.w{width:min(1240px,90vw);margin:0 auto}
.serif{font-family:var(--serif)}
.bar{background:var(--barbg);color:var(--barink);text-align:center;font:500 12.5px/1 var(--sans);letter-spacing:.06em;padding:11px 14px;position:relative;z-index:41}
.bar b{font-weight:600;color:var(--accent2,inherit)}
header.hd{position:sticky;top:0;z-index:40;background:var(--hdbg);backdrop-filter:blur(14px);border-bottom:1px solid var(--line);transition:box-shadow .3s}
header.hd.sh{box-shadow:0 10px 30px -18px rgba(0,0,0,.35)}
.hd .w{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:76px}
.burger{width:44px;height:44px;border:0;background:none;cursor:pointer;display:grid;place-items:center;color:var(--ink)}
.burger span{display:block;width:22px;height:1.5px;background:currentColor;box-shadow:0 -7px 0 currentColor,0 7px 0 currentColor}
.logo{text-align:center;text-decoration:none;line-height:1}
.logo b{display:block;font:var(--logow,400) 27px/1 var(--serif);letter-spacing:.3em;padding-left:.3em}
.logo small{display:block;font:500 9px/1 var(--sans);letter-spacing:.5em;margin-top:7px;opacity:.65;padding-left:.5em}
.hd .rt{display:flex;justify-content:flex-end;gap:10px;align-items:center}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:15px 28px;border-radius:var(--rad,2px);background:var(--btn);color:var(--btnink);border:1px solid var(--btn);text-decoration:none;font:600 11.5px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;cursor:pointer;transition:background .35s,color .35s,transform .35s,border-color .35s;white-space:nowrap}
.btn:hover{background:transparent;color:var(--btn)}
.btn.o{background:transparent;color:var(--ink);border-color:var(--ink)}
.btn.o:hover{background:var(--ink);color:var(--bg)}
.btn.lt{background:#fff;color:#1c1714;border-color:#fff}.btn.lt:hover{background:transparent;color:#fff}
.btn.lo{background:transparent;color:#fff;border-color:rgba(255,255,255,.8)}.btn.lo:hover{background:#fff;color:#1c1714}
@media(max-width:700px){.hd .rt .btn{padding:12px 14px;letter-spacing:.12em}.logo b{font-size:21px}}
/* drawer */
.dr{position:fixed;inset:0;z-index:60;pointer-events:none}
.dr .sc{position:absolute;inset:0;background:rgba(15,12,10,.45);opacity:0;transition:opacity .4s}
.dr .pn{position:absolute;left:0;top:0;bottom:0;width:min(420px,88vw);background:var(--bg);padding:30px 40px;transform:translateX(-100%);transition:transform .55s cubic-bezier(.2,.8,.2,1);overflow:auto}
.dr.on{pointer-events:auto}.dr.on .sc{opacity:1}.dr.on .pn{transform:none}
.dr .pn a{display:block;font:var(--h2w,400) 30px/1.5 var(--serif);text-decoration:none;opacity:0;transform:translateX(-20px);transition:.5s}
.dr.on .pn a{opacity:1;transform:none}
.dr .pn small{display:block;margin-top:34px;font-size:13px;color:var(--mute)}
.dr .x{background:none;border:0;font-size:30px;cursor:pointer;color:var(--ink);margin-bottom:26px}
/* hero */
.hero{position:relative;min-height:calc(100vh - 110px);display:grid;place-items:center;text-align:center;overflow:hidden;color:#fff;isolation:isolate}
.hero .art{position:absolute;inset:0;z-index:-1}
.hero .art:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.28))}
.hero .in{padding:80px 6vw;max-width:980px}
.hero h1{font:var(--h1w,400) clamp(42px,6.2vw,92px)/1.04 var(--serif);letter-spacing:-.01em}
.hero h1 em{font-style:italic}
.hero p{max-width:600px;margin:22px auto 34px;font-size:17px;opacity:.92}
.hero .ct{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.hero .wd{display:inline-block;opacity:0;transform:translateY(26px);filter:blur(10px);animation:wd 1.1s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes wd{to{opacity:1;transform:none;filter:none}}
.hero .fd{opacity:0;animation:fd 1s forwards}
@keyframes fd{to{opacity:1}}
.cue{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);font:600 10px/1 var(--sans);letter-spacing:.4em;opacity:.8}
.cue:after{content:"";display:block;width:1px;height:46px;margin:12px auto 0;background:#fff;animation:cue 2.2s infinite;transform-origin:top}
@keyframes cue{0%{transform:scaleY(0)}50%{transform:scaleY(1);transform-origin:top}51%{transform-origin:bottom}100%{transform:scaleY(0);transform-origin:bottom}}
/* strip */
.strip{background:var(--strip);color:var(--stripink);overflow:hidden;padding:26px 0;white-space:nowrap;border-bottom:1px solid var(--line)}
.strip div{display:inline-block;animation:mq 45s linear infinite}
.strip span{font:var(--stripw,500) 19px/1 var(--stripf,var(--serif));letter-spacing:.18em;text-transform:uppercase;margin:0 38px;opacity:.75}
.strip i{font-style:normal;opacity:.4}
@keyframes mq{to{transform:translateX(-50%)}}
/* sections */
.sec{padding:120px 0}
.alt{background:var(--alt)}
.kick{display:block;font:600 11px/1 var(--sans);letter-spacing:.3em;text-transform:uppercase;color:var(--accent);margin-bottom:22px}
h2{font:var(--h2w,400) clamp(34px,4.4vw,62px)/1.1 var(--serif);letter-spacing:-.01em}
h2 em{font-style:italic;color:var(--accent)}
.c{text-align:center}.c p.lede{max-width:680px;margin:22px auto 0}
p.lede{color:var(--mute);font-size:17px}
[data-reveal]{opacity:0;transform:translateY(36px);transition:opacity 1.1s ease,transform 1.1s cubic-bezier(.2,.8,.2,1)}
[data-reveal].in{opacity:1;transform:none}
.split{display:grid;grid-template-columns:1fr 1fr;gap:0;align-items:stretch;min-height:640px}
.split .tx{padding:90px 7vw;display:flex;flex-direction:column;justify-content:center;background:var(--alt)}
.split .tx p{color:var(--mute);margin:20px 0}
.split .tx .btn{align-self:flex-start;margin-top:14px}
.split .vis{position:relative;overflow:hidden;min-height:420px}
.split.rev .tx{order:2}
@media(max-width:860px){.split{grid-template-columns:1fr}.split.rev .tx{order:0}}
/* slideshow visual */
.slides{position:absolute;inset:0}
.slides>div{position:absolute;inset:0;opacity:0;transition:opacity 1.6s;display:flex;align-items:flex-end;padding:34px}
.slides>div.on{opacity:1}
.slides div.on .kb{animation:kb 9s ease-out forwards}
.slides .kb{position:absolute;inset:-6%}
@keyframes kb{from{transform:scale(1)}to{transform:scale(1.08)}}
.slides b{position:relative;color:#fff;font:var(--h2w,400) 26px/1.2 var(--serif);text-shadow:0 2px 20px rgba(0,0,0,.25)}
.dots{position:absolute;left:34px;bottom:20px;display:flex;gap:8px;z-index:2}
.dots button{width:26px;height:2px;border:0;background:rgba(255,255,255,.45);cursor:pointer}
.dots button.on{background:#fff}
/* art */
.art-a{background:var(--artA)}
.art-b{background:var(--artB)}
.art-c{background:var(--artC)}
.grain:before{content:"";position:absolute;inset:0;opacity:.18;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");z-index:1;pointer-events:none}
.profile{position:absolute;right:8%;bottom:0;height:88%;opacity:.55;z-index:1}
.profile path{fill:none;stroke:#fff;stroke-width:1.4;stroke-linecap:round}
/* founder */
.founder{display:grid;grid-template-columns:.9fr 1.1fr;gap:6vw;align-items:center}
.portrait{aspect-ratio:4/5;position:relative;overflow:hidden;border-radius:var(--prad,0)}
.portrait .mono{position:absolute;inset:0;display:grid;place-items:center;font:italic 400 180px/1 var(--serif);color:rgba(255,255,255,.75);z-index:2}
.founder ul{list-style:none;margin:26px 0;display:grid;gap:10px}
.founder li{padding-left:28px;position:relative;color:var(--mute)}
.founder li:before{content:"";position:absolute;left:0;top:13px;width:16px;height:1px;background:var(--accent)}
@media(max-width:860px){.founder{grid-template-columns:1fr}}
/* concerns */
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:46px auto 34px;max-width:960px}
.chips button{font:500 13px/1 var(--sans);letter-spacing:.04em;padding:13px 20px;border:1px solid var(--line2);background:var(--card);color:var(--ink);border-radius:var(--crad,999px);cursor:pointer;transition:.3s}
.chips button:hover{border-color:var(--ink)}
.chips button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.found{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;min-height:90px}
.found .t{background:var(--card);border:1px solid var(--line);padding:24px;text-align:left;animation:pop .5s cubic-bezier(.2,.8,.2,1) both;border-radius:var(--rad,2px)}
.found .t b{font:var(--h2w,400) 22px/1.15 var(--serif);display:block;margin-bottom:6px}
.found .t small{color:var(--mute);font-size:13.5px;display:block}
.found .t .m{font:600 10.5px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-top:14px;display:block}
.found .empty{grid-column:1/-1;text-align:center;color:var(--mute)}
@keyframes pop{from{opacity:0;transform:translateY(14px)}}
/* consult tiers */
.tiers{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:60px}
.tier{background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column;transition:transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .5s;border-radius:var(--rad,2px);overflow:hidden}
.tier:hover{transform:translateY(-8px);box-shadow:0 30px 60px -30px rgba(0,0,0,.35)}
.tier .ph{aspect-ratio:4/3;position:relative;overflow:hidden}
.tier .ph span{position:absolute;left:18px;top:16px;font:600 10px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:#fff;z-index:2}
.tier .bd{padding:26px 24px;display:flex;flex-direction:column;flex:1}
.tier h3{font:var(--h2w,400) 25px/1.15 var(--serif)}
.tier .who{font:600 10.5px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--accent);margin-bottom:12px}
.tier p{color:var(--mute);font-size:14px;margin:12px 0 18px;flex:1}
.tier .fee{font:var(--h2w,400) 22px/1 var(--serif);margin-bottom:18px}
.tier .fee small{display:block;font:400 12px/1.4 var(--sans);color:var(--mute);margin-top:6px}
@media(max-width:1000px){.tiers{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.tiers{grid-template-columns:1fr}}
.help{text-align:center;margin-top:54px;color:var(--mute)}
/* pillars */
.pillars{display:grid;grid-template-columns:repeat(3,1fr);gap:5vw;margin-top:10px}
.pillars div{text-align:center}
.pillars svg{width:46px;height:46px;margin:0 auto 22px;stroke:var(--accent);fill:none;stroke-width:1.2}
.pillars h3{font:var(--h2w,400) 25px/1.2 var(--serif);margin-bottom:12px}
.pillars p{color:var(--mute);font-size:14.5px}
@media(max-width:860px){.pillars{grid-template-columns:1fr}}
/* offers */
.offers{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.offer{position:relative;min-height:420px;display:flex;flex-direction:column;justify-content:flex-end;padding:44px;color:#fff;overflow:hidden;border-radius:var(--rad,2px)}
.offer .bgx{position:absolute;inset:0;transition:transform 1.4s cubic-bezier(.2,.8,.2,1)}
.offer:hover .bgx{transform:scale(1.06)}
.offer .bgx:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 30%,rgba(0,0,0,.45))}
.offer>*:not(.bgx){position:relative}
.offer .pr{font:var(--h1w,400) 74px/1 var(--serif);margin:10px 0}
.offer .pr small{font:600 11px/1 var(--sans);letter-spacing:.2em;margin-right:10px;vertical-align:middle}
.offer h3{font:var(--h2w,400) 28px/1.15 var(--serif)}
.offer p{opacity:.88;margin:8px 0 24px;max-width:420px}
.offer .btn{align-self:flex-start}
@media(max-width:860px){.offers{grid-template-columns:1fr}}
/* categories */
.cats{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:56px}
.cat{position:relative;aspect-ratio:3/4.4;overflow:hidden;color:#fff;cursor:pointer;border:0;text-align:left;font:inherit;border-radius:var(--rad,2px)}
.cat .bgx{position:absolute;inset:0;transition:transform 1.2s cubic-bezier(.2,.8,.2,1)}
.cat:hover .bgx{transform:scale(1.08)}
.cat .bgx:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(0,0,0,.5))}
.cat .lb{position:absolute;left:20px;right:20px;bottom:22px}
.cat b{display:block;font:var(--h2w,400) 25px/1.1 var(--serif)}
.cat small{font:600 10px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;opacity:.85;display:inline-block;margin-top:12px;border-bottom:1px solid rgba(255,255,255,.6);padding-bottom:4px}
@media(max-width:1000px){.cats{grid-template-columns:repeat(3,1fr)}}
@media(max-width:600px){.cats{grid-template-columns:1fr 1fr}}
/* modal */
.md{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:20px;background:rgba(15,12,10,.5);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .35s}
.md.on{opacity:1;pointer-events:auto}
.md .bx{background:var(--bg);width:min(760px,100%);max-height:86vh;overflow:auto;padding:46px;transform:translateY(24px) scale(.98);transition:transform .45s cubic-bezier(.2,.8,.2,1);border-radius:var(--rad,2px)}
.md.on .bx{transform:none}
.md .x{float:right;background:none;border:0;font-size:30px;cursor:pointer;color:var(--mute);line-height:1}
.md .row{display:grid;grid-template-columns:1fr auto;gap:6px 20px;padding:18px 0;border-bottom:1px solid var(--line)}
.md .row b{font:var(--h2w,400) 21px/1.2 var(--serif)}
.md .row span{color:var(--mute);font-size:13px;text-align:right}
.md .row p{grid-column:1/-1;color:var(--mute);font-size:14px}
/* shop */
.shop{display:grid;grid-template-columns:1.1fr .9fr;gap:6vw;align-items:center}
.jars{display:flex;gap:16px;align-items:flex-end;justify-content:center;height:360px}
.jar{width:84px;border-radius:12px 12px 6px 6px;position:relative;box-shadow:inset -10px 0 20px rgba(0,0,0,.08),0 30px 40px -24px rgba(0,0,0,.35);animation:float 6s ease-in-out infinite}
.jar:before{content:"";position:absolute;left:50%;top:-22px;transform:translateX(-50%);width:44%;height:24px;border-radius:5px 5px 0 0;background:var(--ink);opacity:.85}
.jar i{position:absolute;left:12px;right:12px;top:40%;font:600 8px/1.3 var(--sans);letter-spacing:.22em;text-align:center;font-style:normal;color:var(--ink);opacity:.7}
@keyframes float{50%{transform:translateY(-12px)}}
@media(max-width:860px){.shop{grid-template-columns:1fr}}
/* tech */
.tech{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);margin-top:56px}
.tech div{padding:34px 26px 30px 0;border-bottom:1px solid var(--line)}
.tech b{font:var(--h2w,400) 23px/1.15 var(--serif);display:block;margin-bottom:8px}
.tech small{color:var(--mute);font-size:13.5px}
.tech span{display:block;font:600 10px/1 var(--sans);letter-spacing:.2em;color:var(--accent);margin-bottom:16px}
@media(max-width:860px){.tech{grid-template-columns:1fr 1fr}}
/* contact */
.contact{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.cl{background:var(--card);border:1px solid var(--line);padding:46px;border-radius:var(--rad,2px)}
.cl h3{font:var(--h2w,400) 38px/1 var(--serif);display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.cl .st{font:600 10px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;padding:7px 10px;border:1px solid var(--line2);color:var(--mute);border-radius:999px}
.cl .st.on{color:#2f6b3a;border-color:#9fcca5;background:#eef7ef}
.cl p{color:var(--mute);margin:16px 0}
.cl table{width:100%;border-collapse:collapse;font-size:14px;margin:6px 0 26px}
.cl td{padding:8px 0;border-bottom:1px solid var(--line)}.cl td+td{text-align:right}
.cl .a{display:flex;gap:10px;flex-wrap:wrap}
@media(max-width:860px){.contact{grid-template-columns:1fr}}
.note{color:var(--mute);font-size:14px;text-align:center;margin-top:26px}
.big{overflow:hidden;white-space:nowrap;padding:60px 0;border-top:1px solid var(--line)}
.big div{display:inline-block;animation:mq 60s linear infinite}
.big span{font:italic var(--h1w,400) clamp(56px,8vw,120px)/1 var(--serif);margin:0 40px;color:var(--ink);opacity:.9}
.big span:nth-child(even){-webkit-text-stroke:1px var(--ink);color:transparent}
footer.ft{background:var(--ftbg);color:var(--ftink);padding:80px 0 100px}
.ft .w{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px}
.ft h4{font:600 11px/1 var(--sans);letter-spacing:.24em;text-transform:uppercase;margin-bottom:20px;opacity:.6}
.ft a{display:block;text-decoration:none;opacity:.85;margin-bottom:8px;font-size:14px}
.ft a:hover{opacity:1}
.ft .logo{text-align:left}
.ft p{opacity:.6;font-size:13px;margin-top:20px;max-width:300px}
@media(max-width:860px){.ft .w{grid-template-columns:1fr 1fr}}
/* sticky book on phones */
.sb{position:fixed;left:12px;right:12px;bottom:12px;z-index:45;display:none}
.sb .btn{width:100%;box-shadow:0 14px 30px -10px rgba(0,0,0,.5)}
@media(max-width:700px){.sb{display:block}.sb.hide{display:none}.sl-draft-badge{bottom:76px!important}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.hero .wd,.hero .fd,[data-reveal]{opacity:1;transform:none;filter:none}}
`;
  var st = document.createElement("style"); st.textContent = css; document.head.insertBefore(st, document.head.firstChild);

  var profile = '<svg class="profile" viewBox="0 0 300 400" aria-hidden="true"><path d="M180 20 C120 20 92 70 96 130 C98 150 88 160 78 178 C70 192 80 196 92 198 C90 212 94 222 100 226 C96 236 100 244 110 246 C108 262 116 276 140 278 C160 280 172 290 176 310 C180 336 176 370 168 400"/><path d="M200 400 C204 360 214 330 236 300"/></svg>';
  var sun = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9"/><path d="M24 3v8M24 37v8M3 24h8M37 24h8M9 9l6 6M33 33l6 6M39 9l-6 6M15 33l-6 6"/></svg>';
  var hand = '<svg viewBox="0 0 48 48"><path d="M8 30c6-2 10 2 16 2s10-4 16-6M8 30v10h32V26M16 22a8 8 0 0116 0"/></svg>';
  var plan = '<svg viewBox="0 0 48 48"><rect x="10" y="6" width="28" height="36" rx="2"/><path d="M16 16h16M16 24h16M16 32h10"/></svg>';

  function bookLink(cls, label) { return '<a class="btn ' + (cls || "") + '" href="' + S.links.book + '" target="_blank" rel="noopener">' + (label || "Book now") + '</a>'; }
  var words = (O.headline || "Skin that looks rested, <em>never</em> overdone.")
    .replace(/<em>(.*?)<\/em>/g, function (m, a) { return a.split(" ").map(function (w) { return "<em>" + w + "</em>"; }).join(" "); })
    .split(" ");
  var heroH = words.map(function (w, i) { return '<span class="wd" style="animation-delay:' + (0.15 + i * 0.09) + 's">' + w + '</span>'; }).join(" ");
  var devs = ["HIFU", "Carbon Laser", "IPL", "Diamond Polar RF", "Nano Fractional RF", "Plasma Fibroblast", "SHR Hair Removal", "EMS LUX", "Venus Legacy", "LED"];
  var strip = ""; for (var k = 0; k < 2; k++) devs.forEach(function (d) { strip += "<span>" + d + "</span><i>&#10022;</i>"; });
  var catArt = ["art-a", "art-b", "art-c", "art-b", "art-a"];
  var catLabels = { "Light & Energy": "Laser & Light", "Medical grade": "Clinical Skin", "Signature": "Facials", "Body": "Body", "Cosmetic injectables": "Cosmetic Medicine" };

  var html = ''
  + '<div class="bar">' + (O.bar || 'Double chin HIFU from <b>$174</b> and Carbon Laser with LED from <b>$247</b>. Limited spots each month.') + '</div>'
  + '<header class="hd" id="hd"><div class="w"><div><button class="burger" id="bg" aria-label="Open menu"><span></span></button></div>'
  + '<a class="logo" href="#top"><b>SKINLUX</b><small>FACE &amp; BODY</small></a>'
  + '<div class="rt">' + bookLink("", "Book now") + '</div></div></header>'
  + '<div class="dr" id="dr"><div class="sc" data-close></div><nav class="pn"><button class="x" data-close aria-label="Close menu">&times;</button>'
  + [["#about", "About"], ["#concerns", "Concerns"], ["#consult", "Consultations"], ["#offers", "Offers"], ["#treatments", "Treatments"], ["#tech", "Technology"], ["#shop", "Shop"], ["#contact", "Contact"]].map(function (a, i) { return '<a href="' + a[0] + '" data-close style="transition-delay:' + (0.08 + i * 0.04) + 's">' + a[1] + '</a>'; }).join("")
  + '<small>Booragoon 0478 817 414<br>Leederville 0423 549 335</small></nav></div>'
  + '<main id="top">'
  + '<section class="hero"><div class="art" id="heroArt"></div><div class="in"><span class="kick fd" style="color:#fff;animation-delay:.1s">' + (O.kicker || "Booragoon &middot; Leederville &middot; Perth") + '</span><h1>' + heroH + '</h1>'
  + '<p class="fd" style="animation-delay:.9s">' + (O.sub || "Advanced skin therapists and registered nurses using HIFU, laser, light and radio frequency, with a plan built around your skin and your diary.") + '</p>'
  + '<div class="ct fd" style="animation-delay:1.1s">' + bookLink("lt", "Book now") + '<a class="btn lo" href="' + S.links.skincheck + '">Free skin check</a></div></div><div class="cue">SCROLL</div></section>'
  + '<div class="strip"><div>' + strip + '</div></div>'
  + '<section class="split" id="about"><div class="tx" data-reveal><span class="kick">About Skinlux</span><h2>Two Perth clinics, one <em>small team</em> that knows your skin.</h2>'
  + '<p>Skinlux Face &amp; Body treats skin in Booragoon, next to Garden City, and on Vincent Street in Leederville. You see the same therapists each visit, so your plan builds on what worked last time.</p>'
  + '<p>We start with your skin, tell you plainly what will help and what won\'t, and pick one first step. Results come from a plan, not a package.</p>'
  + '<a class="btn o" href="#treatments">Explore treatments</a></div>'
  + '<div class="vis"><div class="slides" id="slides">'
  + ['Booragoon, next to Garden City', 'Leederville, on Vincent Street', 'HIFU, Carbon Laser and IPL rooms'].map(function (t, i) { return '<div class="' + (i ? "" : "on") + '"><div class="kb grain ' + ["art-a", "art-b", "art-c"][i] + '">' + profile + '</div><b>' + t + '</b></div>'; }).join("")
  + '</div><div class="dots" id="dots"><button class="on" aria-label="Slide 1"></button><button aria-label="Slide 2"></button><button aria-label="Slide 3"></button></div></div></section>'
  + '<section class="sec"><div class="w founder"><div class="portrait grain art-b" data-reveal><div class="mono">J</div></div><div data-reveal><span class="kick">Our founder</span><h2>Meet <em>Jellie</em></h2>'
  + '<p class="lede" style="margin-top:20px">Jellie founded Skinlux and still treats clients herself as an advanced skin therapist. She built the clinic around one idea: honest advice and a plan you can actually stick to.</p>'
  + '<ul><li>Founder and Director of Skinlux Face &amp; Body</li><li>Advanced skin therapist, HIFU, laser and needling</li><li>Works alongside registered nurses Leo and Maria</li></ul><a class="btn o" href="#team">Meet the team</a></div></div></section>'
  + '<section class="sec alt c"><div class="w" data-reveal><span class="kick">Our why</span><h2>Healthy skin is a <em>plan</em>, not a quick fix.</h2>'
  + '<p class="lede">Most people arrive with a list of things they\'ve tried. We look at your skin, your routine and your calendar, then recommend the one treatment most likely to move things forward. Aftercare lands on your phone, and we check in a couple of days later.</p></div></section>'
  + '<section class="sec c" id="concerns"><div class="w"><span class="kick" data-reveal>Explore by concern</span><h2 data-reveal>What would you like to <em>change?</em></h2>'
  + '<div class="chips" id="chips"></div><div class="found" id="found"><div class="empty">Choose one or more. We\'ll show where most clients start.</div></div>'
  + '<p class="note">Want a closer look? The <a href="' + S.links.skincheck + '">free skin check</a> reads a selfie in your browser and never uploads it.</p></div></section>'
  + (O.extra || "")
  + '<section class="sec alt" id="consult"><div class="w"><div class="c" data-reveal><span class="kick">Book a consultation</span><h2>Expert guidance. <em>Personal</em> care.</h2><p class="lede">Every plan starts with a conversation. Pick the consult that fits, and we\'ll match you with the right person.</p></div>'
  + '<div class="tiers" id="tiers"></div><p class="help">Not sure who to see? Call Booragoon on <a href="tel:+61478817414">0478 817 414</a> or Leederville on <a href="tel:+61423549335">0423 549 335</a> and we\'ll point you the right way.</p></div></section>'
  + '<section class="sec"><div class="w pillars">'
  + '<div data-reveal>' + plan + '<h3>Assessed first</h3><p>Every first visit starts with a proper look at your skin, your history and what you want to change.</p></div>'
  + '<div data-reveal>' + sun + '<h3>The right technology</h3><p>HIFU, lasers, light and radio frequency, matched to the concern instead of the other way round.</p></div>'
  + '<div data-reveal>' + hand + '<h3>Looked after</h3><p>Aftercare on your phone straight after, a check in a couple of days later, and a plan for the next visit.</p></div>'
  + '</div></section>'
  + '<section class="sec alt" id="offers"><div class="w"><div class="c" data-reveal><span class="kick">This month</span><h2>Discover our <em>offers</em></h2></div><div class="offers" id="offersBox"></div></div></section>'
  + '<section class="sec" id="treatments"><div class="w"><div class="c" data-reveal><span class="kick">Treatments</span><h2>Lift. Clear. <em>Glow.</em></h2></div><div class="cats" id="cats"></div></div></section>'
  + '<section class="sec alt" id="shop"><div class="w shop"><div data-reveal><span class="kick">Shop</span><h2>Keep the glow going <em>at home</em>.</h2><p class="lede" style="margin:20px 0 30px">Skincare Doctor cleansers, serums and creams, picked by your therapist to match your treatment. Order online or pick up in clinic.</p>' + '<a class="btn" href="' + S.links.shop + '" target="_blank" rel="noopener">Shop skincare</a> <a class="btn o" href="' + S.links.vouchers + '" target="_blank" rel="noopener">Gift vouchers</a></div>'
  + '<div class="jars" data-reveal><div class="jar" style="height:200px;background:var(--jar1)"><i>SERUM</i></div><div class="jar" style="height:260px;background:var(--jar2);animation-delay:-2s"><i>CLEANSER</i></div><div class="jar" style="height:170px;background:var(--jar3);animation-delay:-4s"><i>CREAM</i></div></div></div></section>'
  + '<section class="sec" id="tech"><div class="w"><div data-reveal><span class="kick">Advanced technology</span><h2>Devices chosen for <em>results</em>.</h2><p class="lede" style="max-width:640px;margin-top:18px">Each machine is matched to a concern and run on a set protocol, so your plan is consistent from one visit to the next.</p></div><div class="tech" id="techBox"></div></div></section>'
  + '<section class="sec alt" id="team"><div class="w c"><span class="kick" data-reveal>Our team</span><h2 data-reveal>The people <em>looking after you</em></h2><div class="tech" id="teamBox" style="text-align:left"></div></div></section>'
  + '<section class="sec" id="contact"><div class="w"><div class="c" data-reveal><span class="kick">Get in touch</span><h2>Come and <em>see us</em></h2></div><div class="contact" id="contactBox"></div><p class="note">' + e(S.closure) + '</p></div></section>'
  + '<div class="big"><div>' + "<span>Lifted.</span><span>Cleared.</span><span>Calm.</span><span>Glowing.</span>".repeat(4) + '</div></div>'
  + '</main>'
  + '<footer class="ft"><div class="w"><div><a class="logo" href="#top"><b>SKINLUX</b><small>FACE &amp; BODY</small></a><p>Skin clinic in Booragoon and Leederville, Perth WA.</p></div>'
  + '<div><h4>Visit</h4><a href="' + S.clinics[0].map + '" target="_blank" rel="noopener">Booragoon</a><a href="' + S.clinics[1].map + '" target="_blank" rel="noopener">Leederville</a></div>'
  + '<div><h4>Book</h4><a href="' + S.links.book + '" target="_blank" rel="noopener">Book online</a><a href="' + S.links.skincheck + '">Free skin check</a><a href="' + S.links.quiz + '">Treatment quiz</a></div>'
  + '<div><h4>Shop</h4><a href="' + S.links.shop + '" target="_blank" rel="noopener">Skincare</a><a href="' + S.links.vouchers + '" target="_blank" rel="noopener">Gift vouchers</a></div></div></footer>'
  + '<div class="sb" id="sb">' + bookLink("", "Book now") + '</div>'
  + '<div class="md" id="md"><div class="bx" role="dialog" aria-modal="true"><button class="x" data-mclose aria-label="Close">&times;</button><div id="mdBody"></div></div></div>';

  document.body.insertAdjacentHTML("afterbegin", html);

  // header shadow, menu, sticky book
  addEventListener("scroll", function () { $("#hd").classList.toggle("sh", scrollY > 10); $("#sb").classList.toggle("hide", scrollY < 400); }, { passive: true });
  $("#sb").classList.add("hide");
  $("#bg").onclick = function () { $("#dr").classList.add("on"); };
  $$("#dr [data-close]").forEach(function (a) { a.addEventListener("click", function () { $("#dr").classList.remove("on"); }); });

  // slideshow
  (function () {
    var i = 0, sl = $$("#slides>div"), dt = $$("#dots button"), tm;
    function go(n) { i = n; sl.forEach(function (s, k) { s.classList.toggle("on", k === i); }); dt.forEach(function (d, k) { d.classList.toggle("on", k === i); }); }
    function auto() { clearInterval(tm); if (!H.calm()) tm = setInterval(function () { go((i + 1) % sl.length); }, 5000); }
    dt.forEach(function (d, k) { d.onclick = function () { go(k); auto(); }; }); auto();
  })();

  // concerns
  var count = {}; S.treatments.forEach(function (t) { t.concerns.forEach(function (c) { count[c] = (count[c] || 0) + 1; }); });
  var list = Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b); }).slice(0, 20), on = {};
  $("#chips").innerHTML = list.map(function (c) { return '<button data-c="' + e(c) + '">' + e(c) + '</button>'; }).join("");
  $("#chips").addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return; on[b.dataset.c] = !on[b.dataset.c]; b.classList.toggle("on", on[b.dataset.c]);
    var p = Object.keys(on).filter(function (k) { return on[k]; });
    if (!p.length) { $("#found").innerHTML = '<div class="empty">Choose one or more. We\'ll show where most clients start.</div>'; return; }
    var r = S.treatments.map(function (t) { return { t: t, s: t.concerns.filter(function (c) { return p.indexOf(c) >= 0; }).length }; }).filter(function (x) { return x.s; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 4);
    $("#found").innerHTML = r.map(function (x, i) { return '<div class="t" style="animation-delay:' + i * 0.06 + 's"><b>' + e(x.t.name) + '</b><small>' + e(x.t.line) + '</small><span class="m">' + e(x.t.time) + ' &middot; Downtime: ' + e(x.t.downtime) + '</span></div>'; }).join("");
  });

  // consult tiers (no prices for injectables)
  var tiers = [
    { who: "Skin therapists", h: "Complimentary skin consult", p: "Fifteen minutes with a therapist to look at your skin and pick a first step.", fee: "Free", note: "No obligation to book a treatment.", art: "art-a", tag: "15 minutes" },
    { who: "Advanced skin therapists", h: "Advanced skin consult", p: "A full assessment with a treatment on the day, for clients ready to start a plan.", fee: "Consult with treatment", note: "A deposit holds the time.", art: "art-b", tag: "With treatment" },
    { who: "Registered nurses", h: "Nurse consult", p: "For cosmetic injectables and bio stimulators. Assessed by a registered nurse before any treatment.", fee: "Consult first", note: "Treatment options discussed in person.", art: "art-c", tag: "Nurse led" },
    { who: "From your phone", h: "Free online skin check", p: "Take a selfie, answer a few questions and see your suggested first step. Your photo stays on your phone.", fee: "Free", note: "Takes about two minutes.", art: "art-b", tag: "Online", link: S.links.skincheck }
  ];
  $("#tiers").innerHTML = tiers.map(function (t) {
    return '<div class="tier" data-reveal><div class="ph"><div class="kb grain ' + t.art + '" style="position:absolute;inset:0"></div><span>' + t.tag + '</span></div><div class="bd"><span class="who">' + t.who + '</span><h3>' + t.h + '</h3><p>' + t.p + '</p><div class="fee">' + t.fee + '<small>' + t.note + '</small></div>'
      + (t.link ? '<a class="btn o" href="' + t.link + '">Start the check</a>' : bookLink("o", "Book a consult")) + '</div></div>';
  }).join("");

  // offers
  $("#offersBox").innerHTML = S.offers.map(function (o, i) {
    return '<div class="offer" data-reveal><div class="bgx grain ' + (i ? "art-c" : "art-a") + '"></div><span class="kick" style="color:#fff">First step</span><h3>' + e(o.name) + '</h3><div class="pr"><small>FROM</small>' + e(o.from) + '</div><p>' + e(o.line) + '</p>' + bookLink("lt", "Claim a spot") + '</div>';
  }).join("");

  // categories + modal
  $("#cats").innerHTML = S.groups.map(function (g, i) {
    var n = S.treatments.filter(function (t) { return t.group === g; }).length;
    return '<button class="cat" data-g="' + e(g) + '" data-reveal><div class="bgx grain ' + catArt[i] + '"></div><div class="lb"><b>' + e(catLabels[g] || g) + '</b><small>View ' + n + ' treatment' + (n > 1 ? "s" : "") + '</small></div></button>';
  }).join("");
  function modal(g) {
    var ts = S.treatments.filter(function (t) { return t.group === g; });
    $("#mdBody").innerHTML = '<span class="kick">' + e(catLabels[g] || g) + '</span><h2 style="font-size:40px">' + e(g) + '</h2>' + ts.map(function (t) {
      return '<div class="row"><b>' + e(t.name) + '</b><span>' + e(t.time) + '<br>Downtime: ' + e(t.downtime) + '</span><p>' + e(t.line) + '</p></div>';
    }).join("") + '<div style="margin-top:28px;display:flex;gap:10px;flex-wrap:wrap">' + bookLink("", g === "Cosmetic injectables" ? "Book a nurse consult" : "Book now") + '<a class="btn o" href="' + S.links.skincheck + '">Free skin check</a></div>';
    $("#md").classList.add("on");
  }
  $("#cats").addEventListener("click", function (ev) { var b = ev.target.closest(".cat"); if (b) modal(b.dataset.g); });
  $("#md").addEventListener("click", function (ev) { if (ev.target.id === "md" || ev.target.closest("[data-mclose]")) $("#md").classList.remove("on"); });
  addEventListener("keydown", function (ev) { if (ev.key === "Escape") { $("#md").classList.remove("on"); $("#dr").classList.remove("on"); } });

  // tech
  var tech = [["HIFU", "Focused ultrasound for lift under the chin, along the jaw and at the brow."], ["Carbon Laser", "Clears congestion and refines the look of pores."], ["IPL", "Lifts sun spots, settles redness and removes hair with SHR."], ["Diamond Polar RF", "Gentle radio frequency warmth that firms over a course."], ["Nano Fractional RF", "Resurfaces acne scarring and tightens as it heals."], ["Plasma Fibroblast", "Tightens hooded lids and lip lines without surgery."], ["EMS LUX", "Muscle stimulation for tone in stubborn areas."], ["Venus Legacy", "Radio frequency and pulsed magnetic fields for cellulite and skin."]];
  $("#techBox").innerHTML = tech.map(function (t, i) { return '<div data-reveal><span>' + String(i + 1).padStart(2, "0") + '</span><b>' + t[0] + '</b><small>' + t[1] + '</small></div>'; }).join("");
  $("#teamBox").innerHTML = S.team.map(function (m, i) { return '<div data-reveal><span>' + String(i + 1).padStart(2, "0") + '</span><b>' + e(m.name) + '</b><small>' + e(m.role) + '</small></div>'; }).join("");

  // contact
  $("#contactBox").innerHTML = S.clinics.map(function (c) {
    var o = H.openNow(c);
    return '<div class="cl" data-reveal><h3>' + e(c.name) + ' <span class="st' + (o ? " on" : "") + '">' + (o ? "Open now" : "Closed now") + '</span></h3><p>' + e(c.address) + '<br>' + e(c.note) + '</p><table>' + c.hours.map(function (h) { return "<tr><td>" + h[0] + "</td><td>" + h[1] + "</td></tr>"; }).join("") + '</table><div class="a"><a class="btn" href="tel:' + c.tel + '">Call ' + e(c.phone) + '</a><a class="btn o" href="' + c.map + '" target="_blank" rel="noopener">Directions</a></div></div>';
  }).join("");

  // hero visual
  var art = $("#heroArt");
  if (typeof O.hero === "function") { try { O.hero(art); } catch (err) { art.className += " art grain art-a"; } }
  else art.className += " grain art-a";

  H.reveal();
  H.badge(O.n || 1, O.name || "Draft");
})();

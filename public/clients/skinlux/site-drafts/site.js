// Skinlux website: one page builder, five looks. Real Skinlux photos (from their own
// website), a hero film made from them, their Shopify products, their team and client
// reviews, and the live Skinlux chat widget. Each look sets colours and fonts in CSS
// variables and can add an effect layer over the hero film with SITE.hero.
(function () {
  var S = window.SL, H = window.SLh, O = window.SITE || {};
  var e = H.esc, M = "media/";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function img(name, alt, cls) { return '<img class="' + (cls || "") + '" src="' + M + name + '.jpg" alt="' + e(alt || "") + '" loading="lazy" decoding="async">'; }

  var css = `
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
section[id]{scroll-margin-top:80px}
body{background:var(--bg);color:var(--ink);font:var(--bodyw,400) 15.5px/1.75 var(--sans);overflow-x:hidden;-webkit-font-smoothing:antialiased}
a{color:inherit}
img{display:block;max-width:100%}
.w{width:min(1260px,90vw);margin:0 auto}
#prog{position:fixed;left:0;top:0;height:2px;width:100%;background:var(--accent);transform-origin:0 50%;transform:scaleX(0);z-index:100}
.bar{background:var(--barbg);color:var(--barink);text-align:center;font:500 12.5px/1 var(--sans);letter-spacing:.06em;position:relative;z-index:41;overflow:hidden;height:35px}
.bar div{position:absolute;left:12px;right:12px;top:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .7s}
.bar div.out{transform:translateY(-140%);opacity:0}.bar div.next{transform:translateY(140%);opacity:0}
.bar b{font-weight:600}
.bar a{text-decoration:underline;text-underline-offset:3px}
header.hd{position:sticky;top:0;z-index:40;background:var(--hdbg);backdrop-filter:blur(14px) saturate(1.3);border-bottom:1px solid var(--line);transition:box-shadow .3s}
header.hd.sh{box-shadow:0 10px 30px -18px rgba(0,0,0,.35)}
.hd .w{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:78px;transition:height .35s}
header.hd.sh .w{height:64px}
.hd nav{display:flex;gap:26px;font:500 11.5px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase}
.hd nav a{text-decoration:none;position:relative;padding:6px 0}
.hd nav a:after{content:"";position:absolute;left:0;bottom:0;height:1px;width:100%;background:currentColor;transform:scaleX(0);transform-origin:right;transition:transform .4s}
.hd nav a:hover:after{transform:scaleX(1);transform-origin:left}
.burger{width:44px;height:44px;border:0;background:none;cursor:pointer;display:none;place-items:center;color:var(--ink)}
.burger span{display:block;width:22px;height:1.5px;background:currentColor;box-shadow:0 -7px 0 currentColor,0 7px 0 currentColor}
@media(max-width:1020px){.hd nav{display:none}.burger{display:grid}}
.logo{text-align:center;text-decoration:none;line-height:1}
.logo b{display:block;font:var(--logow,400) 28px/1 var(--serif);letter-spacing:.3em;padding-left:.3em}
.logo small{display:block;font:500 9px/1 var(--sans);letter-spacing:.5em;margin-top:7px;opacity:.65;padding-left:.5em}
.hd .rt{display:flex;justify-content:flex-end;gap:16px;align-items:center}
.hd .rt .tel{font:500 12px/1 var(--sans);text-decoration:none;letter-spacing:.04em}
@media(max-width:1200px){.hd .rt .tel{display:none}}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:15px 28px;border-radius:var(--rad,2px);background:var(--btn);color:var(--btnink);border:1px solid var(--btn);text-decoration:none;font:600 11.5px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;cursor:pointer;transition:background .35s,color .35s,border-color .35s,transform .25s;white-space:nowrap}
.btn:hover{background:transparent;color:var(--btn)}
.btn .ar{transition:transform .35s}.btn:hover .ar{transform:translateX(4px)}
.btn.o{background:transparent;color:var(--ink);border-color:var(--ink)}
.btn.o:hover{background:var(--ink);color:var(--bg)}
.btn.lt{background:#fff;color:#1c1714;border-color:#fff}.btn.lt:hover{background:transparent;color:#fff}
.btn.lo{background:rgba(255,255,255,.06);color:#fff;border-color:rgba(255,255,255,.8);backdrop-filter:blur(6px)}.btn.lo:hover{background:#fff;color:#1c1714}
@media(max-width:700px){.hd .rt .btn{padding:12px 14px;letter-spacing:.12em}.logo b{font-size:21px}}
.dr{position:fixed;inset:0;z-index:60;pointer-events:none}
.dr .sc{position:absolute;inset:0;background:rgba(15,12,10,.45);opacity:0;transition:opacity .4s}
.dr .pn{position:absolute;left:0;top:0;bottom:0;width:min(420px,88vw);background:var(--bg);padding:30px 40px;transform:translateX(-100%);transition:transform .55s cubic-bezier(.2,.8,.2,1);overflow:auto}
.dr.on{pointer-events:auto}.dr.on .sc{opacity:1}.dr.on .pn{transform:none}
.dr .pn a{display:block;font:var(--h2w,400) 30px/1.5 var(--serif);text-decoration:none;opacity:0;transform:translateX(-20px);transition:.5s}
.dr.on .pn a{opacity:1;transform:none}
.dr .pn small{display:block;margin-top:34px;font-size:13px;color:var(--mute)}
.dr .x{background:none;border:0;font-size:30px;cursor:pointer;color:var(--ink);margin-bottom:26px}
.hero{position:relative;height:calc(100vh - 113px);min-height:600px;display:grid;place-items:center;text-align:center;overflow:hidden;color:#fff;isolation:isolate;background:#1c1714}
.hero video,.hero .poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-3;transition:opacity 1s}
.hero .fx{position:absolute;inset:0;z-index:-2;pointer-events:none}
.hero:after{content:"";position:absolute;inset:0;z-index:-1;background:var(--heroshade,linear-gradient(180deg,rgba(20,15,12,.4),rgba(20,15,12,.2) 40%,rgba(20,15,12,.62)))}
.hero .in{padding:80px 6vw;max-width:1020px;will-change:transform}
.hero h1{font:var(--h1w,400) clamp(44px,6.6vw,100px)/1.02 var(--serif);letter-spacing:-.01em;text-shadow:0 4px 40px rgba(0,0,0,.25)}
.hero h1 em{font-style:italic}
.hero p{max-width:620px;margin:22px auto 34px;font-size:17px;opacity:.95}
.hero .ct{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.hero .wd{display:inline-block;opacity:0;transform:translateY(40px) rotate(2deg);filter:blur(12px);animation:wd 1.2s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes wd{to{opacity:1;transform:none;filter:none}}
.hero .fd{opacity:0;animation:fd 1s forwards}
@keyframes fd{to{opacity:1}}
.hero .kick{color:#fff}
.cue{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);font:600 10px/1 var(--sans);letter-spacing:.4em;opacity:.85}
.cue:after{content:"";display:block;width:1px;height:46px;margin:12px auto 0;background:#fff;animation:cue 2.2s infinite;transform-origin:top}
@keyframes cue{0%{transform:scaleY(0)}50%{transform:scaleY(1)}100%{transform:scaleY(0);transform-origin:bottom}}
.htabs{position:absolute;bottom:28px;right:4vw;display:flex;gap:22px;z-index:3;font:600 10px/1 var(--sans);letter-spacing:.24em}
.htabs button{background:none;border:0;color:rgba(255,255,255,.6);cursor:pointer;font:inherit;letter-spacing:inherit;padding:8px 0;position:relative}
.htabs button.on{color:#fff}
.htabs button:after{content:"";position:absolute;left:0;bottom:0;height:1px;width:100%;background:#fff;transform:scaleX(var(--p,0));transform-origin:left}
@media(max-width:900px){.htabs{display:none}}
.strip{background:var(--strip);color:var(--stripink);overflow:hidden;padding:24px 0;white-space:nowrap;border-bottom:1px solid var(--line)}
.strip div{display:inline-block;animation:mq 45s linear infinite}
.strip:hover div{animation-play-state:paused}
.strip span{font:var(--stripw,500) 19px/1 var(--stripf,var(--serif));letter-spacing:.18em;text-transform:uppercase;margin:0 38px;opacity:.8}
.strip i{font-style:normal;opacity:.45}
@keyframes mq{to{transform:translateX(-50%)}}
.sec{padding:130px 0;position:relative}
.alt{background:var(--alt)}
.kick{display:block;font:600 11px/1 var(--sans);letter-spacing:.3em;text-transform:uppercase;color:var(--accent);margin-bottom:22px}
h2{font:var(--h2w,400) clamp(34px,4.6vw,66px)/1.08 var(--serif);letter-spacing:-.01em}
h2 em{font-style:italic;color:var(--accent)}
.c{text-align:center}.c p.lede{max-width:700px;margin:22px auto 0}
p.lede{color:var(--mute);font-size:17px}
[data-reveal]{opacity:0;transform:translateY(46px);transition:opacity 1.1s ease,transform 1.2s cubic-bezier(.2,.8,.2,1);transition-delay:var(--d,0s)}
[data-reveal].in{opacity:1;transform:none}
.wipe[data-reveal]{opacity:1;transform:none;clip-path:inset(0 0 100% 0);transition:clip-path 1.4s cubic-bezier(.7,0,.2,1);transition-delay:var(--d,0s)}
.wipe[data-reveal].in{clip-path:inset(0 0 0 0)}
.ph{position:relative;overflow:hidden;background:var(--alt)}
.ph img{width:100%;height:100%;object-fit:cover;transition:transform 1.6s cubic-bezier(.2,.8,.2,1)}
.zoom:hover img{transform:scale(1.06)}
[data-par] img{transform:scale(1.15)}
.split{display:grid;grid-template-columns:1fr 1fr;align-items:stretch;min-height:700px}
.split .tx{padding:100px 7vw;display:flex;flex-direction:column;justify-content:center;background:var(--alt)}
.split .tx p{color:var(--mute);margin:18px 0 0}
.split .tx .btn{align-self:flex-start;margin-top:34px}
.split .vis{position:relative;overflow:hidden;min-height:480px}
@media(max-width:900px){.split{grid-template-columns:1fr}.split .tx{padding:80px 6vw}}
.slides{position:absolute;inset:0}
.slides>div{position:absolute;inset:0;opacity:0;transition:opacity 1.6s;display:flex;align-items:flex-end;padding:34px}
.slides>div.on{opacity:1}
.slides>div img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.slides>div.on img{animation:kb 7s ease-out forwards}
.slides>div:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,.5))}
@keyframes kb{from{transform:scale(1.12)}to{transform:scale(1)}}
.slides b{position:relative;z-index:2;color:#fff;font:var(--h2w,400) 26px/1.2 var(--serif)}
.dots{position:absolute;right:34px;bottom:40px;display:flex;gap:8px;z-index:2}
.dots button{width:26px;height:2px;border:0;background:rgba(255,255,255,.45);cursor:pointer}
.dots button.on{background:#fff}
.stats{display:grid;grid-template-columns:repeat(4,1fr);margin-top:40px;border-top:1px solid var(--line)}
.stats div{padding:28px 16px 0 0}
.stats b{display:block;font:var(--h1w,400) clamp(36px,3.6vw,56px)/1 var(--serif);color:var(--ink)}
.stats small{color:var(--mute);font-size:13px;line-height:1.4;display:block;margin-top:8px}
@media(max-width:760px){.stats{grid-template-columns:1fr 1fr}}
.founder{display:grid;grid-template-columns:.85fr 1.15fr;gap:6vw;align-items:center}
.portrait{aspect-ratio:4/5;border-radius:var(--prad,0)}
.founder blockquote{font:italic var(--h2w,400) clamp(22px,2.2vw,30px)/1.4 var(--serif);margin:24px 0;padding-left:26px;border-left:1px solid var(--accent)}
.founder ul{list-style:none;margin:20px 0 30px;display:grid;gap:10px}
.founder li{padding-left:28px;position:relative;color:var(--mute)}
.founder li:before{content:"";position:absolute;left:0;top:13px;width:16px;height:1px;background:var(--accent)}
.sig{font:italic 400 44px/1 var(--serif);color:var(--accent);margin-bottom:24px}
@media(max-width:900px){.founder{grid-template-columns:1fr}}
.pillars{display:grid;grid-template-columns:repeat(4,1fr);gap:3vw}
.pillars div{text-align:center}
.pillars svg{width:46px;height:46px;margin:0 auto 22px;stroke:var(--accent);fill:none;stroke-width:1.2}
.pillars h3{font:var(--h2w,400) 24px/1.2 var(--serif);margin-bottom:12px}
.pillars p{color:var(--mute);font-size:14.5px}
@media(max-width:900px){.pillars{grid-template-columns:1fr 1fr;gap:40px 6vw}}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:46px auto 34px;max-width:980px}
.chips button{font:500 13px/1 var(--sans);letter-spacing:.04em;padding:13px 20px;border:1px solid var(--line2);background:var(--card);color:var(--ink);border-radius:var(--crad,999px);cursor:pointer;transition:.3s}
.chips button:hover{border-color:var(--ink);transform:translateY(-2px)}
.chips button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.found{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;min-height:90px}
.found .t{background:var(--card);border:1px solid var(--line);padding:24px;text-align:left;animation:pop .5s cubic-bezier(.2,.8,.2,1) both;border-radius:var(--rad,2px)}
.found .t b{font:var(--h2w,400) 22px/1.15 var(--serif);display:block;margin-bottom:6px}
.found .t small{color:var(--mute);font-size:13.5px;display:block}
.found .t .m{font:600 10.5px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-top:14px;display:block}
.found .empty{grid-column:1/-1;text-align:center;color:var(--mute)}
@keyframes pop{from{opacity:0;transform:translateY(14px)}}
.tiers{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:60px}
.tier{background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column;transition:transform .6s cubic-bezier(.2,.8,.2,1),box-shadow .6s,opacity 1.1s;border-radius:var(--rad,2px);overflow:hidden}
.tier.in:hover{transform:translateY(-10px);box-shadow:0 40px 70px -35px rgba(0,0,0,.4)}
.tier .ph{aspect-ratio:4/3}
.tier .ph span{position:absolute;left:16px;top:14px;font:600 10px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:#fff;z-index:2;background:rgba(0,0,0,.35);backdrop-filter:blur(6px);padding:7px 10px;border-radius:999px}
.tier .bd{padding:26px 24px;display:flex;flex-direction:column;flex:1}
.tier h3{font:var(--h2w,400) 25px/1.15 var(--serif)}
.tier .who{font:600 10.5px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--accent);margin-bottom:12px}
.tier p{color:var(--mute);font-size:14px;margin:12px 0 18px;flex:1}
.tier .fee{font:var(--h2w,400) 22px/1 var(--serif);margin-bottom:18px}
.tier .fee small{display:block;font:400 12px/1.4 var(--sans);color:var(--mute);margin-top:6px}
@media(max-width:1020px){.tiers{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.tiers{grid-template-columns:1fr}}
.help{text-align:center;margin-top:54px;color:var(--mute)}
.offers{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.offer{position:relative;min-height:560px;display:flex;flex-direction:column;justify-content:flex-end;padding:44px;color:#fff;overflow:hidden;border-radius:var(--rad,2px)}
.offer .ph{position:absolute;inset:0}
.offer .ph:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 25%,rgba(0,0,0,.72))}
.offer:hover .ph img{transform:scale(1.06)}
.offer>*:not(.ph){position:relative;z-index:2}
.offer .pr{font:var(--h1w,400) 80px/1 var(--serif);margin:10px 0}
.offer .pr small{font:600 11px/1 var(--sans);letter-spacing:.2em;margin-right:10px;vertical-align:middle}
.offer h3{font:var(--h2w,400) 30px/1.15 var(--serif)}
.offer p{opacity:.9;margin:8px 0 24px;max-width:440px}
.offer .btn{align-self:flex-start}
.offer .tag{position:absolute;top:26px;left:26px;font:600 10px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;background:var(--accent);color:#fff;padding:9px 13px;border-radius:999px}
@media(max-width:900px){.offers{grid-template-columns:1fr}.offer{min-height:480px;padding:30px}}
.cats{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:56px}
.cat{position:relative;aspect-ratio:3/4.5;overflow:hidden;color:#fff;cursor:pointer;border:0;text-align:left;font:inherit;border-radius:var(--rad,2px);background:#222}
.cat .ph{position:absolute;inset:0}
.cat .ph:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(0,0,0,.62))}
.cat:hover .ph img{transform:scale(1.08)}
.cat .lb{position:absolute;left:20px;right:20px;bottom:22px;z-index:2;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.cat:hover .lb{transform:translateY(-8px)}
.cat b{display:block;font:var(--h2w,400) 26px/1.1 var(--serif)}
.cat small{font:600 10px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;opacity:.9;display:inline-block;margin-top:12px;border-bottom:1px solid rgba(255,255,255,.6);padding-bottom:4px}
@media(max-width:1020px){.cats{grid-template-columns:repeat(3,1fr)}}
@media(max-width:600px){.cats{grid-template-columns:1fr 1fr}}
.slmd{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:20px;background:rgba(15,12,10,.55);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .35s}
.slmd.on{opacity:1;pointer-events:auto}
.slmd .bx{background:var(--bg);width:min(820px,100%);max-height:88vh;overflow:auto;transform:translateY(24px) scale(.98);transition:transform .45s cubic-bezier(.2,.8,.2,1);border-radius:var(--rad,2px);position:relative}
.slmd.on .bx{transform:none}
.slmd .hd2{height:220px;position:relative;overflow:hidden}
.slmd .hd2 img{width:100%;height:100%;object-fit:cover}
.slmd .in2{padding:34px 46px 46px}
@media(max-width:600px){.slmd .in2{padding:26px 22px 30px}}
.slmd .x{position:absolute;right:16px;top:14px;z-index:3;background:rgba(0,0,0,.4);color:#fff;border:0;width:40px;height:40px;border-radius:50%;font-size:24px;cursor:pointer;line-height:1}
.slmd .row{display:grid;grid-template-columns:1fr auto;gap:6px 20px;padding:18px 0;border-bottom:1px solid var(--line)}
.slmd .row b{font:var(--h2w,400) 21px/1.2 var(--serif)}
.slmd .row span{color:var(--mute);font-size:13px;text-align:right}
.slmd .row p{grid-column:1/-1;color:var(--mute);font-size:14px}
.revs{overflow:hidden;margin-top:56px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.revs .trk{display:flex;gap:20px;width:max-content;animation:mq 80s linear infinite}
.revs:hover .trk{animation-play-state:paused}
.rv{width:380px;background:var(--card);border:1px solid var(--line);padding:34px;border-radius:var(--rad,2px);flex:none;text-align:left;white-space:normal}
.rv .st{color:var(--accent);letter-spacing:.2em;font-size:14px}
.rv p{font:italic var(--h2w,400) 19px/1.5 var(--serif);margin:16px 0 20px}
.rv b{font:600 11px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--mute)}
@media(max-width:600px){.rv{width:300px;padding:26px}}
.shophd{display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap}
.shopnav{display:flex;gap:8px}
.shopnav button{width:48px;height:48px;border-radius:50%;border:1px solid var(--line2);background:none;color:var(--ink);font-size:18px;cursor:pointer;transition:.3s}
.shopnav button:hover{background:var(--ink);color:var(--bg)}
.prods{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:46px 0 20px;scrollbar-width:none;scroll-behavior:smooth}
.prods::-webkit-scrollbar{display:none}
.prod{flex:0 0 260px;scroll-snap-align:start;text-decoration:none;color:inherit}
.prod .ph{aspect-ratio:1;background:#fff;border:1px solid var(--line);border-radius:var(--rad,2px)}
.prod .ph img{object-fit:contain;padding:18px}
.prod:hover .ph img{transform:scale(1.07) rotate(-2deg)}
.prod .ph .add{position:absolute;left:12px;right:12px;bottom:12px;background:var(--ink);color:var(--bg);text-align:center;font:600 10.5px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;padding:13px;transform:translateY(130%);transition:transform .45s cubic-bezier(.2,.8,.2,1);border-radius:var(--rad,2px)}
.prod:hover .ph .add{transform:none}
.prod small{display:block;font:600 10px/1 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--accent);margin-top:16px}
.prod b{display:block;font:var(--h2w,400) 19px/1.25 var(--serif);margin:8px 0 6px}
.prod span{color:var(--mute);font-size:14px}
@media(max-width:600px){.prod{flex-basis:200px}}
.tech{display:grid;grid-template-columns:1.1fr .9fr;gap:6vw;align-items:center}
.tech ol{list-style:none;counter-reset:t;border-top:1px solid var(--line)}
.tech li{counter-increment:t;display:grid;grid-template-columns:40px 1fr;gap:4px 16px;padding:18px 0;border-bottom:1px solid var(--line);cursor:pointer;transition:padding .4s}
.tech li:before{content:"0" counter(t);font:600 11px/2 var(--sans);color:var(--accent);grid-row:span 2}
.tech li b{font:var(--h2w,400) 23px/1.2 var(--serif)}
.tech li small{color:var(--mute);font-size:14px;max-height:0;overflow:hidden;transition:max-height .5s}
.tech li.on small{max-height:80px}
.tech li.on{padding-left:10px}
.techimg{aspect-ratio:4/5;border-radius:var(--prad,0)}
.techimg img{position:absolute;inset:0;opacity:0;transition:opacity .8s,transform 1.6s}
.techimg img.on{opacity:1}
@media(max-width:900px){.tech{grid-template-columns:1fr}.techimg{aspect-ratio:4/3}}
.team{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:56px}
.mem{position:relative;aspect-ratio:4/5;overflow:hidden;border-radius:var(--rad,2px);color:#fff;background:#222}
.mem .ph{position:absolute;inset:0}
.mem .ph img{object-position:50% 20%}
.mem .ph:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.7));transition:background .5s}
.mem:hover .ph:after{background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.82))}
.mem:hover .ph img{transform:scale(1.05)}
.mem .lb{position:absolute;left:22px;right:22px;bottom:22px;z-index:2}
.mem b{font:var(--h2w,400) 28px/1 var(--serif);display:block;margin-bottom:6px}
.mem small{font:600 10px/1.4 var(--sans);letter-spacing:.18em;text-transform:uppercase;opacity:.9}
.mem p{font-size:13.5px;line-height:1.55;max-height:0;opacity:0;overflow:hidden;transition:max-height .6s,opacity .6s,margin .6s}
.mem:hover p{max-height:140px;opacity:1;margin-top:12px}
@media(max-width:900px){.team{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.team{grid-template-columns:1fr}.mem p{max-height:none;opacity:1;margin-top:10px}}
.contact{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:56px}
.cl{background:var(--card);border:1px solid var(--line);border-radius:var(--rad,2px);overflow:hidden}
.cl .ph{height:240px}
.cl .bd{padding:40px}
@media(max-width:600px){.cl .bd{padding:28px 22px}}
.cl h3{font:var(--h2w,400) 38px/1 var(--serif);display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.cl .st{font:600 10px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;padding:7px 10px;border:1px solid var(--line2);color:var(--mute);border-radius:999px;display:inline-flex;gap:7px;align-items:center}
.cl .st i{width:7px;height:7px;border-radius:50%;background:#aaa}
.cl .st.on{color:#2f6b3a;border-color:#9fcca5;background:#eef7ef}.cl .st.on i{background:#3fa45a;animation:pl 1.8s infinite}
@keyframes pl{50%{opacity:.3}}
.cl p{color:var(--mute);margin:16px 0}
.cl table{width:100%;border-collapse:collapse;font-size:14px;margin:6px 0 26px}
.cl td{padding:8px 0;border-bottom:1px solid var(--line)}.cl td+td{text-align:right}
.cl tr.today td{color:var(--ink);font-weight:600}
.cl .a{display:flex;gap:10px;flex-wrap:wrap}
@media(max-width:900px){.contact{grid-template-columns:1fr}}
.note{color:var(--mute);font-size:14px;text-align:center;margin-top:26px}
.sign{position:relative;color:#fff;text-align:center;padding:150px 0;overflow:hidden}
.sign .ph{position:absolute;inset:0;background:#2a2320}
.sign .ph:after{content:"";position:absolute;inset:0;background:rgba(20,15,12,.55)}
.sign .w{position:relative;z-index:2}
.sign h2{color:#fff}
.sign form{display:flex;gap:10px;justify-content:center;margin-top:34px;flex-wrap:wrap}
.sign input{padding:15px 18px;min-width:240px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.1);color:#fff;font:400 14px var(--sans);border-radius:var(--rad,2px);backdrop-filter:blur(6px)}
.sign input::placeholder{color:rgba(255,255,255,.75)}
.sign label{display:block;margin-top:16px;font-size:12.5px;opacity:.85}
.sign .ok{margin-top:18px;font-size:14px;min-height:20px}
.big{overflow:hidden;white-space:nowrap;padding:60px 0;border-top:1px solid var(--line)}
.big div{display:inline-block;animation:mq 60s linear infinite}
.big span{font:italic var(--h1w,400) clamp(56px,8vw,120px)/1 var(--serif);margin:0 40px;color:var(--ink);opacity:.9}
.big span:nth-child(even){-webkit-text-stroke:1px var(--ink);color:transparent}
footer.ft{background:var(--ftbg);color:var(--ftink);padding:90px 0 40px}
.ft .w{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px}
.ft h4{font:600 11px/1 var(--sans);letter-spacing:.24em;text-transform:uppercase;margin-bottom:20px;opacity:.6}
.ft a{display:block;text-decoration:none;opacity:.85;margin-bottom:8px;font-size:14px}
.ft a:hover{opacity:1}
.ft .logo{text-align:left}
.ft p{opacity:.6;font-size:13px;margin-top:20px;max-width:300px}
.ft .base{grid-column:1/-1;border-top:1px solid rgba(255,255,255,.12);padding-top:26px;margin-top:30px;display:flex;justify-content:space-between;font-size:12px;opacity:.55;flex-wrap:wrap;gap:10px}
@media(max-width:900px){.ft .w{grid-template-columns:1fr 1fr}}
.ft .w>*{min-width:0}.ft a{overflow-wrap:anywhere}
@media(max-width:560px){.ft .w{grid-template-columns:1fr}}
.sb{position:fixed;left:12px;right:90px;bottom:16px;z-index:45;display:none}
.sb .btn{width:100%;box-shadow:0 14px 30px -10px rgba(0,0,0,.5)}
@media(max-width:700px){.sb{display:block}.sb.hide{display:none}}
.tier,.offer,.cat,.mem,.prod .ph,.cl,.rv,.portrait{will-change:transform}
.tlt{transition:transform .12s ease-out!important}
.glr{position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0;transition:opacity .4s;background:radial-gradient(circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.38),transparent 55%);mix-blend-mode:soft-light;border-radius:inherit;font-style:normal}
.tlt>.glr{opacity:1}
.rv,.cl{position:relative}
.hero.nofilm{background:var(--herobg,var(--alt));color:var(--heroink,#fff)}
.hero.nofilm:after{display:none}
.hero .fx canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
.hero.split{place-items:center start;text-align:left}
.hero.split .in{margin-left:6vw;max-width:640px;padding-left:0;padding-right:0}
.hero.split p{margin-left:0}
.hero.split .ct{justify-content:flex-start}
.hero.top{place-items:start center}
.hero.top .in{padding-top:6vh}
.hero.top h1{font-size:clamp(40px,5.2vw,82px)}
.hero.top p{margin:16px auto 26px}
.hero.light{color:var(--ink)}
.hero.light h1{text-shadow:none}
.hero.light .kick{color:var(--accent)}
.hero.light .btn.lt{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.hero.light .btn.lt:hover{background:transparent;color:var(--ink)}
.hero.light .btn.lo{background:rgba(255,255,255,.35);color:var(--ink);border-color:var(--ink)}
.hero.light .btn.lo:hover{background:var(--ink);color:var(--bg)}
.hero.light .cue{color:var(--ink)}.hero.light .cue:after{background:var(--ink)}
.hero .hint{position:absolute;right:4vw;bottom:30px;font:600 10px/1 var(--sans);letter-spacing:.26em;text-transform:uppercase;opacity:.7;z-index:3}
.hero.nofilm .in{pointer-events:none}.hero.nofilm .in a,.hero.nofilm .in button{pointer-events:auto}
@media(max-width:820px){.hero.nofilm{min-height:760px}.hero.split{place-items:start center;text-align:center}.hero.split .in{margin:0 auto;padding:44px 6vw 0}.hero.split p{margin-left:auto}.hero.split .ct{justify-content:center}.hero .hint{display:none}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.hero .wd,.hero .fd,[data-reveal]{opacity:1;transform:none;filter:none}.wipe[data-reveal]{clip-path:none}}
`;
  var st = document.createElement("style"); st.textContent = css; document.head.insertBefore(st, document.head.firstChild);

  var sun = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="9"/><path d="M24 3v8M24 37v8M3 24h8M37 24h8M9 9l6 6M33 33l6 6M39 9l-6 6M15 33l-6 6"/></svg>';
  var hand = '<svg viewBox="0 0 48 48"><path d="M8 30c6-2 10 2 16 2s10-4 16-6M8 30v10h32V26M16 22a8 8 0 0116 0"/></svg>';
  var plan = '<svg viewBox="0 0 48 48"><rect x="10" y="6" width="28" height="36" rx="2"/><path d="M16 16h16M16 24h16M16 32h10"/></svg>';
  var tag = '<svg viewBox="0 0 48 48"><path d="M6 24L24 6h18v18L24 42z"/><circle cx="33" cy="15" r="3"/></svg>';
  function bookLink(cls, label) { return '<a class="btn ' + (cls || "") + '" href="' + S.links.book + '" target="_blank" rel="noopener">' + (label || "Book now") + ' <span class="ar">&rarr;</span></a>'; }

  var words = (O.headline || "Restore your confidence. <em>Love your skin.</em>")
    .replace(/<em>(.*?)<\/em>/g, function (m, a) { return a.split(" ").map(function (w) { return "<em>" + w + "</em>"; }).join(" "); })
    .split(" ");
  var heroH = words.map(function (w, i) { return '<span class="wd" style="animation-delay:' + (0.2 + i * 0.09) + 's">' + w + '</span>'; }).join(" ");
  var devs = ["HIFU", "Carbon Laser", "IPL", "Diamond Polar RF", "Nano Fractional RF", "Rejuran", "Plasma Fibroblast", "SHR Hair Removal", "EMS LUX", "Venus Legacy", "LED", "Skin Needling"];
  var strip = ""; for (var k = 0; k < 2; k++) devs.forEach(function (d) { strip += "<span>" + d + "</span><i>&#10022;</i>"; });
  var catImg = { "Light & Energy": "laser", "Medical grade": "mask", "Signature": "facial", "Body": "body", "Cosmetic injectables": "inject" };
  var catLabels = { "Light & Energy": "Laser & Light", "Medical grade": "Clinical Skin", "Signature": "Facials", "Body": "Body", "Cosmetic injectables": "Cosmetic Medicine" };
  var barMsgs = O.bars || [
    "Double chin HIFU from <b>$174</b> and Carbon Laser with LED from <b>$247</b>. Limited spots each month.",
    'Join our list and get <b>15% off</b> your first appointment. <a href="#join">Sign up</a>',
    "Pay over time with <b>Afterpay</b>. Gift vouchers sent to your inbox the same day."
  ];
  if (O.bar) barMsgs.splice(1, 0, O.bar);

  var html = ''
  + '<div id="prog"></div>'
  + '<div class="bar" id="bar">' + barMsgs.map(function (m, i) { return '<div class="' + (i ? "next" : "") + '">' + m + '</div>'; }).join("") + '</div>'
  + '<header class="hd" id="hd"><div class="w"><div><button class="burger" id="bg" aria-label="Open menu"><span></span></button><nav><a href="#about">About</a><a href="#treatments">Treatments</a><a href="#offers">Offers</a><a href="#shop">Shop</a><a href="#contact">Contact</a></nav></div>'
  + '<a class="logo" href="#top"><b>SKINLUX</b><small>FACE &amp; BODY</small></a>'
  + '<div class="rt"><a class="tel" href="tel:+61478817414">0478 817 414</a>' + bookLink("", "Book now") + '</div></div></header>'
  + '<div class="dr" id="dr"><div class="sc" data-close></div><nav class="pn"><button class="x" data-close aria-label="Close menu">&times;</button>'
  + [["#about", "About"], ["#concerns", "Concerns"], ["#consult", "Consultations"], ["#offers", "Offers"], ["#treatments", "Treatments"], ["#team", "Our team"], ["#shop", "Shop"], ["#contact", "Contact"]].map(function (a, i) { return '<a href="' + a[0] + '" data-close style="transition-delay:' + (0.08 + i * 0.04) + 's">' + a[1] + '</a>'; }).join("")
  + '<small>Booragoon 0478 817 414<br>Leederville 0423 549 335<br>info@skinluxfaceandbody.com.au</small></nav></div>'
  + '<main id="top">'
  + '<section class="hero' + (O.film === false ? " nofilm" : "") + (O.heroClass ? " " + O.heroClass : "") + '" id="hero">' + (O.film === false ? "" : '<img class="poster" src="' + M + 'hero-poster.jpg" alt=""><video id="hv" autoplay muted loop playsinline preload="auto" poster="' + M + 'hero-poster.jpg"><source src="' + M + 'hero.mp4" type="video/mp4"></video>') + '<div class="fx" id="heroFx"></div>'
  + '<div class="in" id="heroIn"><span class="kick fd" style="animation-delay:.1s">' + (O.kicker || "Perth's premier skin clinic &middot; Booragoon &middot; Leederville") + '</span><h1>' + heroH + '</h1>'
  + '<p class="fd" style="animation-delay:1s">' + (O.sub || "Advanced technology, clinical treatments, dermal therapies and nurse led cosmetic injectables, in a private boutique clinic where you are never just a number.") + '</p>'
  + '<div class="ct fd" style="animation-delay:1.2s">' + bookLink("lt", "Book online") + '<a class="btn lo" href="' + S.links.skincheck + '">Free skin check</a></div></div>'
  + (O.hint ? '<div class="hint">' + O.hint + '</div>' : '') + '<div class="cue">SCROLL</div>' + (O.film === false ? "" : '<div class="htabs" id="htabs"><button data-t="0">CONSULT</button><button data-t="4">HIFU</button><button data-t="8">LED</button><button data-t="12">CARBON</button><button data-t="16">NEEDLING</button><button data-t="20">TEAM</button></div>') + '</section>'
  + '<div class="strip" id="strip"><div>' + strip + '</div></div>'
  + '<section class="split" id="about"><div class="tx"><span class="kick" data-reveal>About Skinlux</span><h2 data-reveal style="--d:.1s">A holistic approach for natural, <em>glowing</em> skin.</h2>'
  + '<p data-reveal style="--d:.2s">Skinlux Face &amp; Body is a private boutique clinic in Booragoon, next to Garden City, and on Vincent Street in Leederville. We bring back confidence with advanced technology, clinical treatments, dermal therapies and cosmetic injectables.</p>'
  + '<p data-reveal style="--d:.3s">We never rush a treatment. We take the time to understand your skin, your goals and your budget, then build a plan you can keep.</p>'
  + '<div class="stats" data-reveal style="--d:.4s"><div><b data-count="2007" data-plain="1">2007</b><small>caring for Perth skin since</small></div><div><b data-count="15" data-suf="+">0</b><small>years of team experience</small></div><div><b data-count="2">0</b><small>clinics in Perth</small></div><div><b data-count="16">0</b><small>treatment types</small></div></div>'
  + '<a class="btn o" href="#treatments" data-reveal style="--d:.5s">Explore treatments <span class="ar">&rarr;</span></a></div>'
  + '<div class="vis"><div class="slides" id="slides">'
  + [["reception", "Booragoon, next to Garden City"], ["couch", "The Skinlux team"], ["analysis", "Advanced skin analysis"]].map(function (t, i) { return '<div class="' + (i ? "" : "on") + '">' + img(t[0], t[1]) + '<b>' + t[1] + '</b></div>'; }).join("")
  + '</div><div class="dots" id="dots"><button class="on" aria-label="Slide 1"></button><button aria-label="Slide 2"></button><button aria-label="Slide 3"></button></div></div></section>'
  + '<section class="sec" id="founder"><div class="w founder"><div class="portrait ph wipe" data-reveal data-par>' + img("jellie", "Jellie, founder of Skinlux") + '</div><div><span class="kick" data-reveal>Our founder</span><h2 data-reveal style="--d:.1s">Meet <em>Jellie</em></h2>'
  + '<blockquote data-reveal style="--d:.2s">Ageing is inevitable. Looking your age is optional, with the right treatment and the right help.</blockquote>'
  + '<p class="lede" data-reveal style="--d:.3s">Jellie has loved skin since her teens. She started Skinlux to give clients better treatment and better care, and to teach them what actually works for their skin, backed by science rather than social media.</p>'
  + '<ul data-reveal style="--d:.4s"><li>Founder and Director of Skinlux Face &amp; Body</li><li>Her favourites: Rejuran and regular skin needling</li><li>Works alongside registered nurse Leo and our dermal therapists</li></ul><div class="sig" data-reveal style="--d:.5s">Jellie</div><a class="btn o" href="#team" data-reveal style="--d:.55s">Meet the team <span class="ar">&rarr;</span></a></div></div></section>'
  + '<section class="sec alt" id="why"><div class="w"><div class="c" data-reveal><span class="kick">Why Skinlux</span><h2>We love <em>healthy, glowing</em> skin.</h2></div><div class="pillars" style="margin-top:70px">'
  + '<div data-reveal>' + sun + '<h3>Safe treatments</h3><p>Up to date, globally recognised skin treatments and therapies.</p></div>'
  + '<div data-reveal style="--d:.1s">' + plan + '<h3>Experienced team</h3><p>A highly trained team with over 15 years of experience.</p></div>'
  + '<div data-reveal style="--d:.2s">' + hand + '<h3>Results focused</h3><p>We learn your skin first and never rush your treatment.</p></div>'
  + '<div data-reveal style="--d:.3s">' + tag + '<h3>Fair prices</h3><p>Premium home care and in clinic treatments, at your own pace and budget.</p></div>'
  + '</div></div></section>'
  + '<section class="sec c" id="concerns"><div class="w"><span class="kick" data-reveal>Explore by concern</span><h2 data-reveal>What would you like to <em>change?</em></h2>'
  + '<div class="chips" id="chips"></div><div class="found" id="found"><div class="empty">Choose one or more. We\'ll show where most clients start.</div></div>'
  + '<p class="note">Want a closer look? Our <a href="' + S.links.skincheck + '">free skin check</a> reads a selfie on your phone and never uploads it.</p></div></section>'
  + (O.extra || "")
  + '<section class="sec alt" id="consult"><div class="w"><div class="c" data-reveal><span class="kick">Your skin journey starts here</span><h2>Book a <em>consultation</em></h2><p class="lede">Every plan starts with a proper skin assessment. Pick the consult that suits you and we\'ll match you with the right person.</p></div>'
  + '<div class="tiers" id="tiers"></div><p class="help">Not sure who to see? Call Booragoon on <a href="tel:+61478817414">0478 817 414</a> or Leederville on <a href="tel:+61423549335">0423 549 335</a>, or message us in the chat.</p></div></section>'
  + '<section class="sec" id="offers"><div class="w"><div class="c" data-reveal><span class="kick">Packages &amp; promos</span><h2>This month\'s <em>offers</em></h2></div><div class="offers" id="offersBox"></div></div></section>'
  + '<section class="sec alt" id="treatments"><div class="w"><div class="c" data-reveal><span class="kick">Our treatments</span><h2>Lift. Clear. <em>Glow.</em></h2></div><div class="cats" id="cats"></div></div></section>'
  + '<section class="sec" id="tech"><div class="w tech"><div><span class="kick" data-reveal>Advanced technology</span><h2 data-reveal>Devices chosen for <em>results</em>.</h2><p class="lede" data-reveal style="margin:18px 0 34px">Each machine is matched to a concern and run on a set protocol, so your plan stays consistent from one visit to the next.</p><ol id="techList" data-reveal></ol></div><div class="techimg ph wipe" data-reveal id="techImg"></div></div></section>'
  + '<section class="sec alt" id="team"><div class="w"><div class="c" data-reveal><span class="kick">Our team</span><h2>Meet our <em>experts</em></h2></div><div class="team" id="teamBox"></div></div></section>'
  + '<section class="sec c" id="reviews"><div class="w"><span class="kick" data-reveal>Client love</span><h2 data-reveal>Kind words from <em>our clients</em></h2></div><div class="revs" data-reveal><div class="trk" id="revs"></div></div></section>'
  + '<section class="sec alt" id="shop"><div class="w"><div class="shophd"><div data-reveal><span class="kick">Shop online</span><h2>Keep the glow going <em>at home</em>.</h2><p class="lede" style="margin-top:14px;max-width:560px">Skincare Doctor, the range our therapists use and recommend in clinic.</p></div><div class="shopnav" data-reveal><button id="pl" aria-label="Previous products">&larr;</button><button id="pr" aria-label="More products">&rarr;</button></div></div><div class="prods" id="prods"></div>'
  + '<div class="c" style="margin-top:30px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn" href="' + S.links.shop + '" target="_blank" rel="noopener">Shop all skincare <span class="ar">&rarr;</span></a><a class="btn o" href="' + S.links.vouchers + '" target="_blank" rel="noopener">Gift vouchers</a></div></div></section>'
  + '<section class="sec" id="contact"><div class="w"><div class="c" data-reveal><span class="kick">Get in touch</span><h2>Come and <em>see us</em></h2></div><div class="contact" id="contactBox"></div><p class="note">' + e(S.closure) + ' By appointment only.</p></div></section>'
  + '<section class="sign" id="join"><div class="ph" data-par>' + img("glow", "") + '</div><div class="w"><span class="kick" style="color:#fff" data-reveal>Join the Skinlux list</span><h2 data-reveal>Get <em style="color:#fff">15% off</em> your first appointment.</h2>'
  + '<form id="joinF" data-reveal><input name="fn" placeholder="First name" required autocomplete="given-name"><input name="em" type="email" placeholder="Email" required autocomplete="email"><button class="btn lt" type="submit">Sign up</button>'
  + '<label style="flex-basis:100%"><input type="checkbox" name="ok" style="min-width:0;margin-right:8px;vertical-align:middle"> Yes, send me Skinlux offers and news by email. Unsubscribe any time.</label></form><div class="ok" id="joinOk"></div></div></section>'
  + '<div class="big" id="big"><div>' + "<span>Lifted.</span><span>Cleared.</span><span>Calm.</span><span>Glowing.</span>".repeat(4) + '</div></div>'
  + '</main>'
  + '<footer class="ft"><div class="w"><div><a class="logo" href="#top"><b>SKINLUX</b><small>FACE &amp; BODY</small></a><p>Restore confidence to become the best version of you. Private boutique skin clinic in Booragoon and Leederville, Perth.</p></div>'
  + '<div><h4>Visit</h4><a href="' + S.clinics[0].map + '" target="_blank" rel="noopener">Suite 15/135 Riseley St, Booragoon</a><a href="' + S.clinics[1].map + '" target="_blank" rel="noopener">316 Vincent St, Leederville</a><a href="mailto:info@skinluxfaceandbody.com.au">info@skinluxfaceandbody.com.au</a></div>'
  + '<div><h4>Book</h4><a href="' + S.links.book + '" target="_blank" rel="noopener">Book online</a><a href="' + S.links.skincheck + '">Free skin check</a><a href="' + S.links.quiz + '">Treatment quiz</a><a href="#consult">Consultations</a></div>'
  + '<div><h4>Shop</h4><a href="' + S.links.shop + '" target="_blank" rel="noopener">Skincare</a><a href="' + S.links.vouchers + '" target="_blank" rel="noopener">Gift vouchers</a></div>'
  + '<div class="base"><span>&copy; ' + new Date().getFullYear() + ' Skinlux Face &amp; Body</span><span>Privacy policy &middot; Terms &amp; conditions</span></div></div></footer>'
  + '<div class="sb hide" id="sb">' + bookLink("", "Book now") + '</div>'
  + '<div class="slmd" id="md"><div class="bx" role="dialog" aria-modal="true"><button class="x" data-mclose aria-label="Close">&times;</button><div id="mdBody"></div></div></div>';

  document.body.insertAdjacentHTML("afterbegin", html);
  var calm = H.calm();
  if (O.bodyClass) document.body.className += " " + O.bodyClass;
  // each look can reorder sections or leave some out
  if (O.order) { var mainEl = $("#top"); O.order.forEach(function (id) { var x = document.getElementById(id); if (x) mainEl.appendChild(x); }); }
  (O.hide || []).forEach(function (id) { var x = document.getElementById(id); if (x) x.style.display = "none"; });

  // rotating offer bar
  (function () { var b = $$("#bar>div"), i = 0; if (b.length < 2 || calm) return; setInterval(function () { var c = b[i], n = b[(i + 1) % b.length]; c.className = "out"; n.className = ""; setTimeout(function () { c.className = "next"; }, 800); i = (i + 1) % b.length; }, 4500); })();

  // header, progress bar, sticky book button, parallax, hero drift
  var parEls = $$("[data-par]"), heroIn = $("#heroIn"), ticking = false;
  function onScroll() {
    ticking = false;
    var y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    $("#hd").classList.toggle("sh", y > 10);
    $("#sb").classList.toggle("hide", y < 500);
    $("#prog").style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
    if (calm) return;
    if (y < innerHeight) { heroIn.style.transform = "translateY(" + y * 0.28 + "px)"; heroIn.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.8))); }
    parEls.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; var im = el.querySelector("img"); if (im) im.style.transform = "scale(1.15) translateY(" + (p * -8) + "%)"; });
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();
  $("#bg").onclick = function () { $("#dr").classList.add("on"); };
  $$("#dr [data-close]").forEach(function (a) { a.addEventListener("click", function () { $("#dr").classList.remove("on"); }); });

  // hero film and its chapter tabs
  (function () {
    var v = $("#hv"), tabs = $$("#htabs button");
    if (!v) return;
    if (calm) { v.removeAttribute("autoplay"); v.pause(); }
    v.addEventListener("playing", function () { $(".hero .poster").style.opacity = 0; });
    tabs.forEach(function (b) { b.onclick = function () { v.currentTime = +b.dataset.t; if (v.play) v.play().catch(function () {}); }; });
    (function tick() { var t = v.currentTime || 0; tabs.forEach(function (b) { var s = +b.dataset.t, inn = t >= s && t < s + 4; b.classList.toggle("on", inn); b.style.setProperty("--p", inn ? Math.min(1, (t - s) / 4) : 0); }); requestAnimationFrame(tick); })();
  })();

  // about slideshow
  (function () {
    var i = 0, sl = $$("#slides>div"), dt = $$("#dots button"), tm;
    function go(n) { i = n; sl.forEach(function (s, k) { s.classList.toggle("on", k === i); }); dt.forEach(function (d, k) { d.classList.toggle("on", k === i); }); }
    function auto() { clearInterval(tm); if (!calm) tm = setInterval(function () { go((i + 1) % sl.length); }, 5000); }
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

  // consultation tiers
  var tiers = [
    { who: "Nurses and dermal therapists", h: "Advanced skin consult", p: "A full skin assessment and a plan for your concerns and goals. The fee comes off any treatment you have on the day.", fee: "Redeemable on the day", note: "A deposit holds your time.", im: "analysis", tag: "Most popular" },
    { who: "Skin therapists", h: "Complimentary skin consult", p: "Fifteen minutes with a therapist to look at your skin and pick a first step.", fee: "Free", note: "No obligation to book.", im: "dermal", tag: "15 minutes" },
    { who: "Registered nurse", h: "Nurse consult", p: "For cosmetic injectables and bio stimulators. Every client sees our registered nurse before any treatment.", fee: "Consult first", note: "Options talked through in person.", im: "inject", tag: "Nurse led" },
    { who: "From your phone", h: "Free online skin check", p: "Take a selfie, answer a few questions and see your suggested first step. Your photo stays on your phone.", fee: "Free", note: "Takes about two minutes.", im: "touch", tag: "Online", link: S.links.skincheck }
  ];
  $("#tiers").innerHTML = tiers.map(function (t, i) {
    return '<div class="tier" data-reveal style="--d:' + i * 0.1 + 's"><div class="ph zoom">' + img(t.im, t.h) + '<span>' + t.tag + '</span></div><div class="bd"><span class="who">' + t.who + '</span><h3>' + t.h + '</h3><p>' + t.p + '</p><div class="fee">' + t.fee + '<small>' + t.note + '</small></div>'
      + (t.link ? '<a class="btn o" href="' + t.link + '">Start the check <span class="ar">&rarr;</span></a>' : bookLink("o", "Book a consult")) + '</div></div>';
  }).join("");

  // offers
  var offIm = ["hifu", "carbon"];
  $("#offersBox").innerHTML = S.offers.map(function (o, i) {
    return '<div class="offer" data-reveal style="--d:' + i * 0.12 + 's"><div class="ph">' + img(offIm[i] || "facial", o.name) + '</div><span class="tag">Limited spots</span><span class="kick" style="color:#fff">This month</span><h3>' + e(o.name) + '</h3><div class="pr"><small>FROM</small>' + e(o.from) + '</div><p>' + e(o.line) + '</p>' + bookLink("lt", "Claim a spot") + '</div>';
  }).join("");

  // treatment categories and their popup
  $("#cats").innerHTML = S.groups.map(function (g, i) {
    var n = S.treatments.filter(function (t) { return t.group === g; }).length;
    return '<button class="cat" data-g="' + e(g) + '" data-reveal style="--d:' + i * 0.08 + 's"><div class="ph">' + img(catImg[g] || "facial", catLabels[g] || g) + '</div><div class="lb"><b>' + e(catLabels[g] || g) + '</b><small>View ' + n + ' treatment' + (n > 1 ? "s" : "") + '</small></div></button>';
  }).join("");
  function modal(g) {
    var ts = S.treatments.filter(function (t) { return t.group === g; });
    $("#mdBody").innerHTML = '<div class="hd2">' + img(catImg[g] || "facial", "") + '</div><div class="in2"><span class="kick">Our treatments</span><h2 style="font-size:40px">' + e(catLabels[g] || g) + '</h2>' + ts.map(function (t) {
      return '<div class="row"><b>' + e(t.name) + '</b><span>' + e(t.time) + '<br>Downtime: ' + e(t.downtime) + '</span><p>' + e(t.line) + '</p></div>';
    }).join("") + '<div style="margin-top:28px;display:flex;gap:10px;flex-wrap:wrap">' + bookLink("", g === "Cosmetic injectables" ? "Book a nurse consult" : "Book now") + '<a class="btn o" href="' + S.links.skincheck + '">Free skin check</a></div></div>';
    $("#md").classList.add("on");
  }
  $("#cats").addEventListener("click", function (ev) { var b = ev.target.closest(".cat"); if (b) modal(b.dataset.g); });
  $("#md").addEventListener("click", function (ev) { if (ev.target.id === "md" || ev.target.closest("[data-mclose]")) $("#md").classList.remove("on"); });
  addEventListener("keydown", function (ev) { if (ev.key === "Escape") { $("#md").classList.remove("on"); $("#dr").classList.remove("on"); } });

  // technology list with photo swap
  var tech = [["HIFU", "Focused ultrasound for lift under the chin, along the jaw and at the brow.", "hifu"], ["LED therapy", "Calms inflammation and speeds healing, with zero downtime.", "led"], ["Carbon Laser", "Clears congestion and refines the look of pores.", "carbon"], ["Skin needling", "Builds new collagen for acne scars, lines and texture.", "needle"], ["Radio frequency", "Diamond Polar and Nano Fractional RF to firm and resurface.", "rf"], ["Advanced skin analysis", "Maps what the eye can't see, so your plan starts with facts.", "analysis"]];
  $("#techList").innerHTML = tech.map(function (t, i) { return '<li data-i="' + i + '"' + (i ? "" : ' class="on"') + '><b>' + t[0] + '</b><small>' + t[1] + '</small></li>'; }).join("");
  $("#techImg").innerHTML = tech.map(function (t, i) { return img(t[2], t[0], i ? "" : "on"); }).join("");
  (function () {
    var li = $$("#techList li"), im = $$("#techImg img"), cur = 0, tm;
    function go(n) { cur = n; li.forEach(function (l, k) { l.classList.toggle("on", k === n); }); im.forEach(function (x, k) { x.classList.toggle("on", k === n); }); }
    li.forEach(function (l, k) { l.addEventListener("mouseenter", function () { go(k); clearInterval(tm); }); l.addEventListener("click", function () { go(k); clearInterval(tm); }); });
    if (!calm) tm = setInterval(function () { go((cur + 1) % li.length); }, 3500);
  })();

  // team
  $("#teamBox").innerHTML = S.team.map(function (m, i) { return '<div class="mem" data-reveal style="--d:' + i * 0.1 + 's"><div class="ph"><img src="' + e(m.img) + '" alt="' + e(m.name) + '" loading="lazy"></div><div class="lb"><b>' + e(m.name) + '</b><small>' + e(m.role) + '</small><p>' + e(m.line) + '</p></div></div>'; }).join("");

  // reviews, doubled for a seamless loop
  var rv = (S.reviews || []).map(function (r) { return '<div class="rv"><div class="st">&#9733;&#9733;&#9733;&#9733;&#9733;</div><p>&ldquo;' + e(r.t) + '&rdquo;</p><b>' + e(r.n) + '</b></div>'; }).join("");
  $("#revs").innerHTML = rv + rv;

  // shop: their real Shopify products
  fetch(M + "products.json").then(function (r) { return r.json(); }).then(function (ps) {
    $("#prods").innerHTML = ps.map(function (p) {
      return '<a class="prod" href="' + S.links.shop + '/products/' + encodeURIComponent(p.h) + '" target="_blank" rel="noopener"><div class="ph"><img src="' + e(p.img) + '" alt="' + e(p.t) + '" loading="lazy"><span class="add">View product</span></div><small>Skincare Doctor</small><b>' + e(p.t) + '</b><span>$' + Number(p.p).toFixed(2) + '</span></a>';
    }).join("");
  }).catch(function () { $("#prods").innerHTML = '<p class="lede">Browse the full range in our online shop.</p>'; });
  $("#pl").onclick = function () { $("#prods").scrollBy({ left: -560, behavior: "smooth" }); };
  $("#pr").onclick = function () { $("#prods").scrollBy({ left: 560, behavior: "smooth" }); };

  // clinics
  var day = new Date(new Date().toLocaleString("en-US", { timeZone: "Australia/Perth" })).getDay();
  var rowIdx = day === 0 ? 4 : day === 6 ? 3 : day === 5 ? 2 : day === 4 ? 1 : 0;
  var clImg = ["clinic", "duo"];
  $("#contactBox").innerHTML = S.clinics.map(function (c, i) {
    var o = H.openNow(c);
    return '<div class="cl" data-reveal style="--d:' + i * 0.12 + 's"><div class="ph zoom">' + img(clImg[i], "Skinlux " + c.name) + '</div><div class="bd"><h3>' + e(c.name) + ' <span class="st' + (o ? " on" : "") + '"><i></i>' + (o ? "Open now" : "Closed now") + '</span></h3><p>' + e(c.address) + '<br>' + e(c.note) + '</p><table>' + c.hours.map(function (h, k) { return '<tr' + (k === rowIdx ? ' class="today"' : "") + '><td>' + h[0] + '</td><td>' + h[1] + '</td></tr>'; }).join("") + '</table><div class="a"><a class="btn" href="tel:' + c.tel + '">Call ' + e(c.phone) + '</a><a class="btn o" href="' + c.map + '" target="_blank" rel="noopener">Directions</a></div></div></div>';
  }).join("");

  // sign up: a new lead for the team, newsletter only when ticked (Spam Act)
  $("#joinF").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target, ok = $("#joinOk");
    ok.textContent = "Signing you up...";
    fetch("/api/skinlux-lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ first_name: f.fn.value, email: f.em.value, source: "website", clinic: "booragoon", newsletter: !!f.ok.checked, interest: "15% off first appointment", message: "Website sign up for 15% off the first appointment" }) })
      .then(function (r) { ok.textContent = r.ok ? "You're in. We'll email your 15% off code shortly." : "Sorry, that didn't go through. Please call us on 0478 817 414."; if (r.ok) f.reset(); })
      .catch(function () { ok.textContent = "Sorry, that didn't go through. Please call us on 0478 817 414."; });
  });

  // number counters
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; cio.unobserve(en.target);
        var el = en.target, n = +el.dataset.count, suf = el.dataset.suf || "", from = el.dataset.plain ? n - 40 : 0, t0 = performance.now();
        if (calm) { el.textContent = n + suf; return; }
        (function f(t) { var k = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(f); })(t0);
      });
    }, { threshold: 0.6 });
    $$("[data-count]").forEach(function (x) { cio.observe(x); });
  }

  // magnetic buttons on desktop
  if (!calm && matchMedia("(hover:hover)").matches) {
    $$(".btn").forEach(function (b) {
      b.addEventListener("pointermove", function (ev) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + (ev.clientX - r.left - r.width / 2) * 0.15 + "px," + (ev.clientY - r.top - r.height / 2) * 0.25 + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  // the look's own effect layer over the hero film
  if (typeof O.hero === "function") { try { O.hero($("#heroFx")); } catch (err) { /* the film still plays */ } }

  // live Skinlux chat (GoHighLevel widget)
  var cs = document.createElement("script");
  cs.src = "https://widgets.leadconnectorhq.com/loader.js";
  cs.setAttribute("data-resources-url", "https://widgets.leadconnectorhq.com/chat-widget/loader.js");
  cs.setAttribute("data-widget-id", "6b04743831ba0fcd4f05b95f");
  cs.async = true; document.body.appendChild(cs);

  // 3D tilt with a light glare on cards (desktop)
  if (!calm && O.tilt !== false && matchMedia("(hover:hover)").matches) {
    var tiltSel = ".tier,.offer,.cat,.mem,.prod .ph,.cl,.rv,.portrait";
    setTimeout(function () {
      $$(tiltSel).forEach(function (c) {
        if (!c.querySelector(":scope>.glr")) { var g = document.createElement("i"); g.className = "glr"; c.appendChild(g); }
        c.addEventListener("pointermove", function (ev) {
          var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
          c.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * 10) + "deg) rotateY(" + ((x - 0.5) * 12) + "deg) translateZ(10px)";
          c.style.setProperty("--gx", x * 100 + "%"); c.style.setProperty("--gy", y * 100 + "%"); c.classList.add("tlt");
        });
        c.addEventListener("pointerleave", function () { c.style.transform = ""; c.classList.remove("tlt"); });
      });
    }, 600);
  }

  if (typeof O.after === "function") { try { O.after(); } catch (err) { /* page still works */ } }
  H.reveal("[data-reveal]");
})();

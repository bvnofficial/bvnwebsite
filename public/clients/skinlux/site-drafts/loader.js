// Loading screens, one per look. Load this right after the theme sets window.SITE
// (before site.js) so it covers the page from the first paint. It lifts once the
// page, fonts and hero media are ready, after at least 1.8 s, and never stays more
// than 7 s.
(function () {
  var O = window.SITE || {}, kind = O.loader || "classic";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = `
#sll{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;transition:opacity .9s ease,visibility .9s}
#sll.out{opacity:0;visibility:hidden}
#sll .wm{font:500 clamp(30px,5vw,54px)/1 var(--serif,Georgia),serif;letter-spacing:.34em;padding-left:.34em;text-align:center}
#sll .wm small{display:block;font:600 10px/1 var(--sans,Arial),sans-serif;letter-spacing:.55em;margin-top:14px;opacity:.7}
#sll .pc{position:absolute;bottom:8vh;left:0;right:0;text-align:center;font:600 11px/1 var(--sans,Arial),sans-serif;letter-spacing:.4em}
html.sll-lock,html.sll-lock body{overflow:hidden}
/* atelier: gold line draws a serum bottle, wordmark writes in */
#sll.atelier{background:#F7F2EC;color:#2B2420}
#sll.atelier svg{width:110px;height:180px;display:block;margin:0 auto 34px}
#sll.atelier path{fill:none;stroke:#B8925A;stroke-width:1.6;stroke-linecap:round;stroke-dasharray:700;stroke-dashoffset:700;animation:slDraw 2s cubic-bezier(.6,.1,.2,1) forwards}
#sll.atelier .liq{fill:#B8925A;opacity:.25;transform-origin:50% 100%;transform:scaleY(0);animation:slFill 1.8s .9s ease forwards}
#sll.atelier .wm span{display:inline-block;opacity:0;transform:translateY(14px);animation:slUp .9s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes slDraw{to{stroke-dashoffset:0}}
@keyframes slFill{to{transform:scaleY(1)}}
@keyframes slUp{to{opacity:1;transform:none}}
/* noir: gold sparks gather into a ring, counter climbs */
#sll.noir{background:#0d0a09;color:#F4ECE3}
#sll.noir canvas{position:absolute;inset:0;width:100%;height:100%}
#sll.noir .wm{position:relative;background:linear-gradient(100deg,#fff 10%,#D9B27A 40%,#e6a99a 60%,#fff 90%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:slSh 2.6s linear infinite}
#sll.noir .pc{color:#D9B27A;font-size:12px}
@keyframes slSh{to{background-position:-250% 0}}
/* blush: their photos shuffle like a deck, then the wordmark */
#sll.blush{background:#F6EDE6;color:#2B2420;perspective:1200px}
#sll.blush .deck{position:relative;width:200px;height:260px;margin:0 auto 40px;transform-style:preserve-3d}
#sll.blush .deck img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:14px;box-shadow:0 30px 60px -25px rgba(120,70,50,.55);animation:slDeal 2.4s cubic-bezier(.7,0,.2,1) infinite}
@keyframes slDeal{0%{transform:translateZ(0) rotate(var(--r))}30%{transform:translate3d(var(--x),-30px,80px) rotate(calc(var(--r)*-2))}60%,100%{transform:translateZ(0) rotate(var(--r))}}
/* classic: two curtains part, wordmark sits on a hairline */
#sll.classic{background:transparent}
#sll.classic .cu{position:absolute;top:0;bottom:0;width:50.5%;background:#3a3633;transition:transform 1.1s cubic-bezier(.8,0,.2,1)}
#sll.classic .cu.l{left:0}#sll.classic .cu.r{right:0}
#sll.classic.out{opacity:1;visibility:hidden;transition:visibility 0s 1.2s}
#sll.classic.out .cu.l{transform:translateX(-100%)}#sll.classic.out .cu.r{transform:translateX(100%)}
#sll.classic.out .mid{opacity:0}
#sll.classic .mid{position:relative;color:#F5F3F0;text-align:center;transition:opacity .4s}
#sll.classic .hl{height:1px;background:#9C8467;width:0;margin:26px auto 0;animation:slLine 1.8s cubic-bezier(.6,.1,.2,1) forwards}
#sll.classic .wm{clip-path:inset(0 100% 0 0);animation:slWipe 1.4s .2s cubic-bezier(.6,.1,.2,1) forwards}
@keyframes slLine{to{width:260px}}
@keyframes slWipe{to{clip-path:inset(0 0 0 0)}}
/* sage: drops fall into still water and ripple out */
#sll.sage{background:radial-gradient(110% 90% at 50% 45%,#f3f4ee 0,#dfe4d6 55%,#c3ccb6 100%);color:#28302A}
#sll.sage .pond{position:absolute;left:50%;top:50%;width:0;height:0}
#sll.sage .pond i{position:absolute;left:0;top:0;width:60vmax;height:60vmax;border:1.5px solid rgba(40,48,42,.55);border-radius:50%;transform:translate(-50%,-50%) scale(0);opacity:0;animation:slRip 3s cubic-bezier(.2,.6,.3,1) infinite}
#sll.sage .dropx{position:absolute;left:50%;top:0;width:10px;height:14px;margin-left:-5px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#7B8B6F;animation:slFall 1.5s cubic-bezier(.5,0,1,1) infinite}
#sll.sage .wm{position:relative;margin-top:120px}
@keyframes slRip{0%{transform:translate(-50%,-50%) scale(0);opacity:.9}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}
@keyframes slFall{0%{top:-20px;opacity:1}70%{top:calc(50% - 8px);opacity:1}71%,100%{top:calc(50% - 8px);opacity:0}}
@media(prefers-reduced-motion:reduce){#sll *{animation:none!important}#sll.atelier path{stroke-dashoffset:0}#sll.atelier .wm span{opacity:1;transform:none}#sll.classic .wm{clip-path:none}}
`;
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var wm = '<div class="wm">SKINLUX<small>FACE &amp; BODY</small></div>';
  var inner = "";
  if (kind === "atelier") {
    inner = '<div><svg viewBox="0 0 110 180"><rect class="liq" x="22" y="96" width="66" height="70" rx="6"/><path d="M40 6h30v26H40zM46 32v12c-16 4-26 14-26 30v88c0 6 4 10 10 10h50c6 0 10-4 10-10V74c0-16-10-26-26-30V32"/></svg>'
      + '<div class="wm">' + "SKINLUX".split("").map(function (c, i) { return '<span style="animation-delay:' + (0.6 + i * 0.08) + 's">' + c + '</span>'; }).join("") + '<small>FACE &amp; BODY</small></div></div>';
  } else if (kind === "noir") {
    inner = '<canvas id="sllc"></canvas>' + wm + '<div class="pc" id="sllp">0%</div>';
  } else if (kind === "blush") {
    var pics = ["consult", "hifu", "led", "jellie", "team"];
    inner = '<div><div class="deck">' + pics.map(function (p, i) { return '<img src="media/' + p + '.jpg" alt="" style="--r:' + ((i - 2) * 4) + 'deg;--x:' + (i % 2 ? 160 : -160) + 'px;animation-delay:' + (i * 0.35) + 's;z-index:' + (5 - i) + '">'; }).join("") + '</div>' + wm + '</div>';
  } else if (kind === "sage") {
    inner = '<div class="pond"><i></i><i style="animation-delay:.5s"></i><i style="animation-delay:1s"></i><i style="animation-delay:1.5s"></i></div><span class="dropx"></span>' + wm;
  } else {
    inner = '<div class="cu l"></div><div class="cu r"></div><div class="mid">' + wm + '<div class="hl"></div></div>';
  }
  var L = document.createElement("div"); L.id = "sll"; L.className = kind; L.setAttribute("aria-hidden", "true"); L.innerHTML = inner;
  document.documentElement.classList.add("sll-lock");
  (document.body || document.documentElement).appendChild(L);

  // noir: sparks spiral into a ring around the wordmark
  if (kind === "noir" && !calm) {
    var c = document.getElementById("sllc"), g = c.getContext("2d"), P = [], W, H, prog = 0;
    function sz() { W = c.width = innerWidth; H = c.height = innerHeight; } sz(); addEventListener("resize", sz);
    for (var i = 0; i < 420; i++) P.push({ a: Math.random() * 6.283, r: Math.max(innerWidth, innerHeight) * (0.4 + Math.random() * 0.6), s: 0.004 + Math.random() * 0.01, z: Math.random() });
    (function d() {
      if (!document.getElementById("sllc")) return;
      g.fillStyle = "rgba(13,10,9,.25)"; g.fillRect(0, 0, W, H);
      var ring = Math.min(W, H) * 0.24;
      P.forEach(function (p) { p.a += p.s; p.r += (ring * (0.92 + p.z * 0.16) - p.r) * 0.03; var x = W / 2 + Math.cos(p.a) * p.r, y = H / 2 + Math.sin(p.a) * p.r * 0.92;
        g.fillStyle = p.z > 0.85 ? "rgba(230,169,154,.9)" : "rgba(217,178,122," + (0.4 + p.z * 0.6) + ")"; g.beginPath(); g.arc(x, y, 0.6 + p.z * 1.6, 0, 6.283); g.fill(); });
      prog = Math.min(99, prog + (100 - prog) * 0.025); var pc = document.getElementById("sllp"); if (pc) pc.textContent = Math.round(prog) + "%";
      requestAnimationFrame(d);
    })();
  }

  var t0 = Date.now(), done = false;
  function lift() {
    if (done) return; done = true;
    var wait = Math.max(0, (calm ? 300 : 1800) - (Date.now() - t0));
    setTimeout(function () {
      var pc = document.getElementById("sllp"); if (pc) pc.textContent = "100%";
      L.classList.add("out"); document.documentElement.classList.remove("sll-lock");
      setTimeout(function () { if (L.parentNode) L.parentNode.removeChild(L); }, 1400);
    }, wait);
  }
  window.addEventListener("load", function () {
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () { setTimeout(lift, 350); });
  });
  setTimeout(lift, 7000);
})();

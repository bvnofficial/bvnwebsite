// Shared render loop for the 3D heroes: runs only while the hero is on screen and
// the tab is visible, and draws a single still frame for reduced motion.
export function loop(el, draw) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let on = true, id = 0, t0 = performance.now();
  function frame(now) { draw((now - t0) / 1000); if (on && !calm) id = requestAnimationFrame(frame); }
  function start() { if (!id || calm) { cancelAnimationFrame(id); id = requestAnimationFrame(frame); } }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => { on = es[0].isIntersecting && !document.hidden; if (on) { id = 0; start(); } }, { threshold: 0 }).observe(el);
  }
  document.addEventListener("visibilitychange", () => { on = !document.hidden; if (on) { id = 0; start(); } });
  start();
}

// Fade the canvas in once the first frame is drawn.
export function reveal(canvas) {
  canvas.style.opacity = "0"; canvas.style.transition = "opacity 1.4s ease";
  requestAnimationFrame(() => requestAnimationFrame(() => { canvas.style.opacity = "1"; }));
}

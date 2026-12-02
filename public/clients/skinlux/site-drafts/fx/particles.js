// Noir hero: thousands of gold light particles that assemble into the SKINLUX
// wordmark, then flow into a sphere, a silk wave and a halo. The cursor pushes
// them away like a hand through light. Click to jump to the next shape.
import * as THREE from "three";
import { loop, reveal } from "./common.js";

export default function particles(el) {
  const N = innerWidth < 760 ? 9000 : 16000;
  const r = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(r.domElement); reveal(r.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100); cam.position.z = 12;

  // ---- target shapes ----
  function wordmark() {
    const c = document.createElement("canvas"); c.width = 1400; c.height = 300;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "500 230px 'Bodoni Moda', Didot, 'Times New Roman', serif";
    x.fillText("SKINLUX", 700, 160);
    const d = x.getImageData(0, 0, 1400, 300).data, pts = [];
    for (let y = 0; y < 300; y += 2) for (let i = 0; i < 1400; i += 2) if (d[(y * 1400 + i) * 4 + 3] > 128) pts.push([(i - 700) / 205, -(y - 150) / 205]);
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const p = pts[(Math.random() * pts.length) | 0]; out[i * 3] = p[0] + (Math.random() - 0.5) * 0.02; out[i * 3 + 1] = p[1] + (Math.random() - 0.5) * 0.02; out[i * 3 + 2] = (Math.random() - 0.5) * 0.35; }
    return out;
  }
  function sphere() {
    const out = new Float32Array(N * 3), g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = g * i, R = 2.5 + (Math.random() - 0.5) * 0.1; out[i * 3] = Math.cos(th) * rr * R; out[i * 3 + 1] = y * R; out[i * 3 + 2] = Math.sin(th) * rr * R; }
    return out;
  }
  function silk() {
    const out = new Float32Array(N * 3), side = Math.ceil(Math.sqrt(N));
    for (let i = 0; i < N; i++) { const u = (i % side) / side - 0.5, v = Math.floor(i / side) / side - 0.5; const X = u * 8, Z = v * 5; out[i * 3] = X; out[i * 3 + 1] = Math.sin(X * 0.6 + Z * 0.5) * 0.9 + Math.cos(Z * 0.9) * 0.4 - 0.2; out[i * 3 + 2] = Z; }
    return out;
  }
  function halo() {
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 2, R = 2.4, rr = 0.38 * Math.sqrt(Math.random()); out[i * 3] = (R + rr * Math.cos(b)) * Math.cos(a); out[i * 3 + 1] = (R + rr * Math.cos(b)) * Math.sin(a); out[i * 3 + 2] = rr * Math.sin(b); }
    return out;
  }
  let shapes = [];
  function build() { shapes = [wordmark(), sphere(), silk(), halo()]; }
  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { shapes[0] = wordmark(); });

  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), seed = new Float32Array(N), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = (Math.random() - 0.5) * 18; pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    seed[i] = Math.random();
    const c = new THREE.Color().setHSL(0.09 + Math.random() * 0.04, 0.55 + Math.random() * 0.3, 0.55 + Math.random() * 0.3);
    if (Math.random() < 0.12) c.set("#e6a99a");
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uT: { value: 0 }, uPx: { value: r.getPixelRatio() } },
    vertexShader: `attribute float seed; varying vec3 vC; varying float vA; uniform float uT; uniform float uPx;
      void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv;
      float tw=0.6+0.4*sin(uT*2.0+seed*40.0); vA=tw; gl_PointSize=(2.2+seed*3.6)*uPx*(11.0/-mv.z); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; float a=smoothstep(0.5,0.0,d); gl_FragColor=vec4(vC*1.5,a*0.95*vA); }`
  });
  const pts = new THREE.Points(geo, mat); scene.add(pts);

  // faint dust in the back
  const dn = 1200, dp = new Float32Array(dn * 3);
  for (let i = 0; i < dn; i++) { dp[i * 3] = (Math.random() - 0.5) * 40; dp[i * 3 + 1] = (Math.random() - 0.5) * 24; dp[i * 3 + 2] = -6 - Math.random() * 10; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: "#D9B27A", size: 0.05, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  let cur = 0, last = 0, mxw = 999, myw = 999, mx = 0, my = 0, offX = 0;
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  el.parentNode.addEventListener("pointermove", e => {
    const rc = el.getBoundingClientRect(); mx = ((e.clientX - rc.left) / rc.width) * 2 - 1; my = -((e.clientY - rc.top) / rc.height) * 2 + 1;
    ray.setFromCamera({ x: mx, y: my }, cam); if (ray.ray.intersectPlane(plane, hit)) { mxw = hit.x - pts.position.x; myw = hit.y - pts.position.y; }
  });
  el.parentNode.addEventListener("pointerleave", () => { mxw = myw = 999; });
  el.parentNode.addEventListener("click", e => { if (e.target.closest("a,button")) return; cur = (cur + 1) % shapes.length; last = performance.now() / 1000; burst(); });
  function burst() { for (let i = 0; i < N; i++) { vel[i * 3] += (Math.random() - 0.5) * 0.5; vel[i * 3 + 1] += (Math.random() - 0.5) * 0.5; vel[i * 3 + 2] += (Math.random() - 0.5) * 0.5; } }

  function size() {
    const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const narrow = w < 820; offX = narrow ? 0 : Math.min(3.4, 1.2 + (w / h) * 1.2); cam.position.z = narrow ? 17 : 12;
    pts.position.set(offX, narrow ? -2.8 : 0.2, 0);
  }
  size(); new ResizeObserver(size).observe(el);

  loop(el, t => {
    if (t - last > 7) { cur = (cur + 1) % shapes.length; last = t; }
    const tg = shapes[cur], spin = cur === 1 || cur === 3;
    const ca = Math.cos(t * 0.25), sa = Math.sin(t * 0.25);
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      let x = tg[k], y = tg[k + 1], z = tg[k + 2];
      if (spin) { const nx = x * ca - z * sa; z = x * sa + z * ca; x = nx; }
      if (cur === 2) y += Math.sin(t * 1.2 + x * 0.6) * 0.3 + 0.9;
      y += Math.sin(t * 0.8 + seed[i] * 12) * 0.03;
      vel[k] += (x - pos[k]) * 0.012; vel[k + 1] += (y - pos[k + 1]) * 0.012; vel[k + 2] += (z - pos[k + 2]) * 0.012;
      const dx = pos[k] - mxw, dy = pos[k + 1] - myw, d2 = dx * dx + dy * dy;
      if (d2 < 2.2) { const f = (2.2 - d2) * 0.03; vel[k] += dx * f; vel[k + 1] += dy * f; vel[k + 2] += f * 2; }
      vel[k] *= 0.88; vel[k + 1] *= 0.88; vel[k + 2] *= 0.88;
      pos[k] += vel[k]; pos[k + 1] += vel[k + 1]; pos[k + 2] += vel[k + 2];
    }
    geo.attributes.position.needsUpdate = true;
    mat.uniforms.uT.value = t;
    pts.rotation.y += ((mx * 0.25) - pts.rotation.y) * 0.04;
    pts.rotation.x += ((-my * 0.15 + (cur === 2 ? 0.45 : 0)) - pts.rotation.x) * 0.04;
    dust.rotation.y = t * 0.01;
    cam.position.y = -Math.min(1, scrollY / innerHeight) * 2;
    r.render(scene, cam);
  });
}

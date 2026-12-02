// Blush hero: Skinlux's own clinic photos on a curved 3D carousel. It turns on its
// own, spins faster as you scroll, and you can drag or swipe it. The panel you hover
// lifts toward you.
import * as THREE from "three";
import { loop, reveal } from "./common.js";

const PICS = ["consult", "hifu", "led", "reception", "carbon", "needle", "jellie", "laser", "analysis", "facial", "couch", "rf", "dermal", "team"];

export default function ring(el) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(r.domElement); reveal(r.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#F6EDE6", 16, 30);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  const n = PICS.length, R = 6.4, W = (2 * Math.PI * R) / n * 0.86, Hh = W * 1.32;
  const group = new THREE.Group(); scene.add(group);
  const loader = new THREE.TextureLoader(), panels = [];
  PICS.forEach((p, i) => {
    const th = (Math.PI * 2) / n;
    const geo = new THREE.CylinderGeometry(R, R, Hh, 24, 1, true, i * th - th * 0.43, th * 0.86);
    // cylinder uvs run the other way on the outside; flip so photos read correctly
    const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k));
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide, transparent: true, opacity: 0 });
    loader.load("media/" + p + ".jpg", tex => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      // cover-fit the photo into the panel
      const ia = tex.image.width / tex.image.height, pa = W / Hh;
      if (ia > pa) { tex.repeat.set(pa / ia, 1); tex.offset.set((1 - pa / ia) / 2, 0); } else { tex.repeat.set(1, ia / pa); tex.offset.set(0, (1 - ia / pa) / 2); }
      mat.map = tex; mat.needsUpdate = true;
    });
    const m = new THREE.Mesh(geo, mat); m.userData = { i, lift: 0 };
    group.add(m); panels.push(m);
    // reflection underneath
    const rm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    rm.scale.y = -1; rm.position.y = -Hh - 0.15; m.userData.refl = rm; group.add(rm);
  });

  // fade the reflections out with a gradient floor
  const fc = document.createElement("canvas"); fc.width = 4; fc.height = 256;
  const fx = fc.getContext("2d"), fg = fx.createLinearGradient(0, 0, 0, 256);
  fg.addColorStop(0, "rgba(246,237,230,0.55)"); fg.addColorStop(0.35, "rgba(246,237,230,1)"); fx.fillStyle = fg; fx.fillRect(0, 0, 4, 256);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, depthWrite: false }));
  scene.add(floor);

  let rot = 0, vel = 0.0025, drag = false, lx = 0, hover = -1, mx = 0, my = 0, lastScroll = scrollY;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9);
  const host = el.parentNode;
  host.addEventListener("pointerdown", e => { if (e.target.closest("a,button,input")) return; drag = true; lx = e.clientX; });
  addEventListener("pointerup", () => { drag = false; });
  host.addEventListener("pointermove", e => {
    const rc = el.getBoundingClientRect();
    mouse.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    mx = mouse.x; my = mouse.y;
    if (drag) { vel = (e.clientX - lx) * 0.0009; lx = e.clientX; }
  });
  host.addEventListener("pointerleave", () => mouse.set(9, 9));
  addEventListener("scroll", () => { vel += (scrollY - lastScroll) * 0.00012; lastScroll = scrollY; }, { passive: true });

  let baseY = -1.6;
  function size() {
    const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const narrow = w < 820;
    cam.position.set(0, narrow ? 3 : 3.2, narrow ? 27 : 21); baseY = narrow ? -4.6 : -3.4;
    cam.lookAt(0, baseY + 0.4, 0);
    floor.position.set(0, baseY - Hh / 2 - 6.1, 7.2);
  }
  size(); new ResizeObserver(size).observe(el);

  loop(el, t => {
    if (!drag) vel += (0.0025 - vel) * 0.02;
    rot += vel; group.rotation.y = rot; group.position.y = baseY;
    group.rotation.x = 0.04 + my * 0.03;
    ray.setFromCamera(mouse, cam);
    const hits = ray.intersectObjects(panels, false);
    hover = hits.length ? hits[0].object.userData.i : -1;
    host.style.cursor = drag ? "grabbing" : hover >= 0 ? "grab" : "";
    panels.forEach(m => {
      const u = m.userData, target = u.i === hover ? 1 : 0;
      u.lift += (target - u.lift) * 0.1;
      const s = 1 + u.lift * 0.06; m.scale.set(s, s, s); m.position.y = u.lift * 0.35 + Math.sin(t * 1.1 + u.i) * 0.06;
      if (m.material.map && m.material.opacity < 1) m.material.opacity = Math.min(1, m.material.opacity + 0.03);
      if (u.refl.material.map !== m.material.map) { u.refl.material.map = m.material.map; u.refl.material.needsUpdate = true; } u.refl.material.opacity = m.material.opacity * 0.22; u.refl.scale.set(s, -s, s);
      u.refl.position.y = -Hh - 0.15 - m.position.y;
    });
    r.render(scene, cam);
  });
}

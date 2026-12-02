// Atelier hero: a glass Skinlux serum bottle in real 3D. Glass refracts a warm
// studio backdrop, gold cap, amber serum that sways, floating droplets. Turns
// toward the cursor and tips back as you scroll.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { loop, reveal } from "./common.js";

export default function bottle(el) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(r.domElement); reveal(r.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  // backdrop: cream studio with soft gold arches, so the glass has something to bend
  const bc = document.createElement("canvas"); bc.width = 1024; bc.height = 1024;
  const b = bc.getContext("2d");
  let g = b.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, "#FBF7F1"); g.addColorStop(1, "#EADCC8");
  b.fillStyle = g; b.fillRect(0, 0, 1024, 1024);
  g = b.createRadialGradient(700, 420, 20, 700, 420, 420); g.addColorStop(0, "rgba(214,176,118,.55)"); g.addColorStop(1, "rgba(214,176,118,0)");
  b.fillStyle = g; b.fillRect(0, 0, 1024, 1024);
  b.strokeStyle = "rgba(184,146,90,.5)"; b.lineWidth = 3;
  for (let i = 0; i < 4; i++) { b.beginPath(); b.arc(700, 760, 180 + i * 70, Math.PI, 0); b.stroke(); }
  b.fillStyle = "rgba(43,36,32,.08)"; for (let i = 0; i < 9; i++) b.fillRect(80 + i * 34, 0, 2, 1024);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  scene.background = new THREE.Color("#F7F2EC");
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: bt }));
  back.position.z = -6; scene.add(back);

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 0.3, 13.5);

  const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9a8, 1.4); rim.position.set(-5, 2, -3); scene.add(rim);

  const group = new THREE.Group(); scene.add(group);

  // bottle profile (radius, height)
  const prof = [[0, -1.7], [0.82, -1.7], [0.95, -1.62], [1.0, -1.45], [1.0, 0.55], [0.95, 0.85], [0.72, 1.08], [0.42, 1.2], [0.36, 1.3], [0.36, 1.48], [0.0, 1.48]];
  const glassGeo = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 96);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.9, ior: 1.5,
    clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: new THREE.Color("#f3dcc0"), attenuationDistance: 2.5,
    specularIntensity: 1, envMapIntensity: 1.3
  });
  const bottleMesh = new THREE.Mesh(glassGeo, glass); group.add(bottleMesh);

  // serum inside: a lathe we squash at the top so it reads as liquid
  const lprof = [[0, -1.6], [0.86, -1.6], [0.9, -1.45], [0.9, 0.15], [0, 0.15]];
  const liquid = new THREE.Mesh(
    new THREE.LatheGeometry(lprof.map(p => new THREE.Vector2(p[0], p[1])), 96),
    new THREE.MeshPhysicalMaterial({ color: "#d79a55", roughness: 0.12, transmission: 0.55, thickness: 1.4, ior: 1.36, attenuationColor: new THREE.Color("#b8742e"), attenuationDistance: 1.2, clearcoat: 0.6 })
  );
  group.add(liquid);
  // meniscus disc that tilts as the bottle moves
  const surf = new THREE.Mesh(new THREE.CircleGeometry(0.9, 64), new THREE.MeshPhysicalMaterial({ color: "#e8b06e", roughness: 0.05, transmission: 0.4, thickness: 0.3, clearcoat: 1 }));
  surf.rotation.x = -Math.PI / 2; surf.position.y = 0.15; group.add(surf);

  // gold ribbed cap
  const gold = new THREE.MeshStandardMaterial({ color: "#dcb57c", metalness: 1, roughness: 0.18 });
  const capGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.9, 64, 1);
  const cp = capGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), z = cp.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z);
    if (rr > 0.4) { const k = 1 + Math.cos(a * 36) * 0.018; cp.setX(i, x * k); cp.setZ(i, z * k); }
  }
  capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, gold); cap.position.y = 1.85; group.add(cap);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.18, 64), gold); capTop.position.y = 2.39; group.add(capTop);

  // wrap label
  const lc = document.createElement("canvas"); lc.width = 2048; lc.height = 512;
  const l = lc.getContext("2d");
  l.clearRect(0, 0, 2048, 512);
  l.fillStyle = "rgba(255,252,246,.94)"; l.fillRect(0, 70, 2048, 372);
  l.fillStyle = "#2B2420"; l.textAlign = "center";
  for (const cx of [512, 1536]) {
    l.font = "500 118px 'Cormorant Garamond', Georgia, serif"; l.fillText("S K I N L U X", cx, 250);
    l.font = "600 34px Montserrat, Arial, sans-serif"; l.fillText("F A C E   &   B O D Y", cx, 320);
    l.fillStyle = "#B8925A"; l.fillRect(cx - 120, 360, 240, 3); l.fillStyle = "#2B2420";
    l.font = "500 30px Montserrat, Arial, sans-serif"; l.fillText("BOORAGOON  ·  LEEDERVILLE", cx, 410);
  }
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(1.012, 1.012, 1.35, 96, 1, true),
    new THREE.MeshPhysicalMaterial({ map: lt, transparent: true, roughness: 0.55, clearcoat: 0.3 })
  );
  label.position.y = -0.45; group.add(label);

  // floating droplets
  const drops = [];
  const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.4, ior: 1.33, clearcoat: 1 });
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.13, 32, 32), i % 4 ? dropMat : gold);
    m.userData = { a: Math.random() * 6.28, rad: 1.7 + Math.random() * 1.6, y: -1.8 + Math.random() * 4, s: 0.15 + Math.random() * 0.35 };
    scene.add(m); drops.push(m);
  }

  // soft floor shadow
  const sc = document.createElement("canvas"); sc.width = sc.height = 256;
  const sx = sc.getContext("2d"); const sg = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
  sg.addColorStop(0, "rgba(60,40,20,.38)"); sg.addColorStop(1, "rgba(60,40,20,0)"); sx.fillStyle = sg; sx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  let mx = 0, my = 0, tx = 0, ty = 0, baseX = 2.2, baseY = 0;
  el.parentNode.addEventListener("pointermove", e => { const rc = el.getBoundingClientRect(); tx = (e.clientX - rc.left) / rc.width - 0.5; ty = (e.clientY - rc.top) / rc.height - 0.5; });

  function size() {
    const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const narrow = w < 820;
    baseX = narrow ? 0 : Math.min(3.4, 1.4 + (w / h) * 1.0);
    baseY = narrow ? -2.4 : 0.15;
    group.scale.setScalar(narrow ? 0.72 : 1);
  }
  size(); new ResizeObserver(size).observe(el);

  loop(el, t => {
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    const sp = Math.min(1, scrollY / innerHeight);
    group.position.set(baseX + mx * 0.4, baseY + Math.sin(t * 0.9) * 0.12 - sp * 1.2, 0);
    group.rotation.set(0.12 + my * 0.35 + sp * 0.5, t * 0.25 + mx * 1.2, Math.sin(t * 0.7) * 0.05 + mx * -0.1);
    surf.rotation.z = -group.rotation.z; surf.rotation.x = -Math.PI / 2 - Math.sin(t * 1.3) * 0.04;
    shadow.position.set(group.position.x, baseY - 1.85 * group.scale.x - 0.05, 0.2);
    shadow.material.opacity = 0.9 - Math.sin(t * 0.9) * 0.15;
    drops.forEach((d, i) => {
      const u = d.userData; u.a += 0.0025 * (1 + u.s);
      d.position.set(group.position.x + Math.cos(u.a) * u.rad, baseY + u.y + Math.sin(t * u.s * 2 + i) * 0.25, Math.sin(u.a) * u.rad * 0.6);
    });
    back.position.x = -mx * 0.8; back.position.y = my * 0.5;
    r.render(scene, cam);
  });
}

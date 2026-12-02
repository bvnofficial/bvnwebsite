// Sage hero: a living drop of water. Its surface moves with 3D noise, it bends the
// Skinlux clinic film behind it like a lens, catches a soft pearl rim, and ripples
// where you touch or click it.
import * as THREE from "three";
import { loop, reveal } from "./common.js";

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

export default function drop(el) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.appendChild(r.domElement); reveal(r.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100); cam.position.z = 9;

  const vid = document.createElement("video");
  vid.src = "media/hero.mp4"; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.crossOrigin = "anonymous";
  vid.play().catch(() => {});
  const vtex = new THREE.VideoTexture(vid); vtex.colorSpace = THREE.SRGBColorSpace;

  const uni = {
    uT: { value: 0 }, uTex: { value: vtex }, uRes: { value: new THREE.Vector2(1, 1) },
    uHit: { value: new THREE.Vector3(0, 0, 5) }, uHitT: { value: -10 }, uM: { value: new THREE.Vector2() }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true,
    vertexShader: NOISE + `
      uniform float uT; uniform vec3 uHit; uniform float uHitT; uniform vec2 uM;
      varying vec3 vN; varying vec3 vV; varying vec4 vClip; varying float vD;
      float disp(vec3 p){
        float d = snoise(p*0.55 + vec3(0.0,0.0,uT*0.22))*0.24 + snoise(p*1.3 + uT*0.3)*0.035;
        float age = uT-uHitT; float dist = distance(normalize(p), normalize(uHit));
        d += sin(dist*18.0 - age*9.0) * 0.12 * exp(-age*1.4) * smoothstep(1.2,0.0,dist*0.6);
        d += dot(normalize(p).xy, uM)*0.18;
        return d;
      }
      void main(){
        vec3 p = position; vec3 n = normalize(normal);
        vec3 t = normalize(cross(n, abs(n.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0))); vec3 b = normalize(cross(n,t));
        float e = 0.05; float d0 = disp(p);
        vec3 p0 = p + n*d0; vec3 p1 = (p+t*e) + n*disp(p+t*e); vec3 p2 = (p+b*e) + n*disp(p+b*e);
        vec3 nn = normalize(cross(p1-p0, p2-p0)); if(dot(nn,n)<0.0) nn=-nn;
        vec4 mv = modelViewMatrix*vec4(p0,1.0);
        vN = normalize(normalMatrix*nn); vV = normalize(-mv.xyz); vD = d0;
        gl_Position = projectionMatrix*mv; vClip = gl_Position;
      }`,
    fragmentShader: `
      uniform sampler2D uTex; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec4 vClip; varying float vD;
      void main(){
        vec2 sc = vClip.xy/vClip.w*0.5+0.5;
        float fr = pow(1.0-max(dot(vN,vV),0.0), 2.6);
        vec2 off = vN.xy*0.22;
        vec3 col;
        col.r = texture2D(uTex, sc*0.8+0.1 - off*1.00).r;
        col.g = texture2D(uTex, sc*0.8+0.1 - off*1.04).g;
        col.b = texture2D(uTex, sc*0.8+0.1 - off*1.08).b;
        float lu = dot(col, vec3(0.299,0.587,0.114)); col = mix(vec3(lu), col, 0.3)*vec3(0.93,1.0,0.92) + vec3(0.07,0.08,0.06);
        vec3 pearl = 0.5+0.5*cos(6.2831*(vec3(0.0,0.33,0.67)+fr*0.8+vD*0.6+uT*0.03));
        vec3 rim = mix(vec3(0.95,0.97,0.93), pearl, 0.22);
        col = mix(col, rim, fr*0.85);
        vec3 L = normalize(vec3(-0.4,0.7,0.6)); vec3 H = normalize(L+vV);
        float sp = pow(max(dot(vN,H),0.0), 90.0)*1.3 + pow(max(dot(vN,normalize(vec3(0.6,-0.3,0.7)+vV)),0.0),40.0)*0.25;
        col += sp;
        gl_FragColor = vec4(col, 0.97);
      }`
  });
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, innerWidth < 760 ? 48 : 80), mat);
  scene.add(blob);

  // small satellite droplets
  const sats = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + Math.random() * 0.22, 24), mat);
    m.userData = { a: Math.random() * 6.28, r: 2.4 + Math.random() * 0.9, s: 0.2 + Math.random() * 0.3, y: (Math.random() - 0.5) * 3 };
    scene.add(m); sats.push(m);
  }

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), host = el.parentNode;
  let tmx = 0, tmy = 0, baseX = 2.3, baseY = 0, clock = 0;
  function poke(e, strong) {
    const rc = el.getBoundingClientRect();
    mouse.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    tmx = mouse.x; tmy = mouse.y;
    ray.setFromCamera(mouse, cam);
    const h = ray.intersectObject(blob, false)[0];
    if (h && (strong || clock - uni.uHitT.value > 1.1)) { uni.uHit.value.copy(blob.worldToLocal(h.point.clone())); uni.uHitT.value = clock; }
  }
  host.addEventListener("pointermove", e => poke(e, false));
  host.addEventListener("pointerdown", e => { if (!e.target.closest("a,button")) poke(e, true); });

  function size() {
    const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    uni.uRes.value.set(w, h);
    const narrow = w < 820; baseX = narrow ? 0 : Math.min(2.8, 1.1 + (w / h) * 0.8); baseY = narrow ? -2.2 : 0;
    blob.scale.setScalar(narrow ? 0.8 : 1);
  }
  size(); new ResizeObserver(size).observe(el);

  loop(el, t => {
    clock = t; uni.uT.value = t;
    uni.uM.value.x += (tmx * 0.6 - uni.uM.value.x) * 0.05; uni.uM.value.y += (tmy * 0.6 - uni.uM.value.y) * 0.05;
    const sp = Math.min(1, scrollY / innerHeight);
    blob.position.set(baseX, baseY + Math.sin(t * 0.6) * 0.15 - sp * 1.5, 0);
    blob.rotation.set(t * 0.07 + uni.uM.value.y * 0.3, t * 0.11 + uni.uM.value.x * 0.4, 0);
    sats.forEach((m, i) => { const u = m.userData; u.a += 0.004 * (1 + u.s); m.position.set(blob.position.x + Math.abs(Math.cos(u.a)) * u.r * 0.7 - 0.3, blob.position.y + u.y * 0.6 + Math.sin(t * u.s * 3 + i) * 0.2, Math.sin(u.a) * u.r * 0.5); });
    r.render(scene, cam);
  });
}

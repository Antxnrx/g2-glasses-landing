import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { buildGlasses } from './glasses.js';
import { buildHead, HEAD } from './head.js';
import { createHUD } from './hud.js';

gsap.registerPlugin(ScrollTrigger);

/* ---------------- renderer / scene ---------------- */
const canvas = document.querySelector('#webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;

const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 500);

const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(6, 12, 10);
const fill = new THREE.DirectionalLight(0xdde6ff, 0.6);
fill.position.set(-10, 2, 6);
const rimL = new THREE.DirectionalLight(0xa9c8ff, 0);
rimL.position.set(-14, 7, -12);
const rimR = new THREE.DirectionalLight(0xffffff, 0);
rimR.position.set(15, 3, -9);
const green = new THREE.PointLight(0x3cff8f, 0, 60, 1.5);
green.position.set(0, 1, 16);
scene.add(key, fill, rimL, rimR, green);

/* ---------------- objects ---------------- */
const glasses = buildGlasses();
const gRoot = new THREE.Group();
gRoot.add(glasses.group);
scene.add(gRoot);

const bust = buildHead();
bust.group.position.set(0, -HEAD.EYE_Y, -10.3);
const headRoot = new THREE.Group();
headRoot.add(bust.group);
scene.add(headRoot);

// soft contact shadow for the studio hero shot
const shadowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.5, 'rgba(0,0,0,0.18)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(26, 9),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.set(0, -4.6, -2);
scene.add(shadow);

// what the wearer sees: a floating green display
const hud = createHUD();
const hudMat = new THREE.MeshBasicMaterial({ map: hud.texture, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
const hudPlane = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), hudMat);
hudPlane.position.set(0, 1.2, 28);
hudPlane.rotation.y = Math.PI; // readable from behind the glasses
hudPlane.renderOrder = 5;
scene.add(hudPlane);

/* ---------------- story state ---------------- */
const S = {
  u: 0, gry: 0, grx: 0.12, gy: 0, gz: 0, float: 1, spin: 1,
  headY: -70,
  cx: 0, cy: 3.2, cz: 46, tx: 0, ty: -0.3, tz: 0,
  bg: 0, hud: 0, hs: 1, hy: 1.2, hx: 0, shadow: 1, rim: 0,
};

const STEPS = document.querySelectorAll('#scroll .step').length; // 10
const tl = gsap.timeline({ defaults: { duration: 1, ease: 'power2.inOut' } });

// 0 → 1 : unfold
tl.to(S, { u: 1, duration: 0.85 }, 0.15)
  .to(S, { gry: -0.6, grx: 0.2, cx: 3, cy: 8, cz: 40, tz: -4.5, spin: 0.25 }, 0)
// 1 → 2 : craft (hinge close-up)
  .to(S, { gry: -0.2, grx: 0.05, cx: 17, cy: 5, cz: 5, tx: 6.2, ty: 0.9, tz: -3, spin: 0, shadow: 0 }, 1)
// 2 → 3 : display (wearer's point of view)
  .to(S, { cx: 13, cy: 4, cz: -15, tx: 3, ty: 0.6, tz: 0, gry: 0, grx: 0, duration: 0.5, ease: 'power1.in' }, 2)
  .to(S, { cx: 0, cy: 0.9, cz: -17, tx: 0, ty: 0.9, tz: 20, duration: 0.5, ease: 'power2.out' }, 2.5)
  .to(S, { bg: 1, rim: 1, duration: 0.6 }, 2.1)
  .to(S, { hud: 1, duration: 0.35 }, 2.65)
// 3 → 4 : put it on
  .to(S, { hud: 0, duration: 0.25 }, 3)
  .to(S, { cx: 23, cy: 4, cz: 35, tx: 0, ty: -1.5, tz: -4, duration: 0.5 }, 3)
  .to(S, { gz: 13, gy: 2.4, grx: -0.18, float: 0, duration: 0.4 }, 3)
  .to(S, { headY: 0, duration: 0.55, ease: 'power3.out' }, 3.25)
  .to(S, { gz: 0, gy: 0, grx: 0, duration: 0.45, ease: 'power2.inOut' }, 3.55)
  .to(S, { cx: 25, cy: 3, cz: 32, ty: -2.5, tz: -5, duration: 0.5 }, 3.5)
// 4 → 5 : orbit to over-the-shoulder view
  .to(S, { cx: 31, cy: 6, cz: -8, tx: 0, ty: 0, tz: 4, duration: 0.5, ease: 'power1.in' }, 4)
  .to(S, { cx: 17, cy: 17, cz: -52, tx: 1, ty: 1.5, tz: 24, duration: 0.5, ease: 'power2.out' }, 4.5)
  .to(S, { hud: 1, hs: 1.6, hy: 5.5, hx: -7, duration: 0.3 }, 4.7)
// 5 → 8 : features (gentle drift)
  .to(S, { cx: 12, cy: 16, cz: -49, duration: 3, ease: 'none' }, 5)
// 8 → 9 : finale
  .to(S, { hud: 0, duration: 0.25 }, 8)
  .to(S, { hs: 1, hy: 1.2, hx: 0, duration: 0.1 }, 8.3)
  .to(S, { cx: -31, cy: 4, cz: -4, tx: 0, ty: -1, tz: -4, duration: 0.5, ease: 'power1.in' }, 8)
  .to(S, { cx: 9, cy: 5, cz: 64, tx: 0, ty: 4.5, tz: -6, duration: 0.5, ease: 'power2.out' }, 8.5)
  .to(S, { bg: 0, rim: 0.3, duration: 0.6 }, 8.4);
tl.set({}, {}, STEPS - 1); // pin total duration

const lenis = new Lenis({ lerp: 0.09 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

ScrollTrigger.create({
  trigger: '#scroll',
  start: 'top top',
  end: 'bottom bottom',
  animation: tl,
  scrub: 1,
});

/* ---------------- DOM sync ---------------- */
const panels = [...document.querySelectorAll('.panel')];
const railItems = [...document.querySelectorAll('.rail li')];
const featItems = [...document.querySelectorAll('.features li')];
const bigType = document.querySelector('.bigtype');
const featureModes = ['translate', 'navigate', 'teleprompt', 'ai'];
const LIGHT = new THREE.Color('#e8e8e9');
const DARK = new THREE.Color('#07080a');
const bgCol = new THREE.Color();
let lastBg = '';

function syncDom(t) {
  for (const p of panels) {
    const [a, b] = (p.dataset.range || p.dataset.i + '-' + p.dataset.i).split('-').map(Number);
    p.classList.toggle('active', t > a - 0.38 && t < b + 0.38);
  }
  const chapter = t < 4.5 ? Math.round(t) : t < 8.5 ? 5 : 6;
  railItems.forEach((li, i) => li.classList.toggle('on', i === chapter));
  const f = Math.min(3, Math.max(0, Math.round(t) - 5));
  featItems.forEach((li, i) => li.classList.toggle('on', i === f));
  hud.setMode(t < 4 ? 'home' : featureModes[f]);

  bgCol.copy(LIGHT).lerp(DARK, S.bg);
  const css = '#' + bgCol.getHexString();
  if (css !== lastBg) {
    document.body.style.backgroundColor = css;
    document.body.classList.toggle('dark', S.bg > 0.5);
    lastBg = css;
  }
  bigType.style.opacity = String(Math.max(0, 1 - t * 2.2));
  bigType.style.transform = `translate(-50%, calc(-50% - ${t * 120}px)) scale(${1 + t * 0.15})`;
}

/* ---------------- render loop ---------------- */
const tgt = new THREE.Vector3();
const clock = new THREE.Clock();
let pointerX = 0, pointerY = 0;
window.addEventListener('pointermove', (e) => {
  pointerX = (e.clientX / window.innerWidth) * 2 - 1;
  pointerY = (e.clientY / window.innerHeight) * 2 - 1;
});
let px = 0, py = 0;

renderer.setAnimationLoop(() => {
  const time = clock.getElapsedTime();
  const t = tl.time();
  px += (pointerX - px) * 0.04;
  py += (pointerY - py) * 0.04;

  glasses.setUnfold(S.u);
  gRoot.rotation.set(
    S.grx + py * 0.06 * S.float,
    S.gry + Math.sin(time * 0.45) * 0.22 * S.spin + px * 0.18 * S.float,
    0
  );
  gRoot.position.set(0, S.gy + Math.sin(time * 1.1) * 0.25 * S.float, S.gz);
  headRoot.position.y = S.headY;
  headRoot.visible = S.headY > -60;

  shadow.material.opacity = S.shadow;
  shadow.visible = S.shadow > 0.01;

  hudMat.opacity = S.hud * (0.92 + Math.sin(time * 9) * 0.04);
  hudPlane.visible = S.hud > 0.01;
  hudPlane.scale.setScalar(S.hs);
  hudPlane.position.y = S.hy;
  hudPlane.position.x = S.hx;
  hud.update(performance.now(), hudPlane.visible);
  glasses.mats.lens.emissiveIntensity = S.hud * 0.03;
  green.intensity = S.hud * 40;

  key.intensity = 2.2 - S.rim * 1.1;
  fill.intensity = 0.6 - S.rim * 0.3;
  rimL.intensity = S.rim * 3.2;
  rimR.intensity = S.rim * 2.4;
  scene.environmentIntensity = 0.75 - S.rim * 0.35;

  // keep the subject framed on narrow screens
  const aspect = camera.aspect;
  const k = aspect < 1.25 ? Math.pow(1.25 / aspect, 0.85) : 1;
  tgt.set(S.tx, S.ty, S.tz);
  camera.position.set(
    S.tx + (S.cx - S.tx) * k + px * 0.8,
    S.ty + (S.cy - S.ty) * k - py * 0.5,
    S.tz + (S.cz - S.tz) * k
  );
  camera.lookAt(tgt);

  syncDom(t);
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------- UI ---------------- */
document.fonts?.ready.then(() => hud.redraw());

document.querySelectorAll('[data-goto]').forEach((el) =>
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const i = Number(el.dataset.goto);
    lenis.scrollTo(i * window.innerHeight, { duration: 2 });
  })
);

document.querySelectorAll('[data-export]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const model = buildGlasses();
    model.setUnfold(1);
    new GLTFExporter().parse(
      model.group,
      (glb) => {
        const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: 'g2-glasses.glb' });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      },
      (err) => console.error(err),
      { binary: true }
    );
  })
);

requestAnimationFrame(() => document.body.classList.add('ready'));

// debug hook for previews: window.__g2.seek(3.2)
window.__g2 = { tl, S, seek: (i) => window.scrollTo(0, i * window.innerHeight) };
const seekParam = new URLSearchParams(location.search).get('seek');
if (seekParam !== null) {
  const v = Number(seekParam);
  // preview mode: freeze the story at a given chapter without scrolling
  ScrollTrigger.getAll().forEach((st) => st.kill());
  lenis.destroy();
  tl.pause().time(v);
}

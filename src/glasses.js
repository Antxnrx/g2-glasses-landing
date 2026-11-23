import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Units: centimetres. Glasses front faces +Z, wearer looks toward +Z.
export const FRAME = { W: 6.9, TOP: 2.05, BOT: -2.05, BEND: 0.011, DEPTH: 0.3 };
const { W, TOP, BOT, BEND, DEPTH } = FRAME;
const bendZ = (x) => -BEND * x * x;
const lerp = (a, b, t) => a + (b - a) * t;

/** Wrap the flat front around a gentle curve, rotating normals to match. */
function bendGeometry(geo) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) + bendZ(x));
    const psi = Math.atan(2 * BEND * x);
    const c = Math.cos(psi), s = Math.sin(psi);
    const nx = n.getX(i), nz = n.getZ(i);
    n.setXYZ(i, nx * c + nz * s, n.getY(i), -nx * s + nz * c);
  }
  p.needsUpdate = true;
  n.needsUpdate = true;
  geo.computeBoundingSphere();
}

function frontOutline() {
  const s = new THREE.Shape();
  const r = 1.05, rb = 1.35, bx = 0.95, nb = 0.55;
  s.moveTo(0, TOP);
  s.lineTo(W - r, TOP);
  s.quadraticCurveTo(W, TOP, W, TOP - r);
  s.lineTo(W - 0.15, BOT + rb);
  s.quadraticCurveTo(W - 0.2, BOT, W - 0.2 - rb, BOT);
  s.lineTo(bx + 0.9, BOT);
  s.quadraticCurveTo(bx, BOT, bx - 0.05, BOT + 1.0);
  s.lineTo(bx - 0.25, nb);
  s.quadraticCurveTo(0, nb + 0.55, -(bx - 0.25), nb);
  s.lineTo(-(bx - 0.05), BOT + 1.0);
  s.quadraticCurveTo(-bx, BOT, -(bx + 0.9), BOT);
  s.lineTo(-(W - 0.2 - rb), BOT);
  s.quadraticCurveTo(-(W - 0.2), BOT, -(W - 0.15), BOT + rb);
  s.lineTo(-W, TOP - r);
  s.quadraticCurveTo(-W, TOP, -(W - r), TOP);
  s.lineTo(0, TOP);
  return s;
}

function lensOutline(p, side, grow = 0) {
  const x0 = 1.35 - grow, x1 = 6.4 + grow, y0 = -1.63 - grow, y1 = 1.55 + grow;
  const r = 0.8, rn = 1.15, rt = 0.55;
  const X = (v) => v * side;
  p.moveTo(X(x0 + rt), y1);
  p.lineTo(X(x1 - r), y1);
  p.quadraticCurveTo(X(x1), y1, X(x1), y1 - r);
  p.lineTo(X(x1 - 0.08), y0 + r);
  p.quadraticCurveTo(X(x1 - 0.1), y0, X(x1 - 0.1 - r), y0);
  p.lineTo(X(x0 + rn), y0);
  p.quadraticCurveTo(X(x0), y0, X(x0), y0 + rn);
  p.lineTo(X(x0), y1 - rt);
  p.quadraticCurveTo(X(x0), y1, X(x0 + rt), y1);
  return p;
}

function textTexture(text, { w = 1024, h = 64, color = '#9a9ca1', font = '500 34px "Inter Tight", Inter, Arial, sans-serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.font = font;
  g.textBaseline = 'middle';
  g.fillText(text, 6, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeMaterials() {
  return {
    frame: new THREE.MeshPhysicalMaterial({
      color: 0x232427, roughness: 0.58, metalness: 0.08, clearcoat: 0.25, clearcoatRoughness: 0.5,
    }),
    pod: new THREE.MeshPhysicalMaterial({
      color: 0x1e1f22, roughness: 0.7, metalness: 0.02, sheen: 0.4, sheenColor: new THREE.Color(0x555555),
    }),
    metal: new THREE.MeshStandardMaterial({ color: 0xa4a7ab, metalness: 1, roughness: 0.32 }),
    lens: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1,
      clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.7, depthWrite: false,
      emissive: new THREE.Color(0x2bff86), emissiveIntensity: 0,
    }),
    pad: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false,
    }),
  };
}

function buildTemple(side, mats) {
  const pivot = new THREE.Group();
  pivot.name = side > 0 ? 'temple_right' : 'temple_left';
  pivot.position.set(side * (W - 0.18), 1.2, bendZ(W) - DEPTH / 2 - 0.16);

  const L = 11.2;
  const armGeo = new RoundedBoxGeometry(0.3, 0.62, L, 3, 0.13);
  armGeo.translate(0, 0, -L / 2);
  const p = armGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = -p.getZ(i) / L;
    p.setY(i, p.getY(i) * (1 - 0.26 * t));
  }
  armGeo.computeVertexNormals();
  const arm = new THREE.Mesh(armGeo, mats.frame);
  pivot.add(arm);

  const knuckle = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.72, 0.62, 2, 0.12), mats.frame);
  knuckle.position.set(side * 0.04, 0, 0.02);
  pivot.add(knuckle);

  // Mg/Ti hinge strip on the inner face
  const strip = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.46, 2.3, 2, 0.025), mats.metal);
  strip.position.set(-side * 0.15, 0, -1.55);
  pivot.add(strip);

  // engraved-looking labels (as in the product shot)
  const label = side > 0 ? 'Even G2            Mg/Ti' : 'Designed by Even Realities';
  const lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.28),
    new THREE.MeshBasicMaterial({ map: textTexture(label), transparent: true, depthWrite: false, toneMapped: false })
  );
  lbl.position.set(-side * 0.157, 0.02, -5.3);
  lbl.rotation.y = -side * Math.PI / 2;
  pivot.add(lbl);

  // battery / electronics pod behind the ear
  const podPivot = new THREE.Group();
  podPivot.position.set(0, 0, -L + 0.4);
  podPivot.rotation.x = -0.6;
  pivot.add(podPivot);
  const pod = new THREE.Mesh(new RoundedBoxGeometry(0.95, 1.15, 3.0, 5, 0.45), mats.pod);
  pod.position.set(-side * 0.1, -0.12, -1.25);
  podPivot.add(pod);

  return pivot;
}

export function buildGlasses() {
  const mats = makeMaterials();
  const group = new THREE.Group();
  group.name = 'G2';

  // front frame
  const shape = frontOutline();
  const holeR = lensOutline(new THREE.Path(), 1);
  const holeL = lensOutline(new THREE.Path(), -1);
  shape.holes.push(holeR, holeL);
  const frontGeo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.11, bevelSegments: 6, curveSegments: 36,
  });
  frontGeo.translate(0, 0, -DEPTH / 2);
  bendGeometry(frontGeo);
  const front = new THREE.Mesh(frontGeo, mats.frame);
  front.name = 'front';
  group.add(front);

  // lenses (sit in a groove inside the frame)
  for (const side of [1, -1]) {
    const ls = lensOutline(new THREE.Shape(), side, 0.08);
    const lg = new THREE.ExtrudeGeometry(ls, { depth: 0.06, bevelEnabled: false, curveSegments: 36 });
    lg.translate(0, 0, -0.03);
    bendGeometry(lg);
    const lens = new THREE.Mesh(lg, mats.lens);
    lens.name = side > 0 ? 'lens_right' : 'lens_left';
    lens.renderOrder = 2;
    group.add(lens);

    // metal inlay plates at top outer corners
    const plate = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.34, 0.06, 2, 0.025), mats.metal);
    const px = side * (W - 0.85);
    plate.position.set(px, TOP - 0.26, bendZ(px) + DEPTH / 2 + 0.07);
    plate.rotation.y = Math.atan(2 * BEND * px);
    group.add(plate);

    // clear silicone nose pads
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), mats.pad);
    pad.scale.set(0.45, 1, 0.75);
    pad.position.set(side * 0.98, -0.45, -0.55);
    pad.rotation.z = side * 0.35;
    group.add(pad);
    const padArm = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 24, Math.PI), mats.metal);
    padArm.position.set(side * 0.9, -0.3, -0.35);
    padArm.rotation.set(Math.PI / 2, 0, side * 0.6);
    group.add(padArm);
  }

  const right = buildTemple(1, mats);
  const left = buildTemple(-1, mats);
  group.add(right, left);

  function setUnfold(u) {
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    right.rotation.y = lerp(1.52, -0.08, e);
    left.rotation.y = lerp(-1.4, 0.08, e);
  }
  setUnfold(0);

  return { group, mats, setUnfold };
}

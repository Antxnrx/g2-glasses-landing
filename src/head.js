import * as THREE from 'three';

// Procedural sculpted bust (centimetres). Head centre at origin, face toward +Z.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const g2 = (x, y, cx, cy, sx, sy) => Math.exp(-((x - cx) ** 2) / (2 * sx * sx) - ((y - cy) ** 2) / (2 * sy * sy));
const mirror = (x, y, cx, cy, sx, sy) => g2(x, y, cx, cy, sx, sy) + g2(x, y, -cx, cy, sx, sy);

export const HEAD = { RX: 7.1, RY: 11.2, RZ: 9.6, EYE_Y: 0.7 };

function headGeometry() {
  const geo = new THREE.SphereGeometry(1, 220, 220);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);

    let X = x * HEAD.RX;
    const Y = y * HEAD.RY * (y > 0 ? 0.9 : 1);

    // depth profile: face stays forward toward the chin, skull narrows toward the neck
    let Z;
    if (z >= 0) {
      const T = y < 0 ? 9.6 - 1.5 * Math.pow(-y, 1.5) : 9.6;
      const Rz = T / Math.max(Math.sqrt(1 - y * y), 0.26);
      Z = z * Math.min(Rz, HEAD.RZ + (Rz - HEAD.RZ) * smooth(0, 0.6, z));
    } else {
      Z = z * HEAD.RZ * (1 - 0.24 * smooth(-0.2, -0.9, y)) * (1 + 0.06 * smooth(0, 0.6, y));
    }

    // jaw / cheek taper
    const low = smooth(0.05, -0.85, y);
    X *= 1 - 0.2 * low * (0.6 + 0.4 * smooth(-0.2, 0.6, z));
    // temples slightly flatter
    X *= 1 - 0.05 * smooth(0.1, 0.5, y) * smooth(0.2, 0.7, z);

    const front = smooth(0.25, 0.8, z);
    if (front > 0) {
      let dz = 0;
      dz -= 1.05 * mirror(X, Y, 3.0, 0.75, 1.45, 1.15); // eye sockets
      dz += 0.4 * mirror(X, Y, 2.9, 2.35, 2.1, 0.65); // brow ridge
      dz += 0.25 * g2(X, Y, 0, 1.9, 1.0, 1.0); // glabella

      // nose
      const t = clamp((1.3 - Y) / 5.2, 0, 1);
      const prof = (0.35 + 2.05 * Math.pow(t, 1.25)) * smooth(2.0, 1.1, Y) * smooth(-4.55, -3.85, Y);
      const w = 0.55 + 0.7 * t;
      dz += prof * Math.exp(-(X * X) / (2 * w * w));
      dz += 0.55 * mirror(X, Y, 1.05, -3.7, 0.55, 0.5); // alae
      dz -= 0.18 * g2(X, Y, 0, -4.9, 0.35, 0.45); // philtrum

      dz += 0.45 * mirror(X, Y, 3.7, -1.9, 1.7, 1.5); // cheekbones
      dz -= 0.25 * mirror(X, Y, 3.8, -5.0, 1.2, 1.6); // under-cheek hollow

      dz += 0.55 * g2(X, Y, 0, -5.95, 1.65, 0.5); // upper lip
      dz += 0.45 * g2(X, Y, 0, -6.85, 1.45, 0.5); // lower lip
      dz -= 0.32 * g2(X, Y, 0, -6.42, 1.7, 0.11); // mouth line
      dz -= 0.2 * g2(X, Y, 0, -7.75, 1.4, 0.45); // mentolabial fold
      dz += 0.85 * g2(X, Y, 0, -9.1, 2.1, 1.3); // chin
      Z += dz * front;
    }

    p.setXYZ(i, X, Y, Z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildHead() {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xcfc8c0, roughness: 0.78, metalness: 0, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff),
  });
  const group = new THREE.Group();
  group.name = 'bust';

  const head = new THREE.Mesh(headGeometry(), mat);
  group.add(head);

  // eyes (sculpted, closed-form)
  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.15, 48, 32), mat);
    eye.scale.set(1, 0.82, 0.8);
    eye.position.set(s * 3.0, 0.72, 7.25);
    group.add(eye);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
    ear.scale.set(0.55, 2.5, 1.45);
    ear.position.set(s * 6.85, -0.5, -0.6);
    ear.rotation.set(0.12, s * 0.35, s * -0.06);
    group.add(ear);
  }

  // neck + shoulders
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.6, 12, 96, 1, true), mat);
  neck.position.set(0, -14, -1.4);
  neck.rotation.x = 0.12;
  group.add(neck);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), mat);
  shoulders.scale.set(20, 7.5, 10.5);
  shoulders.position.set(0, -23.5, -2.5);
  group.add(shoulders);

  return { group, mat };
}

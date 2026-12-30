import * as THREE from "three";
import * as S from "../shaders";
import { lerp } from "../math";
import { u, type Kit } from "./kit";

const STEMS = [
  { p: [[-0.55, -2.5, 0], [-0.1, -1.2, 0.15], [0.18, 0.1, 0], [0.05, 1.3, -0.1], [0.42, 2.15, 0]], n: 17, s: 1 },
  { p: [[-0.5, -2.4, 0], [-0.75, -1.3, -0.4], [-1.2, -0.3, -0.6], [-1.35, 0.65, -0.7]], n: 10, s: 0.66 },
  { p: [[-0.42, -2.4, 0], [0.35, -1.5, -0.4], [1.05, -0.75, -0.5], [1.4, 0.15, -0.6]], n: 10, s: 0.66 },
];

function bladeGeometry() {
  const nx = 10, ny = 26, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const a = j / ny, b = (i / nx) * 2 - 1;
      // sin(PI) can land a hair below zero, and a fractional power of that is NaN
      const w = 0.25 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(a, 0.72))), 0.85) * (1 - a * 0.15);
      pos.push(b * w, a, -0.22 * a * a + 0.16 * Math.abs(b) * w * 2.2 + 0.012 * Math.sin(a * 26) * Math.abs(b));
      uv.push(i / nx, a);
      if (i < nx && j < ny) {
        const k = j * (nx + 1) + i;
        idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Botanical extracts: three stems whose leaves unfold along them. */
export function buildBotanical(kit: Kit, parent: THREE.Group) {
  const group = new THREE.Group(), grow = u(0);
  parent.add(group);
  const total = STEMS.reduce((a, b) => a + b.n, 0), aT = new Float32Array(total), geo = bladeGeometry();
  const leaves = new THREE.InstancedMesh(geo, kit.mat(S.leafVert, S.leaf, { uGrow: grow, uStem: u(0) }, { side: THREE.DoubleSide }), total);
  leaves.frustumCulled = false;
  const stemMat = kit.mat(S.leafVert, S.leaf, { uGrow: grow, uStem: u(1) });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (const st of STEMS) {
    const curve = new THREE.CatmullRomCurve3(st.p.map((a) => new THREE.Vector3(a[0], a[1], a[2])));
    const tube = new THREE.TubeGeometry(curve, 60, 0.016 * st.s + 0.004, 7);
    tube.setAttribute("aT", new THREE.InstancedBufferAttribute(new Float32Array([0]), 1));
    const stem = new THREE.InstancedMesh(tube, stemMat, 1);
    stem.setMatrixAt(0, new THREE.Matrix4());
    stem.frustumCulled = false;
    group.add(stem);
    for (let i = 0; i < st.n; i++) {
      const t = 0.14 + (0.86 * i) / (st.n - 1), end = i === st.n - 1, side = i % 2 ? 1 : -1;
      q.setFromUnitVectors(up, curve.getTangentAt(t));
      if (!end) q.multiply(q2.setFromEuler(new THREE.Euler(0.3 * Math.sin(i * 2.1), side * 0.55, -side * (1.08 - t * 0.32))));
      const L = st.s * (end ? 0.62 : lerp(0.98, 0.5, t));
      leaves.setMatrixAt(k, m.compose(curve.getPointAt(t), q, new THREE.Vector3(L, L, L)));
      aT[k++] = t;
    }
  }
  geo.setAttribute("aT", new THREE.InstancedBufferAttribute(aT, 1));
  group.add(leaves);
  return { group, grow };
}

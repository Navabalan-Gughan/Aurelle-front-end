import * as THREE from "three";
import * as S from "../shaders";
import { seeded } from "../math";
import { u, type Kit } from "./kit";

type Look = { tint: number; seed: number };

function dropSet<T extends Look>(kit: Kit, n: number, wobble: number, place: (i: number) => T) {
  const geo = new THREE.IcosahedronGeometry(1, 5), data = new Float32Array(n * 2);
  const show = u(1);
  const mesh = new THREE.InstancedMesh(geo, kit.mat(S.dropVert, S.drop, { uWob: u(wobble), uTear: u(0), uShow: show }), n);
  const items = Array.from({ length: n }, (_, i) => {
    const it = place(i);
    data[i * 2] = it.tint;
    data[i * 2 + 1] = it.seed;
    return it;
  });
  geo.setAttribute("aData", new THREE.InstancedBufferAttribute(data, 2));
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { mesh, items, show };
}

export function buildDroplets(kit: Kit, scene: THREE.Scene, ingredients: THREE.Group) {
  const rnd = seeded(7);
  const floaters = dropSet(kit, 30, 1, (i) => {
    const near = i < 5, side = i % 2 ? 1 : -1;
    return {
      x: side * (near ? 0.55 + rnd() * 0.38 : 0.22 + rnd() * 0.75),
      y: (rnd() * 2 - 1) * 0.92,
      z: near ? 1.2 + rnd() * 1.4 : -1.4 + rnd() * 2,
      r: near ? 0.075 + rnd() * 0.075 : 0.018 + Math.pow(rnd(), 2.5) * 0.11,
      tint: 1,
      seed: rnd(),
    };
  });
  scene.add(floaters.mesh);
  // hyaluronic acid: clear beads strung on a double helix
  const beads = dropSet(kit, 64, 1.3, (i) => {
    const big = rnd();
    return { k: Math.floor(i / 2) / 32, strand: i % 2, r: 0.055 + Math.pow(big, 3) * 0.17, off: (rnd() - 0.5) * 0.12, tint: 0, seed: rnd() };
  });
  // vitamin C: a molten core
  const core = dropSet(kit, 1, 1.6, () => ({ tint: 1, seed: 0.4 }));
  core.mesh.setMatrixAt(0, new THREE.Matrix4().makeScale(0.27, 0.27, 0.27));
  ingredients.add(beads.mesh, core.mesh);
  return { floaters, beads, core };
}

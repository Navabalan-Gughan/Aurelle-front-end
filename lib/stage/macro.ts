import * as THREE from "three";
import * as S from "../shaders";
import { u, type Kit, type Uniform } from "./kit";
import { createGlassGeometry } from "./bottle";

/** Full-screen liquid close-ups, and the hidden world seen through the liquid reveal. */
export function buildMacro(kit: Kit, capGeometry: THREE.BufferGeometry) {
  const plane = new THREE.PlaneGeometry(2, 2);
  function layer(scene: THREE.Scene, order: number, fragment: string, extra: Record<string, Uniform>, opacity = 0, blending: THREE.Blending = THREE.NormalBlending) {
    const uOp = u(opacity);
    const mesh = new THREE.Mesh(plane, kit.mat(S.quadVert, fragment, { uAspect: kit.aspect, uOp, uRise: kit.rise, ...extra }, { transparent: true, depthTest: false, depthWrite: false, blending }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return { mesh, uOp };
  }
  const scene = new THREE.Scene(), smearGo = u(0);
  const layers = {
    tex: layer(scene, 1, S.texture, { uDeep: u(0) }),
    ess: layer(scene, 2, S.essence, { uSparse: u(0) }),
    smear: layer(scene, 3, S.smear, { uGo: smearGo }),
  };

  // the world inside the serum
  const innerBg = new THREE.Scene(), inner = new THREE.Scene(), scienceCentre = u(new THREE.Vector2());
  layer(innerBg, 0, S.texture, { uDeep: u(1) }, 1);
  layer(innerBg, 1, S.essence, { uSparse: u(1) }, 1);
  layer(innerBg, 2, S.science, { uC: scienceCentre }, 1, THREE.AdditiveBlending);

  const ghost = new THREE.Group();
  ghost.matrixAutoUpdate = false;
  inner.add(ghost);
  const xray = (core: number) =>
    kit.mat(S.localVert, S.xray, { uCore: u(core) }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const shell = xray(0);
  ghost.add(new THREE.Mesh(createGlassGeometry(), shell));
  // profile of the drop-shaped chamber
  const pts: THREE.Vector2[] = [], ph = Math.asin((0.375 - 0.115) / 0.88);
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 + ((Math.PI / 2 + ph) * i) / 40;
    pts.push(new THREE.Vector2(Math.max(0.375 * Math.cos(a), 0.0001), -0.1 + 0.375 * Math.sin(a)));
  }
  for (let i = 0; i <= 12; i++) {
    const a = ph + ((Math.PI / 2 - ph) * i) / 12;
    pts.push(new THREE.Vector2(Math.max(0.115 * Math.cos(a), 0.0001), 0.78 + 0.115 * Math.sin(a)));
  }
  ghost.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 90), xray(1)));
  ghost.add(new THREE.Mesh(capGeometry, shell));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 1.4, 32), shell);
  tube.position.y = 0.4;
  ghost.add(tube);

  return { scene, layers, smearGo, innerBg, inner, ghost, scienceCentre };
}

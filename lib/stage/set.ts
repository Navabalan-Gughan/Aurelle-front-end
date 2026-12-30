import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import * as S from "../shaders";
import { u, type Kit } from "./kit";

/** The room: backdrop, wordmark and the reflecting pool. */
export function buildSet(kit: Kit, scene: THREE.Scene) {
  const beam = u(1);
  const backdrop = new THREE.Mesh(
    new THREE.SphereGeometry(40, 32, 24),
    kit.mat(S.worldVert, S.backdrop, { uBeam: beam }, { side: THREE.BackSide, depthWrite: false }),
  );
  backdrop.renderOrder = -10;

  const word = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    kit.mat(S.worldVert, S.word, { uWord: kit.word.uWord, uWordA: kit.word.uWordA }, { transparent: true, depthWrite: false }),
  );
  word.renderOrder = -5;

  const ripples = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0));
  const poolUniforms = { uRip: u(ripples), uAlpha: u(1), uFoot: u(new THREE.Vector4(0, 0, 1, 0)) };
  const pool = new Reflector(new THREE.PlaneGeometry(60, 40), {
    textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.002,
    shader: { name: "pool", uniforms: { color: u(null), tDiffuse: u(null), textureMatrix: u(null) }, vertexShader: S.poolVert, fragmentShader: S.pool },
  });
  const poolMat = pool.material as THREE.ShaderMaterial;
  Object.assign(poolMat.uniforms, kit.shared, poolUniforms);
  poolMat.transparent = true;
  poolMat.depthWrite = false;
  pool.rotation.x = -Math.PI / 2;
  pool.renderOrder = -1;
  scene.add(backdrop, word, pool);

  return { beam, word, pool, poolUniforms, ripples };
}

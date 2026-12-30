import * as THREE from "three";
import * as S from "../shaders";
import { u, type Kit } from "./kit";

const target = (samples = 0, depthBuffer = false) =>
  new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

/** Render targets, bloom, and the final composite with the liquid mask. */
export function buildPost(kit: Kit, renderer: THREE.WebGLRenderer, quadCam: THREE.Camera) {
  const main = target(4, true), inner = target(), b1 = target(), b2 = target(), b3 = target(), b4 = target();
  const targets = [main, inner, b1, b2, b3, b4];
  const flat = { depthTest: false, depthWrite: false };
  const blurU = { uT: u<THREE.Texture | null>(null), uD: u(new THREE.Vector2()), uCut: u(0) };
  const blur = new THREE.ShaderMaterial({ vertexShader: S.quadVert, fragmentShader: S.blur, uniforms: blurU, ...flat });
  // six circles of falling size that chase the cursor and melt together
  const points = [1, 0.8, 0.62, 0.46, 0.32, 0.2].map((size) => new THREE.Vector3(0.3, 0.1, size));
  const uniforms = {
    uA: u(main.texture), uInner: u(inner.texture), uB1: u(b2.texture), uB2: u(b4.texture),
    uAspect: kit.aspect, uReveal: u(0), uSize: u(0.2), uPt: u(points),
  };
  const compose = kit.mat(S.quadVert, S.compose, uniforms, flat);
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2), compose);
  quad.frustumCulled = false;
  scene.add(quad);

  function pass(material: THREE.Material, to: THREE.WebGLRenderTarget | null) {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, quadCam);
  }
  function blurTo(src: THREE.WebGLRenderTarget, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, cut: number) {
    blurU.uT.value = src.texture;
    blurU.uCut.value = cut;
    blurU.uD.value.set(1.2 / a.width, 0);
    pass(blur, a);
    blurU.uT.value = a.texture;
    blurU.uCut.value = 0;
    blurU.uD.value.set(0, 1.2 / a.height);
    pass(blur, b);
  }
  return {
    main, inner, points, uniforms, scene, quad, blur, compose,
    resize(w: number, h: number) {
      const size = (r: THREE.WebGLRenderTarget, k: number) => r.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
      size(main, 1);
      size(inner, 1.25);
      size(b1, 4);
      size(b2, 4);
      size(b3, 12);
      size(b4, 12);
    },
    finish() {
      blurTo(main, b1, b2, 0.85);
      blurTo(b2, b3, b4, 0);
      pass(compose, null);
    },
    dispose() {
      targets.forEach((t) => t.dispose());
      blur.dispose();
      compose.dispose();
      quad.geometry.dispose();
    },
  };
}

import * as THREE from "three";
import * as S from "../shaders";
import { seeded } from "../math";
import { u, type Kit } from "./kit";

/** One particle system that stores a formation per ingredient and flows between them. */
export function buildParticles(kit: Kit, scene: THREE.Scene, n: number, reduced: boolean) {
  const rnd = seeded(91), gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5, TAU = Math.PI * 2;
  const vec = () => new Float32Array(n * 3);
  const A = vec(), B = vec(), C = vec(), D = vec(), orbit = vec(), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed[i] = rnd();
    const h = rnd();
    // A: citrus cross-section: ten segments, a rind, and light leaving it
    let r: number, a: number;
    if (h < 0.6) {
      const sg = Math.floor(rnd() * 10);
      let x: number, y: number;
      do {
        x = rnd();
        y = rnd() * 2 - 1;
      } while (Math.abs(y) > Math.pow(x, 0.8) * 0.92 || (x > 0.86 && Math.hypot(y, (x - 0.86) * 5.4) > 1));
      if (rnd() < 0.5) y = Math.sign(y) * Math.pow(x, 0.8) * 0.92 * (x < 0.9 ? 1 : 0.8); // outline the membranes
      r = 0.3 + x;
      a = ((sg + 0.5 + y * 0.47) / 10) * TAU;
    } else if (h < 0.78) {
      r = 1.5 + gauss() * 0.035 + (rnd() < 0.4 ? 0.09 : 0);
      a = rnd() * TAU;
    } else {
      r = 1.62 + Math.pow(rnd(), 2.2) * 2.2;
      a = ((Math.floor(rnd() * 40) + gauss() * 0.22) / 40) * TAU;
    }
    A.set([Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.16 * (1 + (h > 0.78 ? 2 : 0))], i * 3);
    // B: double helix with mist
    const y = rnd() * 5.2 - 2.6, strand = rnd() < 0.5 ? 0 : Math.PI;
    const rr = h < 0.7 ? 0.74 + gauss() * 0.07 : 0.74 + rnd() * 1.7;
    const an = y * 1.75 + strand + (h < 0.7 ? gauss() * 0.12 : rnd() * 6.3);
    B.set([Math.cos(an) * rr, y, Math.sin(an) * rr], i * 3);
    // C: pollen drawn up around the sprig
    const cy = rnd() * 4.6 - 2.3, cr = 0.35 + Math.pow(rnd(), 1.5) * 2, ca = i * 2.39996;
    C.set([Math.cos(ca) * cr, cy, Math.sin(ca) * cr], i * 3);
    // D: three orbits around the bottle
    const o = i % 3, sp = h < 0.75 ? 0.045 : 0.22;
    orbit.set([o, rnd() * 6.283, 1.55 + o * 0.24], i * 3);
    D.set([gauss() * sp, gauss() * sp, gauss() * sp], i * 3);
  }
  const g = new THREE.BufferGeometry();
  const at = (k: string, v: Float32Array, c: number) => g.setAttribute(k, new THREE.BufferAttribute(v, c));
  at("position", A, 3);
  at("aB", B, 3);
  at("aC", C, 3);
  at("aD", D, 3);
  at("aS", seed, 1);
  at("aOrb", orbit, 3);
  const uniforms = { uPix: u(1), uAmt: u(0), uW: u(new THREE.Vector4(1, 0, 0, 0)), uDrift: u(reduced ? 0 : 1) };
  const points = new THREE.Points(g, kit.mat(S.partVert, S.part, uniforms, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  points.frustumCulled = false;
  scene.add(points);
  return { points, uniforms };
}

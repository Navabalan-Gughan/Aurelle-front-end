import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as S from "../shaders";
import { setType, u, type Kit } from "./kit";

export const createGlassGeometry = () => new RoundedBoxGeometry(1.32, 1.9, 0.92, 7, 0.13);

/** The procedural bottle, its cap and pipette, the falling drop, and the carton. */
export function buildBottle(kit: Kit, scene: THREE.Scene, quality: { steps: number; aa: number }) {
  const { mat, textTexture, fonts } = kit;
  const group = new THREE.Group(), cap = new THREE.Group();
  group.add(cap);

  const label = textTexture(1536, 642, (c, w) => {
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    setType(c, `232px ${fonts.display}`, "26px");
    c.fillText("AURELLE", w / 2 + 13, 322);
    setType(c, `500 60px ${fonts.body}`, "7px");
    c.fillText("The Radiance Serum", w / 2 + 3, 430);
  });

  const glassUniforms = { uTip: u(-0.3), uLevel: u(0.3), uSlosh: u(0), uLit: u(1), uLabel: u(label), ...kit.word };
  const glass = (STEPS: number, AA: number, BOUNCES: number) =>
    mat(S.localVert, S.bottle, glassUniforms, { defines: { STEPS, AA, BOUNCES } });
  const glassMat = glass(quality.steps, quality.aa, 8);
  // The floor shows a dim, rippled reflection, so it gets a much cheaper trace of the same bottle.
  const glassMirrorMat = glass(20, 1, 6);
  const glassMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(createGlassGeometry(), glassMat);
  group.add(glassMesh);

  const metal = (over: Record<string, { value: unknown }>, opts?: THREE.ShaderMaterialParameters) =>
    mat(S.worldVert, S.metal, {
      uBase: u(new THREE.Vector3(0.93, 0.7, 0.44)), uRough: u(0.1), uFlute: u(0), uFoil: u(0), uAO: u(0), uMap: u(label), ...over,
    }, opts);
  const lathe = (pts: number[][], m: THREE.Material, seg = 128) =>
    new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), m);

  group.add(
    lathe(
      [[0.33, 0.945], [0.335, 0.95], [0.335, 0.985], [0.325, 0.995], [0.255, 1], [0.25, 1.005], [0.25, 1.1], [0.245, 1.11], [0.135, 1.11], [0.13, 1.1], [0.13, 0.96]],
      metal({ uRough: u(0.14) }, { side: THREE.DoubleSide }),
    ),
  );
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.01, 48), mat(S.worldVert, S.well));
  well.position.y = 0.99;
  group.add(well);

  // Cap: reeded grip, polished crown with a shallow dished top. Close rings keep the lathe normals crisp.
  const pr = [[0, 1.115], [0.27, 1.115], [0.283, 1.121], [0.288, 1.13], [0.288, 1.485], [0.281, 1.492], [0.279, 1.5], [0.281, 1.508], [0.288, 1.515]];
  for (let i = 0; i <= 10; i++) {
    const a = ((i / 10) * Math.PI) / 2;
    pr.push([0.258 + 0.03 * Math.cos(a), 1.8 + 0.03 * Math.sin(a)]);
  }
  for (let i = 1; i <= 10; i++) {
    const x = 0.258 * (1 - i / 10);
    pr.push([Math.max(x, 0.0001), 1.83 - 0.022 * (1 - Math.pow(x / 0.258, 2)) ** 2]);
  }
  const capMesh = lathe(pr, metal({ uFlute: u(1) }), 192);
  cap.add(capMesh);

  const tb: number[][] = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + ((i / 8) * Math.PI) / 2;
    tb.push([Math.max(0.047 * Math.cos(a), 0.0001), -0.253 + 0.047 * Math.sin(a)]);
  }
  tb.push([0.047, 0.3], [0.047, 1.12]);
  cap.add(lathe(tb, mat(S.worldVert, S.tube, { uFill: u(0.42) }), 40));
  scene.add(group);

  // the drop that leaves the pipette
  const fallUniforms = { uWob: u(0), uTear: u(0), uShow: u(1) };
  const fg = new THREE.SphereGeometry(1, 40, 32);
  fg.setAttribute("aData", new THREE.BufferAttribute(new Float32Array(fg.attributes.position.count * 2).fill(1), 2));
  const fall = new THREE.Mesh(fg, mat(S.dropVert, S.drop, fallUniforms));
  fall.visible = false;
  scene.add(fall);

  // the carton
  const foil = textTexture(1024, 1980, (c, w) => {
    c.strokeStyle = c.fillStyle = "#fff";
    c.textAlign = "center";
    c.lineWidth = 4;
    const cx = w / 2, r = 118, cy = 1010;
    c.beginPath();
    c.arc(cx, cy, r, 0.16 * Math.PI - 0.02, 0.84 * Math.PI + 0.02);
    c.lineTo(cx - 14, cy - 330);
    c.arc(cx, cy - 332, 14, Math.PI, 0);
    c.closePath();
    c.stroke();
    setType(c, `128px ${fonts.display}`, "16px");
    c.fillText("AURELLE", cx + 8, 1480);
    setType(c, `400 34px ${fonts.body}`, "4px");
    c.fillText("The Radiance Serum", cx + 2, 1555);
  });
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(1.5, 2.9, 1.12, 3, 0.015),
    metal({ uBase: u(new THREE.Vector3(0.045, 0.036, 0.03)), uRough: u(0.42), uFoil: u(1), uMap: u(foil) }),
  );
  box.visible = false;
  scene.add(box);

  return { group, cap, capMesh, glassMesh, glassMat, glassMirrorMat, glassUniforms, fall, fallUniforms, box };
}

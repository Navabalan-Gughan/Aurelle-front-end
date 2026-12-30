import * as THREE from "three";

export type Uniform<T = unknown> = { value: T };
export const u = <T>(value: T): Uniform<T> => ({ value });

export type Fonts = { display: string; body: string };

/** Uniforms and helpers shared by every part of the stage. */
export function createKit(fonts: Fonts) {
  const shared = {
    uTime: u(0), uNarrow: u(1), uIvory: u(0), uKey: u(1), uRim: u(1), uGlowI: u(1), uSweep: u(0), uExpose: u(1),
    uGlow: u(new THREE.Vector3(1, 0.46, 0.12)),
  };
  const aspect = u(1);
  const rise = u(0);
  const textures: THREE.Texture[] = [];

  const mat = (vertexShader: string, fragmentShader: string, uniforms: Record<string, Uniform> = {}, opts: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, ...opts });

  function textTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    draw(el.getContext("2d")!, w, h);
    const t = new THREE.CanvasTexture(el);
    t.anisotropy = 8;
    t.generateMipmaps = true;
    textures.push(t);
    return t;
  }

  /* The wordmark is a mesh, and also something the glass refracts, so its uniforms are shared. */
  const word = {
    uWord: u(
      textTexture(4096, 1060, (c, w, h) => {
        c.fillStyle = "#fff";
        c.textBaseline = "alphabetic";
        c.font = `1000px ${fonts.display}`;
        const m = c.measureText("AURELLE"), l = m.actualBoundingBoxLeft, k = (w - 60) / (l + m.actualBoundingBoxRight);
        c.setTransform(k, 0, 0, Math.min(k, 1010 / 740), 30 + l * k, h - 26);
        c.fillText("AURELLE", 0, 0);
      }),
    ),
    uWordRect: u(new THREE.Vector4(0, 0, 1, 1)),
    uWordZ: u(-1.7),
    uWordA: u(0),
  };

  return { fonts, shared, aspect, rise, word, textures, mat, textTexture };
}
export type Kit = ReturnType<typeof createKit>;

const spaced = (c: CanvasRenderingContext2D, v: string) => {
  if ("letterSpacing" in c) c.letterSpacing = v;
};
export const setType = (c: CanvasRenderingContext2D, font: string, spacing: string) => {
  c.font = font;
  spaced(c, spacing);
};

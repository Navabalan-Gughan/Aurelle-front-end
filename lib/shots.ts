/* The shot list: what the camera sees in each section.
   Pairs are [as the scene settles, as it leaves]. `m` holds the portrait staging. */

/** Every value a scene can set. Shots only list what differs from this. */
export const REST = {
  x: 0, y: -0.5, s: 1, ry: 0, rx: 0, rz: 0, sway: 1, lift: 0, side: 1, dropping: 0,
  pool: 1, poolY: -1.95, word: 0, ivory: 0, r: 1, g: 0.46, b: 0.12, glow: 1, key: 1, rim: 1, sweep: 0, beam: 1,
  drops: 1, ess: 0, tex: 0, smear: 0, smearGo: 0, rise: 0, reveal: 0, view: 0, ing: 0, orbit: 0, box: 0,
};
export type StageState = typeof REST;
export type Shot = Partial<StageState> & { m?: Partial<StageState> };
export type Keyframe = { pos: number; shot: Shot };

export type SceneName = "hero" | "viewer" | "reveal" | "ingredients" | "details" | "finale";
export type FilmName = "film" | "ritual";

export const SCENES: Record<SceneName, [Shot, Shot?]> = {
  hero: [{ word: 1, s: 1.3, y: -0.66, ry: 0.36, poolY: -2.02, m: { s: 0.82, y: 0.24, ry: 0.32, poolY: -0.74 } }],
  viewer: [{ view: 1, s: 1.24, y: -0.55, poolY: -1.88, drops: 0.5, m: { s: 0.86, y: -0.46, poolY: -1.36 } }],
  reveal: [{ reveal: 1, s: 1.42, y: -0.62, ry: -0.12, poolY: -2.1, drops: 0.4, sway: 0.4, m: { s: 0.9, y: -0.46, poolY: -1.42 } }],
  ingredients: [{ ing: 1, y: 5.2, pool: 0, drops: 0, beam: 0.5, glow: 1.1 }],
  details: [{ ivory: 1, s: 0.98, x: 0.62, y: -0.5, ry: -0.42, poolY: -1.46, box: 1, drops: 0, sway: 0.4, m: { x: 0.34, y: 0.62, s: 0.6, poolY: 0.02, pool: 0.3 } }],
  finale: [{ word: 1, s: 0.94, y: 0.16, ry: -0.3, poolY: -0.8, pool: 0.55, glow: 1.5, beam: 1.5, sweep: 0.1, m: { s: 0.76, y: 0.26, poolY: -0.56 } }],
};

export const FILMS: Record<FilmName, [Shot, Shot][]> = {
  film: [
    [{ ess: 1, y: -3.4, drops: 0, rise: 0 }, { ess: 1, y: -3.4, drops: 0, rise: 0.8 }],
    [
      { orbit: 1, s: 1.05, x: 0.3, y: -0.5, ry: -0.6, poolY: -1.62, drops: 0, m: { x: 0, s: 0.66, y: -0.72, poolY: -1.4 } },
      { orbit: 1, s: 1.16, x: 0.3, y: -0.52, ry: 0.5, poolY: -1.72, drops: 0, m: { x: 0, s: 0.7, y: -0.7, poolY: -1.42 } },
    ],
    [{ tex: 1, drops: 0, rise: 1 }, { tex: 1, drops: 0, rise: 2.1 }],
    [
      { s: 2, x: 0.24, y: -1.3, ry: 0.55, rz: -0.1, rx: 0.1, pool: 0, drops: 0, sway: 0.3, m: { x: 0.06, s: 1.16, y: -1.15, ry: 0.5 } },
      { s: 1.85, x: 0.24, y: -0.85, ry: -0.65, rz: 0.07, rx: 0.05, pool: 0, drops: 0, sway: 0.3, m: { x: 0.06, s: 1.1, y: -1, ry: -0.5 } },
    ],
    [
      { s: 0.84, y: 0.24, ry: 0.25, poolY: -0.62, pool: 0.5, drops: 1, orbit: 0.6, glow: 1.3, m: { s: 0.72, y: 0.28, poolY: -0.5 } },
      { s: 0.9, y: 0.24, ry: -0.3, poolY: -0.68, pool: 0.5, drops: 1, orbit: 0.6, glow: 1.4, m: { s: 0.76, y: 0.28, poolY: -0.54 } },
    ],
  ],
  ritual: [
    [
      { ivory: 1, s: 1.08, x: 0.38, y: -0.7, ry: -0.2, poolY: -1.8, lift: 0, drops: 0, sway: 0.4, m: { x: 0.1, s: 0.76, y: 0.02, poolY: -0.8 } },
      { ivory: 1, s: 0.96, x: 0.38, y: -0.96, ry: 0.1, poolY: -1.95, lift: 0.52, drops: 0, sway: 0.3, m: { x: 0.1, s: 0.7, y: -0.1, poolY: -0.86 } },
    ],
    [
      { ivory: 1, s: 0.88, x: 0.4, y: -0.72, ry: 0.2, poolY: -1.62, lift: 1, dropping: 1, drops: 0, sway: 0.2, m: { x: -0.38, s: 0.64, y: 0.02, poolY: -0.68 } },
      { ivory: 1, s: 0.92, x: 0.4, y: -0.8, ry: 0.3, poolY: -1.74, lift: 1, dropping: 1, drops: 0, sway: 0.2, m: { x: -0.38, s: 0.66, y: 0.02, poolY: -0.7 } },
    ],
    [{ ivory: 1, smear: 1, smearGo: 0.02, drops: 0, lift: 1 }, { ivory: 1, smear: 1, smearGo: 1, drops: 0, lift: 1 }],
  ],
};

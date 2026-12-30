/* The meeting point between React and the 3D stage.
   Components write what the visitor is doing into `inputs`; the stage reads it every frame.
   Nothing here goes through React state, so no frame ever waits for a render.
   It also outlives the stage, so a rebuilt WebGL context resumes where the last one stopped. */
import type { Stage } from "./stage";

export const inputs = {
  /** 0 to 1: the studio lights coming up. */
  intro: 0,
  ptr: { x: 0, y: 0 },
  ingredient: 0,
  reveal: { x: 0.3, y: 0.1, active: false, down: false },
  view: {
    ry: 0, rx: 0, vy: 0, zoom: 1, zoomT: 1, lift: 0, liftT: 0, focus: 0, focusT: 0,
    fy: 0, fyT: 0, aside: 0, asideT: 0, ryT: null as number | null, rxT: 0, dragging: false, dragLift: false,
  },
};
export type Inputs = typeof inputs;

/** `stage` is set only while WebGL is running. */
export const bridge: { stage: Stage | null } = { stage: null };

type FrameListener = (stage: Stage) => void;
const listeners = new Set<FrameListener>();
/** Runs after each drawn frame, for DOM that has to stay attached to the 3D. */
export function onFrame(fn: FrameListener) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
export const emitFrame = (stage: Stage) => listeners.forEach((fn) => fn(stage));

export const setIngredient = (i: number) => void (inputs.ingredient = i);
export const holdReveal = (next: Partial<Inputs["reveal"]>) => void Object.assign(inputs.reveal, next);
/** Aims the liquid window. The mask is measured against the canvas, which can be taller than the visible screen. */
export function pointReveal(x: number, y: number) {
  const h = document.getElementById("stage")!.clientHeight;
  holdReveal({ x: (x - window.innerWidth / 2) / h, y: 0.5 - y / h, active: true });
}

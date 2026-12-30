/* How the visitor handles the bottle: poses, zoom, the dropper, and pointer gestures.
   Kept outside React because most of it changes many times per frame. The two things the
   interface has to show, which detail is open and whether the dropper is up, are published
   as a snapshot. */
import { bridge, inputs } from "./bridge";
import { SPOTS } from "./content";
import { clamp, wrapAngle } from "./math";

type Point = { x: number; y: number };
type PointerLike = { pointerId: number; pointerType: string; clientX: number; clientY: number; timeStamp: number };
type Snapshot = { open: number; lifted: boolean };

const V = inputs.view;
const spread = ([a, b]: Point[]) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (e: PointerLike): Point => ({ x: e.clientX, y: e.clientY });

const points = new Map<number, Point>();
const gesture = { mode: "" as "" | "spin" | "cap" | "pinch", x: 0, y: 0, t: 0, startY: 0, liftFrom: 0, pinch: 0 };

export const INITIAL: Snapshot = { open: -1, lifted: false };
let snap = INITIAL;
const listeners = new Set<() => void>();
function publish(next: Partial<Snapshot>) {
  if (Object.entries(next).every(([k, v]) => snap[k as keyof Snapshot] === v)) return;
  snap = { ...snap, ...next };
  listeners.forEach((fn) => fn());
}
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const getSnapshot = () => snap;

function setLift(on: boolean) {
  V.liftT = on ? 1 : 0;
  publish({ lifted: on });
}
export function inspect(i: number) {
  const s = SPOTS[i], tall = bridge.stage?.portrait;
  setLift(false);
  V.ry = wrapAngle(V.ry);
  V.ryT = s.ry;
  V.rxT = s.rx;
  V.zoomT = tall ? s.zoom * 0.8 : s.zoom;
  V.fyT = s.fy + (tall ? -0.18 : 0);
  V.focusT = V.asideT = 1;
  publish({ open: i });
}
export function closeNote() {
  if (snap.open < 0) return;
  V.focusT = V.asideT = 0;
  V.zoomT = 1;
  V.ryT = null;
  publish({ open: -1 });
}
export function reset() {
  closeNote();
  setLift(false);
  V.ry = wrapAngle(V.ry);
  V.ryT = V.rxT = V.focusT = 0;
  V.zoomT = 1;
}
export function zoomBy(k: number) {
  V.zoomT = clamp(V.zoomT * k, 0.75, 2.6);
  if (snap.open < 0) {
    V.fyT = 0.2;
    V.focusT = V.zoomT > 1.15 ? 1 : 0;
  }
}
export function toggleLift() {
  const on = V.liftT < 0.5;
  if (on) {
    closeNote();
    V.zoomT = 1;
    V.focusT = 0;
  }
  setLift(on);
}
export function nudge(direction: number) {
  V.ryT = null;
  V.vy = clamp(V.vy + direction * 1.6, -5, 5);
}
export function toggleZoom(x: number, y: number) {
  if (!bridge.stage || bridge.stage.isOnCap(x, y)) return;
  if (V.zoomT > 1.3) reset();
  else zoomBy(1.7);
}
/** The stage lowers the dropper once the section is left behind; the button has to agree. */
export function syncLift() {
  if (snap.lifted && V.liftT === 0 && !V.dragLift) publish({ lifted: false });
}
export const spotVisible = (i: number, facing: number, view: number) =>
  view > 0.9 && snap.open < 0 && V.lift < 0.04 && (SPOTS[i].always || facing > 0.25);

/* ---- gestures ---- */

/** Every gesture ends here, however it ends, so no drag flag can be left behind. */
function endGesture(time: number) {
  if (gesture.mode === "cap") {
    const { liftFrom } = gesture;
    V.dragLift = false;
    const moved = Math.abs(V.liftT - liftFrom) > 0.03; // a plain click on the cap toggles it
    setLift(moved ? (liftFrom < 0.5 ? V.liftT > 0.3 : V.liftT > 0.7) : liftFrom < 0.5);
  }
  if (gesture.mode === "spin") {
    V.dragging = false;
    V.vy = time - gesture.t > 90 ? 0 : clamp(V.vy, -9, 9);
  }
  gesture.mode = "";
}
function startSpin(p: Point, time: number) {
  Object.assign(gesture, { mode: "spin", ...p, t: time });
  V.dragging = true;
  V.ryT = null;
  V.vy = 0;
}
/** Returns true when the pointer should be captured. */
export function pointerDown(e: PointerLike) {
  if (!bridge.stage || points.size === 2) return false;
  const p = at(e);
  points.set(e.pointerId, p);
  if (points.size === 2) {
    endGesture(e.timeStamp);
    V.vy = 0;
    gesture.mode = "pinch";
    gesture.pinch = spread([...points.values()]);
  } else if (e.pointerType !== "touch" && bridge.stage.isOnCap(p.x, p.y)) {
    Object.assign(gesture, { mode: "cap", startY: p.y, liftFrom: V.lift });
    closeNote();
    V.dragLift = true;
    V.focusT = 0;
    V.zoomT = 1;
  } else startSpin(p, e.timeStamp);
  return true;
}
/** Returns true while the pointer hovers over the cap. */
export function pointerMove(e: PointerLike) {
  const { stage } = bridge, p = at(e);
  if (!stage) return false;
  if (!points.has(e.pointerId)) return e.pointerType === "mouse" && stage.isOnCap(p.x, p.y);
  points.set(e.pointerId, p);
  if (gesture.mode === "pinch") {
    const d = spread([...points.values()]);
    zoomBy(d / Math.max(1, gesture.pinch));
    gesture.pinch = d;
  } else if (gesture.mode === "cap") {
    V.liftT = clamp(gesture.liftFrom + (gesture.startY - p.y) / (window.innerHeight * 0.42));
  } else if (gesture.mode === "spin") {
    const k = 5.2 / Math.min(window.innerWidth, 1000), dt = Math.max(8, e.timeStamp - gesture.t) / 1000;
    const dx = (p.x - gesture.x) * k, dy = (p.y - gesture.y) * k;
    Object.assign(gesture, { ...p, t: e.timeStamp });
    V.ry += dx;
    V.vy = V.vy * 0.6 + (dx / dt) * 0.4;
    if (e.pointerType !== "touch") V.rx = clamp(V.rx + dy * 0.5, -0.5, 0.6);
  }
  return gesture.mode === "cap";
}
export function pointerUp(e: PointerLike) {
  if (!points.delete(e.pointerId)) return;
  endGesture(e.timeStamp);
  const [rest] = points.values();
  if (rest) startSpin(rest, e.timeStamp); // one finger stays down after a pinch: carry on turning
}

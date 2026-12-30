export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing toward a target. */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
/** Wraps an angle to [-PI, PI) so that returning to a pose takes the short way round. */
export const wrapAngle = (a: number) => {
  const T = 2 * Math.PI;
  return ((((a + Math.PI) % T) + T) % T) - Math.PI;
};
/** Small deterministic generator: the same droplets and particles on every visit. */
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

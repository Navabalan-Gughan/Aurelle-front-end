import { clamp } from "../math";

const STEPS = [1, 0.84, 0.7, 0.58, 0.48];
const WINDOW = 45;

/** Trades resolution for frame rate in fixed steps, and wins it back carefully.
    `displayMs` is the time between frames the display itself allows, so a 30 Hz
    low-power screen is not mistaken for a slow graphics card. */
export class Quality {
  private level = 0;
  private ceiling = 0;
  private n = 0;
  private sum = 0;
  private calm = 0;
  private readonly slow: number;
  constructor(displayMs: number) {
    this.slow = Math.max(24, clamp(displayMs, 4, 40) * 1.4);
  }
  get scale() {
    return STEPS[this.level];
  }
  /** Feed one frame time. Returns true when the resolution should change. */
  sample(ms: number, busy: boolean) {
    if (ms > 250) return false; // a tab switch or a breakpoint, not a slow frame
    this.sum += ms;
    if (++this.n < WINDOW) return false;
    const avg = this.sum / this.n;
    this.n = this.sum = 0;
    if (avg > this.slow && this.level < STEPS.length - 1) {
      this.level++;
      // a level that failed after a recovery is not tried again
      if (this.calm < 0) this.ceiling = this.level;
      this.calm = 0;
      return true;
    }
    if (avg < this.slow * 0.76) {
      if (this.calm < 0) this.calm++;
      else if (++this.calm >= 8 && !busy && this.level > this.ceiling) {
        this.level--;
        this.calm = -6; // on probation for the next six windows
        return true;
      }
    } else if (this.calm > 0) this.calm = 0;
    return false;
  }
}

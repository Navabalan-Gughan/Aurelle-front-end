import { gsap, prefersReducedMotion } from "./gsap";
import { clamp } from "./math";

/** Glides to a scroll position. Any wheel, touch or key from the visitor takes over at once. */
export function glideTo(y: number) {
  const top = clamp(y, 0, document.documentElement.scrollHeight - window.innerHeight);
  const screens = Math.abs(top - window.scrollY) / window.innerHeight;
  gsap.killTweensOf(window);
  if (prefersReducedMotion()) return window.scrollTo(0, top);
  const release = () => tween.kill();
  const events = ["wheel", "touchstart", "keydown"] as const;
  const clean = () => events.forEach((e) => removeEventListener(e, release));
  const tween = gsap.to(window, {
    scrollTo: { y: top, autoKill: false }, duration: clamp(0.8 + screens * 0.13, 0.8, 2.6), ease: "power3.inOut", onComplete: clean, onInterrupt: clean,
  });
  events.forEach((e) => addEventListener(e, release, { passive: true }));
}

/** Glides to an element and moves keyboard focus there, as a native anchor jump would. */
export function jumpTo(el: HTMLElement) {
  glideTo(el.getBoundingClientRect().top + window.scrollY);
  if (!el.hasAttribute("tabindex")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
}

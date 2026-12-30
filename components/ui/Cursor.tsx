"use client";
import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

/** A ring that follows the pointer and names what it can do. Decoration only. */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, label = el.firstElementChild!;
    if (prefersReducedMotion()) return;
    const x = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3" }), y = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3" });
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (el.hasAttribute("data-show")) {
        x(e.clientX);
        y(e.clientY);
      } else {
        x(e.clientX, e.clientX);
        y(e.clientY, e.clientY);
        el.toggleAttribute("data-show", true);
      }
      const t = e.target instanceof Element ? e.target : null;
      const action = t?.closest("a,button"), named = t?.closest<HTMLElement>("[data-cursor]");
      const text = named && (!action || action === named) ? named.dataset.cursor! : "";
      if (text) label.textContent = text;
      el.dataset.mode = t?.closest("[data-cursor-hide],dialog") ? "none" : text ? "label" : action ? "hot" : "";
    };
    const leave = () => el.removeAttribute("data-show");
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(el);
    };
  }, []);
  return <div ref={ref} aria-hidden="true" className="cursor pointer-events-none fixed top-0 left-0 z-12"><span /></div>;
}

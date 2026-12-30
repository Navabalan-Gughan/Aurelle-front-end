"use client";
import { useEffect, useRef, useState } from "react";
import { NAV } from "@/lib/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";

export default function Nav() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // a rotated or widened screen shows the full bar, so the overlay must not stay behind
    const wide = window.matchMedia("(min-width: 861px)"), close = () => setOpen(false);
    document.body.style.overflow = "hidden";
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  useGSAP(() => {
    if (open && !prefersReducedMotion())
      gsap.from(".nav-link", { y: 46, opacity: 0, duration: 0.8, stagger: 0.07, delay: 0.12, ease: "power3.out", clearProps: "all" });
  }, { dependencies: [open], scope: menu, revertOnUpdate: true });

  return (
    <header id="nav" data-open={open || undefined} className="nav fixed inset-x-0 top-0 z-10 flex items-center justify-between px-(--pad) py-[22px] narrow:py-3">
      <a href="#top" aria-label="AURELLE, back to top" onClick={() => setOpen(false)} className="relative z-2 font-display text-[27px] leading-[44px] tracking-[.05em]">AURELLE</a>
      <button ref={button} type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="relative z-2 hidden min-h-11 min-w-15 text-right narrow:block">
        {open ? "Close" : "Menu"}
      </button>
      <nav id="menu" ref={menu} aria-label="Main" className="nav-menu">
        {NAV.map((l) => (
          <a key={l.href} href={l.href} data-sections={l.sections.join(" ")} onClick={() => setOpen(false)} className="nav-link">{l.label}</a>
        ))}
      </nav>
    </header>
  );
}

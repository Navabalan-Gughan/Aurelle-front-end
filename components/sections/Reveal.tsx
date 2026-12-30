"use client";
import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import { holdReveal, pointReveal } from "@/lib/bridge";
import RiseTitle from "../ui/RiseTitle";

/** Core interaction 2: a liquid window that follows the pointer into the serum. */
export default function Reveal() {
  const area = useRef<HTMLDivElement>(null), idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const release = () => holdReveal({ down: false });
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    return () => {
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      clearTimeout(idle.current);
    };
  }, []);
  function peek(e: PointerEvent) {
    pointReveal(e.clientX, e.clientY);
    area.current!.style.setProperty("--mx", `${e.clientX}px`);
    area.current!.style.setProperty("--my", `${e.clientY}px`);
    clearTimeout(idle.current);
    if (e.pointerType === "touch") idle.current = setTimeout(() => holdReveal({ active: false }), 2600);
  }
  return (
    <section id="essence" data-scene="reveal" aria-labelledby="revealTitle" className="pin reveal [--len:200]">
      <div
        ref={area} data-cursor-hide className="view touch-pan-y"
        onPointerMove={peek} onPointerDown={(e) => { peek(e); holdReveal({ down: true }); }}
        onPointerLeave={(e) => { if (e.pointerType !== "touch") holdReveal({ active: false }); }}
      >
        <div aria-hidden="true" className="absolute inset-0 hidden nogl:block">
          <Image src="/images/exterior.jpg" alt="" fill sizes="100vw" className="object-cover" />
          <Image src="/images/interior.jpg" alt="" fill sizes="100vw" className="reveal-inside object-cover" />
        </div>
        <div className="pointer-events-none absolute bottom-(--pad) left-(--pad) text-[clamp(2.7rem,6.6vw,6.8rem)] tall:top-[72px] tall:bottom-auto tall:text-[clamp(2.1rem,9.6vw,4.6rem)] squat:text-[2.6rem]">
          <RiseTitle id="revealTitle" className="max-w-[5.6em] text-[1em] tall:max-w-[8.4em]">Move closer. Discover the essence.</RiseTitle>
        </div>
        <p className="pointer-events-none absolute right-(--pad) bottom-(--pad) w-[min(280px,26vw)] tall:bottom-[34px] tall:left-(--pad) tall:w-auto tall:max-w-none tall:text-center">
          <span className="touch:hidden">Move your cursor across the bottle. Press and hold to open it wider.</span>
          <span className="hidden touch:inline">Slide a finger across the bottle to look inside.</span>
        </p>
      </div>
    </section>
  );
}

"use client";
import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (prefersReducedMotion()) return void gsap.set("[data-intro]", { opacity: 1 });
    gsap.timeline({ defaults: { duration: 1.5, ease: "expo.out" }, delay: 0.35 })
      .fromTo("[data-intro=name]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12 })
      .fromTo("[data-intro=side]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12 }, 0.4);
  }, { scope: ref });
  return (
    <section ref={ref} id="top" data-scene="hero" className="pin hero [--len:125]">
      <div className="view shade">
        <div className="absolute bottom-(--pad) left-(--pad) tall:bottom-[190px]">
          <h1 data-intro="name" className="max-w-[7.5em] text-[clamp(2.3rem,3.9vw,4.2rem)] opacity-0 tall:max-w-none tall:text-[clamp(2.5rem,10.6vw,4.4rem)] squat:text-[2rem]">
            <span className="sr-only">AURELLE </span>The Radiance Serum
          </h1>
          <p data-intro="name" className="mt-3.5 text-[19px] text-champagne opacity-0 tall:mt-1.5 tall:text-[17px]">A new dimension of radiance.</p>
        </div>
        <div className="absolute right-(--pad) bottom-(--pad) grid w-[min(320px,30vw)] justify-items-start gap-6 tall:right-auto tall:bottom-7 tall:left-(--pad) tall:w-auto tall:gap-4">
          <p data-intro="side" className="opacity-0 tall:max-w-[38ch]">A golden facial serum, held as a single drop inside a block of solid crystal.</p>
          <div data-intro="side" className="opacity-0"><a className="btn" href="#experience" data-magnet><span>Explore experience</span></a></div>
        </div>
        <div aria-hidden="true" className="absolute bottom-0 left-1/2 h-[62px] w-px bg-linear-to-b from-transparent to-champagne/55 tall:right-[34px] tall:bottom-7 tall:left-auto">
          <i className="absolute top-0 -left-[3px] h-2.5 w-[7px] animate-fall bg-champagne [border-radius:50%_50%_50%_50%/72%_72%_34%_34%]" />
        </div>
      </div>
    </section>
  );
}

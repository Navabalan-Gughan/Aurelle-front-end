"use client";
import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { STILLS } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/gsap";
import Dialog from "../ui/Dialog";
import Icon from "../ui/Icon";

export default function Gallery() {
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const reel = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => reel.current?.scrollBy({ left: d * reel.current.clientWidth * 0.6, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  const step = (d: number) => setShown((i) => (i + d + STILLS.length) % STILLS.length);
  const key = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  const still = STILLS[shown];
  return (
    <section id="gallery" aria-labelledby="galTitle" className="bg-obsidian pt-[clamp(90px,15vh,170px)] pb-[clamp(70px,12vh,140px)]">
      <div className="flex items-end justify-between gap-6 px-(--pad) pb-[clamp(30px,6vh,64px)]">
        <h2 id="galTitle">Stills from the set</h2>
        <div className="flex">
          <button type="button" className="round-btn" aria-label="Previous stills" onClick={() => scroll(-1)}><Icon name="left" /></button>
          <button type="button" className="round-btn" aria-label="Next stills" onClick={() => scroll(1)}><Icon name="right" /></button>
        </div>
      </div>
      <div ref={reel} tabIndex={0} role="group" aria-label="Product stills" className="flex snap-x snap-proximity gap-[clamp(10px,1.2vw,20px)] overflow-x-auto px-(--pad) [scroll-padding-inline:var(--pad)] [scrollbar-width:none]">
        {STILLS.map((s, i) => (
          <button
            key={s.file} type="button" data-cursor="View" aria-label={`Enlarge: ${s.caption}`}
            className="group h-[clamp(320px,62vh,640px)] flex-none snap-start text-left even:pt-[7vh] tall:h-[clamp(300px,54vh,520px)] tall:even:pt-0"
            onClick={() => { setShown(i); setOpen(true); }}
          >
            <span className="relative block h-[calc(100%-40px)] overflow-hidden bg-[#171009]" style={{ aspectRatio: s.ratio }}>
              <Image src={`/images/${s.file}.jpg`} alt="" fill sizes={`${Math.round(600 * s.ratio)}px`} className="object-cover transition-transform duration-1400 ease-silk group-hover:scale-[1.045]" />
            </span>
            <span className="block text-[15px] leading-10 text-[#cdbfa9]">{s.caption}</span>
          </button>
        ))}
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} onKeyDown={key} aria-label="Enlarged still" className="h-dvh max-h-none w-screen max-w-none open:grid open:place-items-center">
        <figure data-backdrop="">
          <Image key={still.file} src={`/images/${still.file}.jpg`} alt={still.caption} width={still.ratio === 0.8 ? 1000 : still.ratio === 1 ? 1200 : 1650} height={still.ratio === 0.8 ? 1250 : still.ratio === 1 ? 1200 : 1100} sizes="90vw" className="m-auto h-auto max-h-[82dvh] w-auto max-w-[min(90vw,1500px)]" />
          <figcaption className="pt-4 text-center">{still.caption}</figcaption>
        </figure>
        <button type="button" aria-label="Previous still" className="round-btn absolute top-1/2 left-3.5 -mt-[26px] bg-obsidian/50" onClick={() => step(-1)}><Icon name="left" /></button>
        <button type="button" aria-label="Next still" className="round-btn absolute top-1/2 right-3.5 -mt-[26px] bg-obsidian/50" onClick={() => step(1)}><Icon name="right" /></button>
        <button type="button" aria-label="Close" className="round-btn absolute top-3.5 right-3.5 bg-obsidian/50" onClick={() => setOpen(false)}><Icon name="close" /></button>
      </Dialog>
    </section>
  );
}

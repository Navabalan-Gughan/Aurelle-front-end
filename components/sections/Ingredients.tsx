"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { setIngredient } from "@/lib/bridge";
import { INGREDIENTS } from "@/lib/content";

const STEP: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/** Core interaction 3: one particle system that flows between three ingredients. */
export default function Ingredients() {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  function choose(i: number, focus = false) {
    const next = (i + INGREDIENTS.length) % INGREDIENTS.length;
    setIngredient(next);
    setCurrent(next);
    if (focus) tabs.current[next]?.focus({ preventScroll: true });
  }
  function key(e: KeyboardEvent) {
    const d = STEP[e.key];
    if (!d) return;
    e.preventDefault();
    choose(current + d, true);
  }
  return (
    <section id="ingredients" data-scene="ingredients" data-i={current} aria-labelledby="ingTitle" className="pin ingredients [--len:190]">
      <div className="view">
        <div className="flex h-full max-w-[780px] flex-col items-start justify-center gap-[clamp(18px,3.4vh,38px)] tall:justify-end tall:gap-2.5 squat:gap-2">
          <h2 id="ingTitle" className="font-body text-[18px] leading-[1.4] tracking-normal text-champagne">Choose an ingredient</h2>
          <div role="tablist" aria-orientation="vertical" aria-labelledby="ingTitle" className="grid">
            {INGREDIENTS.map((it, i) => (
              <div key={it.name} className="name" data-on={i === current || undefined} role="presentation">
                <button
                  ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab${i}`} aria-selected={i === current} aria-controls={`ing${i}`}
                  tabIndex={i === current ? 0 : -1} onClick={() => choose(i)} onKeyDown={key}
                >{it.name}</button>
                <div className="desc" id={`ing${i}`} role="tabpanel" aria-labelledby={`tab${i}`}><div><p>{it.text}</p></div></div>
              </div>
            ))}
          </div>
          <button type="button" className="btn" data-magnet onClick={() => choose(current + 1)}><span>Next ingredient</span></button>
        </div>
      </div>
    </section>
  );
}

"use client";
import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent } from "react";
import { bridge, onFrame } from "@/lib/bridge";
import { SPOTS } from "@/lib/content";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import * as control from "@/lib/viewer-control";
import Icon from "../ui/Icon";
import RiseTitle from "../ui/RiseTitle";

function key(e: KeyboardEvent) {
  switch (e.key) {
    case "ArrowLeft": control.nudge(-1); break;
    case "ArrowRight": control.nudge(1); break;
    case "+":
    case "=": control.zoomBy(1.3); break;
    case "-": control.zoomBy(1 / 1.3); break;
    case "l":
    case "L": control.toggleLift(); break;
    case "Escape": control.reset(); break;
    default: return;
  }
  e.preventDefault();
}

/** Core interaction 1: rotate, zoom, inspect, and lift the dropper. */
export default function Viewer() {
  const { open, lifted } = useSyncExternalStore(control.subscribe, control.getSnapshot, () => control.INITIAL);
  const surface = useRef<HTMLDivElement>(null), note = useRef<HTMLDivElement>(null), dropBtn = useRef<HTMLButtonElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);

  // keep the hotspots attached to the glass
  useEffect(() => {
    let shown = false;
    return onFrame((stage) => {
      control.syncLift();
      const on = stage.state.view > 0.02;
      if (!on && !shown) return;
      shown = on;
      const top = surface.current!.getBoundingClientRect().top;
      SPOTS.forEach((h, i) => {
        const b = spots.current[i];
        if (!b) return;
        const q = stage.project(h.p, h.cap);
        b.style.transform = `translate(${q.x.toFixed(2)}px,${(q.y - top).toFixed(2)}px)`;
        b.toggleAttribute("data-on", control.spotVisible(i, q.facing, stage.state.view));
      });
      if (dropBtn.current) dropBtn.current.disabled = !stage.dropReady;
    });
  }, []);

  useGSAP(() => {
    if (open >= 0 && !prefersReducedMotion()) gsap.from(note.current, { opacity: 0, x: 30, duration: 0.7, ease: "expo.out" });
  }, { dependencies: [open], revertOnUpdate: true });

  return (
    <section id="experience" data-scene="viewer" aria-labelledby="viewerTitle" className="pin viewer [--len:170]">
      <div className={`view shade ${open >= 0 ? "[--shade:52%]" : "[--shade:74%]"}`}>
        <div
          ref={surface} tabIndex={0} role="application" data-cursor="Drag"
          aria-label="Interactive 3D bottle. Drag or use the left and right arrow keys to rotate, plus and minus to zoom, L to lift the dropper, Escape to reset."
          className="absolute inset-0 cursor-grab touch-pan-y select-none focus-visible:-outline-offset-8 active:cursor-grabbing nogl:hidden"
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (control.pointerDown(e)) e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => { e.currentTarget.style.cursor = control.pointerMove(e) ? "ns-resize" : ""; }}
          onPointerUp={control.pointerUp} onPointerCancel={control.pointerUp}
          onDoubleClick={(e) => control.toggleZoom(e.clientX, e.clientY)} onKeyDown={key}
        />
        <div className={`pointer-events-none relative max-w-[6.2em] text-[clamp(2.7rem,6.6vw,6.8rem)] transition-opacity duration-500 tall:max-w-none tall:text-[clamp(2.6rem,11.4vw,5rem)] squat:text-[2.6rem] ${open >= 0 ? "opacity-0" : ""}`}>
          <RiseTitle id="viewerTitle" className="text-[1em]">Turn it in the light</RiseTitle>
          <p className="mt-[22px] max-w-[28ch] text-[17px] tall:mt-2.5 tall:text-[16px] nogl:hidden">
            <span className="touch:hidden">Drag to rotate. Pull the cap upward to lift the dropper.</span>
            <span className="hidden touch:inline">Swipe to rotate. Pinch to look closer.</span>
          </p>
        </div>
        <div className="pointer-events-none absolute inset-0 nogl:hidden">
          {SPOTS.map((s, i) => (
            <button key={s.title} type="button" ref={(el) => { spots.current[i] = el; }} className="spot" aria-label={s.title} onClick={(e) => {
              control.inspect(i);
              // opened from the keyboard: this button is about to hide, so hand focus to the note
              if (e.detail === 0) requestAnimationFrame(() => note.current?.querySelector("button")?.focus({ preventScroll: true }));
            }}>
              <span>{s.title}</span>
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {open >= 0 && (
            <div ref={note} className="absolute top-1/2 right-(--pad) w-[min(320px,28vw)] [translate:0_-50%] tall:top-auto tall:bottom-26 tall:left-(--pad) tall:w-auto tall:pt-[18px] tall:[translate:none]">
              <h3 className="mb-3.5 text-[clamp(2rem,3vw,3rem)]">{SPOTS[open].title}</h3>
              <p className="tall:max-w-[40ch]">{SPOTS[open].text}</p>
              <button
                type="button" className="text-btn mt-[18px] tall:mt-1"
                onClick={() => {
                  const b = spots.current[open];
                  control.closeNote();
                  b?.toggleAttribute("data-on", true); // a hidden button cannot take focus
                  b?.focus({ preventScroll: true });
                }}
              >Close detail</button>
            </div>
          )}
        </div>
        <div role="group" aria-label="Bottle controls" className="pointer-events-none absolute inset-x-(--pad) bottom-(--pad) flex flex-wrap items-center gap-x-[18px] gap-y-3.5 *:pointer-events-auto tall:bottom-6 tall:gap-x-3 tall:gap-y-2.5 nogl:hidden">
          <button type="button" className={`btn tall:min-h-[50px] tall:px-5 ${open >= 0 ? "tall:hidden" : ""}`} aria-pressed={lifted} onClick={control.toggleLift}><span>{lifted ? "Replace the dropper" : "Lift the dropper"}</span></button>
          {lifted && <button ref={dropBtn} type="button" className="btn disabled:opacity-45 tall:min-h-[50px] tall:px-5" onClick={() => bridge.stage?.releaseDrop()}><span>Release a drop</span></button>}
          <span className="ml-auto flex rounded-[60px] border border-ivory/40">
            <button type="button" className="h-[50px] w-[52px] hover:text-champagne" aria-label="Zoom out" onClick={() => control.zoomBy(1 / 1.3)}><Icon name="minus" /></button>
            <button type="button" className="h-[50px] w-[52px] hover:text-champagne" aria-label="Zoom in" onClick={() => control.zoomBy(1.3)}><Icon name="plus" /></button>
          </span>
          <button type="button" className={`text-btn ${lifted ? "tall:hidden" : ""}`} onClick={control.reset}>Reset view</button>
        </div>
        <p className="absolute bottom-(--pad) left-(--pad) hidden nogl:block">Your browser has WebGL turned off, so this is a still of the bottle. Turn on hardware acceleration to rotate it.</p>
      </div>
    </section>
  );
}

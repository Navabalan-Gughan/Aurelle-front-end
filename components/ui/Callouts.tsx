"use client";
import { useEffect, useRef } from "react";
import { onFrame } from "@/lib/bridge";
import { CALLOUTS } from "@/lib/content";

/** Labels pinned to points on the moving bottle. */
export default function Callouts() {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = ref.current!, shot = list.closest(".shot")!;
    return onFrame((stage) => {
      if (!shot.hasAttribute("data-live") || stage.portrait) return;
      CALLOUTS.forEach((c, i) => {
        const q = stage.project(c.p, c.cap);
        (list.children[i] as HTMLElement).style.transform = `translate(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px)${c.left ? " translateX(-100%)" : ""}`;
      });
    });
  }, []);
  return <ul ref={ref} className="callouts">{CALLOUTS.map((c) => <li key={c.text} data-left={c.left || undefined}>{c.text}</li>)}</ul>;
}

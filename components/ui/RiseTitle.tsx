"use client";
import { useRef } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "@/lib/gsap";

/** A headline whose words rise into place the first time it is seen. */
export default function RiseTitle({ id, className, children }: { id: string; className?: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    if (prefersReducedMotion()) return;
    SplitText.create(ref.current, {
      type: "words", mask: "words", wordsClass: "word", autoSplit: true,
      onSplit: (split) =>
        gsap.from(split.words, {
          yPercent: 115, rotation: 4, transformOrigin: "0 100%", duration: 1.2, stagger: 0.07, ease: "expo.out",
          scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
        }),
    });
  }, { scope: ref });
  return <h2 id={id} ref={ref} className={className}>{children}</h2>;
}

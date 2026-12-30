"use client";
import { useEffect, useRef, type ComponentProps, type MouseEvent } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

type Props = Omit<ComponentProps<"dialog">, "open" | "onClose"> & { open: boolean; onClose: () => void };

/** A native modal: focus is trapped and handed back by the browser. Click outside the content to close. */
export default function Dialog({ open, onClose, children, ...rest }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    el.showModal();
    const tween = prefersReducedMotion() ? null : gsap.fromTo(el.firstElementChild, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.7, ease: "expo.out", clearProps: "all" });
    return () => {
      tween?.revert();
      el.close();
      opener?.focus({ preventScroll: true });
    };
  }, [open]);
  const outside = (e: MouseEvent) => {
    if (e.target === e.currentTarget || (e.target as Element).hasAttribute("data-backdrop")) onClose();
  };
  return (
    <dialog ref={ref} onClick={outside} onCancel={(e) => { e.preventDefault(); onClose(); }} {...rest}>
      {children}
    </dialog>
  );
}

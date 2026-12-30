"use client";
import { useState } from "react";
import { jumpTo } from "@/lib/scroll";
import Dialog from "../ui/Dialog";

export default function Finale() {
  const [open, setOpen] = useState(false);
  const back = () => {
    setOpen(false);
    // after the dialog has closed and handed focus back
    requestAnimationFrame(() => jumpTo(document.getElementById("experience")!));
  };
  return (
    <section id="finale" data-scene="finale" aria-labelledby="finTitle" className="pin finale [--len:140]">
      <div className="view shade flex flex-col items-center justify-end gap-[26px] text-center tall:pb-11">
        <h2 id="finTitle" className="relative z-1 text-[clamp(2.8rem,6vw,6.4rem)] squat:text-[2.6rem]"><span className="sr-only">AURELLE. </span>Keep the light close</h2>
        <button type="button" className="btn btn-solid z-1" data-magnet onClick={() => setOpen(true)}><span>Reserve your bottle</span></button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="resTitle" className="m-auto w-[min(560px,92vw)] text-ink">
        <div className="bg-ivory p-[clamp(28px,5vw,56px)]">
          <h2 id="resTitle" className="text-[clamp(2.2rem,5vw,3.4rem)]">This one is only made of light</h2>
          <p className="mt-5 mb-[30px] max-w-[42ch]">AURELLE is a fictional house, so there is no bottle to ship. The one on this page is yours to turn for as long as you like.</p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <button type="button" className="btn border-transparent bg-ink text-ivory" onClick={back}><span>Return to the bottle</span></button>
            <button type="button" className="text-btn" onClick={() => setOpen(false)}>Close</button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}

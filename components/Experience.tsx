"use client";
import { useEffect, useRef } from "react";
import { bridge, emitFrame, inputs } from "@/lib/bridge";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { clamp, damp, smooth } from "@/lib/math";
import { glideTo, jumpTo } from "@/lib/scroll";
import { FILMS, SCENES, type FilmName, type Keyframe, type SceneName } from "@/lib/shots";

const all = <T extends HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

type Film = { el: HTMLElement; name: FilmName; shots: HTMLElement[]; chapters: HTMLElement[]; top: number; len: number; last: number };

/** The canvas behind the page, and the one frame loop that drives everything on it. */
export default function Experience() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!, root = document.documentElement, reduced = prefersReducedMotion();
    const nav = document.getElementById("nav")!, gallery = document.getElementById("gallery")!;
    const lit = [document.getElementById("film")!, document.getElementById("product")!];
    const cleanup: (() => void)[] = [];
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(type, fn, { passive: true });
      cleanup.push(() => window.removeEventListener(type, fn));
    };
    let alive = true, booting = 0;

    /* ---- layout: ScrollTrigger measures the sections, the shot list becomes keyframes ---- */
    const links = all<HTMLAnchorElement>("a[data-sections]", nav);
    const sections = all("main > section");
    const triggers = new Map(sections.map((s) => [s, ScrollTrigger.create({ trigger: s, start: "top top", end: "bottom top" })]));
    const markers = sections.map((s) =>
      ScrollTrigger.create({
        trigger: s, start: "top 50%", end: "bottom 50%",
        onToggle: ({ isActive }) => {
          if (!isActive) return;
          for (const a of links) {
            if (a.dataset.sections!.split(" ").includes(s.id)) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          }
        },
      }),
    );
    const films: Film[] = all("[data-film]").map((f) => ({ el: f, name: f.dataset.film as FilmName, shots: all(".shot", f), chapters: all(".chapter", f), top: 0, len: 1, last: -1 }));
    // on portrait screens these carry a dark band whose lower edge must not show as they leave
    const shades = all(".shade").map((v) => ({ el: v, end: 0, on: 1 }));
    let keys: Keyframe[] = [], galleryTop = 0, galleryEnd = 0;

    function plan() {
      const vh = document.querySelector<HTMLElement>(".view")!.offsetHeight;
      const span = (s: HTMLElement) => ({ top: triggers.get(s)!.start, len: s.offsetHeight - vh });
      keys = [];
      for (const s of all("[data-scene]")) {
        const [a, b = a] = SCENES[s.dataset.scene as SceneName], { top, len } = span(s);
        keys.push({ pos: s.id === "top" ? 0 : top - vh * 0.08, shot: a }, { pos: top + len + vh * 0.04, shot: b });
      }
      for (const f of films) {
        Object.assign(f, span(f.el), { last: -1 });
        const n = f.shots.length;
        FILMS[f.name].forEach(([a, b], i) =>
          keys.push(
            { pos: f.top + f.len * (i ? (i + 0.16) / n : -0.01), shot: a },
            { pos: f.top + f.len * (i < n - 1 ? (i + 0.86) / n : 1), shot: b },
          ),
        );
      }
      for (const v of shades) v.end = span(v.el.parentElement!).top + span(v.el.parentElement!).len;
      galleryTop = triggers.get(gallery)!.start;
      galleryEnd = triggers.get(gallery)!.end;
      bridge.stage?.setKeys(keys);
    }
    ScrollTrigger.addEventListener("refresh", plan);
    ScrollTrigger.refresh();

    /* ---- the frame loop ---- */
    let playhead = window.scrollY, last = performance.now(), navY = playhead, ivory = -1;

    function playFilms() {
      for (const f of films) {
        const p = clamp((playhead - f.top) / f.len);
        if (p === f.last) continue;
        f.last = p;
        const n = f.shots.length;
        f.shots.forEach((s, i) => {
          const t = p * n - i;
          const o = t > -0.01 && t <= 1.001 ? (i ? smooth(0.1, 0.28, t) : 1) * (i < n - 1 ? 1 - smooth(0.78, 0.94, t) : 1) : 0;
          const live = o > 0.01;
          if (live || s.hasAttribute("data-live")) {
            s.style.setProperty("--o", o.toFixed(3));
            s.style.setProperty("--d", (0.5 - t).toFixed(3));
            s.toggleAttribute("data-live", live);
          }
          const c = f.chapters[i];
          c?.style.setProperty("--p", clamp(t).toFixed(3));
          c?.toggleAttribute("data-on", t >= 0 && (t < 1 || (i === n - 1 && t <= 1)));
        });
      }
    }

    function tick() {
      const now = performance.now(), ms = now - last;
      last = now;
      if (document.hidden) return;
      const y = window.scrollY, vh = window.innerHeight;
      // The page scrolls natively; the picture follows a softened copy of it, never far behind.
      playhead = reduced ? y : clamp(damp(playhead, y, 11, Math.min(ms, 80) / 1000), y - vh, y + vh);
      if (Math.abs(playhead - y) < 0.1) playhead = y;
      playFilms();

      for (const v of shades) {
        const on = 1 - smooth(0, 0.22, (y - v.end) / vh);
        if (on !== v.on) v.el.style.setProperty("--shade-on", (v.on = on).toFixed(3));
      }
      if (Math.abs(y - navY) > 6) {
        nav.toggleAttribute("data-away", y > navY && y > vh * 0.5);
        navY = y;
      }
      const { stage } = bridge;
      if (!stage) return void nav.removeAttribute("data-pale");
      if (y < galleryTop || y + vh > galleryEnd) {
        stage.frame(playhead, ms);
        const now = stage.state.ivory;
        if (Math.abs(now - ivory) > 0.004 || (now !== ivory && (now === 0 || now === 1))) {
          ivory = now;
          lit.forEach((s) => s.style.setProperty("--ivory-on", ivory.toFixed(3)));
        }
        emitFrame(stage);
      }
      nav.toggleAttribute("data-pale", ivory > 0.5 && y < galleryTop - 40);
    }
    // GSAP updates its own tweens before it calls ticker listeners, so this always sees fresh values.
    gsap.ticker.add(tick);

    /* ---- starting the 3D: the page is readable and scrollable before any of this runs ---- */
    function showStills() {
      bridge.stage = null;
      root.dataset.gl = "off";
      gsap.set(el, { opacity: 0 });
    }
    /** Median gap between animation frames while the page is still idle: the display's own pace. */
    const measureDisplay = () =>
      new Promise<number>((done) => {
        const gaps: number[] = [];
        let prev = 0;
        const step = (t: number) => {
          if (prev) gaps.push(t - prev);
          prev = t;
          if (gaps.length < 16 && alive) requestAnimationFrame(step);
          else done(gaps.sort((a, b) => a - b)[4] ?? 16.7);
        };
        requestAnimationFrame(step);
      });
    let current: { dispose(): void } | null = null;

    async function boot() {
      const id = ++booting;
      if (new URLSearchParams(location.search).has("nogl")) return showStills(); // preview the fallback with ?nogl
      try {
        const css = getComputedStyle(root);
        // next/font renames families, so the canvas-drawn labels ask the page what they are called
        const fonts = { display: css.getPropertyValue("--font-italiana").trim(), body: css.getPropertyValue("--font-hanken").trim() };
        const [{ Stage }, displayMs] = await Promise.all([
          import("@/lib/stage"),
          measureDisplay(),
          Promise.race([
            Promise.all([document.fonts.load(`40px ${fonts.display}`), document.fonts.load(`500 40px ${fonts.body}`), document.fonts.load(`400 40px ${fonts.body}`)]),
            new Promise((r) => setTimeout(r, 2500)),
          ]).catch(() => {}),
        ]);
        if (!alive || id !== booting) return;
        const stage = new Stage(el, {
          inputs, fonts, reduced, displayMs,
          onLost: () => { booting++; showStills(); },
          onRestored: () => { stage.dispose(true); void boot(); },
        });
        current = stage;
        await stage.prepare();
        if (!alive || id !== booting) return;
        stage.setKeys(keys);
        delete root.dataset.gl;
        bridge.stage = stage;
        last = performance.now();
        gsap.to(el, { opacity: 1, duration: 1.2, ease: "power1.inOut" });
        gsap.to(inputs, { intro: 1, duration: reduced || inputs.intro === 1 ? 0 : 3.4, ease: "none" });
      } catch (e) {
        if (process.env.NODE_ENV !== "production") console.warn("AURELLE: showing stills instead of WebGL.", e);
        if (alive && id === booting) showStills();
      }
    }
    void boot();

    /* ---- pointer: parallax, ripples, magnetic buttons ---- */
    let rippled = 0;
    on("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      inputs.ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
      inputs.ptr.y = 1 - (e.clientY / window.innerHeight) * 2;
      if (e.timeStamp - rippled > 260 && Math.abs(e.movementX) + Math.abs(e.movementY) > 5) {
        rippled = e.timeStamp;
        bridge.stage?.touchPool(e.clientX, e.clientY, 0.2);
      }
    });
    on("pointerdown", (e) => {
      if (e.target instanceof Element && e.target.closest("#top, #finale .view")) bridge.stage?.touchPool(e.clientX, e.clientY, 0.8);
    });
    if (!reduced && window.matchMedia("(hover: hover)").matches)
      for (const b of all("[data-magnet]")) {
        const x = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3" }), y = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3" });
        const pull = (e: PointerEvent) => {
          // measured without the button's own offset, or it would chase itself
          const r = b.getBoundingClientRect(), ox = Number(gsap.getProperty(b, "x")), oy = Number(gsap.getProperty(b, "y"));
          x((e.clientX - (r.left - ox) - r.width / 2) * 0.16);
          y((e.clientY - (r.top - oy) - r.height / 2) * 0.28);
        };
        const rest = () => { x(0); y(0); };
        b.addEventListener("pointermove", pull);
        b.addEventListener("pointerleave", rest);
        cleanup.push(() => {
          b.removeEventListener("pointermove", pull);
          b.removeEventListener("pointerleave", rest);
          gsap.killTweensOf(b);
          gsap.set(b, { clearProps: "transform" });
        });
      }

    /* ---- in-page links ---- */
    const follow = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      const to = a && document.getElementById(a.hash.slice(1));
      if (!a || !to) return;
      e.preventDefault();
      if (a.dataset.chapter) {
        const f = films[0];
        glideTo(f.top + (f.len * (Number(a.dataset.chapter) + 0.45)) / f.shots.length);
      } else jumpTo(to);
    };
    document.addEventListener("click", follow);

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refresh", plan);
      triggers.forEach((t) => t.kill());
      markers.forEach((t) => t.kill());
      document.removeEventListener("click", follow);
      cleanup.forEach((fn) => fn());
      gsap.killTweensOf([el, inputs, window]);
      bridge.stage = null;
      current?.dispose();
    };
  }, []);

  return <div ref={host} id="stage" aria-hidden="true" className="fixed inset-x-0 top-0 z-0 h-lvh opacity-0 [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:size-full [&>canvas]:max-w-none" />;
}

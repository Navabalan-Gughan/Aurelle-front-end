# AURELLE: The Radiance Serum

A cinematic product site for a fictional skincare house. Front-end only: Next.js, Tailwind CSS, GSAP, Three.js and custom GLSL.

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

It needs a browser with WebGL 2. Open `/?nogl` to preview what people see without it.

## How it fits together

One WebGL canvas sits behind the page. Sections are tall tracks with a sticky screen inside, and the scroll position moves the canvas through a list of shots.

```
app/                       layout, page, Tailwind theme and component styles
components/Experience.tsx  the frame loop, scroll keyframes, starting and stopping the 3D
components/sections/       one file per section
components/ui/             nav, cursor, dialog, headline, icons
lib/shots.ts               camera, bottle and light for every section
lib/content.ts             copy, hotspots, gallery
lib/viewer-control.ts      drag, pinch, zoom and dropper gestures
lib/bridge.ts              shared values between React and the stage
lib/stage/                 the Three.js scene
lib/shaders/               GLSL, lit by one shared studio() function
```

- `gsap.ticker` is the only frame loop. It moves the playhead, draws the 3D, then positions the DOM that follows it.
- Per-frame values never pass through React state.
- The canvas-drawn labels use the names `next/font` gives the fonts, read from CSS variables.

## Changing things

- **Bottle position and light per section:** `SCENES` and `FILMS` in `lib/shots.ts`. `m` holds the portrait values.
- **Section length:** the `[--len:…]` class on each section, in % of screen height.
- **Studio lighting and serum colour:** `studio()` and `SIGMA` in `lib/shaders/common.ts`.
- **Colours and fonts:** `@theme` in `app/globals.css`.

AURELLE is a concept. Ingredient text is visual storytelling, not treatment claims. Fonts are under the SIL OFL (see `fonts/`).
# Aurelle-front-end

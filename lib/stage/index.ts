/* The 3D stage: one renderer, one bottle, one fixed canvas behind the page.
   It is given scroll keyframes and blends between them. It owns no frame loop: the page's
   GSAP ticker calls frame(), so the 3D and the DOM always show the same moment. */
import * as THREE from "three";
import { clamp, damp, lerp, smooth } from "../math";
import { REST, type Keyframe, type StageState } from "../shots";
import type { Inputs } from "../bridge";
import { createKit, type Fonts, type Kit } from "./kit";
import { buildSet } from "./set";
import { buildBottle } from "./bottle";
import { buildDroplets } from "./droplets";
import { buildBotanical } from "./botanical";
import { buildParticles } from "./particles";
import { buildMacro } from "./macro";
import { buildPost } from "./post";
import { Quality } from "./quality";

const PROPS = Object.keys(REST) as (keyof StageState)[];
const FOV = 30, DISTANCE = 8.2;

export type StageOptions = {
  inputs: Inputs;
  fonts: Fonts;
  reduced: boolean;
  /** Time between frames the display allows, in ms. */
  displayMs: number;
  onLost: () => void;
  onRestored: () => void;
};
type ResolvedKey = { pos: number; wide: StageState; tall: StageState };

export class Stage {
  readonly canvas = document.createElement("canvas");
  readonly state: StageState = { ...REST };
  portrait = false;
  disposed = false;

  private readonly inputs: Inputs;
  private readonly reduced: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private readonly quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly kit: Kit;
  private readonly set: ReturnType<typeof buildSet>;
  private readonly bottle: ReturnType<typeof buildBottle>;
  private readonly ingredients = new THREE.Group();
  private readonly drops: ReturnType<typeof buildDroplets>;
  private readonly sprig: ReturnType<typeof buildBotanical>;
  private readonly particles: ReturnType<typeof buildParticles>;
  private readonly macro: ReturnType<typeof buildMacro>;
  private readonly post: ReturnType<typeof buildPost>;
  private readonly quality: Quality;
  private readonly baseDpr: number;
  private readonly observer: ResizeObserver;
  private readonly unlisten: () => void;

  private keys: ResolvedKey[] = [];
  private scroll = 0;
  private lastScroll = 0;
  private W = 1;
  private H = 1;
  private halfW = 4;
  private halfH = 2.2;
  private resizeAt = 0; // when a pending resize may be applied, 0 for none
  private qualityChanged = false;
  private readonly lean = { x: 0, y: 0 };
  private readonly mix = [1, 0, 0];
  private revealGrow = 0;
  private readonly fall = { phase: "idle" as "idle" | "grow" | "fall" | "rest", t: 0, v: 0 };
  private rippleIndex = 0;

  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly n = new THREE.Vector3();
  private readonly ndc = new THREE.Vector2();
  private readonly ray = new THREE.Raycaster();

  constructor(private readonly host: HTMLElement, opts: StageOptions) {
    this.inputs = opts.inputs;
    this.reduced = opts.reduced;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.baseDpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
    this.quality = new Quality(opts.displayMs);

    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, alpha: false, powerPreference: "high-performance" }));
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.autoClear = false;

    const { scene } = this;
    this.kit = createKit(opts.fonts);
    this.set = buildSet(this.kit, scene);
    this.bottle = buildBottle(this.kit, scene, { steps: small ? 28 : 36, aa: small ? 2 : 3 });
    scene.add(this.ingredients);
    this.drops = buildDroplets(this.kit, scene, this.ingredients);
    this.sprig = buildBotanical(this.kit, this.ingredients);
    this.particles = buildParticles(this.kit, scene, small ? 7000 : 15000, this.reduced);
    this.macro = buildMacro(this.kit, this.bottle.capMesh.geometry);
    this.post = buildPost(this.kit, renderer, this.quadCam);

    // While the floor renders its mirror image, swap in the cheap glass.
    const { pool } = this.set, { glassMesh, glassMat, glassMirrorMat } = this.bottle, mirror = pool.onBeforeRender;
    pool.onBeforeRender = (...args) => {
      glassMesh.material = glassMirrorMat;
      mirror.apply(pool, args);
      glassMesh.material = glassMat;
    };

    const lost = (e: Event) => {
      e.preventDefault();
      opts.onLost();
    };
    this.canvas.addEventListener("webglcontextlost", lost);
    this.canvas.addEventListener("webglcontextrestored", opts.onRestored);
    // Resizing clears the canvas, so it is only noted here and applied just before the next draw.
    this.observer = new ResizeObserver(() => {
      if (host.clientWidth !== this.W || host.clientHeight !== this.H) this.resizeAt = performance.now() + 90;
    });
    this.unlisten = () => {
      this.canvas.removeEventListener("webglcontextlost", lost);
      this.canvas.removeEventListener("webglcontextrestored", opts.onRestored);
      this.observer.disconnect();
    };

    host.append(this.canvas);
    this.resize();
    this.observer.observe(host);
  }

  /** Compiles every shader and uploads every mesh up front, so no scene stutters when it first appears. */
  async prepare() {
    const { renderer, scene, camera, quadCam, macro, post, bottle } = this;
    const jobs: Promise<unknown>[] = [];
    renderer.setRenderTarget(post.main);
    jobs.push(renderer.compileAsync(scene, camera), renderer.compileAsync(macro.scene, quadCam));
    bottle.glassMesh.material = bottle.glassMirrorMat;
    jobs.push(renderer.compileAsync(bottle.glassMesh, camera, scene));
    bottle.glassMesh.material = bottle.glassMat;
    renderer.setRenderTarget(post.inner);
    jobs.push(renderer.compileAsync(macro.innerBg, quadCam), renderer.compileAsync(macro.inner, camera));
    post.quad.material = post.blur;
    jobs.push(renderer.compileAsync(post.scene, quadCam));
    renderer.setRenderTarget(null);
    post.quad.material = post.compose;
    jobs.push(renderer.compileAsync(post.scene, quadCam));
    await Promise.all(jobs);
    if (this.disposed) return;

    // One tiny draw of everything, hidden objects included. Meshes and pipelines are created on first draw.
    post.resize(64, 64);
    this.set.pool.getRenderTarget().setSize(32, 32);
    const hidden: THREE.Object3D[] = [];
    for (const s of [scene, macro.scene])
      s.traverse((o) => {
        if (!o.visible) hidden.push(o);
        o.visible = true;
      });
    const culled: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (o.frustumCulled && o !== this.set.pool) {
        culled.push(o);
        o.frustumCulled = false;
      }
    });
    camera.position.set(0, 0.34, DISTANCE);
    camera.updateMatrixWorld();
    renderer.setRenderTarget(post.main);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.render(macro.scene, quadCam);
    this.drawInner();
    post.finish();
    hidden.forEach((o) => (o.visible = false));
    culled.forEach((o) => (o.frustumCulled = true));
    this.resize();
  }

  setKeys(list: Keyframe[]) {
    this.keys = list
      .map(({ pos, shot: { m, ...s } }) => ({ pos, wide: { ...REST, ...s }, tall: { ...REST, ...s, ...m } }))
      .sort((a, b) => a.pos - b.pos);
  }

  /** Draws one moment. `scroll` is the smoothed scroll position in px, `ms` the real time since the last frame. */
  frame(scroll: number, ms: number) {
    const now = performance.now();
    if (this.qualityChanged || (this.resizeAt && now >= this.resizeAt)) this.resize();
    this.lastScroll = this.scroll;
    this.scroll = scroll;
    this.update(Math.min(ms / 1000, 0.08));
    this.draw();
    const busy = Math.abs(this.scroll - this.lastScroll) > 0.5 || this.inputs.view.dragging;
    if (this.quality.sample(ms, busy)) this.qualityChanged = true;
  }

  private resize() {
    this.resizeAt = 0;
    this.qualityChanged = false;
    const W = (this.W = this.host.clientWidth || window.innerWidth), H = (this.H = this.host.clientHeight || window.innerHeight);
    const aspect = W / H, dpr = this.baseDpr * this.quality.scale;
    this.portrait = aspect < 0.95;
    this.kit.shared.uNarrow.value = this.portrait ? 3.2 : 1;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.kit.aspect.value = aspect;
    this.halfH = DISTANCE * Math.tan((FOV / 2) * (Math.PI / 180));
    this.halfW = this.halfH * aspect;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    this.post.resize(w, h);
    this.set.pool.getRenderTarget().setSize(Math.round(w * 0.5), Math.round(h * 0.5));
    this.particles.uniforms.uPix.value = (dpr * H) / 900;
  }

  private sample() {
    const { keys, scroll, state } = this;
    if (!keys.length) return;
    let i = 0;
    while (i < keys.length - 1 && scroll >= keys[i + 1].pos) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const t = a === b ? 0 : smooth(0, 1, (scroll - a.pos) / Math.max(1, b.pos - a.pos));
    const from = this.portrait ? a.tall : a.wide, to = this.portrait ? b.tall : b.wide;
    for (const k of PROPS) state[k] = lerp(from[k], to[k], t);
  }

  private ripple(x: number, z: number, amp: number) {
    this.set.ripples[this.rippleIndex].set(x, z, this.kit.shared.uTime.value, amp);
    this.rippleIndex = (this.rippleIndex + 1) % this.set.ripples.length;
  }

  private update(dt: number) {
    this.sample();
    const { state: s, inputs, reduced, portrait, halfW: hw, halfH: hh, lean, camera, kit, mix } = this;
    const U = kit.shared, { intro, ptr } = inputs;
    if (!reduced) U.uTime.value += dt;
    const time = U.uTime.value;

    const li = smooth(0, 0.55, intro), gl = smooth(0.25, 0.95, intro);
    lean.x = damp(lean.x, reduced ? 0 : ptr.x, 3, dt);
    lean.y = damp(lean.y, reduced ? 0 : ptr.y, 3, dt);

    // light
    U.uIvory.value = s.ivory;
    U.uKey.value = s.key * li;
    U.uRim.value = s.rim * smooth(0, 0.3, intro);
    for (let i = 0; i < 3; i++) mix[i] = damp(mix[i], i === inputs.ingredient ? 1 : 0, 2.6, dt);
    const w = mix, k = s.ing;
    U.uGlow.value.set(
      lerp(s.r, w[0] + 0.46 * w[1] + 0.52 * w[2], k),
      lerp(s.g, 0.36 * w[0] + 0.52 * w[1] + 0.42 * w[2], k),
      lerp(s.b, 0.04 * w[0] + 0.54 * w[1] + 0.12 * w[2], k),
    );
    U.uGlowI.value = s.glow * gl;
    U.uSweep.value = s.sweep + (1 - smooth(0, 1, intro)) * -0.9 + lean.x * 0.1;
    this.set.beam.value = s.beam * gl;
    kit.rise.value = s.rise;

    // the camera leans with the pointer
    camera.position.set(lean.x * 0.32, 0.34 + lean.y * 0.14, DISTANCE);
    camera.lookAt(0, 0.02, 0);
    camera.updateMatrixWorld();

    this.updateViewer(dt);
    this.updateBottle(dt, time, gl);

    // droplets drift upward with the scroll, nearer ones faster
    const f = this.drops.floaters, m = this.m;
    f.mesh.visible = s.drops > 0.01;
    f.show.value = s.drops * gl;
    if (f.mesh.visible) {
      f.items.forEach((d, i) => {
        const depth = 0.5 + (d.z + 1.4) * 0.4;
        const y = d.y * hh * 1.05 + Math.sin(time * 0.35 + d.seed * 6.28) * 0.09 + (this.scroll / this.H) * 0.55 * depth + 9 * hh;
        m.makeScale(d.r, d.r, d.r);
        m.setPosition(d.x * hw * (portrait ? 1.25 : 0.92) + lean.x * -0.12 * depth, (y % (2.4 * hh)) - 1.2 * hh + 0.1, d.z);
        f.mesh.setMatrixAt(i, m);
      });
      f.mesh.instanceMatrix.needsUpdate = true;
    }

    this.updateIngredients(time);
    this.updateReveal(dt, time);

    const { layers } = this.macro;
    for (const key of ["ess", "tex", "smear"] as const) {
      layers[key].uOp.value = s[key];
      layers[key].mesh.visible = s[key] > 0.004;
    }
    this.macro.smearGo.value = s.smearGo;
  }

  private updateViewer(dt: number) {
    const V = this.inputs.view;
    if (!V.dragging) {
      if (V.ryT !== null) {
        V.ry = damp(V.ry, V.ryT, 4, dt);
        V.rx = damp(V.rx, V.rxT, 4, dt);
        V.vy = 0;
      } else {
        V.ry += V.vy * dt;
        V.vy *= Math.exp(-2.1 * dt);
        V.rx = damp(V.rx, 0, 1.3, dt);
      }
    }
    V.zoom = damp(V.zoom, V.zoomT, 4.5, dt);
    V.focus = damp(V.focus, V.focusT, 4, dt);
    V.fy = damp(V.fy, V.fyT, 4.5, dt);
    V.aside = damp(V.aside, V.asideT, 4, dt);
    V.lift = damp(V.lift, V.liftT, V.dragLift ? 22 : 2.1, dt);
    if (Math.abs(V.lift - V.liftT) < 0.002) V.lift = V.liftT;
    if (this.state.view < 0.02 && V.liftT && !V.dragLift) V.liftT = 0;
  }

  private updateBottle(dt: number, time: number, gl: number) {
    const { state: s, reduced, portrait, halfW: hw, halfH: hh, lean, kit } = this;
    const V = this.inputs.view, on = s.view, { group, cap, glassUniforms, box } = this.bottle;
    const lift = clamp(s.lift + V.lift * on), open = V.lift * on;
    const bob = reduced ? 0 : Math.sin(time * 0.7) * 0.035 * s.sway;
    const sc = s.s * lerp(1, V.zoom, on) * lerp(1, portrait ? 0.66 : 0.7, smooth(0.1, 0.8, open) * (1 - V.focus));
    const ry = s.ry + V.ry * on + (reduced ? 0 : Math.sin(time * 0.32) * 0.16 * s.sway * (1 - on * 0.6)) + lean.x * 0.1 * s.sway;
    group.position.set(
      (s.x - (portrait ? 0 : 0.24 * V.aside * on)) * hw - smooth(0.4, 1, open) * (portrait ? 0.42 : 0.5) * (1 - V.focus),
      lerp(s.y - smooth(0, 0.7, open) * (portrait ? 0.45 : 0.5), -V.fy * sc, V.focus * on) + bob,
      0,
    );
    group.rotation.set(s.rx + V.rx * on, ry, s.rz + (reduced ? 0 : Math.sin(time * 0.5) * 0.012 * s.sway));
    group.scale.setScalar(sc);
    // the cap rises straight up, then swings aside
    const up = smooth(0, 0.62, lift) * 1.5, aside = smooth(0.5, 1, lift) * 1.12 * s.side;
    cap.position.set(Math.cos(ry) * aside, up - smooth(0.6, 1, lift) * 0.12, Math.sin(ry) * aside);
    glassUniforms.uTip.value = -0.3 + up;
    glassUniforms.uSlosh.value = clamp(Math.abs(V.vy) * 0.12 * on + smooth(0, 0.3, lift) * (1 - smooth(0.3, 0.8, lift)) * 0.5, 0, 0.6);
    glassUniforms.uLit.value = 0.3 + 0.42 * s.glow * gl + s.ivory * -0.3;
    group.updateMatrixWorld(true);
    const covered = Math.max(s.ess, s.tex, s.smear) >= 0.995; // a macro layer hides everything
    group.visible = group.position.y - 2 * sc < hh * 1.3 && !covered;
    this.updateFall(dt, lift);

    // floor and wordmark
    const { pool, poolUniforms, word } = this.set, { uWordA, uWordZ, uWordRect } = kit.word;
    pool.visible = s.pool > 0.01 && !covered;
    pool.position.y = s.poolY;
    poolUniforms.uAlpha.value = s.pool;
    poolUniforms.uFoot.value.set(group.position.x, 0, group.visible ? sc * 1.05 : 0, 0);
    const ww = ((hw * (DISTANCE - uWordZ.value)) / DISTANCE) * 0.965, wh = (ww * 1060) / 4096, wy = portrait ? 1.72 : 0.42;
    uWordA.value = s.word * smooth(0.35, 1, this.inputs.intro);
    word.visible = uWordA.value > 0.004;
    word.position.set(0, wy, uWordZ.value);
    word.scale.set(ww * 2, wh * 2, 1);
    uWordRect.value.set(0, wy, ww, wh);

    box.visible = s.box > 0.01;
    if (box.visible) {
      box.position.set(group.position.x - 1.75 * sc, group.position.y + 0.48 * sc, -0.9 * sc);
      box.rotation.set(0, 0.42 + s.ry * 0.2, 0);
      box.scale.setScalar(sc * s.box);
    }
  }

  /** A drop forms at the tip, stretches, lets go, and strikes the pool. */
  private updateFall(dt: number, lift: number) {
    const { fall: F, set } = this, { fall: mesh, fallUniforms, cap, group } = this.bottle;
    if (lift <= 0.93) {
      F.phase = "idle";
      F.t = 0;
      mesh.visible = false;
      return;
    }
    if (F.phase === "idle") {
      F.phase = "grow";
      F.t = 0;
    }
    F.t += dt;
    const R = 0.088 * group.scale.x;
    if (F.phase === "grow") {
      const g = smooth(0, 1.7, F.t);
      mesh.visible = g > 0.02;
      mesh.scale.setScalar(R * (0.25 + 0.75 * g) * Math.max(g, 0.02) ** 0.2);
      mesh.position.set(0, -0.3, 0).applyMatrix4(cap.matrixWorld);
      mesh.position.y -= R * 0.8 * g;
      fallUniforms.uTear.value = 0.25 + 0.75 * smooth(1.1, 1.9, F.t);
      if (F.t > 1.95) {
        F.phase = "fall";
        F.v = 0;
        F.t = 0;
      }
    } else if (F.phase === "fall") {
      F.v += 6.2 * dt;
      mesh.position.y -= F.v * dt;
      fallUniforms.uTear.value = lerp(1, 0.12, smooth(0, 0.35, F.t));
      if (mesh.position.y < set.pool.position.y + R * 0.4) {
        this.ripple(mesh.position.x, mesh.position.z, 1);
        F.phase = "rest";
        F.t = 0;
        mesh.visible = false;
      }
    } else if (this.state.dropping > 0.5 && F.t > 1.6) {
      F.phase = "grow";
      F.t = 0;
    }
  }

  private updateIngredients(time: number) {
    const { state: s, mix: w, lean, portrait, halfW: hw, halfH: hh, ingredients: g, m } = this;
    const { beads, core } = this.drops, { points, uniforms } = this.particles, { group } = this.bottle;
    g.visible = s.ing > 0.01;
    if (g.visible) {
      g.position.set(portrait ? 0 : hw * 0.3, (portrait ? hh * 0.3 : 0) + (1 - s.ing) * -0.8, 0);
      g.scale.setScalar((portrait ? 0.62 : 1) * (0.86 + 0.14 * s.ing));
      g.rotation.set(lean.y * 0.12, lean.x * 0.28, 0);
      beads.mesh.visible = w[1] > 0.01;
      beads.show.value = smooth(0.05, 0.95, w[1]) * s.ing;
      if (beads.mesh.visible) {
        beads.items.forEach((d, i) => {
          const y = ((d.k * 5.2 + time * 0.07) % 5.2) - 2.6, a = y * 1.75 + d.strand * Math.PI + time * 0.22;
          const r = d.r * (smooth(2.6, 1.9, Math.abs(y)) || 0.001);
          m.makeScale(r, r, r);
          m.setPosition(Math.cos(a) * (0.74 + d.off), y, -Math.sin(a) * (0.74 + d.off));
          beads.mesh.setMatrixAt(i, m);
        });
        beads.mesh.instanceMatrix.needsUpdate = true;
      }
      core.mesh.visible = w[0] > 0.01;
      core.show.value = smooth(0.1, 1, w[0]) * s.ing;
      this.sprig.group.visible = w[2] > 0.01;
      this.sprig.grow.value = smooth(0.02, 1, w[2]) * s.ing;
      this.sprig.group.rotation.y = this.reduced ? 0.2 : Math.sin(time * 0.22) * 0.35;
    }
    const amount = Math.max(s.ing, s.orbit, s.reveal * 0.7);
    points.visible = amount > 0.01;
    uniforms.uAmt.value = amount * (s.orbit > s.ing ? 0.62 : lerp(0.55, 0.8, w[0]));
    if (s.ing >= s.orbit && s.ing > 0.01) {
      points.position.copy(g.position);
      points.scale.copy(g.scale);
      points.rotation.copy(g.rotation);
      uniforms.uW.value.set(w[0], w[1], w[2], 0);
    } else {
      const sc = group.scale.x;
      points.position.copy(group.position);
      points.position.y += 0.1 * sc;
      points.scale.setScalar(sc * (portrait ? 0.72 : 1));
      points.rotation.set(0, 0, 0);
      uniforms.uW.value.set(0, 0, 0, 1);
    }
  }

  /** A chain of points trails the cursor like a viscous thread. Left alone, it wanders. */
  private updateReveal(dt: number, time: number) {
    const R = this.inputs.reveal, { points, uniforms } = this.post, aspect = this.W / this.H;
    let tx = R.x, ty = R.y;
    if (!R.active && !this.reduced) {
      tx = Math.sin(time * 0.43) * 0.2 * Math.min(aspect, 1.2);
      ty = Math.sin(time * 0.61 + 1) * 0.24;
    }
    points.forEach((p, i) => {
      const k = i ? 9 - i * 0.8 : R.active ? 11 : 2.5;
      p.x = damp(p.x, i ? points[i - 1].x : tx, k, dt);
      p.y = damp(p.y, i ? points[i - 1].y : ty, k, dt);
    });
    this.revealGrow = damp(this.revealGrow, R.active ? (R.down ? 1.35 : 1) : 0.74, 4, dt);
    uniforms.uSize.value = this.revealGrow * (this.portrait ? 0.15 : 0.205);
    uniforms.uReveal.value = smooth(0.35, 1, this.state.reveal);
  }

  /** The hidden world: same camera and bottle matrix as the outer one, so the two line up exactly. */
  private drawInner() {
    const { renderer, macro, camera, quadCam, bottle, post } = this, { group } = bottle, { points } = this.particles;
    macro.ghost.matrix.copy(group.matrixWorld);
    macro.ghost.matrixWorldNeedsUpdate = true;
    const c = this.v.set(group.position.x, group.position.y + 0.2 * group.scale.x, 0).project(camera);
    macro.scienceCentre.value.set((c.x * this.W) / this.H, c.y);
    renderer.setRenderTarget(post.inner);
    renderer.clear();
    renderer.render(macro.innerBg, quadCam);
    renderer.render(macro.inner, camera);
    // The particles visit for the second draw. Everything here is additive, so drawing the
    // x-ray bottle in both passes is what gives its lines their brightness.
    macro.inner.add(points);
    renderer.render(macro.inner, camera);
    this.scene.add(points);
  }

  private draw() {
    const { state: s, renderer, macro, post } = this, { points } = this.particles;
    const insideOnly = points.visible && s.reveal > s.orbit && s.reveal > s.ing;
    if (insideOnly) points.visible = false;
    renderer.setRenderTarget(post.main);
    renderer.clear();
    if (Math.max(s.ess, s.tex, s.smear) < 0.995) renderer.render(this.scene, this.camera);
    if (s.ess > 0.004 || s.tex > 0.004 || s.smear > 0.004) renderer.render(macro.scene, this.quadCam);
    if (insideOnly) points.visible = true;
    // the mask starts to open at .35, so there is nothing to see before that
    if (s.reveal > 0.34) this.drawInner();
    post.finish();
  }

  /** Screen position of a point given in bottle space. */
  project(p: readonly number[], onCap: boolean) {
    const v = this.v.set(p[0], p[1], p[2]).applyMatrix4((onCap ? this.bottle.cap : this.bottle.group).matrixWorld);
    const n = this.n.set(p[0], 0, p[2]);
    const facing = n.lengthSq() ? n.normalize().applyQuaternion(this.bottle.group.quaternion).z : 1;
    v.project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.W, y: (-v.y * 0.5 + 0.5) * this.H, facing };
  }

  private aim(px: number, py: number) {
    this.ray.setFromCamera(this.ndc.set((px / this.W) * 2 - 1, 1 - (py / this.H) * 2), this.camera);
  }
  isOnCap(px: number, py: number) {
    this.aim(px, py);
    return this.ray.intersectObject(this.bottle.capMesh).length > 0;
  }
  /** Disturbs the pool where the pointer meets it. */
  touchPool(px: number, py: number, amp: number) {
    if (this.reduced || this.state.pool < 0.5) return;
    this.aim(px, py);
    const { origin: o, direction: d } = this.ray.ray, t = (this.set.pool.position.y - o.y) / d.y;
    if (t > 0 && t < 22) this.ripple(o.x + d.x * t, o.z + d.z * t, amp);
  }

  get dropReady() {
    return this.fall.phase === "rest";
  }
  releaseDrop() {
    if (!this.dropReady) return;
    this.fall.phase = "grow";
    this.fall.t = 0;
  }

  /** Pass `lost` when the WebGL context died: its GPU objects are already gone and must not be freed twice. */
  dispose(lost = false) {
    if (this.disposed) return;
    this.disposed = true;
    this.unlisten();
    if (!lost) this.free();
    this.renderer.forceContextLoss(); // browsers allow only a few live contexts
    this.canvas.remove();
  }

  private free() {
    const { macro } = this;
    for (const s of [this.scene, macro.scene, macro.inner, macro.innerBg])
      s.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    this.bottle.glassMirrorMat.dispose();
    this.set.pool.dispose();
    this.kit.textures.forEach((t) => t.dispose());
    this.post.dispose();
    this.renderer.dispose();
  }
}

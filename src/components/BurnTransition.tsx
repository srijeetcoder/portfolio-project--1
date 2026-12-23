import { useEffect, useRef } from 'react';

/**
 * Burnt page transition matching the reference video mechanics:
 * the NEW page is revealed inside a gooey blob that grows out of the
 * clicked nav item. A scalar field (distance from origin warped by
 * value-noise fbm) is contoured with marching squares; the contour is
 * the clip-path of the incoming page, and the same contour stroked
 * with a translucent red band + hot core gives the burnt glowing rim.
 * Single phase, 1.1s, sine.inOut. Old page sits static underneath;
 * nav stays above. No cover/reveal, no label.
 *
 * 60fps notes (profiled 2026-12-23): the original built a ~21,700-char
 * clip-path every frame (13px grid + two Chaikin passes ≈ 1,600
 * points) and repainted the full incoming page through it, while both
 * pages' videos/shaders/CSS animations kept running — long tasks of
 * 60–180ms and median frames of 33–167ms in headless Chromium.
 * Now: 22px grid, one Chaikin pass, point decimation and integer
 * coordinates bring the path to ~3k chars; contour frames are cached
 * per viewport/origin bucket and pre-warmed on idle for the nav
 * items, so a click usually does zero contour maths; videos are
 * paused and `data-loader-active` trips the existing motion-pause
 * runtime (shaders, ribbon gallery and Lenis all stop) for the burn.
 */

type Field = { f: Float32Array; gx: number; gy: number; cell: number; min: number; max: number };

function hash(x: number, y: number) {
  const fract = (v: number) => v - Math.floor(v);
  let r = fract(0.1031 * x), o = fract(0.1031 * y), i = fract(0.1031 * x);
  const a = r * (o + 33.33) + o * (i + 33.33) + i * (r + 33.33);
  return fract(((r += a) + (o += a)) * (i += a));
}
function noise(x: number, y: number) {
  const nx = Math.floor(x), ny = Math.floor(y);
  let fx = x - nx, fy = y - ny;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(nx, ny), b = hash(nx + 1, ny), c = hash(nx, ny + 1), d = hash(nx + 1, ny + 1);
  return a + (b - a) * fx + (c + (d - c) * fx - (a + (b - a) * fx)) * fy;
}
function fbm(x: number, y: number) {
  let n = 0.5 * noise(x, y);
  [x, y] = [1.6 * x - 1.2 * y, 1.2 * x + 1.6 * y];
  n += 0.25 * noise(x, y);
  [x, y] = [1.6 * x - 1.2 * y, 1.2 * x + 1.6 * y];
  return (n += 0.125 * noise(x, y)) / 0.875;
}

const MARGIN = 160; // field extends past the viewport so the rim never strokes the screen edges (no red frame)
function buildField(w: number, h: number, cell: number, ox: number, oy: number): Field {
  const gx = Math.ceil((w + 2 * MARGIN) / cell) + 3, gy = Math.ceil((h + 2 * MARGIN) / cell) + 3;
  const f = new Float32Array(gx * gy);
  const cx = (ox / h), cy = 1 - oy / h, mn = Math.min(w, h);
  let min = Infinity, max = -Infinity;
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    const m = j * gx + i;
    if (i === 0 || j === 0 || i === gx - 1 || j === gy - 1) { f[m] = 4; continue; }
    const px = (i - 1) * cell - MARGIN, py = (j - 1) * cell - MARGIN;
    const vx = px / h, vy = (h - py) / h, bx = px / mn, by = (h - py) / mn;
    let d = Math.hypot(vx - cx, vy - cy);
    const warp = (fbm(1.15 * bx + 3.1 * cx, 1.15 * by + 3.1 * cy) - 0.5) * 2.4;
    const fine = noise(6 * bx - 5 * cx, 6 * by - 5 * cy) - 0.5;
    const ramp = Math.min(1, Math.max(0, d / 0.35));
    d += (warp * 0.34 + 0.03 * fine) * (ramp * ramp * (3 - 2 * ramp));
    f[m] = d; if (d < min) min = d; if (d > max) max = d;
  }
  return { f, gx, gy, cell, min, max };
}

// Marching squares: contour segments at threshold t, chained into loops.
// Corner bits: TL=8, TR=4, BR=2, BL=1 (inside = field below threshold).
// Edges: 0 top, 1 right, 2 bottom, 3 left. Each segment must separate the
// inside corners from the outside corners of its cell — a rotated table
// here produces invisible fragments instead of a growing blob.
// Numeric point keys (no template strings) keep this allocation-light.
const CASES: number[][][] = [
  [], [[3, 2]], [[1, 2]], [[3, 1]], [[0, 1]], [], [[0, 2]], [[0, 3]],
  [[0, 3]], [[0, 2]], [], [[0, 1]], [[3, 1]], [[1, 2]], [[3, 2]], [],
];
function contour(field: Field, t: number): string {
  const { f, gx, gy, cell } = field;
  const pts = new Map<number, [number, number]>();
  // key: ((j * gx + i) << 1) | (horiz ? 1 : 0)
  const pt = (i: number, j: number, horiz: boolean): number => {
    const key = ((j * gx + i) << 1) | (horiz ? 1 : 0);
    if (!pts.has(key)) {
      const a = t - f[j * gx + i];
      const b = horiz ? t - f[j * gx + i + 1] : t - f[(j + 1) * gx + i];
      const u = a / (a - b);
      pts.set(key, horiz ? [(i - 1 + u) * cell - MARGIN, (j - 1) * cell - MARGIN] : [(i - 1) * cell - MARGIN, (j - 1 + u) * cell - MARGIN]);
    }
    return key;
  };
  const adj = new Map<number, number[]>();
  const link = (a: number, b: number) => {
    const la = adj.get(a); if (la) la.push(b); else adj.set(a, [b]);
    const lb = adj.get(b); if (lb) lb.push(a); else adj.set(b, [a]);
  };
  const edgePt = (i: number, j: number, e: number) =>
    e === 0 ? pt(i, j, true) : e === 1 ? pt(i + 1, j, false) : e === 2 ? pt(i, j + 1, true) : pt(i, j, false);
  for (let j = 0; j < gy - 1; j++) for (let i = 0; i < gx - 1; i++) {
    const tl = f[j * gx + i], tr = f[j * gx + i + 1], br = f[(j + 1) * gx + i + 1], bl = f[(j + 1) * gx + i];
    let idx = 0;
    if (t > tl) idx |= 8;
    if (t > tr) idx |= 4;
    if (t > br) idx |= 2;
    if (t > bl) idx |= 1;
    if (idx === 0 || idx === 15) continue;
    if (idx === 5 || idx === 10) { // saddle: decide by centre
      const c = (tl + tr + br + bl) / 4;
      const pairs = (idx === 5) === (t > c) ? [[3, 0], [1, 2]] : [[0, 1], [3, 2]];
      for (const [a, b] of pairs) link(edgePt(i, j, a), edgePt(i, j, b));
    } else {
      for (const [a, b] of CASES[idx]) link(edgePt(i, j, a), edgePt(i, j, b));
    }
  }
  let d = '';
  const used = new Set<number>();
  for (const start of adj.keys()) {
    if (used.has(start)) continue;
    const loop: number[] = [start]; used.add(start);
    let prev = -1, cur = start;
    for (;;) {
      const next = (adj.get(cur) || []).find((n) => n !== prev && !used.has(n));
      if (next === undefined) break;
      loop.push(next); used.add(next); prev = cur; cur = next;
    }
    if (loop.length < 3) continue;
    const raw = loop.map(k => pts.get(k)!);
    // One Chaikin pass: smooth liquid edge without quadrupling points.
    const poly: [number, number][] = [];
    for (let n = 0; n < raw.length; n++) {
      const [x1, y1] = raw[n], [x2, y2] = raw[(n + 1) % raw.length];
      poly.push([x1 * .75 + x2 * .25, y1 * .75 + y2 * .25], [x1 * .25 + x2 * .75, y1 * .25 + y2 * .75]);
    }
    // Decimate points closer than ~7px: invisible at this scale, but
    // every dropped point is clip-mask raster the browser skips.
    let lastX = Infinity, lastY = Infinity, first = true;
    for (const [x, y] of poly) {
      const dx = x - lastX, dy = y - lastY;
      if (!first && dx * dx + dy * dy < 49) continue;
      d += `${first ? 'M' : 'L'}${Math.round(x)} ${Math.round(y)}`;
      lastX = x; lastY = y; first = false;
    }
    d += 'Z';
  }
  return d;
}

// --- Contour frame cache -------------------------------------------------
// Progress is quantised to STEPS frames (<=15.3ms apart at 60fps, so no
// visible stepping). Frames are cached by viewport + origin bucket and
// pre-warmed on idle for the nav items, making the common click path
// pure string lookups. A cache miss computes frames on the fly and
// fills the cache for next time.
const STEPS = 72;
const frameCache = new Map<string, (string | undefined)[]>();
// Bounded LRU: each entry is 73 contour strings; an unbounded cache
// keyed by viewport size grew forever across window resizes.
const CACHE_LIMIT = 6;
function cacheSet(key: string, frames: (string | undefined)[]) {
  frameCache.delete(key);
  frameCache.set(key, frames);
  while (frameCache.size > CACHE_LIMIT) {
    const oldest = frameCache.keys().next().value as string;
    frameCache.delete(oldest);
  }
}
const bucket = (v: number) => Math.round(v / 48) * 48;
function cacheKey(w: number, h: number, cell: number, ox: number, oy: number) {
  return `${w}x${h}:${cell}:${bucket(ox)},${bucket(oy)}`;
}
function frameAt(field: Field, step: number): string {
  const raw = step / STEPS;
  const p = 0.5 - 0.5 * Math.cos(Math.PI * raw); // sine.inOut
  // Start ABOVE the field minimum: the blob (and its black wave rim)
  // exists on the very first frame around the click point, like the
  // reference, instead of appearing ~120ms in once the threshold
  // crosses the minimum.
  const t0 = field.min + 0.13;
  const t = t0 + (field.max + 0.1 - t0) * p;
  return contour(field, t);
}

/** Precompute burn frames for the nav origins during idle time. */
export function warmBurnFrames(origins: { x: number; y: number }[], lowEnd: boolean) {
  const w = innerWidth, h = innerHeight, cell = lowEnd ? 30 : 22;
  const idle = window.requestIdleCallback ?? ((cb: (d: IdleDeadline) => void) => window.setTimeout(() => cb({ didTimeout: true, timeRemaining: () => 8 } as IdleDeadline), 120));
  // Wait out the opening loader/reveal first: pre-warming must never
  // compete with the counter or the hero entrance. A click before the
  // cache is warm just computes frames on the fly and fills it.
  window.setTimeout(() => {
    for (const origin of origins) {
      const key = cacheKey(w, h, cell, origin.x, origin.y);
      if (frameCache.has(key)) continue;
      const frames: (string | undefined)[] = new Array(STEPS + 1);
      cacheSet(key, frames);
      let step = 0;
      let field: Field | null = null;
      const chunk = (deadline: IdleDeadline) => {
        field ??= buildField(w, h, cell, bucket(origin.x), bucket(origin.y));
        // Stay inside the idle slice; never compete with scroll/input.
        while (step <= STEPS && deadline.timeRemaining() > 4) {
          frames[step] = frameAt(field, step);
          step++;
        }
        if (step <= STEPS) idle(chunk);
      };
      idle(chunk);
    }
  }, 3600);
}

export function BurnTransition({ origin, lowEnd, target, onDone }: {
  origin: { x: number; y: number }; lowEnd: boolean;
  target: () => HTMLElement | null; onDone: () => void;
}) {
  const blackRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const coreRef = useRef<SVGPathElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const doneRef = useRef(onDone); doneRef.current = onDone;
  const targetRef = useRef(target); targetRef.current = target;
  // Survives StrictMode's dev effect replay so the burn resumes from
  // its original start instead of restarting (a second visible load).
  const startedAt = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    const wrap = targetRef.current();
    if (!wrap) { doneRef.current(); return; }
    const w = innerWidth, h = innerHeight, cell = lowEnd ? 30 : 22;
    const key = cacheKey(w, h, cell, origin.x, origin.y);
    let frames = frameCache.get(key);
    if (!frames) { frames = new Array(STEPS + 1); cacheSet(key, frames); }
    // Field is only needed on cache misses; build lazily on first miss.
    let field: Field | null = null;
    const getFrame = (step: number): string => {
      let d = frames![step];
      if (d === undefined) {
        field ??= buildField(w, h, cell, bucket(origin.x), bucket(origin.y));
        d = frameAt(field, step);
        frames![step] = d;
      }
      return d;
    };
    // Pause every video on both pages for the burn; App resumes the
    // committed page's autoplay videos after the commit.
    const pauseVideos = () => document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); });
    pauseVideos();
    const duration = lowEnd ? 850 : 1100;
    let raf = 0, lastStep = -1, lastOpacity = -1;
    // Frame-stepped progress: advance at most 40ms of animation per
    // presented frame. If frame production stalls (busy GPU, first
    // paint of the incoming page), the blob stretches instead of
    // jump-cutting to the end — the "no animation" failure mode.
    // A wall-clock cap still guarantees completion.
    let progressMs = 0, lastNow = 0;
    const frame = (now: number) => {
      if (!startedAt.current) { startedAt.current = now; lastNow = now; pauseVideos(); }
      progressMs += Math.min(now - lastNow, 40);
      lastNow = now;
      const raw = Math.min(1, Math.max(progressMs / duration,
        (now - startedAt.current - 1400) / duration));
      const step = Math.round(raw * STEPS);
      if (step !== lastStep) {
        lastStep = step;
        const d = getFrame(step);
        wrap.style.clipPath = d ? `path(evenodd, "${d}")` : 'inset(50%)';
        blackRef.current?.setAttribute('d', d);
        glowRef.current?.setAttribute('d', d);
        coreRef.current?.setAttribute('d', d);
      }
      // Rim fades out as coverage completes so no red line lingers on the edges.
      const opacity = raw < .72 ? 1 : Math.max(0, 1 - (raw - .72) / .2);
      if (svgRef.current && Math.abs(opacity - lastOpacity) > 0.02) {
        lastOpacity = opacity;
        svgRef.current.style.opacity = String(opacity);
      }
      if (raw < 1) { raf = requestAnimationFrame(frame); return; }
      if (finished.current) return;
      finished.current = true;
      // Do NOT remove the clip here: the layer stays fixed and fully
      // covering while App performs the atomic commit (flushSync),
      // which drops the clip in the same synchronous task. Removing
      // it first let the browser paint an intermediate frame with
      // the previous page exposed — the split-second flash.
      doneRef.current();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // data-loader-active trips SmoothScroll's motion-pause runtime:
    // hero/closing shaders, the ribbon gallery and Lenis all stop for
    // the burn and resume when this node unmounts at commit.
    <svg ref={svgRef} className="burn-glow" aria-hidden="true" width="100%" height="100%" data-loader-active="true">
      {/* Black wave first (widest, under the red glow): the dark burnt
          wave leads the edge from progress 0, on every device. Same
          cached contour string as the other layers — no extra maths,
          and the red band is thinner to offset the extra stroke. */}
      {/* Glow band is WIDER than the black wave and drawn first, so a
          red halo outlines the black edge — black alone is invisible
          on the site's black pages (the "wave not appearing" bug),
          while the black band contrasts on red/cream. Glow runs on
          low-end too: it is one extra stroke of the same path. */}
      <path ref={glowRef} className="burn-glow-band" fill="none" />
      <path ref={blackRef} className="burn-black-wave" fill="none" />
      <path ref={coreRef} className="burn-glow-core" fill="none" />
    </svg>
  );
}

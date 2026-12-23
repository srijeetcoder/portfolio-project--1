import { useEffect, useRef } from 'react';

/* Brief card bucket: canvas water with a natural pour.
   - Stream tapers as it accelerates, wobbles, and its flow rate breathes,
     ramping up then breaking into droplets as it shuts off.
   - Droplets detach with varied size/timing, accelerate under gravity and
     stretch as they fall; splash crown droplets arc and fall back.
   - Ripples expand/fade, the surface wave amplitude bumps on impact then
     settles, bubbles rise with a wobble.
   Runs rAF only while pouring/settling; static frame when idle.
   Low-end: fewer particles, DPR 1. Reduced motion: instant level, no pour. */

type Drop = { x: number; y: number; vx: number; vy: number; r: number; a: number };
type Splash = { x: number; y: number; vx: number; vy: number; r: number; life: number };
type Ripple = { x: number; rx: number; a: number };
type Bubble = { x: number; y: number; r: number; vy: number; phase: number };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function BriefBucket({ pct }: { pct: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    level: pct, from: pct, target: pct, start: 0, duration: 0,
    pouring: false, pourStart: 0, pourDuration: 0, agitation: 0,
    drops: [] as Drop[], splashes: [] as Splash[], ripples: [] as Ripple[], bubbles: [] as Bubble[],
    dropAcc: 0, splashAcc: 0, rippleAcc: 0, bubbleAcc: 0,
    raf: 0, last: 0, w: 0, h: 0, lowEnd: false, reduced: false,
  });
  const prevPct = useRef(pct);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctxOrNull = canvas.getContext('2d');
    if (!ctxOrNull) return;
    const ctx: CanvasRenderingContext2D = ctxOrNull;
    const s = state.current;
    s.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { hardwareConcurrency?: number; connection?: { saveData?: boolean } };
    s.lowEnd = window.innerWidth < 810 || (nav.hardwareConcurrency ?? 8) <= 4 || !!nav.connection?.saveData;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = s.lowEnd ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      s.w = rect.width; s.h = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now(), 0);
    };

    const surfaceY = (x: number, t: number) => {
      const base = s.h * (1 - s.level / 100);
      const amp = 1.4 + s.agitation * 5.5;
      let y = base
        + Math.sin(x * 0.045 + t * 0.0021) * amp * 0.55
        + Math.sin(x * 0.013 - t * 0.0013) * amp * 0.45;
      // Localised dip/bump where the stream lands, oscillating as it settles.
      const ix = s.w * 0.6;
      const d = (x - ix) / 46;
      y += Math.exp(-d * d) * s.agitation * Math.sin(t * 0.02) * 4;
      return y;
    };

    const flowAt = (t: number) => {
      if (!s.pouring) return 0;
      const p = clamp01((t - s.pourStart) / s.pourDuration);
      const ramp = clamp01(p / 0.14);
      const taper = p > 0.72 ? clamp01((1 - p) / 0.28) : 1;
      // Breathing flow: layered sines, never perfectly steady.
      const breathe = 0.82 + 0.18 * Math.sin(t * 0.011) * Math.sin(t * 0.0047 + 1.3);
      return ramp * taper * breathe;
    };

    const drawDrop = (d: Drop) => {
      const stretch = 1 + Math.min(d.vy / 650, 1.1);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(Math.atan2(d.vx, Math.max(d.vy, 1)) * 0.7);
      ctx.scale(1, stretch);
      ctx.beginPath();
      // Teardrop: pointed tail up, round belly down.
      ctx.moveTo(0, -d.r * 1.7);
      ctx.bezierCurveTo(d.r * 0.9, -d.r * 0.4, d.r, d.r * 0.3, d.r * 0.72, d.r * 0.85);
      ctx.bezierCurveTo(d.r * 0.35, d.r * 1.25, -d.r * 0.35, d.r * 1.25, -d.r * 0.72, d.r * 0.85);
      ctx.bezierCurveTo(-d.r, d.r * 0.3, -d.r * 0.9, -d.r * 0.4, 0, -d.r * 1.7);
      ctx.fillStyle = `rgba(255,${96 + Math.round(d.a * 30)},66,${0.75 + d.a * 0.25})`;
      ctx.fill();
      ctx.restore();
    };

    function draw(t: number, dt: number) {
      const { w, h } = s;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const flow = flowAt(t);
      const ix = w * 0.6;
      const surfAtImpact = surfaceY(ix, t);

      // --- Water body with wavy surface ---
      if (s.level > 0.15) {
        const grad = ctx.createLinearGradient(0, h * (1 - s.level / 100), 0, h);
        grad.addColorStop(0, 'rgba(255,64,42,0.92)');
        grad.addColorStop(0.34, 'rgba(237,28,10,0.96)');
        grad.addColorStop(1, 'rgba(179,13,4,0.98)');
        ctx.beginPath();
        ctx.moveTo(0, surfaceY(0, t));
        for (let x = 6; x <= w; x += 6) ctx.lineTo(x, surfaceY(x, t));
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        // Bright surface line
        ctx.beginPath();
        ctx.moveTo(0, surfaceY(0, t));
        for (let x = 6; x <= w; x += 6) ctx.lineTo(x, surfaceY(x, t));
        ctx.strokeStyle = 'rgba(255,150,118,0.75)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // --- Ripples ---
      for (const r of s.ripples) {
        ctx.beginPath();
        ctx.ellipse(r.x, surfaceY(r.x, t) + 1.5, r.rx, r.rx * 0.22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,190,165,${r.a})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      // --- Bubbles (under surface, wobbling rise) ---
      for (const b of s.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(t * 0.006 + b.phase) * 2.2, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // --- Stream: tapered, wobbling, breaks up as flow dies ---
      if (flow > 0.03 && surfAtImpact > 14) {
        const topY = -6;
        const len = surfAtImpact - topY;
        const segs = s.lowEnd ? 14 : 24;
        const left: [number, number][] = [];
        const right: [number, number][] = [];
        for (let i = 0; i <= segs; i++) {
          const f = i / segs;
          const y = topY + f * len;
          // Thins as it accelerates; necking ripples travel down it.
          const neck = 1 + 0.16 * Math.sin(f * 22 - t * 0.045);
          const half = (7.4 * flow + 0.7) * (1 - f * 0.55) * neck;
          const cx = ix + Math.sin(f * 5.2 - t * 0.016) * 2.4 * f
            + Math.sin(f * 11 - t * 0.03) * 0.9 * f;
          left.push([cx - half, y]);
          right.push([cx + half, y]);
        }
        // When flow is dying, only the top portion stays connected.
        const connected = flow < 0.35 ? Math.max(2, Math.floor(segs * (0.35 + flow))) : segs;
        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i <= connected; i++) ctx.lineTo(left[i][0], left[i][1]);
        for (let i = connected; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
        const sg = ctx.createLinearGradient(ix - 6, 0, ix + 6, 0);
        sg.addColorStop(0, 'rgba(255,110,80,0.65)');
        sg.addColorStop(0.45, 'rgba(255,64,42,0.96)');
        sg.addColorStop(0.62, 'rgba(255,140,105,0.92)');
        sg.addColorStop(1, 'rgba(255,64,42,0.5)');
        ctx.fillStyle = sg;
        ctx.fill();
        void dt;
      }

      // --- Falling droplets + splash crown ---
      for (const d of s.drops) drawDrop(d);
      for (const sp of s.splashes) {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,${140 + Math.round(sp.life * 40)},110,${Math.max(sp.life, 0)})`;
        ctx.fill();
      }
    }

    const step = (t: number) => {
      const dtMs = Math.min(t - (s.last || t), 50);
      const dt = dtMs / 1000;
      s.last = t;
      const flow = flowAt(t);
      const factor = s.lowEnd ? 0.45 : 1;
      const ix = s.w * 0.6;
      const surf = surfaceY(ix, t);

      // Level rises over the pour duration; drains faster, no pour.
      if (s.duration > 0) {
        const p = clamp01((t - s.start) / s.duration);
        s.level = s.from + (s.target - s.from) * easeInOut(p);
        if (p >= 1) s.duration = 0;
      }
      if (s.pouring && t - s.pourStart > s.pourDuration) s.pouring = false;
      s.agitation = Math.max(0, s.agitation * Math.pow(0.12, dt) + flow * dt * 2.4);
      if (flow > 0.05) s.agitation = Math.min(1, s.agitation + flow * dt * 3);

      // Spawn detached droplets — more as the stream breaks up.
      if (flow > 0.02) {
        const breakup = flow < 0.4 ? 2.2 : 1;
        s.dropAcc += dt * 34 * factor * breakup;
        while (s.dropAcc >= 1) {
          s.dropAcc -= 1;
          const f = 0.25 + Math.random() * 0.7;
          s.drops.push({
            x: ix + (Math.random() - 0.5) * 9 + Math.sin(f * 5 - t * 0.016) * 2,
            y: Math.max(2, surf * f * (0.4 + Math.random() * 0.6)),
            vx: (Math.random() - 0.5) * 26,
            vy: 60 + Math.random() * 160,
            r: 1.4 + Math.random() * 2.6,
            a: Math.random(),
          });
        }
        // Splash crown at impact
        s.splashAcc += dt * 52 * flow * factor;
        while (s.splashAcc >= 1) {
          s.splashAcc -= 1;
          const dir = Math.random() < 0.5 ? -1 : 1;
          s.splashes.push({
            x: ix + (Math.random() - 0.5) * 8, y: surf,
            vx: dir * (24 + Math.random() * 95),
            vy: -(110 + Math.random() * 280) * (0.5 + flow * 0.7),
            r: 1.1 + Math.random() * 2.4, life: 1,
          });
        }
        s.rippleAcc += dt * 3.2;
        while (s.rippleAcc >= 1) {
          s.rippleAcc -= 1;
          s.ripples.push({ x: ix + (Math.random() - 0.5) * 14, rx: 4, a: 0.75 });
        }
        s.bubbleAcc += dt * 9 * factor;
        while (s.bubbleAcc >= 1 && s.level > 4) {
          s.bubbleAcc -= 1;
          s.bubbles.push({
            x: ix + (Math.random() - 0.5) * s.w * 0.55,
            y: s.h - 6 - Math.random() * s.h * (s.level / 100) * 0.5,
            r: 1.2 + Math.random() * 3, vy: -(16 + Math.random() * 42),
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Physics: gravity, stretch handled at draw, splash arcs fall back.
      const G = 1750;
      s.drops = s.drops.filter(d => {
        d.vy += G * dt; d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.y >= surfaceY(d.x, t) - 1) {
          if (Math.random() < 0.5) s.ripples.push({ x: d.x, rx: 3, a: 0.6 });
          if (Math.random() < 0.6) s.splashes.push({
            x: d.x, y: surfaceY(d.x, t), vx: (Math.random() - 0.5) * 70,
            vy: -(60 + Math.random() * 130), r: 0.8 + Math.random() * 1.4, life: 0.9,
          });
          return false;
        }
        return d.y < s.h + 12;
      });
      s.splashes = s.splashes.filter(sp => {
        sp.vy += G * 0.82 * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        sp.life -= dt * 1.7;
        return sp.life > 0 && sp.y < surfaceY(sp.x, t) + 3;
      });
      s.ripples = s.ripples.filter(r => {
        r.rx += dt * 62; r.a -= dt * 1.15;
        return r.a > 0;
      });
      s.bubbles = s.bubbles.filter(b => {
        b.y += b.vy * dt;
        return b.y > surfaceY(b.x, t) + b.r + 2;
      });

      draw(t, dt);
      const active = s.pouring || s.duration > 0 || s.agitation > 0.02
        || s.drops.length > 0 || s.splashes.length > 0 || s.ripples.length > 0 || s.bubbles.length > 0;
      if (active) s.raf = requestAnimationFrame(step);
      else { s.raf = 0; s.last = 0; draw(t, 0); }
    };

    const kick = () => { if (!s.raf) { s.last = 0; s.raf = requestAnimationFrame(step); } };
    (canvas as HTMLCanvasElement & { __kick?: () => void }).__kick = kick;

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    return () => { ro.disconnect(); cancelAnimationFrame(s.raf); s.raf = 0; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = state.current;
    const prev = prevPct.current;
    prevPct.current = pct;
    if (pct === prev) return;
    const now = performance.now();
    s.from = s.level;
    s.target = pct;
    s.start = now;
    if (s.reduced) {
      s.level = pct; s.duration = 0; s.pouring = false;
    } else if (pct > prev) {
      // Pour duration tied to how much the level rises.
      s.pourDuration = Math.min(1450, 680 + (pct - prev) * 26);
      s.duration = s.pourDuration;
      s.pourStart = now;
      s.pouring = true;
    } else {
      s.duration = 620;
      s.pouring = false;
    }
    const canvas = canvasRef.current as (HTMLCanvasElement & { __kick?: () => void }) | null;
    canvas?.__kick?.();
  }, [pct]);

  return <canvas ref={canvasRef} className="pg-brief-canvas" aria-hidden="true" />;
}

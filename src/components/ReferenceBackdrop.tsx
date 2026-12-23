import { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { scrollRuntime } from '../lib/scrollRuntime';
import { afterFirstPaint } from '../lib/afterFirstPaint';
import type { GradientMount } from '../lib/GradientMount';

export function ReferenceBackdrop({ kind }: { kind: 'hero' | 'closing' }) {
  const host = useRef<HTMLDivElement>(null);
  const shader = useRef<GradientMount | null>(null);
  const reducedMotion = useReducedMotion();
  // Toggle, not once: dispose the shader when its section scrolls
  // far away so hero + ribbon + closing contexts never all stay
  // alive together (memory crash). Hero is in view at load, so the
  // black wave is still there from the beginning behind the loader.
  const inView = useInView(host, { margin: kind === 'hero' ? '300px 0px' : '500px 0px' });
  const shouldMount = inView;
  const reduced = useRef(reducedMotion);
  reduced.current = reducedMotion;

  useEffect(() => {
    const element = host.current;
    if (!element || !shouldMount) return;
    let cancelled = false;
    const controller = new AbortController();
    async function mount() {
      try {
        await afterFirstPaint();
        if (cancelled) return;
        const { mountReferenceBackdrop } = await import('../lib/mountReferenceBackdrop');
        if (cancelled) return;
        const instance = await mountReferenceBackdrop(element!, kind,
          reduced.current || scrollRuntime.paused ? 0 : 0.8, controller.signal);
        if (!instance) return;
        if (cancelled) { instance.dispose(); return; }
        shader.current = instance;
        instance.setSpeed(reduced.current || scrollRuntime.paused ? 0 : 0.8);
        element!.classList.add('is-live');
      } catch {
        // The downloaded reference still provides the non-WebGL appearance.
      }
    }
    void mount();
    return () => {
      cancelled = true;
      controller.abort();
      shader.current?.dispose();
      shader.current = null;
      element.classList.remove('is-live');
    };
  }, [kind, shouldMount]);

  useEffect(() => {
    shader.current?.setSpeed(reducedMotion || scrollRuntime.paused ? 0 : 0.8);
  }, [reducedMotion]);
  useEffect(() => {
    const update = () => shader.current?.setSpeed(reduced.current || scrollRuntime.paused ? 0 : 0.8);
    // Resume on every route return / tab refocus too: returning home
    // mounted the shader while the burn paused motion, and if the
    // unpause event was missed the canvas stayed black over the
    // (previously hidden) poster — the black hero bug.
    const resume = () => { if (!document.hidden) { scrollRuntime.paused = Boolean(document.querySelector('dialog[open], [data-loader-active="true"]')); update(); } };
    document.addEventListener('portfolio:motion-pause', update);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('hashchange', resume);
    const timers = [400, 1400].map(ms => setTimeout(resume, ms));
    return () => {
      document.removeEventListener('portfolio:motion-pause', update);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('hashchange', resume);
      timers.forEach(clearTimeout);
    };
  }, []);

  return <div className={'reference-backdrop reference-backdrop-' + kind} ref={host} aria-hidden="true" />;
}

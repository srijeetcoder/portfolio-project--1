import { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { scrollRuntime } from '../lib/scrollRuntime';
import { afterFirstPaint } from '../lib/afterFirstPaint';
import type { GradientMount } from '../lib/GradientMount';

export function ReferenceBackdrop({ kind }: { kind: 'hero' | 'closing' }) {
  const host = useRef<HTMLDivElement>(null);
  const shader = useRef<GradientMount | null>(null);
  const reducedMotion = useReducedMotion();
  // Original 61ec055 behaviour for the hero: mount immediately
  // (behind the loader) and stay mounted while home is mounted, so
  // the black wave is there from the beginning and on return home.
  // Closing still toggles with view to bound live WebGL contexts.
  const inView = useInView(host, { margin: '700px 0px', once: kind === 'hero' });
  const shouldMount = kind === 'hero' || inView;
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

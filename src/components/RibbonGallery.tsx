import { useEffect, useRef, useState } from 'react';
import { usePortfolioReady } from '../lib/bootRuntime';
import { useReducedMotion } from 'motion/react';
import { subscribeScrollFrame } from '../lib/scrollRuntime';
import type { RibbonRenderer } from '../lib/ribbon/renderer';
import type { RefObject } from 'react';

export function RibbonGallery({ section, signature }: { section: RefObject<HTMLElement | null>; signature: string }) {
  const renderer = useRef<RibbonRenderer | null>(null);
  const reduced = useReducedMotion();
  const [epoch, setEpoch] = useState(0);
  const ready = usePortfolioReady();
  const [near, setNear] = useState(false);
  // WebGL ribbon + video textures are heavy: build them only once the
  // opening is done and the gallery is approaching the viewport, and
  // DISPOSE them when it scrolls far away (native poster cards show
  // meanwhile). Keeping ribbon + hero + closing shaders alive for
  // the whole page was the memory-crash recipe.
  useEffect(() => {
    if (!ready || !section.current) return;
    const observer = new IntersectionObserver(entries => {
      setNear(entries.some(entry => entry.isIntersecting));
    }, { rootMargin: '600px 0px' });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [ready, section]);
  useEffect(() => subscribeScrollFrame((time, delta) => renderer.current?.frame(time, delta)), []);
  useEffect(() => {
    // Low-end devices get the static native gallery (posters only):
    // no WebGL canvas, no video textures at all.
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 2 || (nav.deviceMemory || 8) <= 4 || Boolean(nav.connection?.saveData);
    if (reduced || lowEnd || !near || !section.current) return;
    const parent = section.current;
    const canvas = document.createElement('canvas');
    canvas.className = 'ribbon-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const restored = () => setEpoch(value => value + 1);
    canvas.addEventListener('webglcontextrestored', restored);
    let cancelled = false;
    const controller = new AbortController();
    const grid = parent.querySelector('.gallery-grid');
    const initialCards = [...parent.querySelectorAll<HTMLElement>('.project-wrap')];
    let refreshPending = false;
    const replacements = new MutationObserver(() => {
      if (cancelled || refreshPending) return;
      const current = [...parent.querySelectorAll<HTMLElement>('.project-wrap')];
      // A changed filter already reinitializes this effect through signature.
      // Card replacements with the same IDs (including Fast Refresh) also
      // need fresh texture sources and event targets.
      if (current.map(card => card.dataset.projectId).join('|') !== signature) return;
      if (current.some((card, index) => card !== initialCards[index])) {
        refreshPending = true;
        setEpoch(value => value + 1);
      }
    });
    if (grid) replacements.observe(grid, { childList: true });
    void import('../lib/ribbon/renderer').then(async ({ createRibbonRenderer }) => {
      if (cancelled) return;
      parent.append(canvas);
      try {
        const instance = await createRibbonRenderer(canvas, parent, controller.signal);
        if (cancelled) { instance.dispose(); return; }
        renderer.current = instance;
      }
      catch (error) {
        canvas.dataset.rendererError = error instanceof Error ? error.message : 'Renderer unavailable';
      }
    });
    return () => { cancelled = true; replacements.disconnect(); controller.abort(); canvas.removeEventListener('webglcontextrestored', restored); renderer.current?.dispose(); renderer.current = null; canvas.remove(); };
  }, [section, signature, reduced, epoch, near]);
  return null;
}

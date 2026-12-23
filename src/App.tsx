import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { LoaderCircle } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { ProjectGallery } from './components/ProjectGallery';
import { Showreel } from './components/Showreel';
import { About } from './components/About';
import { Services } from './components/Services';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { ReferenceBackdrop } from './components/ReferenceBackdrop';
import { SmoothScroll } from './components/SmoothScroll';
import { SceneTransitions } from './components/SceneTransitions';
import { LoadingScreen } from './components/LoadingScreen';
import { BurnTransition, warmBurnFrames } from './components/BurnTransition';
import type { Route } from './lib/routes';
const WorkPage = lazy(() => import('./pages/Pages').then(m => ({ default: m.WorkPage })));
const ServicesPage = lazy(() => import('./pages/Pages').then(m => ({ default: m.ServicesPage })));
const AboutPage = lazy(() => import('./pages/Pages').then(m => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/Pages').then(m => ({ default: m.ContactPage })));
import type { Project } from './types';

const VideoPlayer = lazy(() => import('./components/VideoPlayer'));

function routeFromHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (['work', 'services', 'about', 'contact'] as const).includes(hash as never)
    ? (hash as Route)
    : 'home';
}

const titles: Record<Route, string> = {
  home: 'abhi.fx | Video Editor',
  work: 'Work — abhi.fx',
  services: 'Services — abhi.fx',
  about: 'About — abhi.fx',
  contact: 'Contact — abhi.fx',
};

/**
 * One layer per route visit. The incoming page mounts ONCE inside its
 * layer (fixed + clipped by the burn blob); when the transition ends
 * that same layer simply drops its fixed/clip classes and becomes the
 * in-flow page while the old layer is removed. The DOM node, its
 * reveal animations, videos and scroll observers are never remounted —
 * previously the page mounted in the overlay and again on commit,
 * which read as the page loading twice.
 */
type Layer = { id: number; route: Route; held?: boolean };

export default function App() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? 'home' : routeFromHash());
  const [layers, setLayers] = useState<Layer[]>(() => [{ id: 0, route }]);
  const [pending, setPending] = useState<Layer | null>(null);
  const [burnOrigin, setBurnOrigin] = useState({ x: 0, y: 0 });
  const [lowEnd, setLowEnd] = useState(false);
  const clickRef = useRef({ x: 0, y: 0 });
  const routeRef = useRef(route);
  const pendingRef = useRef<Layer | null>(null);
  const nextLayerId = useRef(1);
  const layerRefs = useRef(new Map<number, HTMLDivElement>());
  const reduced = useReducedMotion();
  const openPlayer = useCallback((project: Project) => setSelectedProject(project), []);
  const closePlayer = useCallback(() => setSelectedProject(null), []);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      clickRef.current = { x: e.clientX, y: e.clientY };
      // Warm the inner-pages chunk on first nav touch so the blob
      // never reveals an empty Suspense fallback.
      if ((e.target as HTMLElement | null)?.closest?.('.desktop-nav a, .mobile-menu nav a')) {
        void import('./pages/Pages');
      }
    };
    addEventListener('pointerdown', onPointer, { passive: true });
    return () => removeEventListener('pointerdown', onPointer);
  }, []);

  // Warm the inner-pages chunk while idle so the first nav click never
  // shows an empty blob waiting on a lazy import.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 400));
    const id = idle(() => {
      void import('./pages/Pages');
      // Precompute burn contour frames for the nav items so a click
      // does no contour maths at all (see BurnTransition).
      const lowEnd = matchMedia('(max-width: 809.98px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
      const origins = [...document.querySelectorAll('.desktop-nav a, .mobile-menu-toggle')]
        .map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })
        .filter(o => o.x > 0 && o.y > 0);
      if (origins.length) warmBurnFrames(origins, lowEnd);
    });
    return () => { if (window.cancelIdleCallback) window.cancelIdleCallback(id as number); };
  }, []);

  const commit = useCallback((layer: Layer) => {
    if (pendingRef.current?.id !== layer.id) return;
    pendingRef.current = null;
    routeRef.current = layer.route;
    // Atomic swap (previous-page flash fix): the incoming layer is
    // still fixed and clipped to the fully-grown blob, covering the
    // viewport. Scroll, layer removal and the in-flow switch all
    // happen in ONE synchronous task — flushSync forces the React
    // render now instead of letting the browser paint an intermediate
    // frame (clip already removed / old layer exposed) while a
    // concurrent render is still scheduled. Clip and burn classes
    // are only dropped after the commit, still before any paint.
    const keep = layerRefs.current.get(layer.id);
    document.querySelectorAll<HTMLVideoElement>('.route-layer video').forEach(video => {
      if (keep?.contains(video)) return;
      video.pause();
      video.querySelectorAll('source').forEach(source => source.removeAttribute('src'));
      video.removeAttribute('src');
      video.load();
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    flushSync(() => {
      setLayers([layer]);
      setRoute(layer.route);
      setPending(null);
    });
    if (keep) keep.style.clipPath = '';
    document.documentElement.classList.remove('is-burning', 'is-burning-top');
    // Videos were paused for the burn; resume the committed page's
    // autoplay previews now that the clip is gone.
    requestAnimationFrame(() => document.querySelectorAll<HTMLVideoElement>('video[autoplay]')
      .forEach(v => { void v.play().catch(() => {}); }));
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = routeFromHash();
      setSelectedProject(null);
      if (next === pendingRef.current?.route) return;
      if (next === routeRef.current && !pendingRef.current) return;
      const layer: Layer = { id: nextLayerId.current++, route: next };
      if (reduced) {
        pendingRef.current = null;
        routeRef.current = next;
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        flushSync(() => {
          setLayers([layer]);
          setRoute(next);
          setPending(null);
        });
        document.documentElement.classList.remove('is-burning', 'is-burning-top');
        return;
      }
      // Burnt transition: new page grows as a gooey blob from the click.
      setLowEnd(matchMedia('(max-width: 809.98px)').matches || (navigator.hardwareConcurrency || 8) <= 4);
      // Keyboard / back-button navigation has no pointer origin: grow
      // from the nav bar centre instead of the top-left corner.
      const o = clickRef.current;
      setBurnOrigin(o.x || o.y ? { ...o } : { x: innerWidth / 2, y: 44 });
      pendingRef.current = layer;
      // Set before the incoming page renders: CSS animations pause and
      // Reveal delays itself until commit, so the burn gets the frame.
      document.documentElement.classList.add('is-burning');
      document.documentElement.classList.toggle('is-burning-top', window.scrollY < innerHeight * 0.5);
      document.querySelectorAll('video').forEach(v => { if (!v.paused) v.pause(); });
      // Mid-burn interruption: keep the in-flight page as a held
      // layer (fixed, still clipped to its last blob frame) under
      // the new one. Dropping it instantly exposed the committed
      // page full-screen for a frame — the previous-page flash.
      // Cap the stack at committed + held + incoming.
      setLayers(current => [
        ...current.slice(-2).map(l => l.id === layer.id ? l : { ...l, held: l.held || l.route !== routeRef.current }),
        layer,
      ]);
      setPending(layer);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [reduced]);

  // Hold scroll still while the blob grows; the old page must not drift
  // under the reveal or jump when the new layer joins the flow.
  useEffect(() => {
    if (!pending) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previous; };
  }, [pending]);

  useEffect(() => { document.title = titles[pending?.route ?? route]; }, [route, pending]);

  const renderRoute = (r: Route) => (
    <>
      {r === 'home' && (
        <>
          <Hero onPlay={openPlayer} />
          <ProjectGallery onPlay={openPlayer} playerOpen={selectedProject !== null} />
          <About />
          <Services />
          <Showreel onPlay={openPlayer} />
          <div className="f-kw closing-region">
            <div className="f-kw-bg"><ReferenceBackdrop kind="closing" /></div>
            <Contact />
          </div>
        </>
      )}
      {r === 'work' && <Suspense fallback={null}><WorkPage onPlay={openPlayer} playerOpen={selectedProject !== null} /></Suspense>}
      {r === 'services' && <Suspense fallback={null}><ServicesPage /></Suspense>}
      {r === 'about' && <Suspense fallback={null}><AboutPage /></Suspense>}
      {r === 'contact' && <Suspense fallback={null}><ContactPage /></Suspense>}
    </>
  );

  return (
    <>
      <LoadingScreen />
      <SmoothScroll />
      <SceneTransitions route={route} />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navigation route={pending?.route ?? route} committedRoute={route} />
      <div className="route-stack">
        {layers.map(layer => {
          const isPending = pending?.id === layer.id;
          const isHeld = !isPending && Boolean(layer.held);
          return (
            <div
              key={layer.id}
              ref={element => {
                if (element) layerRefs.current.set(layer.id, element);
                else layerRefs.current.delete(layer.id);
              }}
              className={isPending || isHeld ? 'route-layer burn-page' + (isHeld ? ' is-held' : '') : 'route-layer'}
              data-route={layer.route}
              aria-hidden={isPending || isHeld || undefined}
              inert={isPending || isHeld || undefined}
            >
              <main id={isPending || isHeld ? undefined : 'main-content'}>
                {renderRoute(layer.route)}
              </main>
            </div>
          );
        })}
      </div>
      {pending && (
        <BurnTransition
          key={pending.id}
          origin={burnOrigin}
          lowEnd={lowEnd}
          target={() => layerRefs.current.get(pending.id) ?? null}
          onDone={() => commit(pending)}
        />
      )}
      <Footer />
      {selectedProject && (
        <Suspense fallback={
          <div className="player-loading" role="status" data-loader-active="true">
            <LoaderCircle className="loading-spinner" size={22} aria-hidden="true" />
            Opening player...
          </div>
        }>
          <VideoPlayer project={selectedProject} onClose={closePlayer} />
        </Suspense>
      )}
    </>
  );
}

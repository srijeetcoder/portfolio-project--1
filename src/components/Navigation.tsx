import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { animate, m as motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { portfolio, mediaUrl } from '../data/content';
import { routes } from '../lib/routes';
import { usePortfolioReady } from '../lib/bootRuntime';
import type { Route } from '../lib/routes';
import editorLogo from '../../reference/images/editor-logo.svg';

export function Navigation({ route, committedRoute }: { route: Route; committedRoute: Route }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const loaded = usePortfolioReady();
  const { scrollY } = useScroll();
  const headerY = useMotionValue(0);
  const hidden = useRef(false);
  const lastScroll = useRef(0);
  const motionControl = useRef<{ stop: () => void } | null>(null);
  const heroBottom = useRef(750);
  const routeRef = useRef(route); routeRef.current = route;

  function showHeader(hide: boolean) {
    if (hide === hidden.current) return;
    hidden.current = hide;
    headerRef.current?.classList.toggle('is-hidden', hide);
    motionControl.current?.stop();
    motionControl.current = animate(headerY, hide ? -96 : 0, { duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' });
  }

  function updateTone(position: number) {
    const header = headerRef.current;
    if (!header) return;
    header.classList.toggle('is-solid', position >= heroBottom.current - 96);
    // Cream About hero: dark header text/logo until scrolled past it.
    header.classList.toggle('nav-on-cream', routeRef.current === 'about' && position < innerHeight * 0.92);
  }

  useMotionValueEvent(scrollY, 'change', position => {
    updateTone(position);
    const focused = document.activeElement;
    const keyboardFocused = focused?.matches(':focus-visible') && headerRef.current?.contains(focused);
    if (reducedMotion || menuOpen || position <= 80 || keyboardFocused) {
      showHeader(false);
      lastScroll.current = position;
      return;
    }
    const distance = position - lastScroll.current;
    if (distance >= 4) {
      showHeader(true);
      lastScroll.current = position;
    } else if (distance <= -24) {
      showHeader(false);
      lastScroll.current = position;
    }
  });

  useEffect(() => {
    const main = document.getElementById('main-content');
    if (!main) return;
    const measure = () => {
      heroBottom.current = document.getElementById('hero')?.offsetHeight || 750;
      updateTone(scrollY.get());
    };
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    measure();
    return () => { observer.disconnect(); motionControl.current?.stop(); };
  }, [scrollY, committedRoute]);

  useEffect(() => {
    if (reducedMotion || menuOpen) showHeader(false);
  }, [reducedMotion, menuOpen]);

  useEffect(() => { updateTone(scrollY.get()); }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!menuOpen || !dialogRef.current) return;
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  return (
    <>
      <motion.header className="topbar site-header" ref={headerRef} style={{ y: headerY }}
        initial={{ opacity: 0 }} animate={{ opacity: loaded ? 1 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }} onFocusCapture={() => showHeader(false)}>
        <div className={"header-inner container" + (loaded ? " is-risen" : "")}>
          <a className="topbar__logo brand" href="#/" aria-label={portfolio.identity.name + ', home'}>
            <img src={portfolio.identity.logo ? mediaUrl(portfolio.identity.logo) : editorLogo} alt={portfolio.identity.name} width={110} height={50} />
          </a>
          <nav className="topbar__nav desktop-nav" aria-label="Primary navigation">
            {routes.map(item => (
              <a key={item.id} href={item.href} className={'nav-link' + (route === item.id ? ' is-active' : '')}
                aria-current={route === item.id ? 'page' : undefined}>{item.label}</a>
            ))}
          </nav>
          <button
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            aria-controls="mobile-navigation"
          >
            Menu <Menu size={21} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </motion.header>
      {menuOpen && (
        <dialog
          className="mobile-menu"
          id="mobile-navigation"
          aria-label="Navigation"
          ref={dialogRef}
          onCancel={event => { event.preventDefault(); setMenuOpen(false); }}
        >
          <div className="mobile-menu-header">
            <span className="brand-name">{portfolio.identity.name}</span>
            <button className="icon-button" aria-label="Close navigation" autoFocus onClick={() => setMenuOpen(false)}>
              <X size={26} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Mobile navigation">
            {routes.map(item => (
              <a key={item.id} href={item.href} onClick={() => setMenuOpen(false)}
                className={route === item.id ? 'is-active' : undefined}
                aria-current={route === item.id ? 'page' : undefined}>{item.label}</a>
            ))}
          </nav>
          <p className="mobile-menu-footer">{portfolio.identity.role} — Kolkata, remote worldwide</p>
        </dialog>
      )}
    </>
  );
}

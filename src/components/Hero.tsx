import { useEffect, useRef } from 'react';
import { m as motion, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react';
import { portfolio, mediaUrl } from '../data/content';
import editorWordmark from '../../reference/images/editor-wordmark.svg';
import heroPoster from '../../reference/images/reference-hero.webp';
import { Availability } from './Availability';
import { ReferenceBackdrop } from './ReferenceBackdrop';
import { RollContent } from './RollContent';
import { LiveTimeLocation } from './LiveTimeLocation';
import { usePinnedScene } from '../lib/usePinnedScene';
import { usePortfolioReady } from '../lib/bootRuntime';
import type { CSSProperties } from 'react';
import type { Project } from '../types';

export function Hero({ onPlay }: { onPlay: (project: Project) => void }) {
  // onPlay is kept for API compatibility but no longer used in Hero since Watch Showreel was replaced
  void onPlay;
  const sceneRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const loaded = usePortfolioReady();
  const scene = usePinnedScene(sceneRef, heroRef);
  const shot = useTransform(scene.progress, value => value * value * (3 - 2 * value));
  const cameraY = useTransform(shot, value => -scene.height * 0.2 * value);
  const cameraScale = useTransform(shot, [0, 1], [1, 1.26]);
  const cameraTilt = useTransform(shot, [0, 1], [0, -5]);
  const copyY = useTransform(scene.progress, value => -scene.height * 0.08 * value);
  const copyExit = useTransform(scene.progress, [0.12, 0.75], [1, 0]);
  // Single opacity source for the copy block. Multiplying a container
  // entrance by per-item rises (under the fading loader) produced
  // the ghosted/double hero text during reveal.
  const copyOpacity = copyExit;
  const fade = useTransform(scene.progress, [0.25, 1], [0, 1]);
  const mask = portfolio.hero.wordmarkImage ? mediaUrl(portfolio.hero.wordmarkImage) : editorWordmark;
  useMotionValueEvent(scene.progress, 'change', value => {
    if (copyRef.current) copyRef.current.inert = value >= 0.75;
  });
  useEffect(() => {
    const element = copyRef.current;
    if (!element) return;
    element.inert = scene.progress.get() >= 0.75;
    return () => { element.inert = false; };
  }, [scene.progress]);

  return (
    <section id="hero" className="scroll-scene hero-scroll-scene" ref={sceneRef} aria-labelledby="hero-title"
      data-pin-state={scene.mode} style={scene.style}>
    <div className="hero" ref={heroRef} style={{ '--wordmark-mask': 'url("' + mask + '")' } as CSSProperties}>
      <div className="hero-visual" aria-hidden="true">
        <motion.div className="hero__inner" style={{ y: cameraY, scale: cameraScale, rotateX: cameraTilt }}>
          <div className="hero__gradient">
            <img className="hero-poster" src={heroPoster} alt="" aria-hidden="true" width={800} height={1417}
              loading="eager" fetchPriority="high" decoding="async" />
            <ReferenceBackdrop kind="hero" />
          </div>
          <motion.div className="hero__logo-blend" aria-hidden="true"
            initial={{ opacity: 0, y: 170, scale: 0.965, clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={loaded ? { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)' } : { opacity: 0, y: 170, scale: 0.965, clipPath: 'inset(100% 0% 0% 0%)' }}
            transition={{ duration: reduced ? 0 : 1.45, delay: reduced ? 0 : 0.05, ease: [0.16, 1, 0.3, 1] }}>
            <div className="hero__wordmark" />
          </motion.div>
          <div className="hero__silhouette" aria-hidden="true" />
        </motion.div>
        <motion.div className="hero__fade" style={{ opacity: reduced ? 0 : fade }} />
      </div>
      <h1 className="sr-only" id="hero-title">{portfolio.identity.role}. {portfolio.hero.headline.join(' ')}</h1>
      <motion.div className="atf-what hero-copy" ref={copyRef} style={{ y: copyY, opacity: copyOpacity }}>
        <div className="atf-intro">
          <motion.p className="atf-st hero-description rise-item" initial={{ opacity: 0, y: 44 }} animate={{ opacity: loaded ? 1 : 0, y: loaded ? 0 : 44 }} transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}>{portfolio.hero.introduction}</motion.p>
          <motion.div className="hero-actions rise-item" initial={{ opacity: 0, y: 88 }} animate={{ opacity: loaded ? 1 : 0, y: loaded ? 0 : 88 }} transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.62, ease: [0.16, 1, 0.3, 1] }}>
            <a className="f-showall" href="#/work"><RollContent label="View my work" /></a>
            <a className="f-showall" href="#/contact"><RollContent label="Contact me" /></a>
          </motion.div>
        </div>
        <motion.div className="atf-meta hero-intro rise-item" initial={{ opacity: 0, y: 48 }} animate={{ opacity: loaded ? 1 : 0, y: loaded ? 0 : 48 }} transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.72, ease: [0.16, 1, 0.3, 1] }}>
          <LiveTimeLocation />
          <Availability />
        </motion.div>
      </motion.div>
    </div>
    </section>
  );
}

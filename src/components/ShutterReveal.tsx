'use client';

import { useEffect, useRef } from 'react';
import { finishShutterReveal, useShutterPhase } from '../lib/bootRuntime';
import { useReducedMotion } from 'motion/react';

export function ShutterReveal() {
  const shutterRef = useRef<HTMLDivElement>(null);
  const phase = useShutterPhase();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (phase !== 'rising') return;
    const el = shutterRef.current;
    if (!el) return;

    el.classList.add('shutter--rising');

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener('animationend', finish);
      el.removeEventListener('animationcancel', finish);
      el.style.display = 'none';
      finishShutterReveal();
    };
    el.addEventListener('animationend', finish);
    el.addEventListener('animationcancel', finish);
    return () => {
      el.removeEventListener('animationend', finish);
      el.removeEventListener('animationcancel', finish);
    };
  }, [phase]);

  return (
    <div
      ref={shutterRef}
      className={'shutter-reveal' + (reducedMotion ? ' shutter--reduced' : '')}
      aria-hidden="true"
    >
      <div className="shutter-content" />
    </div>
  );
}

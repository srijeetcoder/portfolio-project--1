import { useSyncExternalStore } from 'react';

// Only what the first paint actually needs. Heavy shaders, the ribbon
// gallery and videos mount after the reveal and must never gate it —
// compiling them during the counter was the opening stutter.
const weights = { fonts: 20, hero: 30, poster: 15, motion: 20, marble: 15 };
export type BootTask = keyof typeof weights;
export type ShutterPhase = 'idle' | 'rising' | 'done';
interface BootState { completed: Set<BootTask>; released: boolean; shutter: ShutterPhase; listeners: Set<() => void> }
const client = typeof window === 'undefined' ? null : window as Window & { __portfolioBoot?: BootState };
export const bootRuntime: BootState = client ? (client.__portfolioBoot ??= { completed: new Set(), released: false, shutter: 'idle', listeners: new Set() })
  : { completed: new Set(), released: false, shutter: 'idle', listeners: new Set() };
const notify = () => { for (const listener of bootRuntime.listeners) listener(); };
const subscribe = (listener: () => void) => { bootRuntime.listeners.add(listener); return () => { bootRuntime.listeners.delete(listener); }; };
export const bootProgress = () => [...bootRuntime.completed].reduce((value, task) => value + weights[task], 0);

export function completeBootTask(task: BootTask) {
  if (bootRuntime.completed.has(task)) return;
  bootRuntime.completed.add(task); notify();
}
export function releasePortfolio() {
  if (bootRuntime.released) return;
  bootRuntime.released = true; notify();
}
export function settleBootFallbacks() { for (const task of Object.keys(weights) as BootTask[]) completeBootTask(task); }
export function startShutterReveal() {
  if (bootRuntime.shutter !== 'idle') return;
  bootRuntime.shutter = 'rising'; notify();
}
export function finishShutterReveal() {
  if (bootRuntime.shutter === 'done') return;
  bootRuntime.shutter = 'done'; notify();
}
export function useBootProgress() { return useSyncExternalStore(subscribe, bootProgress, () => 0); }
export function usePortfolioReady() { return useSyncExternalStore(subscribe, () => bootRuntime.released, () => false); }
export function useShutterPhase() { return useSyncExternalStore(subscribe, () => bootRuntime.shutter, () => 'done' as const); }

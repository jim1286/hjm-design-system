// ScriptedScene (beta, 2027-01-01): a moment of a product played once — a pass printed, a letter opened, something sent.
// Unairplane's PassPrinter, Diairy's LetterOpening and ReplySendoff each kept their own timers, skipping, app-state and
// reduced-motion rules. HJM keeps the clock; the product keeps the picture, its curves and its table of beats.
// Functions read on the UI thread start with "worklet" (the swipe-deck.ts precedent); elsewhere the directive is inert.
import { motion } from "./foundations.js";

export const scriptedSceneRecipe = {
  /** An overlay covers the screen, and uncovers it again, over this long (opacity only). */
  coverMs: 240,
  reducedCoverMs: motion.fast,
  /** Reduced motion: how long the settled picture stays (PassPrinter: 1,300 to read plus its 240 to open). */
  holdMs: 1540,
} as const;

/**
 * How far `t` is through `from`..`to`, held to 0..1. Any unit: milliseconds of a scene, or a progress of 0..1. With `to`
 * before `from` it runs from 1 down to 0.
 */
export function sceneSeg(t: number, from: number, to: number): number {
  "worklet";
  if (to === from) return t >= to ? 1 : 0;
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}
/** Up and back down once over `from`..`to`: 0 at both ends, 1 in the middle. */
export function sceneBump(t: number, from: number, to: number): number {
  "worklet";
  return Math.sin(Math.PI * sceneSeg(t, from, to));
}
/** Ease-out that runs a little past 1 and settles back on it. */
export function sceneOvershoot(p: number): number {
  "worklet";
  return 1 + 2.5 * (p - 1) ** 3 + 1.5 * (p - 1) ** 2;
}

/** Parallel lists in time order: plain arrays, so the UI thread can hold them. */
export type SceneScript = Readonly<{ durationMs: number; names: readonly string[]; times: readonly number[] }>;

/** Checks the beat table once, before the clock starts. */
export function resolveSceneScript(input: Readonly<{ durationMs: number; beats?: Readonly<Record<string, number>> | undefined }>): SceneScript {
  const { durationMs, beats = {} } = input;
  if (!Number.isFinite(durationMs) || durationMs <= 0) throw new RangeError("ScriptedScene durationMs must be positive");
  const entries = Object.entries(beats).sort(([, a], [, b]) => a - b);
  for (const [name, at] of entries) {
    if (!Number.isFinite(at) || at < 0 || at > durationMs) throw new RangeError(`ScriptedScene beat "${name}" must lie within 0..durationMs`);
  }
  return { durationMs, names: entries.map(([name]) => name), times: entries.map(([, at]) => at) };
}

/** Beats the clock passed moving from `before` (exclusive) to `now` (inclusive), in order. A slow frame can pass several. */
export function sceneBeatsBetween(script: SceneScript, before: number, now: number): string[] {
  "worklet";
  const passed: string[] = [];
  for (let index = 0; index < script.times.length; index += 1) {
    const at = script.times[index]!;
    if (at > before && at <= now) passed.push(script.names[index]!);
  }
  return passed;
}

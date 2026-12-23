import { easing, resolveSpringCurve, spring } from "@hjmds/design-contracts/foundations";

/** Reads the OS preference; a provider's `reducedMotion` wins where there is one. */
export function readReducedMotion(): boolean {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
export function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof matchMedia === "undefined") return () => undefined;
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export type EasingName = keyof typeof easing;
export function cssEasing(name: EasingName): string {
  return `cubic-bezier(${easing[name].join(", ")})`;
}

const springTimings = new Map<keyof typeof spring, { duration: number; easing: string }>();

/** WAAPI timing of a named spring. `animate()` throws on an easing it cannot parse, so older engines get the enter curve. */
export function springTiming(name: keyof typeof spring): { duration: number; easing: string } {
  const known = springTimings.get(name);
  if (known) return known;
  const curve = resolveSpringCurve(spring[name]);
  const supported = typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)");
  const timing = supported ? { ...curve } : { duration: curve.duration, easing: cssEasing("enter") };
  springTimings.set(name, timing);
  return timing;
}

/** A key press this recent started what is happening now; later work (a saved form closing its dialog) was not typed. */
const keyboardWindow = 400;
let lastKeyTime = Number.NEGATIVE_INFINITY;
let tracking = false;

/** Listens once per page for what the user last used. Overlays call it on mount, before anything can open them. */
export function trackInputKind(): void {
  if (tracking || typeof window === "undefined") return;
  tracking = true;
  window.addEventListener("keydown", () => { lastKeyTime = performance.now(); }, true);
  window.addEventListener("pointerdown", () => { lastKeyTime = Number.NEGATIVE_INFINITY; }, true);
}

/** Motion explains where a pointer's result came from; a keyboard user repeats actions and only waits for it. */
export function startedByKeyboard(): boolean {
  return performance.now() - lastKeyTime < keyboardWindow;
}

/** Speed of a drag over its last moments, in px/ms: a finger that stops before letting go has none. */
export function createVelocityTracker() {
  const span = 100;
  let samples: { at: number; position: number }[] = [];
  return {
    reset() { samples = []; },
    add(position: number, at: number) {
      samples.push({ at, position });
      while (samples.length > 2 && at - samples[0]!.at > span) samples.shift();
    },
    velocity(at: number): number {
      const first = samples[0];
      const last = samples.at(-1);
      if (!first || !last || at - last.at > span) return 0;
      return (last.position - first.position) / Math.max(1, at - first.at);
    },
  };
}

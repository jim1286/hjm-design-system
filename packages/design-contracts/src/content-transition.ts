import { motion, stagger } from "./foundations.js";
export type ContentTransitionPreset = "fade" | "rise" | "slide" | "scale";
/** Small local travel preserves context; these are presentation values, never
 * gesture activation thresholds. Retain the existing geometry for compatibility. */
// `icon`: IconTransition's swap scale — the old glyph shrinks to it as it fades, the new one grows from it
// (2026-12-08 HJM extension design §3-2-4).
export const contentTransitionMotion = { rise: 12, slide: 16, scale: 0.96, icon: 0.8 } as const;
/** Bounded travel keeps decorative motion close to the destination.
 * Single-subtree recipes: preserve wrapping, focus and accessible content. */
export function resolveContentTransition(preset: ContentTransitionPreset = "fade", direction: "ltr" | "rtl" = "ltr", travelDirection: "forward" | "backward" = "forward") {
  switch (preset) {
    case "fade": return { opacity: 0, translateX: 0, translateY: 0, scale: 1 };
    case "rise": return { opacity: 0, translateX: 0, translateY: contentTransitionMotion.rise, scale: 1 };
    case "slide": return { opacity: 0, translateX: (direction === "rtl" ? -1 : 1) * (travelDirection === "backward" ? -1 : 1) * contentTransitionMotion.slide, translateY: 0, scale: 1 };
    case "scale": return { opacity: 0, translateX: 0, translateY: 0, scale: contentTransitionMotion.scale };
    default: throw new TypeError("Unsupported content transition preset");
  }
}

/**
 * ContentTransition `preset="stamp"`: the content comes down on its place and stops dead, as a postmark or a seal does. It
 * is not a `ContentTransitionPreset`: a design profile must not choose it for every content change, only the product for a
 * moment it confirms. Numbers from Diairy's stampThump (1.35, -12deg, 320 ms); Unairplane's stamp falls from 2 after 120 ms.
 * It is solid at 62.5% of the way down, before it lands.
 */
export const stampTransition = { fromScale: 1.35, tiltDeg: -12, duration: motion.slow, easing: "exit", solidAt: 0.625 } as const;
export type StampTransitionOptions = Readonly<{
  /** Size it comes down from, above 1. Default 1.35. */
  fromScale?: number;
  /** Turn it comes down with, in degrees. Default -12. */
  tiltDeg?: number;
  /** Wait before it comes down, out of sight (a page still opening). Default 0. */
  delayMs?: number;
}>;
export function resolveStampTransition(options: StampTransitionOptions = {}): Readonly<{ fromScale: number; tiltDeg: number; delayMs: number }> {
  const { fromScale = stampTransition.fromScale, tiltDeg = stampTransition.tiltDeg, delayMs = 0 } = options;
  if (!Number.isFinite(fromScale) || fromScale <= 1) throw new RangeError("Stamp fromScale must be above 1");
  if (!Number.isFinite(tiltDeg)) throw new RangeError("Stamp tiltDeg must be finite");
  if (!Number.isFinite(delayMs) || delayMs < 0) throw new RangeError("Stamp delayMs must not be negative");
  return { fromScale, tiltDeg, delayMs };
}

/** Both rectangles must be measured in the same physical viewport coordinates.
 * Router shared-element IDs are not a substitute for a local overlay's geometry. */
export type TransitionRect = Readonly<{ x: number; y: number; width: number; height: number }>;

/** Invert the destination around its center so it starts at the trigger bounds.
 * A renderer interpolates this transform to identity and owns cancellation,
 * measurement freshness, presence and focus; this resolver never clones content. */
export function resolveOriginTransition(
  origin: TransitionRect | null | undefined,
  destination: TransitionRect | null | undefined,
  reducedMotion = false,
): Readonly<{ translateX: number; translateY: number; scaleX: number; scaleY: number }> | null {
  // Missing/zero geometry occurs before layout and after trigger removal. Keep
  // the canonical overlay available instead of throwing or guessing coordinates.
  if (reducedMotion || !origin || !destination) return null;
  for (const rect of [origin, destination]) {
    if (![rect.x, rect.y, rect.width, rect.height].every(Number.isFinite) || rect.width <= 0 || rect.height <= 0) return null;
  }
  const transform = {
    translateX: (origin.x - destination.x) + (origin.width - destination.width) / 2,
    translateY: (origin.y - destination.y) + (origin.height - destination.height) / 2,
    scaleX: origin.width / destination.width,
    scaleY: origin.height / destination.height,
  };
  // Finite measurements can still overflow or underflow during subtraction/division.
  return Object.values(transform).every(Number.isFinite) && transform.scaleX > 0 && transform.scaleY > 0 ? transform : null;
}

/**
 * RevealText (2026-12-13 Utilverse round 17: a draw result — lunch menu, team pick — appeared at once, with nothing to
 * say "this was drawn"). Candidate texts flicker in place, slowing, and the result lands. The flicker intervals grow from
 * `stagger.step` (40) to `motion.fast` (120) on a quadratic curve over `steps` frames, so the slowing reads before the
 * stop (≈ 0.6 s in all). A draw is the "가끔" row of motion.md's frequency rule (a user action now and then, not a tick),
so it must not run on every keystroke or timer tick; the result then settles from
 * `contentTransitionMotion.scale` over `motion.fast` with the enter curve. Reduced motion shows the result at once.
 */
export const revealTextMotion = { steps: 8, firstIntervalMs: stagger.step, lastIntervalMs: motion.fast, settleMs: motion.fast } as const;

/** How long each flicker frame stays, in order: `firstIntervalMs` growing to `lastIntervalMs`. */
export function resolveRevealIntervals(frameCount: number = revealTextMotion.steps): number[] {
  if (!Number.isInteger(frameCount) || frameCount < 0) throw new RangeError("RevealText frame count must be a non-negative integer");
  const { firstIntervalMs: first, lastIntervalMs: last } = revealTextMotion;
  return Array.from({ length: frameCount }, (_, index) => {
    const progress = frameCount === 1 ? 1 : index / (frameCount - 1);
    return Math.round(first + (last - first) * progress * progress);
  });
}

/**
 * The texts shown before `value` lands, in order (the product shuffles `candidates` when the order should vary). Never
 * the same text twice in a row and never `value` last, so the landing is a visible change. Empty when no candidate
 * differs from `value`: there is nothing to flicker through.
 */
export function resolveRevealFrames(candidates: readonly string[], value: string, steps: number = revealTextMotion.steps): string[] {
  if (!value.trim()) throw new TypeError("RevealText requires a value");
  if (candidates.some((candidate) => !candidate.trim())) throw new TypeError("RevealText candidates must not be empty");
  const others = [...new Set(candidates)].filter((candidate) => candidate !== value);
  if (others.length === 0) return [];
  // With one other text the flicker alternates it with the value, ending on the other text.
  const source = others.length === 1 ? [others[0]!, value] : others;
  const frames = Array.from({ length: steps }, (_, index) => source[index % source.length]!);
  return frames.at(-1) === value ? frames.slice(0, -1) : frames;
}

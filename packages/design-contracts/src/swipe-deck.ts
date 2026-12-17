// SwipeDeck (beta, 2026-12-08 HJM extension design §1-2): a stack of cards the person sorts by sliding the top one
// left or right (and optionally up). Today-going's flyer deck (`packages/app-core/src/swipe.ts`) is the origin of these
// numbers, tuned there by hand; change them only after comparing on a device. Only the fly-away time moved onto the
// motion tokens (`motion.normal` + `easing.exit`; 260ms was off the scale).
//
// The release decision and the drag geometry are called on the UI thread from Reanimated gesture callbacks, so each
// function starts with the "worklet" directive (the `buildLiquidToastGeometry` precedent in toast-liquid.ts); on the Web
// and in node tests the directive is an inert string. They read `swipeDeckBehavior`, which the worklet captures.
//
// Directions are physical and do not flip in RTL: the hand's direction is the meaning (ImageComparison keeps its
// coordinates for the same reason).
import { motion, spacing, spring, stroke } from "./foundations.js";
import type { ColorReference } from "./color-references.js";
import { semanticColors } from "./semantic-colors.js";
import { tagRecipe } from "./tag.js";
import type { AspectRatioValue } from "./aspect-ratio.js";

export type SwipeDeckDirection = "left" | "right" | "up";
export type SwipeDeckAxis = "x" | "y" | null;
/** A direction's colour: its IconButton tone and its hint pill. No `success`: IconButton has no success tone. */
export type SwipeDeckActionTone = "neutral" | "brand" | "danger";
/** How the undo control is drawn: an icon-only ghost IconButton (default) or a ghost Button with the label. */
export type SwipeDeckUndoPresentation = "icon" | "text";

export const swipeDeckBehavior = {
  /** Past this distance the drag locks to one axis, so a diagonal drag never shows two hints. */
  axisLockPx: 8,
  /** Sideways commit: share of the card width, or release speed (px/ms). */
  sideRatio: 0.28,
  sideVelocity: 0.5,
  /** Upward commit: distance or speed (px/ms). */
  upDistancePx: 120,
  upVelocity: 0.6,
  maxTiltDeg: 12,
  /** The card behind starts at this scale and grows to 1 as the top card is dragged. */
  nextScale: 0.94,
  /** The hint is fully opaque at this share of the width. */
  hintFullRatio: 0.22,
  /** A direction with no action (down, or up without an up action) follows the finger at this ratio. */
  edgeResistance: 0.25,
  /**
   * Without an up action the pan activates only past ±12 horizontally and fails past ±12 vertically, so a vertical
   * scroll around the deck keeps working.
   */
  activeOffsetPx: 12,
  /** Fly-away continuing a finger swipe: the card is already moving, tilted and hinted when it is let go. */
  fly: { duration: motion.normal, easing: "exit" },
  /**
   * Fly-away starting from rest (a button, an accessibility action). 2026-12-08 HJM extension design 2 §4: with the
   * swipe's 200ms accelerating curve a card at rest stays on screen ~156ms and moves under a third of the width in the
   * first 70ms, so it read as vanishing. The slow token keeps the same exit curve (the off-screen tail is not seen).
   */
  flyFromRest: { duration: motion.slow, easing: "exit" },
  /** Without a drag the card behind never grew; after a rest commit the new top card grows from `nextScale` to 1. */
  promote: { duration: motion.normal, easing: "enter" },
  /** The leaving card carries its direction's pill; from rest it fades in over this, after a swipe it is already shown. */
  flyHintIn: { duration: motion.fast, easing: "standard" },
  /** A card that is not committed springs back from the release speed, without overshoot. */
  settle: spring.responsive,
  /** Reduced motion: no drag, buttons only, and the next card fades in over `motion.fast`. */
  reducedMotionDuration: motion.fast,
} as const;

const actionTones = {
  neutral: { button: "secondary", hint: tagRecipe.tones.neutral },
  brand: { button: "primary", hint: tagRecipe.tones.brand },
  // Tag has no danger tone; the hint uses the danger feedback plate as Badge does.
  danger: {
    button: "danger",
    hint: {
      background: semanticColors.feedback.danger.badgeBackground,
      content: semanticColors.feedback.danger.foreground,
      border: semanticColors.feedback.danger.border,
    },
  },
} as const satisfies Record<SwipeDeckActionTone, { button: "primary" | "secondary" | "danger"; hint: { background: ColorReference; content: ColorReference; border: ColorReference } }>;

export const swipeDeckRecipe = {
  defaults: { cardAspectRatio: "portrait" as AspectRatioValue, tone: "neutral" as SwipeDeckActionTone, undoPresentation: "icon" as SwipeDeckUndoPresentation },
  /** Cards drawn at once: the top, the one behind, and the one leaving. Others are not mounted. */
  mountedCards: 3,
  /**
   * `minHeight`: the least a card shrinks to so that the deck ends inside a screen-scrolled body's viewport (a deck that
   * starts lower than that keeps this height and the body scrolls to it). Room for a direction pill in each top corner
   * (`hint`) above a line of the card's own content.
   */
  card: { radius: "lg", tone: "default", borderWidth: stroke.default, minHeight: 160 },
  /** Space between the card area and the button row. */
  gap: spacing.md,
  /** Left action · (up action) · right action as large IconButtons; undo is a small ghost IconButton at the row start. */
  /**
   * `undo.text`: the undo as a small ghost Button with its label (2026-12-13 Utilverse QA: a lone undo glyph beside the
   * large direction buttons in a quiz was not read as "back to the previous card"). Same size step and tone as the
   * icon, so the row keeps its weight; the label is the product's.
   */
  buttons: { size: "large", gap: spacing.lg, undo: { size: "small", tone: "ghost", text: { size: "small", tone: "ghost" } } },
  /** The flat pill in the card's top corner opposite the drag: the direction's icon and label (Tag recipe size). */
  hint: {
    inset: spacing.md,
    minHeight: tagRecipe.size.minHeight,
    paddingHorizontal: spacing.xs,
    gap: spacing.xxs,
    borderWidth: stroke.default,
    textVariant: "label",
    iconSize: 16,
  },
  actionTones,
} as const;

/** The axis a drag is locked to, or null while it is still inside the lock distance. */
export function lockSwipeDeckAxis(dx: number, dy: number): SwipeDeckAxis {
  "worklet";
  if (Math.hypot(dx, dy) < swipeDeckBehavior.axisLockPx) return null;
  return Math.abs(dy) > Math.abs(dx) ? "y" : "x";
}

/**
 * The finger's offset as the card follows it: 1:1 toward a direction with an action, `edgeResistance` toward one
 * without (down always; up when there is no up action). On the locked axis only.
 */
export function resolveSwipeDeckOffset(axis: SwipeDeckAxis, dx: number, dy: number, up: boolean): Readonly<{ x: number; y: number }> {
  "worklet";
  if (axis === "x") return { x: dx, y: 0 };
  if (axis === "y") return { x: 0, y: dy < 0 && up ? dy : dy * swipeDeckBehavior.edgeResistance };
  return { x: 0, y: 0 };
}

/** What to do when the finger lifts. Velocities are px/ms (Gesture Handler reports px/s). Null springs back. */
export function resolveSwipeDeckRelease(input: Readonly<{ axis: SwipeDeckAxis; dx: number; dy: number; vx: number; vy: number; width: number; up: boolean }>): SwipeDeckDirection | null {
  "worklet";
  const { axis, dx, dy, vx, vy, width, up } = input;
  if (axis === "y") return up && (dy < -swipeDeckBehavior.upDistancePx || vy < -swipeDeckBehavior.upVelocity) ? "up" : null;
  if (axis === "x") {
    const far = width * swipeDeckBehavior.sideRatio;
    if (dx > far || vx > swipeDeckBehavior.sideVelocity) return "right";
    if (dx < -far || vx < -swipeDeckBehavior.sideVelocity) return "left";
  }
  return null;
}

/** The top card's tilt while dragged sideways, within ±maxTiltDeg. */
export function swipeDeckTilt(dx: number, width: number): number {
  "worklet";
  if (width <= 0) return 0;
  const tilt = (dx / width) * swipeDeckBehavior.maxTiltDeg * 2;
  return Math.max(-swipeDeckBehavior.maxTiltDeg, Math.min(swipeDeckBehavior.maxTiltDeg, tilt));
}

/** The hint to show while dragging and its strength (0–1); `armed` once a release would commit by distance. */
export function swipeDeckHint(axis: SwipeDeckAxis, dx: number, dy: number, width: number, up: boolean): Readonly<{ direction: SwipeDeckDirection; progress: number; armed: boolean }> | null {
  "worklet";
  if (axis === "y" && up && dy < 0) {
    return { direction: "up", progress: Math.min(1, -dy / swipeDeckBehavior.upDistancePx), armed: -dy > swipeDeckBehavior.upDistancePx };
  }
  if (axis === "x" && dx !== 0) {
    const full = Math.max(1, width * swipeDeckBehavior.hintFullRatio);
    return { direction: dx > 0 ? "right" : "left", progress: Math.min(1, Math.abs(dx) / full), armed: Math.abs(dx) > width * swipeDeckBehavior.sideRatio };
  }
  return null;
}

/** The scale of the card behind, growing from `nextScale` to 1 as the top card nears the commit distance. */
export function swipeDeckNextScale(dx: number, dy: number, width: number): number {
  "worklet";
  const progress = Math.min(1, Math.hypot(dx, dy) / Math.max(1, width * swipeDeckBehavior.sideRatio));
  return swipeDeckBehavior.nextScale + (1 - swipeDeckBehavior.nextScale) * progress;
}

/** Where a committed card flies to, past the deck's edge. */
export function swipeDeckFlyTarget(direction: SwipeDeckDirection, width: number, height: number): Readonly<{ x: number; y: number; rotate: number }> {
  "worklet";
  if (direction === "up") return { x: 0, y: -height * 1.2, rotate: 0 };
  const sign = direction === "right" ? 1 : -1;
  return { x: sign * width * 1.5, y: 40, rotate: sign * swipeDeckBehavior.maxTiltDeg * 1.5 };
}

/** Arrow keys as the keyboard path (Web). */
export function swipeDeckDirectionForKey(key: string): SwipeDeckDirection | null {
  if (key === "ArrowRight") return "right";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowUp") return "up";
  return null;
}

/**
 * Keys unique and non-empty; every action labelled; undo given as a handler and label together. With the `icon`
 * presentation (default) `label` means label and icon; with `text` the icon is not drawn, so passing one is refused
 * rather than silently dropped (`icon`).
 */
export function validateSwipeDeck(input: Readonly<{ label: string; keys: readonly string[]; actionLabels: readonly string[]; undo: Readonly<{ handler: boolean; label: boolean; presentation?: SwipeDeckUndoPresentation; icon?: boolean }> }>): void {
  if (!input.label.trim()) throw new TypeError("SwipeDeck requires a label");
  const seen = new Set<string>();
  for (const key of input.keys) {
    if (!key || seen.has(key)) throw new TypeError(`SwipeDeck item keys must be unique and non-empty: ${key}`);
    seen.add(key);
  }
  if (input.actionLabels.some((label) => !label.trim())) throw new TypeError("SwipeDeck actions require labels");
  if (input.undo.handler !== input.undo.label) throw new TypeError("SwipeDeck onUndo and undoLabel go together");
  const presentation = input.undo.presentation ?? swipeDeckRecipe.defaults.undoPresentation;
  if (presentation !== "icon" && presentation !== "text") throw new TypeError(`Unsupported SwipeDeck undoPresentation: ${String(presentation)}`);
  if (presentation === "text" && input.undo.icon) throw new TypeError("SwipeDeck undoPresentation=\"text\" draws no undoIcon; omit it");
}

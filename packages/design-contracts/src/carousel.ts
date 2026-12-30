import type { BehaviorContract } from "./behaviors.js";
import type { ColorReference } from "./color-references.js";
import type { SemanticIconName } from "./icon.js";
import { focusIndicatorContract } from "./component-contracts.js";
import { control, motionPreset, opacity, spacing } from "./foundations.js";
import { assertFiniteNumber } from "./number-field.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * Ant Design Carousel's default infinite loop is intentionally not reproduced;
 * autoplay remains opt-in in both libraries — automatic movement can obscure what this contract treats as
 * non-negotiable: a reliable answer to "where am I, and where does it end".
 * See docs/carousel.md for the accessibility rationale on every point below.
 */
export type CarouselSlideDescriptor<Id extends string = string> = Readonly<{
  id: Id;
  /** Accessible name for the slide, e.g. "8/19 두산 vs LG". The slide's visual content is product-owned. */
  label: string;
}>;

export type CarouselAutoplayConfig = Readonly<{
  /** Minimum time a slide stays current before an automatic advance. */
  intervalMs: number;
}>;

/**
 * Renderer-facing prop shape only — mirrors SelectSelection's controlled/
 * uncontrolled duality, but the resolver below always takes a concrete,
 * already-resolved `currentKey` (see CarouselDescriptor) so validation and
 * position math never have to branch on which mode the product chose.
 */
export type ControlledCarouselSelection<Id extends string = string> = Readonly<{
  currentKey: Id;
  defaultCurrentKey?: never;
  onCurrentKeyChange(key: Id): void;
}>;

/** After mount, removing the current slide selects the slide at its previous
 * position, clamped to the new last position, and emits onCurrentKeyChange once.
 * An invalid initial default and an empty collection still fail validation. */
export type UncontrolledCarouselSelection<Id extends string = string> = Readonly<{
  currentKey?: never;
  defaultCurrentKey?: Id;
  onCurrentKeyChange?: (key: Id) => void;
}>;

export type CarouselSelection<Id extends string = string> =
  | ControlledCarouselSelection<Id>
  | UncontrolledCarouselSelection<Id>;

export type CarouselDescriptor<Id extends string = string> = Readonly<{
  slides: readonly CarouselSlideDescriptor<Id>[];
  currentKey: Id;
  /** Absent by default. Autoplay is opt-in — see docs/carousel.md. */
  autoplay?: CarouselAutoplayConfig;
}>;

function assertNonEmpty(value: string, field: string): void {
  if (value.trim().length === 0) {
    throw new TypeError(`Carousel ${field} must not be empty`);
  }
}

export function validateCarouselSlide<Id extends string>(
  slide: CarouselSlideDescriptor<Id>,
): void {
  assertNonEmpty(slide.id, "slide id");
  if (slide.id !== slide.id.trim()) {
    throw new TypeError("Carousel slide id must not start or end with whitespace");
  }
  assertNonEmpty(slide.label, "slide label");
}

export function validateCarouselAutoplayConfig(
  autoplay: CarouselAutoplayConfig,
): void {
  assertFiniteNumber(autoplay.intervalMs, "autoplay.intervalMs");
  if (autoplay.intervalMs <= 0) {
    throw new RangeError("Carousel autoplay.intervalMs must be greater than zero");
  }
}

export function validateCarouselDescriptor<Id extends string>(
  descriptor: CarouselDescriptor<Id>,
): void {
  if (descriptor.slides.length === 0) {
    throw new RangeError("Carousel must contain at least one slide");
  }
  const ids = new Set<Id>();
  for (const slide of descriptor.slides) {
    validateCarouselSlide(slide);
    if (ids.has(slide.id)) {
      throw new TypeError(`Duplicate Carousel slide id: ${slide.id}`);
    }
    ids.add(slide.id);
  }
  if (!ids.has(descriptor.currentKey)) {
    throw new RangeError(
      `Carousel currentKey does not match any slide id: ${String(descriptor.currentKey)}`,
    );
  }
  if (descriptor.autoplay) {
    validateCarouselAutoplayConfig(descriptor.autoplay);
  }
}

export type CarouselAccessibleNameInfo = Readonly<{
  position: number;
  total: number;
  label: string;
}>;

/**
 * Same reason Steps and Timeline do not assemble their own accessible name:
 * counter-word grammar and phrase order are product-owned copy decisions.
 */
export type ComposeCarouselAccessibleName = (
  info: CarouselAccessibleNameInfo,
) => string;

export type ResolvedCarouselSlideDescriptor<Id extends string = string> =
  CarouselSlideDescriptor<Id> &
    Readonly<{
      /** 1-indexed so position and label both preserve reading order for renderers. */
      position: number;
      total: number;
      current: boolean;
      /**
       * True for every slide but the current one. A renderer must exclude an
       * inert slide's interactive content from both focus and the
       * accessibility tree — a hidden slide whose link can still receive
       * focus is worse than one that is simply unreachable until the user
       * advances to it (see docs/carousel.md).
       */
      inert: boolean;
      accessibleName: string;
    }>;

export type ResolveCarouselOptions = Readonly<{
  composeAccessibleName: ComposeCarouselAccessibleName;
}>;

/**
 * Attaches order, current/inert, and the composed accessible name used by
 * both the slide group and its indicator dot — one composer, reused for
 * every render target, the same way Steps reuses a single composer.
 */
export function resolveCarouselDescriptor<Id extends string>(
  descriptor: CarouselDescriptor<Id>,
  options: ResolveCarouselOptions,
): readonly ResolvedCarouselSlideDescriptor<Id>[] {
  validateCarouselDescriptor(descriptor);
  if (typeof options.composeAccessibleName !== "function") {
    throw new TypeError("Carousel composeAccessibleName must be a function");
  }

  const total = descriptor.slides.length;
  return descriptor.slides.map((slide, index) => {
    const position = index + 1;
    const current = slide.id === descriptor.currentKey;
    const accessibleName = options.composeAccessibleName({
      position,
      total,
      label: slide.label,
    });
    if (typeof accessibleName !== "string" || accessibleName.trim().length === 0) {
      throw new TypeError(
        "Carousel composeAccessibleName must return a non-empty string",
      );
    }
    return { ...slide, position, total, current, inert: !current, accessibleName };
  });
}

export type CarouselNavigationIntent = "next" | "previous" | "first" | "last";

/**
 * Clamps at the first/last slide instead of wrapping — infinite loop is out
 * of scope (see docs/carousel.md), so there is no modulo here at all, unlike
 * getCollectionNavigationTarget's `loop` parameter elsewhere in this package.
 */
export function getCarouselNavigationTarget<Id extends string>(
  descriptor: CarouselDescriptor<Id>,
  intent: CarouselNavigationIntent,
): Id {
  validateCarouselDescriptor(descriptor);
  const { slides, currentKey } = descriptor;
  if (intent === "first") return slides[0]!.id;
  if (intent === "last") return slides.at(-1)!.id;
  const currentIndex = slides.findIndex((slide) => slide.id === currentKey);
  const delta = intent === "next" ? 1 : -1;
  const clampedIndex = Math.min(
    Math.max(currentIndex + delta, 0),
    slides.length - 1,
  );
  return slides[clampedIndex]!.id;
}

export type CarouselAutoplayInputs = Readonly<{
  /** True whenever a platform reduce-motion preference is active. */
  reducedMotion: boolean;
  /** Renderer-combined pointer hover, focus-within, and drag signal. */
  paused: boolean;
}>;

/**
 * Autoplay is never active without an explicit config, under reduce motion,
 * or while the user is hovering, focusing, or dragging the carousel — the
 * three guards the brief requires are one function so a renderer cannot wire
 * an autoplay timer that forgets one of them.
 */
export function isCarouselAutoplayActive(
  autoplay: CarouselAutoplayConfig | undefined,
  inputs: CarouselAutoplayInputs,
): boolean {
  if (!autoplay) return false;
  validateCarouselAutoplayConfig(autoplay);
  return !inputs.reducedMotion && !inputs.paused;
}

export const carouselBehaviorDefaults = {
  autoplay: false,
} as const satisfies Readonly<{ autoplay: boolean }>;

export const carouselBehavior = {
  controlled: ["currentKey", "defaultCurrentKey", "onCurrentKeyChange"],
  inputs: ["autoplay", "reducedMotion", "dragged"],
  defaults: carouselBehaviorDefaults,
  stateAxes: {
    interaction: ["idle", "dragged"],
    value: ["selected"],
  },
  web: {
    roles: ["region", "group"],
    keyboard: ["Tab", "Enter", "Space", "ArrowLeft", "ArrowRight"],
    focus: "native",
  },
  native: {
    roles: ["adjustable"],
    states: ["selected"],
    actions: ["increment", "decrement"],
  },
  scenarios: [
    "current-position-is-announced-with-a-readable-name-not-dots-alone",
    "inactive-slide-content-is-excluded-from-focus-and-the-accessibility-tree",
    "previous-next-and-dot-controls-stay-in-tab-order-regardless-of-current-slide",
    "arrow-keys-move-one-slide-on-web-and-a-touch-swipe-moves-one-slide-on-both",
    "boundary-slides-clamp-instead-of-wrapping-because-loop-is-out-of-scope",
    "autoplay-is-opt-in-and-off-by-default",
    "autoplay-never-runs-when-reduced-motion-is-active",
    "autoplay-pauses-on-hover-focus-or-drag-and-does-not-announce-automatic-transitions",
  ],
} as const satisfies BehaviorContract;

/**
 * PageIndicator is Carousel's position dot row on its own, for a product-owned pager (a paging FlatList or
 * scroll-snap row) that Carousel cannot host because Carousel owns its slides. It reuses `carouselRecipe.dot`
 * and the same clamped navigation, so both rows look and behave the same. Added 2026-10-18 for the Utilverse
 * launcher, which drew its own dots under a native pager.
 */
export type PageIndicatorDescriptor = Readonly<{
  /** Number of pages, at least 1. */
  count: number;
  /** Zero-based current page. */
  currentIndex: number;
  /** Limit the visible window around the current page; omitted shows every page. */
  maxVisibleDots?: number;
}>;

export type PageIndicatorAccessibleNameInfo = Readonly<{ position: number; total: number }>;

/** Product-owned copy for one page, e.g. "Home page 2 of 5" — counter grammar is not the renderer's. */
export type ComposePageIndicatorAccessibleName = (info: PageIndicatorAccessibleNameInfo) => string;

export type ResolvedPageIndicatorDot = Readonly<{
  index: number;
  /** 1-indexed reading position. */
  position: number;
  total: number;
  current: boolean;
  accessibleName: string;
  /** Size of the dot, 1 at full size: smaller at an edge past which the window hides pages, as on the iOS home. */
  scale: number;
}>;

export function validatePageIndicatorDescriptor(descriptor: PageIndicatorDescriptor): void {
  if (!Number.isSafeInteger(descriptor.count) || descriptor.count < 1) {
    throw new RangeError("PageIndicator count must be a positive integer");
  }
  if (
    !Number.isSafeInteger(descriptor.currentIndex) ||
    descriptor.currentIndex < 0 ||
    descriptor.currentIndex >= descriptor.count
  ) {
    throw new RangeError(`PageIndicator currentIndex is out of range: ${String(descriptor.currentIndex)}`);
  }
  if (descriptor.maxVisibleDots !== undefined && (!Number.isSafeInteger(descriptor.maxVisibleDots) || descriptor.maxVisibleDots < 1)) {
    throw new RangeError("PageIndicator maxVisibleDots must be a positive integer");
  }
}

export function resolvePageIndicator(
  descriptor: PageIndicatorDescriptor,
  composeAccessibleName: ComposePageIndicatorAccessibleName,
): readonly ResolvedPageIndicatorDot[] {
  validatePageIndicatorDescriptor(descriptor);
  if (typeof composeAccessibleName !== "function") {
    throw new TypeError("PageIndicator composeAccessibleName must be a function");
  }
  // Product-owned launchers can contain many pages. Keep the current page in a bounded window without
  // renumbering it: accessibility names and navigation still address the complete pager.
  const length = Math.min(descriptor.count, descriptor.maxVisibleDots ?? descriptor.count);
  const start = Math.max(0, Math.min(descriptor.currentIndex - Math.floor(length / 2), descriptor.count - length));
  // The two dots by an edge with pages past it get smaller, which says the row goes on. Under five dots there is no
  // room for that beside the current one.
  const [outer, inner] = carouselRecipe.dot.windowEdgeScale;
  const scaleAt = (offset: number) => {
    if (length < 5) return 1;
    const before = start > 0 ? offset : 2;
    const after = start + length < descriptor.count ? length - 1 - offset : 2;
    const fromEdge = Math.min(before, after);
    return fromEdge === 0 ? outer : fromEdge === 1 ? inner : 1;
  };
  return Array.from({ length }, (_, offset) => {
    const index = start + offset;
    const accessibleName = composeAccessibleName({ position: index + 1, total: descriptor.count });
    if (typeof accessibleName !== "string" || accessibleName.trim().length === 0) {
      throw new TypeError("PageIndicator composeAccessibleName must return a non-empty string");
    }
    return { index, position: index + 1, total: descriptor.count, current: index === descriptor.currentIndex, accessibleName, scale: scaleAt(offset) };
  });
}

/** Clamps like getCarouselNavigationTarget: a pager indicator has an end, it never wraps. */
export function getPageIndicatorTarget(
  descriptor: PageIndicatorDescriptor,
  intent: CarouselNavigationIntent,
): number {
  validatePageIndicatorDescriptor(descriptor);
  if (intent === "first") return 0;
  if (intent === "last") return descriptor.count - 1;
  return Math.min(Math.max(descriptor.currentIndex + (intent === "next" ? 1 : -1), 0), descriptor.count - 1);
}

export type CarouselSize = "medium";

export const carouselRecipe = {
  slots: [
    "root",
    "track",
    "slide",
    "dots",
    "dot",
    "previousControl",
    "nextControl",
  ] as const,
  defaults: { size: "medium" },
  sizes: {
    medium: {
      gap: spacing.sm,
      controlHitTarget: control.minTouchTarget,
      controlIcon: "sm",
    },
  },
  dot: {
    diameter: 8,
    compactGap: spacing.xs,
    hitTarget: control.minTouchTarget,
    /** The platform page control's pitch; 20 made a launcher's row of pages much longer than the iOS home's (2026-12-30). */
    compactHitWidth: spacing.md,
    /** The outermost dot and the one beside it where a limited window hides more pages. */
    windowEdgeScale: [0.5, 0.75],
    color: {
      inactive: semanticColors.border.strong,
      current: semanticColors.content.brand,
      /**
       * `tone="neutral"`: a pager on a launcher or wallpaper, where brand-coloured dots compete with the content
       * (Utilverse home, 2026-12-07). Same ink as the platform page control.
       */
      currentNeutral: semanticColors.content.primary,
    },
  },
  /** Previous/next chrome is composed from IconButton (ghost tone) rather than owning new button visuals. */
  control: {
    icons: {
      previous: "chevronStart",
      next: "chevronEnd",
    } as const satisfies Readonly<{ previous: SemanticIconName; next: SemanticIconName }>,
  },
  states: {
    focus: focusIndicatorContract,
    draggedOpacity: opacity.dragged,
  },
  /**
   * Manual slide-to-slide movement crossfades rather than snapping under
   * Reduce Motion, reusing the existing "context" preset instead of a new
   * token — autoplay itself simply does not run at all (isCarouselAutoplayActive).
   */
  transition: motionPreset.context,
} as const satisfies {
  slots: readonly string[];
  defaults: { size: CarouselSize };
  sizes: Record<
    CarouselSize,
    { gap: number; controlHitTarget: number; controlIcon: string }
  >;
  dot: {
    diameter: number;
    compactGap: number;
    hitTarget: number;
    compactHitWidth: number;
    windowEdgeScale: readonly [number, number];
    color: Record<"inactive" | "current" | "currentNeutral", ColorReference>;
  };
  control: {
    icons: Readonly<{ previous: SemanticIconName; next: SemanticIconName }>;
  };
  states: {
    focus: typeof focusIndicatorContract;
    draggedOpacity: number;
  };
  transition: typeof motionPreset.context;
};

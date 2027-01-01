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
export type CarouselSelection<Id extends string = string> = ControlledCarouselSelection<Id> | UncontrolledCarouselSelection<Id>;
export type CarouselDescriptor<Id extends string = string> = Readonly<{
    slides: readonly CarouselSlideDescriptor<Id>[];
    currentKey: Id;
    /** Absent by default. Autoplay is opt-in — see docs/carousel.md. */
    autoplay?: CarouselAutoplayConfig;
}>;
export declare function validateCarouselSlide<Id extends string>(slide: CarouselSlideDescriptor<Id>): void;
export declare function validateCarouselAutoplayConfig(autoplay: CarouselAutoplayConfig): void;
export declare function validateCarouselDescriptor<Id extends string>(descriptor: CarouselDescriptor<Id>): void;
export type CarouselAccessibleNameInfo = Readonly<{
    position: number;
    total: number;
    label: string;
}>;
/**
 * Same reason Steps and Timeline do not assemble their own accessible name:
 * counter-word grammar and phrase order are product-owned copy decisions.
 */
export type ComposeCarouselAccessibleName = (info: CarouselAccessibleNameInfo) => string;
export type ResolvedCarouselSlideDescriptor<Id extends string = string> = CarouselSlideDescriptor<Id> & Readonly<{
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
export declare function resolveCarouselDescriptor<Id extends string>(descriptor: CarouselDescriptor<Id>, options: ResolveCarouselOptions): readonly ResolvedCarouselSlideDescriptor<Id>[];
export type CarouselNavigationIntent = "next" | "previous" | "first" | "last";
/**
 * Clamps at the first/last slide instead of wrapping — infinite loop is out
 * of scope (see docs/carousel.md), so there is no modulo here at all, unlike
 * getCollectionNavigationTarget's `loop` parameter elsewhere in this package.
 */
export declare function getCarouselNavigationTarget<Id extends string>(descriptor: CarouselDescriptor<Id>, intent: CarouselNavigationIntent): Id;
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
export declare function isCarouselAutoplayActive(autoplay: CarouselAutoplayConfig | undefined, inputs: CarouselAutoplayInputs): boolean;
/**
 * How far content moves for a finger `over` px past its end. Each px moves it less than the last and it never passes
 * `size`, so an end feels held rather than stuck. Keeps the sign of `over`.
 */
export declare function rubberBand(over: number, size: number, resistance?: number): number;
/** Where a drag at `distance` px would glide to if it kept its `velocity` (px/s), as a decelerating scroll view does. */
export declare function projectRelease(distance: number, velocity: number): number;
/** Whose drag this is, decided once at the lock distance; null while the finger has not moved that far. */
export declare function resolveCarouselDragAxis(dx: number, dy: number): "horizontal" | "vertical" | null;
/** Distances run against reading direction: positive pulls the previous slide in. RTL renderers flip the screen's sign. */
export type CarouselDrag = Readonly<{
    distance: number;
    /** Width of one slide. */
    size: number;
    hasPrevious: boolean;
    hasNext: boolean;
}>;
/** Where the slides stand for a finger: with it up to the neighbour, then held back, since only the neighbours are drawn. */
export declare function resolveCarouselDragOffset({ distance, size, hasPrevious, hasNext }: CarouselDrag): number;
/**
 * The slide a released drag goes to, relative to the current one: 1 next, -1 previous, 0 stays. Never further than one.
 * Under reduced motion nothing followed the finger, so the distance alone decides, at the length of a deliberate swipe.
 */
export declare function resolveCarouselRelease({ distance, velocity, size, hasPrevious, hasNext, reducedMotion }: CarouselDrag & Readonly<{
    velocity: number;
    reducedMotion: boolean;
}>): -1 | 0 | 1;
export declare const carouselBehaviorDefaults: {
    readonly autoplay: false;
};
export declare const carouselBehavior: {
    readonly controlled: readonly ["currentKey", "defaultCurrentKey", "onCurrentKeyChange"];
    readonly inputs: readonly ["autoplay", "reducedMotion", "dragged"];
    readonly defaults: {
        readonly autoplay: false;
    };
    readonly stateAxes: {
        readonly interaction: readonly ["idle", "dragged"];
        readonly value: readonly ["selected"];
    };
    readonly web: {
        readonly roles: readonly ["region", "group"];
        readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowLeft", "ArrowRight"];
        readonly focus: "native";
    };
    readonly native: {
        readonly roles: readonly ["adjustable"];
        readonly states: readonly ["selected"];
        readonly actions: readonly ["increment", "decrement"];
    };
    readonly scenarios: readonly ["current-position-is-announced-with-a-readable-name-not-dots-alone", "inactive-slide-content-is-excluded-from-focus-and-the-accessibility-tree", "previous-next-and-dot-controls-stay-in-tab-order-regardless-of-current-slide", "arrow-keys-move-one-slide-on-web-and-a-touch-swipe-moves-one-slide-on-both", "boundary-slides-clamp-instead-of-wrapping-because-loop-is-out-of-scope", "autoplay-is-opt-in-and-off-by-default", "autoplay-never-runs-when-reduced-motion-is-active", "autoplay-pauses-on-hover-focus-or-drag-and-does-not-announce-automatic-transitions"];
};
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
export type PageIndicatorAccessibleNameInfo = Readonly<{
    position: number;
    total: number;
}>;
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
export declare function validatePageIndicatorDescriptor(descriptor: PageIndicatorDescriptor): void;
export declare function resolvePageIndicator(descriptor: PageIndicatorDescriptor, composeAccessibleName: ComposePageIndicatorAccessibleName): readonly ResolvedPageIndicatorDot[];
/** Clamps like getCarouselNavigationTarget: a pager indicator has an end, it never wraps. */
export declare function getPageIndicatorTarget(descriptor: PageIndicatorDescriptor, intent: CarouselNavigationIntent): number;
export type CarouselSize = "medium";
export declare const carouselRecipe: {
    readonly slots: readonly ["root", "track", "slide", "dots", "dot", "previousControl", "nextControl"];
    readonly defaults: {
        readonly size: "medium";
    };
    readonly sizes: {
        readonly medium: {
            readonly gap: 12;
            readonly controlHitTarget: 44;
            readonly controlIcon: "sm";
        };
    };
    readonly dot: {
        readonly diameter: 8;
        readonly compactGap: 8;
        readonly hitTarget: 44;
        /** The platform page control's pitch; 20 made a launcher's row of pages much longer than the iOS home's (2026-12-30). */
        readonly compactHitWidth: 16;
        /** The outermost dot and the one beside it where a limited window hides more pages. */
        readonly windowEdgeScale: readonly [0.5, 0.75];
        readonly color: {
            readonly inactive: Readonly<{
                source: "theme";
                key: "textWeak";
                alpha?: number;
            }>;
            readonly current: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            /**
             * `tone="neutral"`: a pager on a launcher or wallpaper, where brand-coloured dots compete with the content
             * (Utilverse home, 2026-12-07). Same ink as the platform page control.
             */
            readonly currentNeutral: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
        };
    };
    /** Previous/next chrome is composed from IconButton (ghost tone) rather than owning new button visuals. */
    readonly control: {
        readonly icons: {
            readonly previous: "chevronStart";
            readonly next: "chevronEnd";
        };
    };
    readonly states: {
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly draggedOpacity: 0.64;
    };
    /** The slides follow the finger and settle with its speed (2027-01-01; a 44px swipe used to swap them on release). */
    readonly drag: {
        /** Travel that decides between this carousel and the page's vertical scroll. */
        readonly lockDistance: 10;
        readonly edgeResistance: 0.55;
        /** Seconds of release speed added to the distance: a scroll view's 0.99 per ms deceleration, 0.99 / (1 - 0.99) ms. */
        readonly projectionSeconds: 0.099;
        /** Share of a slide the projected release has to pass. */
        readonly pageFraction: 0.5;
        /** Reduced motion swaps the slide without tracking; this is the swipe it takes. */
        readonly reducedMotionDistance: 44;
        readonly settleSpring: "responsive";
    };
    /**
     * Manual slide-to-slide movement crossfades rather than snapping under
     * Reduce Motion, reusing the existing "context" preset instead of a new
     * token — autoplay itself simply does not run at all (isCarouselAutoplayActive).
     */
    readonly transition: {
        readonly duration: 320;
        readonly easing: "emphasized";
        readonly reducedMotion: "opacity";
    };
};
//# sourceMappingURL=carousel.d.ts.map
/** Numeric units are consumed as CSS pixels on web and density-independent points on native. */
export declare const spacing: {
    readonly xxs: 4;
    readonly xs: 8;
    readonly sm: 12;
    readonly md: 16;
    readonly lg: 20;
    readonly xl: 24;
    readonly xxl: 32;
    readonly xxxl: 40;
};
export declare const radius: {
    readonly sm: 8;
    readonly md: 12;
    readonly lg: 16;
    readonly xl: 24;
    readonly full: 999;
};
/**
 * Concentric corners: the radius of an element inset by `padding` inside an `outer` corner is the largest radius token
 * at or below `outer − padding`, so the two curves share a centre. When the padding reaches the outer radius no
 * concentric curve exists and the smallest token (`sm`) is used; inside a capsule (`full`) the element is a capsule.
 * 2026-12-08 HJM extension design §3-2-9: radius.md only said "the inner corner is not larger than the outer", which
 * left each new recipe (CellGrid frame and cells, SwipeDeck hint pill) to pick a value by eye. Existing recipe values are
 * not rewritten with it (no visual change); new nested surfaces use it. Returns a token name so a design profile's
 * radius scale still applies.
 */
export declare function resolveInnerRadius(outer: keyof typeof radius, padding: keyof typeof spacing): keyof typeof radius;
/**
 * Ordered fallbacks keep the contract platform-neutral: Web renderers join
 * the list as a CSS stack, while native renderers request the first named
 * family (or their OS default mapping), rather than receiving a CSS stack.
 */
export declare const fontFamily: {
    readonly ui: readonly ["Pretendard Variable", "Pretendard", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"];
    readonly code: readonly ["ui-monospace", "SFMono-Regular", "SF Mono", "Menlo", "Monaco", "Cascadia Mono", "Consolas", "Liberation Mono", "monospace"];
};
export type FontFamily = keyof typeof fontFamily;
/**
 * Native has no variable-weight selection on every platform, so each weight is its own registered face.
 * Keys match the asset map exported by `@hjmds/react-native/fonts`; 400 doubles as the family name inputs use.
 */
export declare const pretendardNativeFaces: {
    readonly "400": "Pretendard";
    readonly "500": "Pretendard-Medium";
    readonly "600": "Pretendard-SemiBold";
    readonly "700": "Pretendard-Bold";
    readonly "800": "Pretendard-ExtraBold";
};
/** Nearest bundled face for a CSS/RN font weight ("normal", "bold", 100–900). */
export declare function resolvePretendardNativeFace(weight: string | number | undefined): (typeof pretendardNativeFaces)[keyof typeof pretendardNativeFaces];
/** Display/reading roles are optional so existing ui/code product profiles retain their fonts. */
export type FontRole = "ui" | "display" | "reading" | "code";
export type FontFamilyRoles = Readonly<{
    ui: readonly string[];
    code: readonly string[];
    display?: readonly string[];
    reading?: readonly string[];
}>;
export declare function resolveFontFamilyStack(families: FontFamilyRoles, role: FontRole): readonly string[];
/** String weights translate unchanged to CSS and React Native text styles. */
export declare const fontWeight: {
    readonly regular: "400";
    readonly medium: "500";
    readonly semibold: "600";
    readonly bold: "700";
    readonly heavy: "800";
};
export type FontWeight = keyof typeof fontWeight;
export type FontWeightValue = (typeof fontWeight)[FontWeight];
/** Numeric tracking uses CSS pixels on Web and density-independent points on Native. */
export declare const letterSpacing: {
    readonly tight: -0.2;
    readonly normal: 0;
    readonly wide: 0.2;
};
export type LetterSpacing = keyof typeof letterSpacing;
/** Renderers map the shared intent to `font-variant-numeric` / `fontVariant`. */
export declare const numeric: {
    readonly proportional: "proportional-nums";
    readonly tabular: "tabular-nums";
};
export type NumericVariant = keyof typeof numeric;
export declare const typography: {
    readonly caption: {
        readonly fontSize: 11;
        readonly lineHeight: 16;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
    readonly label: {
        readonly fontSize: 12;
        readonly lineHeight: 18;
        readonly fontWeight: "500";
        readonly letterSpacing: 0;
    };
    readonly body: {
        readonly fontSize: 14;
        readonly lineHeight: 20;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
    readonly bodyLarge: {
        readonly fontSize: 16;
        readonly lineHeight: 24;
        readonly fontWeight: "400";
        readonly letterSpacing: 0;
    };
    readonly title: {
        readonly fontSize: 18;
        readonly lineHeight: 26;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    readonly titleLarge: {
        readonly fontSize: 20;
        readonly lineHeight: 28;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    readonly heading: {
        readonly fontSize: 24;
        readonly lineHeight: 32;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
};
/** Weight of a name that repeats down a screen (list row, accordion, notice, toast, conversation): one step under the titles. */
export declare const rowTitleWeight: "500";
/**
 * The one exception to the `heading` 24 cap: a screen's single result number (a split-bill amount, a converted
 * value). 2026-12-07 user approval for the Utilverse mini-app UI (Toss-style result screens drew ~48pt): a 24pt
 * result read like any other title, so the answer did not stand out. Kept out of `typography` on purpose so it is
 * not a Text variant or a design-profile step — only `Statistic density="hero"` and `TimerDisplay size="large"`
 * (2026-12-08 HJM extension design §1-1: a timer screen's one value) draw it, which keeps it to one labelled numeric
 * value (StatisticGroup rejects the hero density).
 */
export declare const heroNumeric: {
    readonly fontSize: 44;
    readonly lineHeight: 52;
    readonly fontWeight: "600";
    readonly letterSpacing: -0.2;
};
export type TextVariant = keyof typeof typography;
/** Visual variants choose a default family role; semantics and sizes remain independent. */
export declare function resolveTextFontRole(variant: TextVariant, role?: FontRole): FontRole;
/**
 * Document heading hierarchy without widening the established `TextVariant`
 * union. Every level reuses a semantic text style, so no heading exceeds `typography.heading`.
 */
export declare const heading: {
    /**
     * @deprecated Same as `level3` since the display tier was removed (2026-10-17 user decision, "큰 글자
     * 정책은 없애"; it was 40/48/600). Kept so existing consumers keep compiling; use `level3`.
     */
    readonly level1: {
        readonly fontSize: 24;
        readonly lineHeight: 32;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    /** @deprecated Same as `level3` since the display tier was removed (was 32/40/600); use `level3`. */
    readonly level2: {
        readonly fontSize: 24;
        readonly lineHeight: 32;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    readonly level3: {
        readonly fontSize: 24;
        readonly lineHeight: 32;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    readonly level4: {
        readonly fontSize: 20;
        readonly lineHeight: 28;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
    readonly level5: {
        readonly fontSize: 18;
        readonly lineHeight: 26;
        readonly fontWeight: "600";
        readonly letterSpacing: -0.2;
    };
};
export type HeadingLevel = keyof typeof heading;
/** Glyphs include icons and avatars; they do not inherit paragraph line-height. */
export declare const glyph: {
    readonly xs: 14;
    readonly sm: 20;
    readonly md: 24;
    readonly lg: 28;
    readonly xl: 32;
    readonly xxl: 44;
    readonly xxxl: 48;
};
export type GlyphSize = keyof typeof glyph;
/**
 * Damped springs (mass 1) for position and size; colour and opacity keep the timed curves. Native drivers take these
 * numbers directly, Web reads the `linear()` curve `resolveSpringCurve` samples from the same numbers, so both
 * platforms move alike (2026-12-23 redesign).
 *
 * - `press` / `release`: a control shrinking under the finger and coming back.
 * - `move`: a selection mark sliding to its new place.
 * - `settle`: a dragged object coming to rest.
 * - `sheet`: a sheet or another large surface entering.
 */
export declare const spring: {
    readonly responsive: {
        readonly stiffness: 760;
        readonly damping: 52;
        readonly mass: 1;
    };
    readonly expressive: {
        readonly stiffness: 520;
        readonly damping: 38;
        readonly mass: 1;
    };
    readonly press: {
        readonly stiffness: 900;
        readonly damping: 60;
        readonly mass: 1;
    };
    readonly release: {
        readonly stiffness: 520;
        readonly damping: 27;
        readonly mass: 1;
    };
    readonly move: {
        readonly stiffness: 420;
        readonly damping: 32;
        readonly mass: 1;
    };
    readonly settle: {
        readonly stiffness: 300;
        readonly damping: 33;
        readonly mass: 1;
    };
    readonly sheet: {
        readonly stiffness: 380;
        readonly damping: 38;
        readonly mass: 1;
    };
};
export type SpringName = keyof typeof spring;
/**
 * All three are required. Reanimated 4 fills a missing one from its own default (damping 120, stiffness 900, mass 4), so
 * a spring written without its mass moves four times as heavy as it reads (2026-12-23 `SheetPanel`, Diairy bubbles).
 */
export type SpringConfig = Readonly<{
    stiffness: number;
    damping: number;
    mass: number;
}>;
export declare const motion: {
    readonly fast: 120;
    readonly normal: 200;
    readonly slow: 320;
    /** Same object as the `spring` export: spring intent sits beside the durations. Skip it when iterating durations. */
    readonly spring: {
        readonly responsive: {
            readonly stiffness: 760;
            readonly damping: 52;
            readonly mass: 1;
        };
        readonly expressive: {
            readonly stiffness: 520;
            readonly damping: 38;
            readonly mass: 1;
        };
        readonly press: {
            readonly stiffness: 900;
            readonly damping: 60;
            readonly mass: 1;
        };
        readonly release: {
            readonly stiffness: 520;
            readonly damping: 27;
            readonly mass: 1;
        };
        readonly move: {
            readonly stiffness: 420;
            readonly damping: 32;
            readonly mass: 1;
        };
        readonly settle: {
            readonly stiffness: 300;
            readonly damping: 33;
            readonly mass: 1;
        };
        readonly sheet: {
            readonly stiffness: 380;
            readonly damping: 38;
            readonly mass: 1;
        };
    };
};
export type MotionDuration = Exclude<keyof typeof motion, "spring">;
/**
 * Where a spring stands `timeMs` after leaving `from` with `velocity` (units per ms, positive toward larger values).
 * The one place spring motion is computed: a released drag continues at the finger's speed with it, and
 * `resolveSpringCurve` samples it for CSS.
 */
export declare function sampleSpring(config: SpringConfig, { from, to, velocity }: Readonly<{
    from: number;
    to: number;
    velocity?: number;
}>, timeMs: number): number;
/** Milliseconds until a spring released at rest stays within 0.1% of its target; the length of its `linear()` curve. */
export declare function springSettleDuration(config: SpringConfig): number;
/** The spring as a timed CSS curve. Every Web spring value is made here. */
export declare function resolveSpringCurve(config: SpringConfig, samples?: number): Readonly<{
    duration: number;
    easing: string;
}>;
/**
 * How far a pressed control's painted face shrinks. Larger surfaces move the same few points with a smaller share.
 * Rows never scale (only their fill changes), so neighbouring rows keep their shared edge.
 */
export declare const pressScale: {
    readonly icon: 0.94;
    readonly control: 0.97;
    /** A control that fills its row. */
    readonly wide: 0.985;
    /** Cards and tiles. */
    readonly surface: 0.98;
};
export type PressScale = keyof typeof pressScale;
/** `none`: colour only, for keypads, cell boards, steppers and anything tapped in quick succession. */
export type PressMotion = "scale" | "none";
/**
 * Curves are stored as normalized cubic-bezier tuples so CSS and native
 * animation drivers can translate the same motion intent without sharing a
 * renderer dependency.
 */
export declare const easing: {
    readonly standard: readonly [0.2, 0, 0, 1];
    readonly enter: readonly [0, 0, 0, 1];
    readonly exit: readonly [0.3, 0, 1, 1];
    readonly emphasized: readonly [0.2, 0, 0, 1];
};
export type ReducedMotionBehavior = "instant" | "opacity" | "static";
/** Shared transition intent; renderers translate easing tuples to their animation API. */
export declare const motionPreset: {
    readonly micro: {
        readonly duration: 120;
        readonly easing: "standard";
        readonly reducedMotion: "instant";
    };
    readonly enter: {
        readonly duration: 200;
        readonly easing: "enter";
        readonly reducedMotion: "opacity";
    };
    readonly exit: {
        readonly duration: 120;
        readonly easing: "exit";
        readonly reducedMotion: "instant";
    };
    readonly context: {
        readonly duration: 320;
        readonly easing: "emphasized";
        readonly reducedMotion: "opacity";
    };
};
/**
 * How each kind of overlay arrives and leaves (2026-12-23). Recipes point here, so a number is written once.
 * `scaleFrom` grows to 1 while fading in; every exit only fades, except the sheet, which slides back down. Under
 * reduced motion nothing scales or moves and the fade is at most `reduced.duration`.
 */
export declare const overlayMotion: {
    readonly dialog: {
        readonly scale: 0.96;
        readonly enter: {
            readonly scaleFrom: 0.96;
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly reducedMotion: "opacity";
            readonly duration: 120;
            readonly easing: "exit";
        };
    };
    /** Menu, Popover, Select and Combobox lists: grows out of the control that opened it. */
    readonly menu: {
        readonly scale: 0.97;
        readonly enter: {
            readonly scaleFrom: 0.97;
            readonly duration: 120;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 80;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
    readonly tooltip: {
        readonly scale: 0.97;
        readonly enter: {
            readonly scaleFrom: 0.97;
            readonly duration: 120;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 80;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
    /** Enters on the `sheet` spring; `enter` is its timed stand-in for a driver without springs. */
    readonly sheet: {
        readonly spring: "sheet";
        readonly enter: {
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 160;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
    readonly toast: {
        readonly distance: 12;
        readonly enter: {
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly reducedMotion: "opacity";
            readonly duration: 120;
            readonly easing: "exit";
        };
    };
    /** Collapsible and Accordion: height and chevron together. */
    readonly disclosure: {
        readonly enter: {
            readonly duration: 200;
            readonly easing: "standard";
            readonly reducedMotion: "instant";
        };
        readonly exit: {
            readonly duration: 120;
            readonly easing: "standard";
            readonly reducedMotion: "instant";
        };
    };
    readonly reduced: {
        readonly duration: 120;
    };
};
/** Swapping what a control shows (label → spinner → check): the old fades out, the new fades in over `distance`. */
export declare const progressMotion: {
    readonly exit: 80;
    readonly enter: 120;
    readonly distance: 4;
};
/** First load only: content that arrives before `showDelay` shows no placeholder; one that did show stays `minVisible`. */
export declare const skeletonMotion: {
    readonly showDelay: 200;
    readonly minVisible: 300;
    readonly crossfade: 120;
};
/**
 * Sequential entrance (EnterStagger): each direct child fades in and rises `distance` over `motion.normal` with the
 * enter curve, `step` ms after the previous one; the delay stops growing at the `maxSteps`-th child so a long group
 * does not keep the screen waiting. 2026-12-08 HJM extension design §3-2-3: sections of a screen had no way to enter
 * in order. Once per mount only (motion.md frequency rule).
 */
export declare const stagger: {
    readonly step: 40;
    readonly maxSteps: 6;
    readonly distance: 8;
};
/**
 * One press for every pressable surface. `pressIn`/`pressOut` name the springs; `opacity` is kept in every motion
 * setting, so with reduced motion (no scale) the press still shows. Inside a scroller a card or row shows its press
 * `scrollDelay` ms late and drops it once the finger moves `cancelDistance`, or every scroll would flash.
 */
export declare const pressFeedback: {
    readonly defaultMotion: "scale";
    readonly pressIn: "press";
    readonly pressOut: "release";
    readonly scrollDelay: 70;
    readonly cancelDistance: 8;
};
/** The pressed scale of a face, 1 when it must not change size. */
export declare function resolvePressScale(size: PressScale, motionMode?: PressMotion, reducedMotion?: boolean): number;
/** Reusable state strengths. Components still decide which states are valid. */
export declare const opacity: {
    readonly disabled: 0.5;
    readonly muted: 0.72;
    readonly pressed: 0.86;
    readonly dragged: 0.64;
};
/** Overlaying the content color at these strengths creates predictable states. */
export declare const stateLayer: {
    readonly hover: 0.06;
    readonly focus: 0.08;
    readonly pressed: 0.1;
    readonly selected: 0.1;
};
export declare const stroke: {
    readonly subtle: 1;
    readonly default: 1;
    readonly strong: 2;
    readonly focus: 2;
};
export declare const control: {
    readonly minTouchTarget: 44;
    readonly buttonHeight: {
        readonly small: 36;
        readonly medium: 44;
        readonly large: 56;
    };
    /** Navigation chrome (top bar, bottom bar slots). Split from `buttonHeight.large` when that grew to 56 (2026-12-23). */
    readonly barHeight: 52;
    readonly buttonHitSlop: {
        readonly small: 4;
        readonly medium: 0;
        readonly large: 0;
    };
    /** Same as `buttonHeight.medium`: a field and the button beside it stand level. */
    readonly fieldHeight: 44;
    readonly chipHeight: {
        readonly small: 36;
        readonly medium: 44;
    };
    readonly selectionIndicator: 24;
};
/**
 * Font scale at which components switch to a large-text layout. One decision,
 * previously two literals in `segmentedControlRecipe` and `topBarRecipe`; see
 * issue #20 for why it sits with the tokens instead of beside the scale axis.
 */
export declare const largeTextThreshold = 1.6;
/** Product renderers may narrow these widths, but should not invent new rhythm. */
export declare const layout: {
    readonly pagePadding: {
        readonly compact: 16;
        readonly regular: 20;
        readonly spacious: 24;
    };
    readonly sectionGap: 32;
    readonly contentGap: 16;
    readonly rowHeight: {
        readonly singleLine: 56;
        readonly twoLine: 68;
    };
    readonly readingMaxWidth: 720;
    readonly contentMaxWidth: 1200;
};
/** Width thresholds use CSS pixels on Web and density-independent points on Native. */
export declare const breakpoint: {
    readonly compact: 0;
    readonly medium: 600;
    readonly expanded: 960;
    readonly wide: 1280;
};
/** Shared stacking intent. Values remain sparse to leave room for app layers. */
export declare const layer: {
    readonly base: 0;
    readonly sticky: 100;
    readonly dropdown: 400;
    readonly overlay: 800;
    readonly modal: 900;
    readonly tooltip: 950;
    readonly toast: 1000;
};
export declare const overlay: {
    readonly scrim: 0.4;
    /** A dark page needs a stronger scrim before the overlay above it separates. */
    readonly scrimDark: 0.6;
    readonly veil: 0.25;
};
export type BackdropReference = Readonly<{
    color: "#000000";
    opacity: number;
}>;
/** Fixed backdrop contracts avoid renderer-specific names such as CSS `scrim`. */
export declare const backdrop: {
    readonly modal: {
        readonly color: "#000000";
        readonly opacity: 0.4;
    };
    readonly veil: {
        readonly color: "#000000";
        readonly opacity: 0.25;
    };
};
/** The modal scrim strength for a theme. `backdrop.modal.opacity` and `scrim` are the light values. */
export declare function resolveScrimOpacity(theme: "light" | "dark"): number;
export declare function resolveScrim(theme: "light" | "dark"): string;
export declare const scrim: string;
/** Renderers translate this contract to box-shadow or native shadow/elevation properties. */
export declare const shadow: {
    readonly raised: {
        readonly color: "#000000";
        readonly opacity: 0.08;
        readonly radius: 4;
        readonly offsetY: 1;
    };
    readonly floating: {
        readonly color: "#000000";
        readonly opacity: 0.12;
        readonly radius: 12;
        readonly offsetY: 4;
    };
    readonly overlay: {
        readonly color: "#000000";
        readonly opacity: 0.16;
        readonly radius: 24;
        readonly offsetY: 8;
    };
};
/**
 * Public elevation steps: `none` or a `shadow` token. 2026-10-23: Burntok kept a RaisedControl View under HJM controls
 * and passed `shadow-lg ring-2` classes to IconButton/Surface because their layoutStyle cannot carry a shadow. Steps
 * name the existing tokens (design profiles override them) instead of opening a free shadow style.
 */
export type ElevationStep = "none" | keyof typeof shadow;
export declare const elevationSteps: readonly ["none", "raised", "floating", "overlay"];
/** Android `elevation` when no design profile supplies shadow tokens (the existing raised 4 / floating 8 fallbacks). */
export declare const nativeElevationFallback: {
    readonly none: 0;
    readonly raised: 4;
    readonly floating: 8;
    readonly overlay: 16;
};
export declare function validateElevationStep(step: string, owner: string): asserts step is ElevationStep;
//# sourceMappingURL=foundations.d.ts.map
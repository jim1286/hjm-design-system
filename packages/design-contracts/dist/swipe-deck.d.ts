import type { AspectRatioValue } from "./aspect-ratio.js";
export type SwipeDeckDirection = "left" | "right" | "up";
export type SwipeDeckAxis = "x" | "y" | null;
/** A direction's colour: its IconButton tone and its hint pill. No `success`: IconButton has no success tone. */
export type SwipeDeckActionTone = "neutral" | "brand" | "danger";
/** How the undo control is drawn: an icon-only ghost IconButton (default) or a ghost Button with the label. */
export type SwipeDeckUndoPresentation = "icon" | "text";
export declare const swipeDeckBehavior: {
    /** Past this distance the drag locks to one axis, so a diagonal drag never shows two hints. */
    readonly axisLockPx: 8;
    /** Sideways commit: share of the card width, or release speed (px/ms). */
    readonly sideRatio: 0.28;
    readonly sideVelocity: 0.5;
    /** Upward commit: distance or speed (px/ms). */
    readonly upDistancePx: 120;
    readonly upVelocity: 0.6;
    readonly maxTiltDeg: 12;
    /** The card behind starts at this scale and grows to 1 as the top card is dragged. */
    readonly nextScale: 0.94;
    /** The hint is fully opaque at this share of the width. */
    readonly hintFullRatio: 0.22;
    /** A direction with no action (down, or up without an up action) follows the finger at this ratio. */
    readonly edgeResistance: 0.25;
    /**
     * Without an up action the pan activates only past ±12 horizontally and fails past ±12 vertically, so a vertical
     * scroll around the deck keeps working.
     */
    readonly activeOffsetPx: 12;
    /** Fly-away continuing a finger swipe: the card is already moving, tilted and hinted when it is let go. */
    readonly fly: {
        readonly duration: 200;
        readonly easing: "exit";
    };
    /**
     * Fly-away starting from rest (a button, an accessibility action). 2026-12-08 HJM extension design 2 §4: with the
     * swipe's 200ms accelerating curve a card at rest stays on screen ~156ms and moves under a third of the width in the
     * first 70ms, so it read as vanishing. The slow token keeps the same exit curve (the off-screen tail is not seen).
     */
    readonly flyFromRest: {
        readonly duration: 320;
        readonly easing: "exit";
    };
    /** Without a drag the card behind never grew; after a rest commit the new top card grows from `nextScale` to 1. */
    readonly promote: {
        readonly duration: 200;
        readonly easing: "enter";
    };
    /** The leaving card carries its direction's pill; from rest it fades in over this, after a swipe it is already shown. */
    readonly flyHintIn: {
        readonly duration: 120;
        readonly easing: "standard";
    };
    /** A card that is not committed springs back from the release speed, without overshoot. */
    readonly settle: {
        readonly stiffness: 760;
        readonly damping: 52;
        readonly mass: 1;
    };
    /** Reduced motion: no drag, buttons only, and the next card fades in over `motion.fast`. */
    readonly reducedMotionDuration: 120;
};
export declare const swipeDeckRecipe: {
    readonly defaults: {
        readonly cardAspectRatio: AspectRatioValue;
        readonly tone: SwipeDeckActionTone;
        readonly undoPresentation: SwipeDeckUndoPresentation;
    };
    /** Cards drawn at once: the top, the one behind, and the one leaving. Others are not mounted. */
    readonly mountedCards: 3;
    /**
     * `minHeight`: the least a card shrinks to so that the deck ends inside a screen-scrolled body's viewport (a deck that
     * starts lower than that keeps this height and the body scrolls to it). Room for a direction pill in each top corner
     * (`hint`) above a line of the card's own content.
     */
    readonly card: {
        readonly radius: "lg";
        readonly tone: "default";
        readonly borderWidth: 1;
        readonly minHeight: 160;
    };
    /** Space between the card area and the button row. */
    readonly gap: 16;
    /** Left action · (up action) · right action as large IconButtons; undo is a small ghost IconButton at the row start. */
    /**
     * `undo.text`: the undo as a small ghost Button with its label (2026-12-13 Utilverse QA: a lone undo glyph beside the
     * large direction buttons in a quiz was not read as "back to the previous card"). Same size step and tone as the
     * icon, so the row keeps its weight; the label is the product's.
     */
    readonly buttons: {
        readonly size: "large";
        readonly gap: 20;
        readonly undo: {
            readonly size: "small";
            readonly tone: "ghost";
            readonly text: {
                readonly size: "small";
                readonly tone: "ghost";
            };
        };
    };
    /** The flat pill in the card's top corner opposite the drag: the direction's icon and label (Tag recipe size). */
    readonly hint: {
        readonly inset: 16;
        readonly minHeight: 24;
        readonly paddingHorizontal: 8;
        readonly gap: 4;
        readonly borderWidth: 1;
        readonly textVariant: "label";
        readonly iconSize: 16;
    };
    readonly actionTones: {
        readonly neutral: {
            readonly button: "secondary";
            readonly hint: {
                readonly background: Readonly<{
                    source: "theme";
                    key: "bg";
                    alpha?: number;
                }>;
                readonly content: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly border: Readonly<{
                    source: "theme";
                    key: "border";
                    alpha?: number;
                }>;
            };
        };
        readonly brand: {
            readonly button: "primary";
            readonly hint: {
                readonly background: Readonly<{
                    source: "theme";
                    key: "bg";
                    alpha?: number;
                }>;
                readonly content: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly border: Readonly<{
                    source: "theme";
                    key: "border";
                    alpha?: number;
                }>;
            };
        };
        readonly danger: {
            readonly button: "danger";
            readonly hint: {
                readonly background: Readonly<{
                    source: "statusSurface";
                    key: import("./status-surface.js").StatusSurfaceTone;
                    alpha?: number;
                }>;
                readonly content: Readonly<{
                    source: "theme";
                    key: "danger";
                    alpha?: number;
                }>;
                readonly border: Readonly<{
                    source: "theme";
                    key: "danger";
                    alpha?: number;
                }>;
            };
        };
    };
};
/** The axis a drag is locked to, or null while it is still inside the lock distance. */
export declare function lockSwipeDeckAxis(dx: number, dy: number): SwipeDeckAxis;
/**
 * The finger's offset as the card follows it: 1:1 toward a direction with an action, `edgeResistance` toward one
 * without (down always; up when there is no up action). On the locked axis only.
 */
export declare function resolveSwipeDeckOffset(axis: SwipeDeckAxis, dx: number, dy: number, up: boolean): Readonly<{
    x: number;
    y: number;
}>;
/** What to do when the finger lifts. Velocities are px/ms (Gesture Handler reports px/s). Null springs back. */
export declare function resolveSwipeDeckRelease(input: Readonly<{
    axis: SwipeDeckAxis;
    dx: number;
    dy: number;
    vx: number;
    vy: number;
    width: number;
    up: boolean;
}>): SwipeDeckDirection | null;
/** The top card's tilt while dragged sideways, within ±maxTiltDeg. */
export declare function swipeDeckTilt(dx: number, width: number): number;
/** The hint to show while dragging and its strength (0–1); `armed` once a release would commit by distance. */
export declare function swipeDeckHint(axis: SwipeDeckAxis, dx: number, dy: number, width: number, up: boolean): Readonly<{
    direction: SwipeDeckDirection;
    progress: number;
    armed: boolean;
}> | null;
/** The scale of the card behind, growing from `nextScale` to 1 as the top card nears the commit distance. */
export declare function swipeDeckNextScale(dx: number, dy: number, width: number): number;
/** Where a committed card flies to, past the deck's edge. */
export declare function swipeDeckFlyTarget(direction: SwipeDeckDirection, width: number, height: number): Readonly<{
    x: number;
    y: number;
    rotate: number;
}>;
/** Arrow keys as the keyboard path (Web). */
export declare function swipeDeckDirectionForKey(key: string): SwipeDeckDirection | null;
/**
 * Keys unique and non-empty; every action labelled; undo given as a handler and label together. With the `icon`
 * presentation (default) `label` means label and icon; with `text` the icon is not drawn, so passing one is refused
 * rather than silently dropped (`icon`).
 */
export declare function validateSwipeDeck(input: Readonly<{
    label: string;
    keys: readonly string[];
    actionLabels: readonly string[];
    undo: Readonly<{
        handler: boolean;
        label: boolean;
        presentation?: SwipeDeckUndoPresentation;
        icon?: boolean;
    }>;
}>): void;
//# sourceMappingURL=swipe-deck.d.ts.map
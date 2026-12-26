import { type RefObject } from "react";
import { Animated, type KeyboardEvent } from "react-native";
/**
 * Moves what stands on the keyboard along with it (2026-12-23 iOS capture: sheets, dialogs and footers took their final
 * place in one frame and the keyboard rose after them). Three rules keep layout and motion from being seen apart:
 *
 * - The layout keeps the tall arrangement while anything moves; only native transforms run. It is cut once, after the
 *   rise has ended, and grows back once, as the fall starts.
 * - A running Animated value is never made to jump: its writes reach the main thread on their own schedule. The commit
 *   that changes the layout carries the opposite offset (`fixed`) on a plain View instead, so both land in one mount.
 *   It is foretold (`foresee`) and set together with the layout; `absorb` only corrects it. Measured first and set from
 *   the layout effect it was a commit of its own, and on Android a scroll's state update on the UI thread mounts whatever
 *   is committed by then: the footer stood two keyboards high for up to 0.47 s (2026-12-26 Spint letter, emulator).
 *   What is seen is always `fixed` + `value`, which is 0 at rest.
 * - Animated transforms go on wrappers whose size the cut does not change, or on a footer that changes only when its own
 *   animation has already been written back: iOS re-applies the last committed transform to a view that is resized
 *   (RCTViewComponentView updateLayoutMetrics).
 *
 * At rest over a raised keyboard `fixed` and `value` still cancel each other, so the outer of the two views stands a
 * keyboard's height away from what is seen, empty, and iOS gives an empty view the touches on it. It therefore takes
 * `pointerEvents="box-none"` (2026-12-23 Utilverse 더치 정산: the footer's outer view lay unseen over 추가하기, 294pt above
 * the footer, and the button did not answer until the keyboard was closed).
 *
 * The keyboard does not wait for us: UIKit starts it with the event, and a surface that went through a render first left
 * two frames after it, half under it (2026-12-23 iOS capture of a comment field: the same curve, 35 ms late). So a rise,
 * which changes no layout yet, starts in the event itself (`meet`), and every motion joins the keyboard's curve where the
 * keyboard is by then instead of starting it over (`keyboardMotion`).
 *
 * LayoutAnimation is not used: it takes the next commit of the whole app, whichever that is, and Fabric draws its
 * keyboard curve as a straight line.
 */
export type KeyboardLift = Readonly<{
    inset: number;
    docked: boolean;
}>;
/** What the keyboard event said about its own motion, and when (`performance.now()`); null applies the new layout at once. */
export type KeyboardTiming = Readonly<{
    duration: number;
    easing: KeyboardEvent["easing"];
    at: number;
}> | null;
/**
 * Call it in the event's own listener. iOS sends no duration when the keyboard does not animate. Android reports the
 * keyboard only once it stands.
 */
export declare function keyboardTimingOf(event: Pick<KeyboardEvent, "duration" | "easing">): KeyboardTiming;
/** Whether the keyboard of that event is still moving. Android's stands from the start. */
export declare const keyboardUnderWay: (timing: KeyboardTiming) => boolean;
/** `underWay`: the value already runs on this very motion and only gets another goal. */
type StartMotion = (value: Animated.Value, toValue: number, underWay: boolean) => Animated.CompositeAnimation;
/** `of`: the keyboard motion it belongs to, null for one of our own. */
type Motion = Readonly<{
    of: KeyboardTiming;
    start: StartMotion;
}>;
export type GlideFrame = Readonly<{
    y: number;
    height: number;
}>;
/**
 * Where a view stands in the committed layout, or null where the host cannot answer at once. `measureLayout` leaves
 * transforms out, so a place read mid-motion is the layout's own; `measure` would mix the two.
 */
export declare function measurePlace(ref: RefObject<unknown>, within: RefObject<unknown>): GlideFrame | null;
type PartOwner = Readonly<{
    /** Where the coming layout puts this part, seen from the present one. */
    predict(from: KeyboardLift, to: KeyboardLift): number;
    /** Its place in the present layout; null for a part the keyboard does not move. */
    measure(): GlideFrame | null;
}>;
type PartState = Readonly<{
    fixed: number;
    moving: boolean;
}>;
declare class GlidePart {
    readonly value: Animated.Value;
    owner: PartOwner;
    reducedMotion: boolean;
    publish: (state: PartState) => void;
    frame: GlideFrame | null;
    state: PartState;
    /** Where `value` is, or is on its way to. */
    aim: number;
    running: boolean;
    private absorbed;
    /** `fixed` before it was set for a layout that is still to be committed; null when nothing is foretold. */
    private unforeseen;
    private run;
    private motion;
    update(next: Partial<PartState>): void;
    refresh(): void;
    /** Call in the batch that changes the layout: the offset that keeps this part where it is seen goes into that commit. */
    foresee(from: KeyboardLift, to: KeyboardLift): void;
    /** The layout just changed under this part: keep it where it was seen. */
    absorb(): void;
    /** The foretold layout did not come, or came without motion, where only an offset that already rests may stay. */
    forget(changed: boolean): void;
    start(toValue: number, motion: Motion, onEnd: () => void): void;
    /** Moves the part `net` away from its place in the present layout. */
    go(net: number, motion: Motion, onEnd: () => void): void;
    halt(): void;
    reset(value?: number): void;
}
/** What a layout tells the content it holds, so a footer nested in it moves with the same keyboard. */
export type KeyboardGlideScope = Readonly<{
    add(part: GlidePart): () => void;
    /** Height the content of this layout loses between two lifts. */
    roomLost(from: KeyboardLift, to: KeyboardLift): number;
    held(): boolean;
    /** The colour the content stands on, for a footer in it that has to cover the body and paints no ground of its own. */
    ground?: string | undefined;
}>;
/**
 * Provided by whatever provides KeyboardAvoidanceContext, and read only where that is true: a region or an overlay turns
 * the latter off, which ends this one too.
 */
export declare const KeyboardGlideContext: import("react").Context<Readonly<{
    add(part: GlidePart): () => void;
    /** Height the content of this layout loses between two lifts. */
    roomLost(from: KeyboardLift, to: KeyboardLift): number;
    held(): boolean;
    /** The colour the content stands on, for a footer in it that has to cover the body and paints no ground of its own. */
    ground?: string | undefined;
}> | null>;
export type KeyboardGlide = Readonly<{
    /** The keyboard the layout is drawn for: behind the real one until a rise has ended. */
    layout: KeyboardLift;
    /** The keyboard the layout is on its way to; a held surface keeps the one it was caught with. */
    goal: KeyboardLift;
    /** The keyboard has come up further than the layout has been cut. */
    rising: boolean;
    scope: KeyboardGlideScope;
    /** Call from the keyboard event. The state update that brings it here as `target` takes the answer along, as `event`. */
    meet(lift: KeyboardLift, timing: KeyboardTiming): number;
    /** `measured(from, to)` while a rise has not been cut into the layout yet, else 0. */
    pending(measured: (from: KeyboardLift, to: KeyboardLift) => number): number;
    distanceOut(part: GlidePart): number;
    leave(part: GlidePart, motion: StartMotion): void;
    /** Back to its place without motion, for a fresh opening. */
    reset(): void;
}>;
/**
 * The layout that meets the keyboard owns one of these; the parts it moves register with `useGlidePart`.
 * `held` keeps the keyboard's changes away from the surface (a finger holds it, or it is closing). It is a function read
 * when an event or a completion arrives, because either can come before a render has seen the change.
 * `event` is what `meet` answered for the event `target` comes from, 0 before the first.
 * `viewport` is the height of the owner's layer: a window resized for the keyboard moves the surface by layout alone,
 * which a held surface must not follow either.
 */
export declare function useKeyboardGlide({ target, timing, event, viewport, held, roomLost }: Readonly<{
    target: KeyboardLift;
    timing: KeyboardTiming;
    event: number;
    viewport?: number;
    held?: () => boolean;
    roomLost?: KeyboardGlideScope["roomLost"];
}>): KeyboardGlide;
/**
 * Runs `then` once the layout committed last is on screen. A native animation reports back from the main thread, which has
 * mounted that layout by then. What JavaScript sends by itself can reach it together with the layout, or on Android ahead
 * of it. Call it from an effect; the answer takes it back.
 */
export declare function afterMount(then: () => void): () => void;
/**
 * `contentInset` for a scroller whose content fills it (`flexGrow`) and is cut by `inset`. iOS applies one commit as props,
 * content size, frame: the content shrinks to its own height while the scroller is still tall, has nowhere to scroll, and
 * UIKit takes the offset back to 0. The reveal had already been answered by then, and the focused field stayed behind the
 * footer (2026-12-26 Spint letter, React Native 0.88). Room at the end, given with the props of that commit, keeps the
 * offset; it goes once the cut is on screen, so nobody can scroll into it.
 */
export declare function useCutInset(inset: number): Readonly<{
    contentInset?: {
        bottom: number;
    };
}>;
export type GlidePartView = Readonly<{
    part: GlidePart;
    /**
     * On an `Animated.View` around the part, which carries no other transform. Not named `value`: Reanimated's Babel plugin
     * takes any `.value` in an inline style for a shared value read while rendering, and warned on every render (2026-12-25).
     */
    shift: Animated.Value;
    /** On a plain View beside it; both must keep `collapsable={false}`, or flattening would re-parent a focused input. */
    fixedStyle: Readonly<{
        transform?: {
            translateY: number;
        }[];
    }>;
    /** Away from its place, so what is behind it needs covering. */
    moving: boolean;
    /** Call from `onLayout`: content that changes the part's place is not the keyboard's movement. */
    refresh(): void;
}>;
/** For a body that keeps its place under the rising keyboard and is cut once the keyboard covers what it loses. */
export declare const stillPart: PartOwner;
/** One thing the keyboard moves. `scope` null leaves it in place. */
export declare function useGlidePart(scope: KeyboardGlideScope | null, owner: PartOwner): GlidePartView;
export {};
//# sourceMappingURL=keyboard-glide.d.ts.map
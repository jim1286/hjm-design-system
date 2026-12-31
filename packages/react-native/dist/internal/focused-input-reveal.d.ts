import { type ComponentRef, type RefObject } from "react";
import { type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from "react-native";
export declare function signOverlayInput(input: unknown, panel: unknown): void;
export type FocusedInputRevealHost = Readonly<{
    /** Tracks the scroll offset; merge with any handler of the host. */
    onScroll(event: NativeSyntheticEvent<NativeScrollEvent>): void;
    /**
     * `focus` hosts: on a View around the scroller. Bubble phase, so the focused input is already current. A `keyboard`
     * host whose viewport follows the keyboard with a motion takes it too: iOS announces the keyboard before the focus, so
     * there is no field to reveal yet when the rise starts.
     */
    focusProps: Readonly<{
        onFocus(): void;
    }>;
    /**
     * The keyboard cut the viewport. Call it from a layout effect of the commit that did: under the
     * New Architecture the measures in a layout effect read that commit's layout synchronously, so the body scrolls in the
     * same frame as the cut. The scroll is not animated: the viewport was cut at once, and an animated catch-up left the
     * focused field hidden under the cut until it slid back (2026-12-17 Utilverse iOS 27 QA, 레시피 적기 sheet: about 0.6 s
     * from the keyboard lift, the onLayout round trip plus UIKit's scroll animation).
     */
    onViewportChange(): void;
    /**
     * The layout in or around the scroller changed: call it from onContentSizeChange and onLayout. Keeps the focused field
     * in view when the change moved or resized it, or shortened the viewport, and only if it was in view until then: a
     * photo that loads while the reader has scrolled elsewhere must not pull the screen back. 2026-12-23 Spint 한마디: a
     * preview above the field grew with every line typed and pushed the field under the footer.
     */
    onLayoutChange(): void;
    /** The keyboard has started to rise: scroll along with it, to where the field has to be once the viewport is cut. */
    onRise(): void;
    /**
     * The content now starts `shift` further down than it did, before a scroller whose own edge moved with it, and the last
     * offset it can stand at is `end`. Keeps the offset, less what would newly hide a field that was in view behind the edge:
     * what had been scrolled out of it stays out. For the layout effect of that commit: the platform bounds the offset while
     * it still has the old size of one of the two.
     */
    carryOver(shift: number, end: number): void;
    /**
     * Undoes a scroll past the content's end, meant for a shorter viewport than the one that came; false if there was none.
     * Animated, it also turns back a scroll of ours that is still on its way there. `cover` is what is about to stand over
     * the viewport's start: a field in view is brought out from behind it as well.
     */
    returnToContent(animated: boolean, cover?: number): boolean;
    /**
     * Whether the scroller has come to stand where the animated `returnToContent` leaves it, and then keeps it there. Asks
     * for that way back only where no scroll of ours is on it. On Android a new request cancels the one that runs, and is
     * told as the end of a scroll: asked at every end, it went on cancelling itself (2026-12-24 review).
     */
    comeBack(cover: number): boolean;
    /** A finger may have stopped the scroll of ours that was running. */
    interrupted(): void;
    /**
     * The line of an error that has just come up. The topmost of those that came together is brought in, at the end of the
     * viewport, so its field shows above it. 2026-12-30 Utilverse QA: 저장하기 pressed with the number pad up said nothing,
     * since the choice that was missing, and why, stood under the footer. Someone who has gone on to another field, whose
     * error is about the one they left, is left there: with an input focused only a press that moved no focus counts.
     */
    onError(line: unknown): void;
    /** A finger came down anywhere in the surface: see `onError`. */
    onPressStart(): void;
}>;
export declare function useFocusedInputReveal(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, options: Readonly<{
    enabled?: boolean;
    margin?: number;
    mode: "keyboard" | "focus";
    /** How much of the viewport's end a running keyboard motion is still going to cut off (keyboard-glide.ts). */
    pendingCut?: () => number;
    /** How much of the viewport's end is covered at rest, with room for it at the content's end. */
    covered?: number;
    /** The platform itself reveals the field when the keyboard comes up; only changes after that are followed here. */
    systemReveals?: boolean;
}>): FocusedInputRevealHost;
/**
 * What went into the scroller for a low room (a Dialog's title and actions, a Sheet's footer) leaves it again. After a
 * keyboard that turned back before it cut the surface, `held` keeps it in there until the content has scrolled back: taken
 * out at once, all of it jumped home in one frame (2026-12-24 review). Where the scroller stands is all that ends a hold.
 * The end of a scroll is not listened for: Android also tells of the end of one that was cancelled, and takes the buttons'
 * taps for as long as it is asked to tell and a scroll runs. The scroller takes no drag meanwhile: Android does not tell of
 * one the system takes away, so a surface waiting for its end could wait for ever, and one that let go under the finger
 * would move its content.
 *
 * `lead`: how far down the content the body starts. `goal`, `rising`: the keyboard motion, whose every turn asks again.
 */
export declare function useWayBack(host: FocusedInputRevealHost, { held, lead, goal, rising, end }: Readonly<{
    held: boolean;
    lead?: RefObject<number>;
    goal: number;
    rising: boolean;
    end(): void;
}>): {
    settle: () => void;
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onScrollBeginDrag: () => void;
    onTouchStart: (() => void) | undefined;
};
/**
 * Keeps a scroll host in step with the glide that lifts it. The scroll starts with the keyboard and aims at the cut
 * viewport; at the cut itself nothing is left to do unless the content changed on the way, or the platform would not
 * scroll past the end of the taller viewport (Android). A rise that turns back has scrolled for nothing.
 * `goal` is the keyboard being met; `viewport` names anything else that resizes the host.
 */
export declare function useRevealWithGlide(host: FocusedInputRevealHost, glide: Readonly<{
    layout: Readonly<{
        inset: number;
    }>;
    rising: boolean;
}>, goal: number, viewport?: string): void;
//# sourceMappingURL=focused-input-reveal.d.ts.map
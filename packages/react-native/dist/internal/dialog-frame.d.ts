import { type ReactNode } from "react";
import { type KeyboardGlide } from "./keyboard-glide.js";
/**
 * What a Dialog and an AlertDialog put on their card. BT-QA-027: a confirmation taller than the window put its title and
 * cancel off-screen, so the copy scrolls between a title and actions that stay. Only the copy could give way, though:
 * 2026-12-24, an iPhone on its side with the keyboard up leaves 146pt, title and actions took all of it, and the field
 * being written in had no height left. Where the body would keep less than `leastBody`, title and actions go into the
 * scroller with it (`whole`).
 *
 * One scroller holds the body all along, and the title and the actions are what moves: a field mounted anew would lose the
 * focus and with it the keyboard, a button does not. Two scrollers taking turns came first. The one that was put out still
 * ran the scroll it had been given, which iOS does not take back before its first frame, and each turn had an offset to
 * hand over (2026-12-24 review). Here the title comes in above the body by as much as the scroller's top goes up, so one
 * and the same offset leaves the body where it is seen. The card is as tall either way, so neither its keyboard motion nor
 * its entrance from a trigger notices.
 */
export declare function DialogFrame({ glide, goal, pendingCut, padding, gap, title, titleGap, body, bodyGap, actions, scrollEnabled }: Readonly<{
    glide: Pick<KeyboardGlide, "layout" | "rising">;
    /** The keyboard being met. */
    goal: number;
    /** Height the card is still going to lose to a rising keyboard. */
    pendingCut: () => number;
    padding: number;
    gap: number;
    title?: ReactNode;
    titleGap?: number;
    /** Null for a card that is only a title and actions. */
    body: ReactNode;
    bodyGap: number;
    /** Null for a card without any. */
    actions: ReactNode;
    scrollEnabled?: boolean;
}>): import("react").JSX.Element;
//# sourceMappingURL=dialog-frame.d.ts.map
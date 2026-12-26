import type { AlertDialogSession } from "@hjmds/design-contracts/components/alert-dialog";
/**
 * What the content of an overlay's window (or region layer) knows about it. The content is mounted inside: once the
 * window goes, React Native drops the tree in it, an overlay opened from there included.
 */
export type OverlayNesting = Readonly<{
    /** The window was asked to go. An overlay inside closes with it, without a word to its owner (useOverlayGate). */
    closing: boolean;
    /** Keeps the window up until the overlay inside is down and has finished its own exit. Returns the release. */
    hold: () => () => void;
    /** Whether the window has gone, read after its content was unmounted: then its owner did not remove that content. */
    gone: () => boolean;
}>;
export declare const OverlayNestingContext: import("react").Context<Readonly<{
    /** The window was asked to go. An overlay inside closes with it, without a word to its owner (useOverlayGate). */
    closing: boolean;
    /** Keeps the window up until the overlay inside is down and has finished its own exit. Returns the release. */
    hold: () => () => void;
    /** Whether the window has gone, read after its content was unmounted: then its owner did not remove that content. */
    gone: () => boolean;
}> | null>;
/**
 * Questions whose work was running, or had failed, when the window around them took their dialog away. A window kept up
 * for them would stand invisible over the next screen and take every touch, so the overlay they were asked in keeps
 * them, until it is back: then the dialog mounted in it goes on with its question, and any other one ends. They end at
 * once when there is nothing to come back to, the overlay unmounted or its screen showing another target.
 *
 * Kept by that overlay and no other. Shared with the ones around it, a question outlived the sheet it was asked in, and
 * its late success closed a question asked since (2026-12-24 review).
 */
export type ParkedQuestions = {
    /** The value ends the question: no dialog will come back for it. `ask` also asks its owner to close it. */
    readonly questions: Map<AlertDialogSession, (ask: boolean) => void>;
    /** The overlay is unmounted. React cleans a removed tree up parent first, so a question can still arrive after that. */
    closed: boolean;
};
export declare const ParkedQuestionsContext: import("react").Context<ParkedQuestions | null>;
/** `up`: whether the content of the overlay is mounted. */
export declare function useParkedQuestions(up: boolean): ParkedQuestions;
//# sourceMappingURL=overlay-nesting.d.ts.map
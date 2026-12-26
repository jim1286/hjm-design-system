import { type MouseEvent, type RefObject } from "react";
export declare function revealInScroller(scroller: HTMLElement, item: Element, axis: "inline" | "block", rest?: "start" | "end"): void;
/**
 * Keeps the chosen option of a sideways-scrolling row in view. It is brought in when the choice or the options change, by
 * value: products build `items` inline, and a new array must not undo the reader's own scroll. Sizes also change under the
 * same values (a longer name, a count, a narrower screen); the option then stays in view only if it was before, which is
 * noted as the row scrolls because a ResizeObserver reports after the fact. Returns the same reveal for a focused option.
 */
export declare function useChosenInRail(scroller: RefObject<HTMLElement | null>, enabled: boolean, value: string | null, items: readonly Readonly<{
    value: string;
}>[]): (option: Element | null) => void;
/** Brings a row of a popup list into view; the first and last rows also show what stands beyond them. */
export declare function revealRow(scroller: HTMLElement, row: Element): void;
/**
 * Keeps the active row of a popup list in view while DOM focus stays on its input or trigger (`aria-activedescendant`), which
 * the browser does not do. `placed` is whether the list is mounted with its first position and height: measured before that,
 * nothing scrolls. It is not the height itself, which changes as the page scrolls and would undo the reader's own scroll.
 * `place` is the row's place among primitives (its index, whether rows are hidden while loading), for a row that moves or
 * comes back under the same id. `pointedAt` is the question a row's `onMouseMove` asks before it becomes the active row:
 * true when the pointer moved onto it, false when a scroll or an opening list brought the row under a resting pointer. The
 * row the pointer picked is not brought into view: a list must not move under the pointer. `followKey` is called with every
 * key that chooses a row: Home on the row that is already active changes nothing, yet the reader may have scrolled it away.
 */
export declare function useActiveRowInView(activeId: string | undefined, placed: boolean, place?: string | number | boolean): Readonly<{
    pointedAt: (event: MouseEvent, rowId: string) => boolean;
    followKey: () => void;
}>;
//# sourceMappingURL=reveal-in-scroller.d.ts.map
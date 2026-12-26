import type { SwipeDeckProps } from "./swipe-deck.js";
export type { SwipeDeckProps };
/** See the file header and ./swipe-deck: a stack of cards sorted by sliding the top one, with a button row that does the same. */
export declare function SwipeDeckCore<T>({ label, items, keyExtractor, renderCard, getCardLabel, actions, onCommit, onArmedChange, onUndo, undoLabel, undoIcon, canUndo, undoPresentation, empty, cardAspectRatio, disabled, active, layoutStyle, }: SwipeDeckProps<T>): import("react").JSX.Element;
//# sourceMappingURL=swipe-deck-core.d.ts.map
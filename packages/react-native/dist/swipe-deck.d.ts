import { type ReactNode } from "react";
import { type AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import { type SwipeDeckActionTone, type SwipeDeckDirection, type SwipeDeckUndoPresentation } from "@hjmds/design-contracts/components/swipe-deck";
import type { LucideIcon } from "lucide-react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { SwipeDeckActionTone, SwipeDeckDirection, SwipeDeckUndoPresentation };
/** A Lucide component (`Heart`) is drawn in the colour and size of the place it stands in; an element keeps its own. */
export type SwipeDeckIcon = LucideIcon | ReactNode;
export type SwipeDeckAction = Readonly<{
    label: string;
    icon: SwipeDeckIcon;
    tone?: SwipeDeckActionTone;
}>;
export type SwipeDeckCommitSource = "swipe" | "button" | "accessibility-action";
/**
 * SwipeDeck (beta): a stack of cards sorted by sliding the top one left or right (and optionally up), with a button row
 * that does the same and cannot be hidden (the path that does not need the gesture). Controlled: the product removes
 * the item in `onCommit`; a card still at `items[0]` after its fly-away was refused and springs back. The meaning of
 * each direction (wording, icon, colour), the cards, loading, haptics and the undo policy are the product's.
 */
export type SwipeDeckProps<T> = Readonly<{
    /** Accessible name of the deck. */
    label: string;
    /** Remaining cards; `items[0]` is on top. */
    items: readonly T[];
    keyExtractor: (item: T) => string;
    renderCard: (item: T, state: Readonly<{
        top: boolean;
    }>) => ReactNode;
    /** Screen-reader name of a card. */
    getCardLabel: (item: T) => string;
    actions: Readonly<{
        left: SwipeDeckAction;
        right: SwipeDeckAction;
        up?: SwipeDeckAction;
    }>;
    onCommit: (key: string, direction: SwipeDeckDirection, source: SwipeDeckCommitSource) => void;
    /** Once each time a drag crosses the commit distance or comes back under it: the product's haptic. */
    onArmedChange?: (direction: SwipeDeckDirection | null) => void;
    /**
     * Undo: `onUndo` and `undoLabel` together or none; the default `icon` presentation also needs `undoIcon`.
     * `canUndo={false}` disables it.
     */
    onUndo?: () => void;
    undoLabel?: string;
    undoIcon?: SwipeDeckIcon;
    /**
     * `text`: the undo as a small ghost Button showing `undoLabel`, for a deck whose undo glyph alone would not say what
     * it does (2026-12-13 Utilverse quiz); it takes no `undoIcon` (refused at runtime). Default `icon`
     * (`swipeDeckRecipe.defaults.undoPresentation`): the icon-only ghost IconButton.
     */
    undoPresentation?: SwipeDeckUndoPresentation;
    canUndo?: boolean;
    /** Shown in the card area once no card is left. */
    empty: ReactNode;
    /**
     * Card area: this ratio (width ÷ height) at the slot's width, or smaller at the same ratio, centred, where the height
     * is short: in a bounded column the deck shrinks with the space it gets, and in a screen-scrolled ScreenLayout body it
     * ends inside the viewport (card at least `swipeDeckRecipe.card.minHeight`). The button row always keeps its size.
     * Default `portrait` (3:4).
     */
    cardAspectRatio?: AspectRatioValue;
    disabled?: boolean;
    /** `false` while the screen is out of focus: no drag, a flying card lands at once. */
    active?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function SwipeDeck<T>({ label, items, keyExtractor, renderCard, getCardLabel, actions, onCommit, onArmedChange, onUndo, undoLabel, undoIcon, canUndo, undoPresentation, empty, cardAspectRatio, disabled, active, layoutStyle, }: SwipeDeckProps<T>): import("react").JSX.Element;
//# sourceMappingURL=swipe-deck.d.ts.map
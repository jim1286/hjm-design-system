import { type ReactNode, type Ref } from "react";
import { type ChatReactionSummaryItem } from "@hjmds/design-contracts/screen-patterns";
import { type MenuItemTone } from "@hjmds/design-contracts/recipes";
import { type ReactionPickerProps } from "../reaction-picker.js";
/** One row of the hold menu. Products supply copy and icons; HJM owns order, size and tone. */
export type MessageMenuAction = Readonly<{
    id: string;
    label: string;
    icon?: ReactNode;
    onPress(): void;
    disabled?: boolean; /** Shows a reading-end chevron for rows that open a further list (e.g. "Load more"). */
    submenu?: boolean;
    /** Same vocabulary as Menu items: `danger` for destructive rows such as delete (default `neutral`). */ tone?: MenuItemTone;
}>;
/** Lets the owning message open the same hold menu from its reaction summary. */
export type MessageReactionsHandle = Readonly<{
    open(): void;
}>;
type Props = ReactionPickerProps & Readonly<{
    closeLabel: string;
    menuAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    children: ReactNode;
    interactiveContent?: boolean;
    replyAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
        icon?: ReactNode;
    }>;
    /** Shown above the actions, e.g. the exact send time that a run only shows once. */
    menuTitle?: string;
    menuActions?: readonly MessageMenuAction[];
    /** Always last and in the danger tone, matching the measured reference menu (2026-10-16). */
    reportAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
        icon?: ReactNode;
    }>;
    /** Side of the pressed content: own messages align the preview and action card to the end. */
    align?: "start" | "end";
    /** Comments are plain text, so their preview gets a surface; chat bubbles already have one. */
    previewSurface?: boolean;
    /** The option two quick taps on the content give; it only adds. */
    doubleTapValue?: string;
    /** The content's photos carry the hold, the double tap and the menu's accessibility action themselves, so no ⋮ button is drawn. */
    mediaHold?: boolean;
    /** Hangs on the content's lower edge without taking height. `null` keeps its place, so the content is not remounted when one comes. */
    attachment?: ReactNode;
    menuRef?: Ref<MessageReactionsHandle>;
}>;
/** True inside the hold menu's preview, a second copy of the content that is only looked at. */
export declare const HoldMenuPreviewContext: import("react").Context<boolean>;
/**
 * A press on something that opens, inside content that also takes a double tap: it opens once the double-tap window has
 * passed without a second tap. Taps that go on after the second one open nothing. Without `react` it opens at once.
 */
export declare function useHeldTap(react: (() => void) | undefined): {
    /** A finger is down again: until it is known for a tap or a hold, nothing may open under it. */
    press(): void;
    tap(open: (() => void) | undefined): void;
    /** It became a hold: the tap before it opens nothing. */
    drop: () => void;
};
/** Core RN composition: no optional context-menu/Expo dependency enters the screens subpath. */
export declare function MessageReactions({ children, closeLabel, replyAction, menuAction, menuTitle, menuActions, reportAction, interactiveContent, align, previewSurface, doubleTapValue, mediaHold, attachment, menuRef, ...picker }: Props): import("react").JSX.Element;
/** ChatMessage strips its summary before spreading the rest into the hold menu. */
export declare function omitReactionSummary<T extends Readonly<{
    summary?: unknown;
}>>({ summary: _summary, ...rest }: T): Omit<T, "summary">;
/**
 * Current reactions as one button beside the time; pressing it opens the hold menu. The pill is the single target and
 * carries the product's label, so per-emoji parts are not separate elements. hitSlop extends the 24pt pill to the 44pt
 * touch target without changing the timeline row height.
 */
export declare function ReactionSummaryButton({ label, items, selected, disabled, onPress }: Readonly<{
    label: string;
    items: readonly (ChatReactionSummaryItem & Readonly<{
        showCount: boolean;
    }>)[];
    selected: string | null;
    disabled: boolean;
    onPress(): void;
}>): import("react").JSX.Element;
/** How far the attached reactions reach below the bubble. */
export declare const attachedReactionsReach: (overText: boolean) => number;
/**
 * The reactions on the bubble's own lower edge (Instagram, 2026-12-29): up to three different emoji and how many people
 * reacted once there is more than one.
 */
export declare function AttachedReactions({ label, items, disabled, overText, onPress }: Readonly<{
    overText: boolean;
    label: string;
    items: readonly ChatReactionSummaryItem[];
    disabled: boolean;
    onPress?(): void;
}>): import("react").JSX.Element;
/**
 * Read-only counts (`summary.readOnly`, 2026-10-18 Utilverse guests who cannot react): the same place and items as
 * the pill, as plain caption text without the pill surface or press target. One text element carries the product
 * label, so screen readers read the counts once and not as a button.
 */
export declare function ReactionSummaryText({ label, items }: Readonly<{
    label: string;
    items: readonly (ChatReactionSummaryItem & Readonly<{
        showCount: boolean;
    }>)[];
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=message-reactions.d.ts.map
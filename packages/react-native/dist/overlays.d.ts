import type { ComponentRef } from "react";
import { type InitialFocusMode } from "@hjmds/design-contracts/screen-patterns";
import { type TransitionRect } from "@hjmds/design-contracts/content-transition";
import { type AlertDialogOpenChangeReason, type AlertDialogRequest, type AlertDialogResult } from "@hjmds/design-contracts/components/alert-dialog";
import { type HjmCompositionStyleProp } from "./composition-style.js";
import { type SheetDismissPolicy, type SheetDismissReason, type SheetOpenChangeDetails } from "@hjmds/design-contracts/components/sheet";
import { sheetRecipe, type DialogSize } from "@hjmds/design-contracts/recipes";
import { type ReactElement, type ReactNode, type RefObject } from "react";
import { View, type Insets, type ModalProps } from "react-native";
import { type ButtonTone } from "./actions.js";
export type OverlayAction = Readonly<{
    label: string;
    onPress: () => void | Promise<void>;
    tone?: ButtonTone;
    disabled?: boolean;
    accessibilityHint?: string;
}>;
type NativeModalProps = Omit<ModalProps, "animationType" | "children" | "onDismiss" | "onRequestClose" | "transparent" | "visible">;
/**
 * `moved` comes with `programmatic` when the screen that opened the overlay now shows another target (overlay-scope.tsx).
 * An owner may refuse to close for a screen that is only covered, never for one that moved: the overlay stays hidden,
 * and an `open` left true could not open it again for the new target.
 */
type OpenChangeDetail<Reason> = Readonly<{
    reason: Reason;
    moved?: true;
}>;
type ReasonedOpenProps<Reason> = Readonly<{
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, detail: OpenChangeDetail<Reason>) => void;
}>;
/** `programmatic`: the screen that opened the Dialog is no longer in front (overlay-scope.tsx). */
export type DialogOpenChangeReason = "close-action" | "back" | "outside" | "programmatic";
/**
 * Heading slot shared by Dialog and Sheet. A string is its own accessible name. An
 * element (a product heading with an icon or emphasis) cannot be flattened by the
 * renderer, so the consumer supplies `accessibilityTitle` for the modal's
 * accessibility label; the union makes that pairing mandatory instead of letting the
 * name silently go empty. Web takes a plain ReactNode because `aria-labelledby`
 * reads the rendered DOM. Products cast `as unknown as string` before this existed.
 */
export type OverlayTitleProps = Readonly<{
    title: string;
    accessibilityTitle?: string;
}> | Readonly<{
    title: ReactElement;
    accessibilityTitle: string;
}>;
export type DialogProps = NativeModalProps & ReasonedOpenProps<DialogOpenChangeReason> & OverlayTitleProps & Readonly<{
    description?: string;
    /**
     * Body below the fixed title row. It is placed in a bounded ScrollView, so do not pass a
     * FlatList/SectionList here (nested virtualized lists lose virtualization and warn); use a
     * Sheet or a plain mapped list for long collections.
     */
    children?: ReactNode;
    primaryAction?: OverlayAction;
    secondaryAction?: OverlayAction;
    /**
     * Called when an action throws or its promise rejects. The dialog stays open with the action
     * re-enabled; the host presents a localized, recoverable error. Without it, development builds
     * log every failure with console.error (not warnOnce: deduplication would hide repeats), so a
     * failed action does not vanish silently.
     *
     * The pending/settle logic is a run token, not contracts `createActionSession`: that store settles a
     * microtask later and carries value/retry state, but a synchronous action must close in the same
     * press. (Kept in this type comment so the rationale does not ship in the overlays bundle.)
     */
    onActionError?: (error: unknown) => void;
    dismissible?: boolean;
    busy?: boolean;
    /** Trigger bounds measured in window coordinates immediately before opening. */
    motionOrigin?: TransitionRect;
    size?: DialogSize;
    /** Localized accessible name for the close action. */
    closeLabel: string;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    /** Layout-only placement for the sheet content. Use `size` for height. */
    contentStyle?: HjmCompositionStyleProp;
    /**
     * Text field focused after the dialog opens: by default only a lone text entry (`single-input`); `first-input`
     * prefers the field marked `initialFocusTarget`; `none` leaves focus alone (2026-10-18, screen-patterns rules).
     */
    initialFocus?: InitialFocusMode;
    /**
     * Decorative layer over the whole modal window, outside the card frame (a drag ghost following the finger, a
     * highlight anchored to a measured view). Children are positioned in window coordinates (`pageX`/`pageY`,
     * `measureInWindow`), never receive touches and are hidden from accessibility; interactive content belongs in
     * `children`.
     */
    overlayLayer?: ReactNode;
    /**
     * Whether the user can scroll the dialog body (default true). `false` locks the bounded ScrollView while a
     * gesture inside the body owns touch movement, e.g. dragging an item in a folder popup (BurnTok, 2026-10-18);
     * turn it back on when the gesture ends.
     */
    scrollEnabled?: boolean;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground).
     */
    surface?: "canvas" | "elevated";
}>;
/** Native modal boundary with one reasoned close intent for each user attempt. */
export declare function Dialog({ open, defaultOpen, onOpenChange, title, accessibilityTitle, description, children, primaryAction, secondaryAction, dismissible, busy: externalBusy, onActionError, size, motionOrigin, closeLabel, returnFocusRef, contentStyle, onShow, initialFocus, overlayLayer, scrollEnabled, surface, ...modalProps }: DialogProps): import("react").JSX.Element;
/** `left`: the screen that asked is no longer in front, or shows another target. As Sheet `onDismissComplete`. */
export type AlertDialogResultDetail = Readonly<{
    left?: true;
}>;
export type AlertDialogProps = NativeModalProps & ReasonedOpenProps<AlertDialogOpenChangeReason> & Readonly<{
    request: AlertDialogRequest;
    /** Product eligibility (for example a retry cooldown); cancel remains available. */
    confirmDisabled?: boolean;
    /**
     * The action's own glyph (trash, log out) in the tinted circle above the title. Decorative: the title says it. A glyph
     * given no colour or size takes the slot's (`useGlyphAppearance`); a bare Lucide component reads none, so draw it with the
     * function form. Left out, `danger` shows an alert mark; `null` shows none.
     */
    icon?: ReactNode | ((glyph: Readonly<{
        size: number;
        color: string;
    }>) => ReactNode);
    size?: DialogSize;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    /** The callback rendered when the question was answered, so a later target cannot receive its answer. */
    onResult?: (result: AlertDialogResult, detail: AlertDialogResultDetail) => void;
    /** Layout-only placement; semantic size and the recipe own appearance. */
    contentStyle?: HjmCompositionStyleProp;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground).
     */
    surface?: "canvas" | "elevated";
}>;
/** Contract session owns duplicate confirms, busy dismissal, error and settlement. */
export declare function AlertDialog({ open, defaultOpen, onOpenChange, request, confirmDisabled, icon, size, returnFocusRef, onResult, contentStyle, onShow, surface, ...modalProps }: AlertDialogProps): import("react").JSX.Element;
export type SheetPlacement = "bottom" | "start" | "end";
export type SheetSize = keyof typeof sheetRecipe.sizes;
export type SheetMinSize = keyof typeof sheetRecipe.minSizes;
export type SheetProps = NativeModalProps & ReasonedOpenProps<SheetOpenChangeDetails["reason"]> & OverlayTitleProps & Readonly<{
    description?: string;
    children?: ReactNode;
    footer?: ReactNode;
    placement?: SheetPlacement;
    /**
     * How tall the sheet opens. `auto` keeps the content-driven height. Without this
     * axis a consumer has to set `contentStyle={{ height }}`, which moves a
     * recipe-owned dimension into product code.
     */
    size?: SheetSize;
    /**
     * Least height of an `auto` bottom sheet, for a body whose height changes while it is open (search results), so the
     * sheet does not jump. Without it the sheet is exactly as tall as its content.
     */
    minSize?: SheetMinSize;
    busy?: boolean;
    dismissPolicy?: Partial<SheetDismissPolicy>;
    /** Downward handle dismissal. Bottom sheets enable it by default; side reading panels opt in. */
    swipeDirection?: "down";
    /** Localized accessible name for the close action. */
    closeLabel: string;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    safeAreaInsets?: Partial<Insets>;
    /**
     * `left`: the screen that opened the Sheet was no longer in front when it finished closing (overlay-scope.tsx).
     * Clean up, but do not go on to another screen or overlay from here.
     */
    onDismissComplete?: (detail: Readonly<{
        reason: SheetDismissReason;
        left?: true;
    }>) => void;
    /** Layout-only placement; semantic size and the recipe own appearance. */
    contentStyle?: HjmCompositionStyleProp;
    /** The modal owns keyboard clearance; on by default (2026-10-16). Turn off only for input-free sheets with custom motion. */
    keyboardAvoidance?: boolean;
    /** Keep the header/footer fixed while long content scrolls. Do not nest a virtualized list. */
    scrollable?: boolean;
    /** Visible close button (Lucide X) in the header. Off by default for bottom sheets, which close by dragging (2026-10-16). */
    showClose?: boolean;
    /** Side sheets only: same as Dialog. Bottom sheets disable automatic input focus, including nested screens. */
    initialFocus?: InitialFocusMode;
    /**
     * `canvas` (default) paints the page colour. `elevated` paints the theme surface, for a sheet over a page whose
     * own colour is the canvas in a dark theme, where no shadow can separate the two (sheetRecipe.content rationale).
     */
    surface?: "canvas" | "elevated";
    /**
     * Product material in place of the sheet's opaque surface, edge and shadow, such as a system glass view
     * (unreleased, 2027-01-01 Unairplane). As SheetPanel's: clipped to the top corners, and the product owns legibility
     * over it. There is no colour to fade into, so the footer's scroll fade is left out.
     */
    renderSurface?: () => ReactNode;
    /**
     * `hidden` (default) keeps the 2026-10-17 rule: the title is the accessible name only. `visible` draws it as a small
     * start-aligned muted line under the handle (sheetRecipe.visibleTitle), the action-sheet title, for a sheet whose
     * rows do not say on their own what they choose. Products no longer draw their own titles into the body.
     */
    titleVisibility?: "hidden" | "visible";
}>;
/** Native Sheet applies policy before emitting a concrete dismissal reason. */
export declare function Sheet({ open, defaultOpen, onOpenChange, title, accessibilityTitle, description, children, footer, placement, size, minSize, busy, dismissPolicy, swipeDirection, closeLabel, returnFocusRef, safeAreaInsets: suppliedSafeAreaInsets, onDismissComplete, contentStyle, keyboardAvoidance, scrollable, showClose, onShow, initialFocus, surface, renderSurface, titleVisibility, ...modalProps }: SheetProps): import("react").JSX.Element;
/** `programmatic`: as DialogOpenChangeReason. */
export type ImmersiveOverlayOpenChangeReason = "exit-action" | "back" | "programmatic";
export type ImmersiveOverlayProps = Readonly<{
    open: boolean;
    onOpenChange: (open: boolean, detail: OpenChangeDetail<ImmersiveOverlayOpenChangeReason>) => void;
    /** Localized accessible name of the presentation. */
    label: string;
    /** Localized visible label of the exit action. */
    exitLabel: string;
    /** Product-drawn stage filling the window edge to edge above the control bar. */
    children: ReactNode;
    /** Tool actions placed before the exit action (pause, rotate). */
    tools?: ReactNode;
    /** Status copy above the action row (keep-awake state, a notice). */
    status?: ReactNode;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    onShow?: ModalProps["onShow"];
}>;
/**
 * Edge-to-edge presentation (Dialog companion): a full-screen Modal with the status bar hidden and rotation allowed,
 * no card, scrim or header. It joins the overlay stack (screens below keep a pending entry focus until it has torn
 * down), dismisses on back with a reason, and returns accessibility focus after the native dismissal.
 */
export declare function ImmersiveOverlay({ open: opened, onOpenChange, label, exitLabel, children, tools, status, returnFocusRef, onShow }: ImmersiveOverlayProps): import("react").JSX.Element;
export { SheetScrollView, type SheetScrollViewProps } from "./internal/sheet-scroll-view.js";
//# sourceMappingURL=overlays.d.ts.map
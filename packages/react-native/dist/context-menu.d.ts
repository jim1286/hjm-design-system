import { type ReactElement, type ReactNode } from "react";
import { type AccessibilityActionEvent, type GestureResponderEvent } from "react-native";
import type { ContextMenuItemDescriptor } from "@hjmds/design-contracts/components/context-menu";
export type NativeCanonicalContextMenuItem = Pick<ContextMenuItemDescriptor, "id" | "label" | "disabled" | "tone"> & Readonly<{
    icon?: ReactNode;
}>;
type HostProps = Readonly<{
    onLongPress?: (event: GestureResponderEvent) => void;
    delayLongPress?: number;
    accessibilityActions?: readonly Readonly<{
        name: string;
        label?: string;
    }>[];
    onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
}>;
export type ContextMenuProps = Readonly<{
    /** One pressable host (row, card). It keeps its own tap and name; the menu adds long-press only. */
    children: ReactElement<HostProps>;
    items: readonly NativeCanonicalContextMenuItem[];
    onAction(id: string): void;
    /** Localized name of the accessibility action that opens the menu. */
    accessibilityLabel: string;
    /**
     * The held thing's name, drawn as one muted line above the items (unreleased, 2026-12-18 Utilverse QA round 15: a
     * tile's menu said 홈에서 빼기 without naming the mini app). Not an item: it runs nothing and a screen reader reads it
     * as the menu's header. Omit when the host is the only thing on screen the menu can be about.
     */
    title?: string;
    disabled?: boolean;
    onOpenChange?: (open: boolean) => void;
    /**
     * Controlled opening (unreleased, 2026-12-08 Utilverse HOME_FOLDERS_DESIGN H1). With `open` given, the menu does not
     * attach `onLongPress` to the host: a product gesture host that owns the hold (a lift that opens the menu on release)
     * opens and closes it through `open` and `onOpenChange`. The host's accessibility action still opens it, by calling
     * `onOpenChange(true)`. Omit for the uncontrolled long-press menu.
     */
    open?: boolean;
    /** Window y the controlled menu opens at (the release point); the window's middle when omitted. */
    anchorY?: number;
    /**
     * Window x the controlled menu hangs from: past the middle of the window its right edge is there, before it its left
     * (unreleased, 2026-12-30 Utilverse QA round 6: the menu of a + at the top right opened on the left of the screen).
     * The reading-start inset when omitted.
     */
    anchorX?: number;
}>;
/**
 * Canonical long-press menu without native modules (2026-10-16: conversation lists and comments need the
 * same hold menu as chat). Reply/report-style rows match the chat hold menu; danger rows are last by product order.
 * Screen-reader users open it from the host's accessibility action instead of a long press.
 */
export declare function ContextMenu({ children, items, onAction, accessibilityLabel, title, disabled, onOpenChange, open: controlledOpen, anchorY, anchorX }: ContextMenuProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=context-menu.d.ts.map
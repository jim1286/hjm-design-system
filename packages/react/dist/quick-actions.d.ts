import type { ReactNode } from "react";
import { type QuickActionDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type QuickActionIconRenderProps = Readonly<{
    size: number;
    strokeWidth: number;
    color: string;
}>;
export type QuickAction = QuickActionDescriptor & Readonly<{
    onPress(): void;
    /** The product's Lucide glyph at the recipe size and stroke; `color` is currentColor (the neutral ink). */
    renderIcon: (props: QuickActionIconRenderProps) => ReactNode;
}>;
/**
 * QuickActions (beta): two to four peer actions of an item page as equal tiles, glyph over word, as Native (Utilverse
 * mini-app info page, absorbed 2026-12-07). A busy tile is announced busy and ignores presses.
 */
export type QuickActionsProps = Readonly<{
    label: string;
    actions: readonly QuickAction[];
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function QuickActions({ label, actions, layoutStyle }: QuickActionsProps): import("react").JSX.Element;
//# sourceMappingURL=quick-actions.d.ts.map
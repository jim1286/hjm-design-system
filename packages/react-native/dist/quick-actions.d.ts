import { type ReactNode } from "react";
import { type QuickActionDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type QuickActionIconRenderProps = Readonly<{
    size: number;
    strokeWidth: number;
    color: string;
}>;
export type QuickAction = QuickActionDescriptor & Readonly<{
    onPress(): void;
    /**
     * The product's Lucide glyph at the recipe size and stroke. `color` is the neutral ink; a product may give an action
     * its role colour (a like in the brand accent) or a filled glyph for `selected`, since selection is told by the glyph.
     */
    renderIcon: (props: QuickActionIconRenderProps) => ReactNode;
}>;
/**
 * QuickActions (beta): two to four peer actions of an item page as equal tiles, glyph over word (GitHub Mobile
 * Star · Fork · Watch; Utilverse mini-app info page like · remix · add to home · share, absorbed 2026-12-07). A tile that is
 * busy (`loading`) is announced busy and ignores presses; HJM draws no spinner because the tile keeps its glyph.
 */
export type QuickActionsProps = Readonly<{
    /** Toolbar name for assistive tech ("Mini-app actions"). */
    label: string;
    actions: readonly QuickAction[];
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function QuickActions({ label, actions, layoutStyle }: QuickActionsProps): import("react").JSX.Element;
//# sourceMappingURL=quick-actions.d.ts.map
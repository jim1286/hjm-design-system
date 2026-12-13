import type { ReactNode } from "react";
import { type ItemSummaryOriginDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ItemSummaryOrigin = ItemSummaryOriginDescriptor & Readonly<{
    onPress(): void;
    /** The product's Lucide glyph (a fork) at the recipe size; `color` is currentColor (the muted ink). */
    renderIcon: (props: Readonly<{
        size: number;
        color: string;
    }>) => ReactNode;
}>;
/**
 * ItemSummary (beta): the head of an item page in the repository layout, as Native (Utilverse mini-app info page, absorbed
 * 2026-12-07). The title is the page's one `title` step and its heading (`h1` by default).
 */
export type ItemSummaryProps = Readonly<{
    title: string;
    renderArtwork: (context: Readonly<{
        size: number;
    }>) => ReactNode;
    owner?: ReactNode;
    badge?: ReactNode;
    description?: string;
    origin?: ItemSummaryOrigin;
    statistics?: ReactNode;
    /** Heading level of the title; a page under another heading passes `h2`. */
    titleAs?: "h1" | "h2" | "h3";
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, titleAs: Title, layoutStyle }: ItemSummaryProps): import("react").JSX.Element;
//# sourceMappingURL=item-summary.d.ts.map
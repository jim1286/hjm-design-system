import type { ReactNode } from "react";
import { type ItemSummaryOriginDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ItemSummaryOrigin = ItemSummaryOriginDescriptor & Readonly<{
    /** Opens the item this one came from. */
    onPress(): void;
    /** The product's Lucide glyph (a fork) at the recipe size, in the muted ink. */
    renderIcon: (props: Readonly<{
        size: number;
        color: string;
    }>) => ReactNode;
}>;
/**
 * ItemSummary (beta): the head of an item page in the repository layout (GitHub Mobile repository head; Utilverse
 * mini-app info page, absorbed 2026-12-07). Artwork beside the owner line over the title, then the one-line description, the
 * origin ("forked from") and a statistic line. The title is the page's one `title` step and its header; the
 * artwork is an avatar-sized tile, not a hero. Each slot is optional except the title and artwork.
 */
export type ItemSummaryProps = Readonly<{
    title: string;
    /** The item's artwork at `size` (itemSummaryRecipe.artworkSize), decorative. */
    renderArtwork: (context: Readonly<{
        size: number;
    }>) => ReactNode;
    /** Usually an IdentityLink: who owns or made the item. */
    owner?: ReactNode;
    /** A short state beside the title (a `Badge` "Only me"). */
    badge?: ReactNode;
    description?: string;
    origin?: ItemSummaryOrigin;
    /** Usually `StatisticGroup arrangement="inline" density="compact"`. */
    statistics?: ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, layoutStyle }: ItemSummaryProps): import("react").JSX.Element;
//# sourceMappingURL=item-summary.d.ts.map
"use client";

import type { ReactNode } from "react";
import { itemSummaryRecipe } from "@hjmds/design-contracts/recipes";
import { validateItemSummary, type ItemSummaryOriginDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type ItemSummaryOrigin = ItemSummaryOriginDescriptor & Readonly<{
  onPress(): void;
  /** The product's Lucide glyph (a fork) at the recipe size; `color` is currentColor (the muted ink). */
  renderIcon: (props: Readonly<{ size: number; color: string }>) => ReactNode;
}>;

/**
 * ItemSummary (beta): the head of an item page in the repository layout, as Native (Utilverse mini-app info page, absorbed
 * 2026-12-07). The title is the page's one `title` step and its heading (`h1` by default).
 */
export type ItemSummaryProps = Readonly<{
  title: string;
  renderArtwork: (context: Readonly<{ size: number }>) => ReactNode;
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

export function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, titleAs: Title = "h1", layoutStyle }: ItemSummaryProps) {
  validateItemSummary(title, origin);
  return (
    <div className="hjm-item-summary" style={layoutStyle}>
      <div className="hjm-item-summary__head">
        <span className="hjm-item-summary__artwork" aria-hidden="true">{renderArtwork({ size: itemSummaryRecipe.artworkSize })}</span>
        <div className="hjm-item-summary__title-block">
          {owner}
          <div className="hjm-item-summary__title-row">
            <Title className="hjm-item-summary__title">{title}</Title>
            {badge}
          </div>
        </div>
      </div>
      {description ? <p className="hjm-item-summary__description">{description}</p> : null}
      {origin ? (
        <button type="button" className="hjm-item-summary__origin" aria-label={origin.accessibilityLabel ?? origin.label} onClick={origin.onPress}>
          <span aria-hidden="true" className="hjm-item-summary__origin-icon">{origin.renderIcon({ size: itemSummaryRecipe.origin.iconSize, color: "currentColor" })}</span>
          <span aria-hidden="true" className="hjm-item-summary__origin-label">{origin.label}</span>
        </button>
      ) : null}
      {statistics}
    </div>
  );
}

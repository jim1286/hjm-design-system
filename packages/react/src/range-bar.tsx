"use client";

import { rangeBarRecipe, resolveRangeBar, type RangeBarDescriptor } from "@hjmds/design-contracts/components/range-bar";
import type { CSSProperties } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { classNames } from "./internal.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";

export type { RangeBarDomain } from "@hjmds/design-contracts/components/range-bar";
export type RangeBarProps = RangeBarDescriptor & Readonly<{ className?: string; layoutStyle?: HjmCompositionStyleProp }>;

/** One row's low to high on a scale shared with other rows. Names, values and icons stand beside it in the product's row. */
export function RangeBar({ label, domain, low, high, marker, className, layoutStyle }: RangeBarProps) {
  const recipe = rangeBarRecipe;
  const range = resolveRangeBar({ label, domain, low, high, marker });
  const style = {
    "--hjm-range-bar-height": `${recipe.height}px`,
    "--hjm-range-bar-cap": `${recipe.cap}px`,
    "--hjm-range-bar-inset": `${recipe.inset}px`,
    "--hjm-range-bar-radius": `var(--hjm-radius-${recipe.radius})`,
    "--hjm-range-bar-fill": colorReferenceCss(recipe.fill),
    "--hjm-range-bar-line": `${recipe.line.width}px`,
    "--hjm-range-bar-line-color": colorReferenceCss(recipe.line.color),
    "--hjm-range-bar-marker": `${recipe.marker.size}px`,
    "--hjm-range-bar-marker-border": `${recipe.marker.border}px`,
    "--hjm-range-bar-marker-ink": colorReferenceCss(recipe.marker.ink),
    "--hjm-range-bar-marker-ground": colorReferenceCss(recipe.marker.ground),
    ...layoutStyle,
  } as CSSProperties;
  return (
    <div role="img" aria-label={label} className={classNames("hjm-range-bar", className)} style={style}>
      <span className="hjm-range-bar__scale">
        <span className="hjm-range-bar__line" />
        <span className="hjm-range-bar__fill" style={{
          insetInlineStart: `calc(${range.low * 100}% - var(--hjm-range-bar-cap))`,
          insetInlineEnd: `calc(${(1 - range.high) * 100}% - var(--hjm-range-bar-cap))`,
        }} />
        {range.marker === null ? null : <span className="hjm-range-bar__marker" style={{ insetInlineStart: `calc(${range.marker * 100}% - var(--hjm-range-bar-inset))` }} />}
      </span>
    </div>
  );
}

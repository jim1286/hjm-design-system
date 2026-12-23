"use client";

import { proportionBarRecipe, resolveProportionBar, type ProportionBarDescriptor, type ProportionBarSize, type ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
import type { CSSProperties, ReactNode } from "react";
import { ChartLegend } from "./chart.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { classNames } from "./internal.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Text } from "./layout.js";
import { useHjmTheme } from "./provider.js";

export type { ProportionBarSize, ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
export type ProportionBarProps = ProportionBarDescriptor & Readonly<{
  size?: ProportionBarSize;
  /** `inline` names every part under the bar; `none` when the product already shows them. Colour alone never names a part. */
  legend?: "inline" | "none";
  /** Hairline around the bar, for product colours that can match the ground (a white team colour). */
  outlined?: boolean;
  /** A decorative glyph on each segment of a `large` bar, drawn only where the segment is wide enough. */
  renderContent?: (segment: ProportionSegment, appearance: Readonly<{ color: string; size: number }>) => ReactNode;
  className?: string;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** One total split into named parts. The whole component is one image to assistive tech, named by all its parts. */
export function ProportionBar({ label, segments, emptyLabel, size = proportionBarRecipe.defaults.size, legend = "inline", outlined = false, renderContent, className, layoutStyle }: ProportionBarProps) {
  const { environment, palette } = useHjmTheme();
  const bar = resolveProportionBar({ label, segments, emptyLabel }, environment.theme, palette.theme);
  const edge = bar.empty ? { color: proportionBarRecipe.empty.border, width: proportionBarRecipe.empty.borderWidth } : outlined ? proportionBarRecipe.outline : null;
  return (
    <div role="img" aria-label={bar.accessibilityLabel} className={classNames("hjm-proportion-bar", className)} style={{ gap: proportionBarRecipe.legendGap, ...layoutStyle }}>
      <div className="hjm-proportion-bar__track" data-empty={bar.empty || undefined} style={{
        blockSize: proportionBarRecipe.heights[size], gap: proportionBarRecipe.gap, borderRadius: `var(--hjm-radius-${proportionBarRecipe.radius})`,
        ...(edge ? { border: `${edge.width}px solid ${colorReferenceCss(edge.color)}` } : {}),
      }}>
        {bar.drawn.map((segment) => (
          <span key={segment.id} className="hjm-proportion-bar__segment" style={{ flexGrow: segment.share, minInlineSize: proportionBarRecipe.minSegmentWidth, background: segment.color, color: segment.contentColor } as CSSProperties}>
            {size === "large" && renderContent ? (
              <span className="hjm-proportion-bar__content">
                {renderContent(segments.find(({ id }) => id === segment.id)!, { color: segment.contentColor, size: proportionBarRecipe.content.size })}
              </span>
            ) : null}
          </span>
        ))}
      </div>
      {bar.empty
        ? <Text variant={proportionBarRecipe.empty.textVariant} color={colorReferenceCss(proportionBarRecipe.empty.text)}>{emptyLabel}</Text>
        : legend === "inline"
          ? <ChartLegend layout="inline" items={bar.segments.map((segment) => ({ id: segment.id, label: segment.label, color: segment.color, value: segment.valueText, ...(outlined ? { outlineColor: colorReferenceCss(proportionBarRecipe.outline.color) } : {}) }))} />
          : null}
    </div>
  );
}

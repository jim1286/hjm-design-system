import { proportionBarRecipe, resolveProportionBar, type ProportionBarDescriptor, type ProportionBarSize, type ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useRef, type ComponentRef, type ReactNode } from "react";
import { View } from "react-native";
import { ChartLegend } from "./chart.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";

export type { ProportionBarSize, ProportionSegment } from "@hjmds/design-contracts/components/proportion-bar";
export type ProportionBarProps = ProportionBarDescriptor & Readonly<{
  size?: ProportionBarSize;
  /** `inline` names every part under the bar; `none` when the product already shows them. Colour alone never names a part. */
  legend?: "inline" | "none";
  /** Hairline around the bar, for product colours that can match the ground (a white team colour). */
  outlined?: boolean;
  /** A decorative glyph on each segment of a `large` bar, drawn only where the segment is wide enough. */
  renderContent?: (segment: ProportionSegment, appearance: Readonly<{ color: string; size: number }>) => ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** One total split into named parts. The whole component is one image to assistive tech, named by all its parts. */
export function ProportionBar({ label, segments, emptyLabel, size = proportionBarRecipe.defaults.size, legend = "inline", outlined = false, renderContent, layoutStyle }: ProportionBarProps) {
  const theme = useHjmNativeTheme();
  const bar = resolveProportionBar({ label, segments, emptyLabel }, theme.environment.theme, theme.colors);
  const height = proportionBarRecipe.heights[size];
  const radius = theme.tokens.radius[proportionBarRecipe.radius];
  const edge = bar.empty ? { color: proportionBarRecipe.empty.border, width: proportionBarRecipe.empty.borderWidth } : outlined ? proportionBarRecipe.outline : null;
  // The swatch needs the same line, or a white part disappears from the legend.
  const swatchOutline = outlined ? { outlineColor: resolveColorReference(proportionBarRecipe.outline.color, theme.palette) } : {};
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={bar.accessibilityLabel} style={[{ gap: proportionBarRecipe.legendGap }, layoutStyle]}>
      <View style={{ height, borderRadius: radius, overflow: "hidden", direction: theme.environment.direction, flexDirection: "row", gap: proportionBarRecipe.gap,
        ...(edge ? { borderWidth: edge.width, borderColor: resolveColorReference(edge.color, theme.palette) } : {}) }}>
        {bar.drawn.map((segment) => (
          <Segment key={segment.id} share={segment.share} color={segment.color}>
            {size === "large" && renderContent
              ? renderContent(segments.find(({ id }) => id === segment.id)!, { color: segment.contentColor, size: proportionBarRecipe.content.size })
              : null}
          </Segment>
        ))}
      </View>
      {bar.empty
        ? <Text variant={proportionBarRecipe.empty.textVariant} color={resolveColorReference(proportionBarRecipe.empty.text, theme.palette)}>{emptyLabel}</Text>
        : legend === "inline"
          ? <ChartLegend layout="inline" items={bar.segments.map((segment) => ({ id: segment.id, label: segment.label, color: segment.color, value: segment.valueText, ...swatchOutline }))} />
          : null}
    </View>
  );
}

function Segment({ share, color, children }: Readonly<{ share: number; color: string; children: ReactNode }>) {
  // Read before the first paint: from onLayout alone the glyphs came in after the bar (2026-12-23).
  const segmentRef = useRef<ComponentRef<typeof View>>(null);
  const { width: measuredWidth, onWidthLayout } = useContainerWidth(segmentRef, undefined);
  const width = measuredWidth ?? 0;
  return (
    <View {...(children == null ? {} : { ref: segmentRef, onLayout: (event) => onWidthLayout(event.nativeEvent.layout.width) })}
      style={{ flexGrow: share, flexShrink: 1, flexBasis: 0, minWidth: proportionBarRecipe.minSegmentWidth, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      {width >= proportionBarRecipe.content.minSegmentWidth ? children : null}
    </View>
  );
}

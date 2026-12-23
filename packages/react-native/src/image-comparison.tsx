import { useRef, type ComponentRef } from "react";
import { View } from "react-native";
import { spacing } from "@hjmds/design-contracts/foundations";
import { resolveImageComparison, type ImageComparisonDescriptor } from "@hjmds/design-contracts/reference-controls";
import { imageRecipe } from "@hjmds/design-contracts/components/image";
import { Slider } from "./slider.js";
import { Image } from "./data-display.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
export type ImageComparisonProps = ImageComparisonDescriptor & Readonly<{ onValueChange: (value: number) => void; getValueText: (value: number) => string; disabled?: boolean; decrementLabel: string; incrementLabel: string }>;
export function ImageComparison(props: ImageComparisonProps) {
  const { before, after, label, value, onValueChange, getValueText, disabled = false, decrementLabel, incrementLabel } = props;
  const { aspectRatio, fraction } = resolveImageComparison(props);
  const { colors, tokens } = useHjmNativeTheme();
  // Read before the first paint: from onLayout alone the frame was empty for several frames (2026-12-23).
  const frameRef = useRef<ComponentRef<typeof View>>(null);
  const { width: measuredWidth, onWidthLayout } = useContainerWidth(frameRef, undefined);
  const width = measuredWidth ?? 0;
  // Render both images at the full measured width. Resizing the clipped image
  // itself would zoom it and make before/after coordinates incomparable.
  const height = width / aspectRatio;
  // The frame takes the images' own corner radius; a square frame showed the surface through their rounded corners
  // (2026-10-17 review N9).
  // Match the physical left/right image coordinates instead of mirroring only
  // the captions in RTL; the slider keeps its normal localized interaction.
  return <View style={{ gap: spacing.xs }}><View style={{ direction: "ltr", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.sm }}><Text>{before.label}</Text><Text>{after.label}</Text></View>
    <View ref={frameRef} onLayout={event => onWidthLayout(event.nativeEvent.layout.width)} style={{ aspectRatio, width: "100%", overflow: "hidden", borderRadius: tokens.radius[imageRecipe.radius], backgroundColor: colors.surfaceAlt, direction: "ltr" }}>
      {width > 0 ? <>
        <Image src={after.src} width={width} height={height} decorative={false} accessibilityLabel={after.label} />
        <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: width * fraction, overflow: "hidden" }}><Image src={before.src} width={width} height={height} decorative={false} accessibilityLabel={before.label} /></View>
        <View pointerEvents="none" accessible={false} style={{ position: "absolute", left: width * fraction, top: 0, bottom: 0, borderLeftWidth: 2, borderColor: colors.borderControl }} />
      </> : null}
    </View>
    <Slider label={label} min={0} max={100} step={1} value={value} onValueChange={onValueChange} getValueText={getValueText} disabled={disabled} decrementLabel={decrementLabel} incrementLabel={incrementLabel} />
  </View>;
}

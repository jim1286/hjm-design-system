import { barcodePath, barcodeRecipe, resolveBarcode, resolveBarcodeModuleSize, type BarcodeFormat } from "@hjmds/design-contracts/components/barcode";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useState } from "react";
import { PixelRatio, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { BarcodeFormat } from "@hjmds/design-contracts/components/barcode";
export type BarcodeProps = Readonly<{
  /** EAN-13: 12 digits, or 13 with a correct check digit. Code 128: printable ASCII. */
  value: string;
  format?: BarcodeFormat;
  /** Accessible name; the carried number is read after it. */
  label: string;
  /** Shown in the empty slot when the value cannot be drawn or the box is too narrow. */
  invalidMessage: string;
  /** The number in small print under the bars, for the till to type. Default true. */
  showValue?: boolean;
  /** Height of the bars in dp. */
  height?: number;
  layoutStyle?: HjmCompositionStyleProp;
  testID?: string;
}>;

/**
 * Barcode (beta): bars on a white plate in either theme, as wide as the box allows up to 3 dp per module. It does not
 * raise the screen brightness; that is the product's to do on the screen that is scanned.
 */
export function Barcode({ value, format = "code128", label, invalidMessage, showValue = true, height = barcodeRecipe.height, layoutStyle, testID }: BarcodeProps) {
  if (!label.trim() || !invalidMessage.trim()) throw new TypeError("Barcode label and invalidMessage must not be empty");
  if (!Number.isFinite(height) || height <= 0) throw new RangeError("Barcode height must be finite and positive");
  const { palette, tokens } = useHjmNativeTheme();
  const [width, setWidth] = useState(0);
  const code = resolveBarcode(value, format);
  const size = code && width > 0 ? resolveBarcodeModuleSize(width, code.modules, PixelRatio.get()) : null;
  const { empty, plate } = barcodeRecipe;
  let content = null;
  if (!code || (width > 0 && size === null)) {
    content = (
      <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite" accessibilityLabel={`${label}, ${invalidMessage}`}
        style={{ alignSelf: "stretch", minHeight: height, alignItems: "center", justifyContent: "center", padding: empty.padding,
          borderWidth: empty.border, borderStyle: "dashed", borderColor: resolveColorReference(empty.borderColor, palette), borderRadius: tokens.radius[empty.radius] }}>
        <Text variant="caption" tone="muted" align="center">{invalidMessage}</Text>
      </View>
    );
  } else if (size !== null) {
    content = (
      <View accessible accessibilityRole="image" accessibilityLabel={`${label}, ${code.text}`}
        style={{ alignItems: "center", gap: barcodeRecipe.textGap, paddingVertical: plate.paddingY, borderRadius: tokens.radius[plate.radius], backgroundColor: barcodeRecipe.background }}>
        {/* Physical order: a right-to-left layout must not mirror the bars. */}
        <Svg width={code.modules * size} height={height} viewBox={`0 0 ${code.modules} ${height}`} preserveAspectRatio="none" accessible={false}>
          <Path d={barcodePath(code.bars, height)} fill={barcodeRecipe.foreground} />
        </Svg>
        {showValue ? <Text variant="caption" numeric="tabular" color={barcodeRecipe.foreground} align="center">{code.text}</Text> : null}
      </View>
    );
  }
  return (
    <View testID={testID} onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={[{ alignSelf: "stretch", alignItems: "center", minHeight: height }, layoutStyle]}>
      {content}
    </View>
  );
}

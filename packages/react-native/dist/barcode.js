import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { barcodePath, barcodeRecipe, resolveBarcode, resolveBarcodeModuleSize } from "@hjmds/design-contracts/components/barcode";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useState } from "react";
import { PixelRatio, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/**
 * Barcode (beta): bars on a white plate in either theme, as wide as the box allows up to 3 dp per module. It does not
 * raise the screen brightness; that is the product's to do on the screen that is scanned.
 */
export function Barcode({ value, format = "code128", label, invalidMessage, showValue = true, height = barcodeRecipe.height, layoutStyle, testID }) {
    if (!label.trim() || !invalidMessage.trim())
        throw new TypeError("Barcode label and invalidMessage must not be empty");
    if (!Number.isFinite(height) || height <= 0)
        throw new RangeError("Barcode height must be finite and positive");
    const { palette, tokens } = useHjmNativeTheme();
    const [width, setWidth] = useState(0);
    const code = resolveBarcode(value, format);
    const size = code && width > 0 ? resolveBarcodeModuleSize(width, code.modules, PixelRatio.get()) : null;
    const { empty, plate } = barcodeRecipe;
    let content = null;
    if (!code || (width > 0 && size === null)) {
        content = (_jsx(View, { accessible: true, accessibilityRole: "alert", accessibilityLiveRegion: "polite", accessibilityLabel: `${label}, ${invalidMessage}`, style: { alignSelf: "stretch", minHeight: height, alignItems: "center", justifyContent: "center", padding: empty.padding,
                borderWidth: empty.border, borderStyle: "dashed", borderColor: resolveColorReference(empty.borderColor, palette), borderRadius: tokens.radius[empty.radius] }, children: _jsx(Text, { variant: "caption", tone: "muted", align: "center", children: invalidMessage }) }));
    }
    else if (size !== null) {
        content = (_jsxs(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: `${label}, ${code.text}`, style: { alignItems: "center", gap: barcodeRecipe.textGap, paddingVertical: plate.paddingY, borderRadius: tokens.radius[plate.radius], backgroundColor: barcodeRecipe.background }, children: [_jsx(Svg, { width: code.modules * size, height: height, viewBox: `0 0 ${code.modules} ${height}`, preserveAspectRatio: "none", accessible: false, children: _jsx(Path, { d: barcodePath(code.bars, height), fill: barcodeRecipe.foreground }) }), showValue ? _jsx(Text, { variant: "caption", numeric: "tabular", color: barcodeRecipe.foreground, align: "center", children: code.text }) : null] }));
    }
    return (_jsx(View, { testID: testID, onLayout: (event) => setWidth(event.nativeEvent.layout.width), style: [{ alignSelf: "stretch", alignItems: "center", minHeight: height }, layoutStyle], children: content }));
}
//# sourceMappingURL=barcode.js.map
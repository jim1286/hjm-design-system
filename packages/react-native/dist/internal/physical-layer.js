import { jsx as _jsx } from "react/jsx-runtime";
import { View } from "react-native";
/**
 * The ground for marks placed by measured `x`. `onLayout` reports `x` from the physical left edge, but on a right-to-left
 * device React Native turns a style's `left` into `start`, which the surrounding direction then resolves to the right.
 * With a left-to-right direction of its own the layer keeps `left` on the left on every device, whatever direction the
 * items beside it read in. It fills its parent's padding box, so the coordinates stay the parent's.
 */
export function PhysicalLayer({ children }) {
    return _jsx(View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, direction: "ltr" }, children: children });
}
//# sourceMappingURL=physical-layer.js.map
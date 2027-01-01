import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { flapTextRecipe, isFlapSeparator, resolveFlapCells, resolveFlapDelays } from "@hjmds/design-contracts/components/flap-text";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { fontWeight } from "@hjmds/design-contracts/foundations";
import { useLayoutEffect, useState } from "react";
import { StyleSheet, Text as NativeText, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
// Numbers of their own, so a leaf does not carry the whole recipe to the UI thread.
const { angle, duration, opacity: startOpacity, perspective } = flapTextRecipe.fall;
/** FlapText (beta): a split-flap board for a short value that changes now and then. Display only. */
export function FlapText({ value, length, size = flapTextRecipe.defaults.size, appearance, renderCell, accessibilityLabel, layoutStyle }) {
    const { environment, palette } = useHjmNativeTheme();
    const osReduced = useReducedMotion();
    const reduced = osReduced || environment.reducedMotion;
    const metrics = flapTextRecipe.sizes[size];
    const color = (key) => appearance?.[key] ?? resolveColorReference(flapTextRecipe.colors[key], palette);
    const colors = { ink: color("ink"), leaf: color("leaf"), leafUpper: color("leafUpper"), hinge: color("hinge"), edge: color("edge") };
    const cells = resolveFlapCells(value, length);
    // A new board starts blank, so its first value falls in too.
    const [shown, setShown] = useState(() => ({ cells, delays: resolveFlapDelays([], cells) }));
    if (shown.cells.join("") !== cells.join(""))
        setShown({ cells, delays: resolveFlapDelays(shown.cells, cells) });
    const name = (accessibilityLabel ?? value).trim();
    return _jsx(View, { accessible: name !== "", accessibilityRole: "text", accessibilityLabel: name, style: [styles.place, layoutStyle], children: _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [styles.row, { gap: metrics.gap }], children: cells.map((char, index) => isFlapSeparator(char) ? _jsx(Separator, { metrics: metrics, ink: colors.ink }, index)
                : _jsx(Flap, { char: char, delay: reduced ? null : shown.delays[index] ?? null, metrics: metrics, colors: colors, children: renderCell?.({ char, index, width: metrics.width, height: metrics.height, fontSize: metrics.fontSize }) }, index)) }) });
}
function Separator({ metrics: { separator }, ink }) {
    const dot = { width: separator.dot, height: separator.dot, borderRadius: separator.dot / 2, backgroundColor: ink };
    return _jsxs(View, { style: { width: separator.width, gap: separator.gap, alignItems: "center" }, children: [_jsx(View, { style: dot }), _jsx(View, { style: dot })] });
}
function Flap({ char, delay, metrics, colors, children }) {
    const { tokens } = useHjmNativeTheme();
    const face = useHjmTextFace({ weight: fontWeight.bold });
    const fall = useSharedValue(delay === null ? 1 : 0);
    // Only a new character turns the leaf: the delay belongs to that change, and a later render must not play it again.
    useLayoutEffect(() => {
        if (delay === null) {
            fall.value = 1;
            return;
        }
        fall.value = 0;
        fall.value = withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
    }, [char]);
    const falling = useAnimatedStyle(() => ({
        opacity: startOpacity + fall.value * (1 - startOpacity),
        transform: [{ perspective }, { rotateX: `${(1 - fall.value) * angle}deg` }],
    }));
    return _jsxs(View, { style: [styles.flap, { width: metrics.width, height: metrics.height, borderRadius: tokens.radius.sm, borderColor: colors.edge, backgroundColor: colors.leaf }], children: [_jsx(View, { style: [styles.upper, { backgroundColor: colors.leafUpper }] }), _jsx(Animated.View, { style: falling, children: children ?? _jsx(NativeText, { allowFontScaling: false, style: [face, styles.char, { color: colors.ink, fontSize: metrics.fontSize, lineHeight: metrics.height }], children: char }) }), _jsx(View, { style: [styles.hinge, { backgroundColor: colors.hinge }] })] });
}
const styles = StyleSheet.create({
    place: { alignSelf: "flex-start" },
    // Times, scores and codes read left to right in every language.
    row: { flexDirection: "row", alignItems: "center", direction: "ltr" },
    flap: { borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
    upper: { position: "absolute", top: 0, left: 0, right: 0, height: "50%" },
    hinge: { position: "absolute", left: 0, right: 0, top: "50%", height: flapTextRecipe.hinge, marginTop: -flapTextRecipe.hinge / 2 },
    char: { textAlign: "center", includeFontPadding: false, fontVariant: ["tabular-nums"] },
});
//# sourceMappingURL=flap-text.js.map
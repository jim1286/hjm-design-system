import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { floatingActionButtonRecipe as recipe, resolveFloatingActionButtonContentClearance, resolveFloatingActionButtonDescriptor, resolveFloatingActionButtonLayoutMode, } from "@hjmds/design-contracts/components/floating-action-button";
import { easing, glyph } from "@hjmds/design-contracts/foundations";
import { forwardRef, useCallback, useEffect, useRef, useState, } from "react";
import { Animated, Easing, View, } from "react-native";
import { RecipeButton } from "./internal/recipe-button.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { resolveNativeShadowElevation } from "./internal/styles.js";
import { settleValue } from "./internal/settle-value.js";
export { resolveFloatingActionButtonContentClearance };
/** Place after the ScrollView in a positioned screen; reserve the reported content clearance. */
export const FloatingActionButton = forwardRef(function FloatingActionButton({ descriptor, size = "large", renderIcon, safeAreaBottomInset = 0, onContentClearanceChange, ...props }, ref) {
    const { colors, environment, designProfile } = useHjmNativeTheme();
    // A profile owns floating depth throughout the screen. Reuse the existing
    // elevation translation so a flat theme also removes Android's host shadow.
    const surfaceShadow = designProfile?.tokens.shadow.floating ?? recipe.shadow;
    // The label is capped to the screen the button floats over: the nearest OverlayRegion inside one (a mini-app body
    // narrower than the window), the window otherwise.
    const { width } = useRegionViewport();
    const resolved = resolveFloatingActionButtonDescriptor(descriptor);
    const minimumClearance = resolveFloatingActionButtonContentClearance(safeAreaBottomInset, size);
    const collapsed = resolved.layoutMode === "collapsed";
    // The label fades in from its first frame, so nothing is written on mount.
    const [labelOpacity] = useState(() => new Animated.Value(collapsed || environment.reducedMotion ? 1 : 0));
    useEffect(() => {
        if (collapsed || environment.reducedMotion) {
            settleValue(labelOpacity, 1);
            return;
        }
        settleValue(labelOpacity, 0);
        const animation = Animated.timing(labelOpacity, { toValue: 1, duration: recipe.transition.duration,
            easing: Easing.bezier(...easing[recipe.transition.easing]), useNativeDriver: true });
        animation.start();
        return () => animation.stop();
    }, [collapsed, environment.reducedMotion, labelOpacity]);
    return _jsx(RecipeButton, { ...props, appearance: "flat", ref: ref, size: size, tone: "primary", shape: "pill", growWithContent: true, accessibilityLabel: resolved.resolvedAccessibilityLabel, onLayout: ({ nativeEvent }) => onContentClearanceChange(Math.max(minimumClearance, nativeEvent.layout.height + recipe.margin * 2 + safeAreaBottomInset)), style: { position: "absolute", bottom: recipe.margin + safeAreaBottomInset,
            ...(environment.direction === "rtl" ? { left: recipe.margin } : { right: recipe.margin }),
            maxWidth: width - recipe.margin * 2, minHeight: recipe.sizes[size].diameter,
            shadowColor: surfaceShadow.color, shadowOpacity: surfaceShadow.opacity,
            shadowRadius: surfaceShadow.radius, shadowOffset: { width: 0, height: surfaceShadow.offsetY },
            ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, recipe.shadow.radius),
            ...(collapsed ? { width: recipe.sizes[size].diameter, paddingHorizontal: 0 } : { paddingVertical: recipe.margin / 2 }),
        }, children: _jsxs(View, { style: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: collapsed ? 0 : recipe.margin / 2 }, children: [_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true, children: renderIcon({ name: resolved.icon.name, size: glyph[recipe.sizes[size].glyph], color: colors.onPrimary, decorative: true }) }), collapsed ? null : _jsx(Animated.View, { style: { opacity: labelOpacity, flexShrink: 1 }, children: _jsx(Text, { variant: size === "medium" ? "body" : "bodyLarge", emphasis: "medium", style: { color: colors.onPrimary }, children: resolved.label }) })] }) });
});
export function useFloatingActionButtonScroll() {
    const [layoutMode, setLayoutMode] = useState("expanded");
    const anchor = useRef(0);
    const onScroll = useCallback((event) => {
        const offset = Math.max(0, event.nativeEvent.contentOffset.y);
        const delta = offset - anchor.current;
        if (offset > 0 && Math.abs(delta) < recipe.margin / 2)
            return;
        anchor.current = offset;
        setLayoutMode((mode) => resolveFloatingActionButtonLayoutMode(offset === 0 || delta < 0 ? "toward-start" : "away-from-start", mode));
    }, []);
    return { layoutMode, onScroll };
}
//# sourceMappingURL=floating-action-button.js.map
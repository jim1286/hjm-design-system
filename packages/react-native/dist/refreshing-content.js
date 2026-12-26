import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { refreshingContentRecipe, validateRefreshingContent } from "@hjmds/design-contracts/components/refreshing-content";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated } from "react-native";
import { motionCurve } from "./internal/overlay-motion.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/** Keeps content readable and pressable while it refreshes, only fainter; a quick reply changes nothing on screen. */
export function RefreshingContent({ refreshing, refreshingLabel, asOf, children, layoutStyle }) {
    validateRefreshingContent({ refreshingLabel, asOf });
    const recipe = refreshingContentRecipe;
    const { environment, palette } = useHjmNativeTheme();
    const opacity = useRef(new Animated.Value(1)).current;
    const latest = useRef({ label: refreshingLabel, reduced: environment.reducedMotion });
    latest.current = { label: refreshingLabel, reduced: environment.reducedMotion };
    useEffect(() => {
        const show = (value) => {
            if (latest.current.reduced) {
                opacity.setValue(value);
                return;
            }
            Animated.timing(opacity, { toValue: value, duration: recipe.duration, easing: motionCurve(recipe.easing), useNativeDriver: true }).start();
        };
        if (!refreshing)
            return;
        let shown = false;
        const timer = setTimeout(() => {
            shown = true;
            show(recipe.opacity);
            AccessibilityInfo.announceForAccessibilityWithOptions(latest.current.label, { queue: true });
        }, recipe.delay);
        return () => { clearTimeout(timer); if (shown) {
            opacity.stopAnimation();
            show(1);
        } };
    }, [refreshing, opacity]);
    return (_jsxs(Stack, { gap: recipe.gap, ...(layoutStyle === undefined ? {} : { layoutStyle }), children: [asOf === undefined ? null : _jsx(Text, { variant: recipe.asOf.textVariant, color: resolveColorReference(recipe.asOf.color, palette), children: asOf }), _jsx(Animated.View, { testID: "hjm-refreshing-content", accessibilityState: { busy: refreshing }, style: { opacity }, children: children })] }));
}
//# sourceMappingURL=refreshing-content.js.map
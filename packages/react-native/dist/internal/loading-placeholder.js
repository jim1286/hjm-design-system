import { jsx as _jsx } from "react/jsx-runtime";
import { skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
import { motionCurve } from "./overlay-motion.js";
import { PhysicalLayer } from "./physical-layer.js";
import { settleValue } from "./settle-value.js";
/**
 * When a loading placeholder is seen (2026-12-23): not at all when the content arrives within `delay`, at least `minimum`
 * once it is on screen, and faded off the content that replaces it. Before that it already takes its place and announces
 * the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling
 * so that the content is neither wrapped nor mounted twice.
 */
export function useLoadingPlaceholder({ loading, ready, label, fill = false, children }) {
    const { delay, minimum, crossfade } = skeletonRecipe.timing;
    const { environment } = useHjmNativeTheme();
    const [phase, setPhase] = useState("hidden");
    const [opacity] = useState(() => new Animated.Value(0));
    const shownAt = useRef(0);
    const box = useRef(null);
    // The product stops passing (or changes) its placeholder once the content is ready.
    const last = useRef({ label, children });
    if (loading)
        last.current = { label, children };
    useLayoutEffect(() => {
        if (loading) {
            if (phase === "shown")
                return;
            settleValue(opacity, 0);
            const timer = setTimeout(() => { shownAt.current = Date.now(); setPhase("shown"); }, delay);
            return () => clearTimeout(timer);
        }
        if (phase !== "shown")
            return;
        const rest = ready ? shownAt.current + minimum - Date.now() : 0;
        const leave = () => setPhase(ready ? "leaving" : "hidden");
        if (rest <= 0) {
            leave();
            return;
        }
        const timer = setTimeout(leave, rest);
        return () => clearTimeout(timer);
    }, [loading, ready, phase, opacity, delay, minimum]);
    useEffect(() => {
        if (phase === "hidden")
            return;
        const animation = Animated.timing(opacity, {
            toValue: phase === "shown" ? 1 : 0, duration: crossfade, easing: motionCurve(phase === "shown" ? "enter" : "exit"), useNativeDriver: true,
        });
        animation.start(({ finished }) => { if (finished && phase === "leaving")
            setPhase("hidden"); });
        return () => animation.stop();
    }, [phase, opacity, crossfade]);
    const stretch = fill ? { flexGrow: 1 } : undefined;
    const drawing = _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: stretch, children: last.current.children });
    const name = last.current.label;
    if (loading || (ready && phase === "shown")) {
        return { leaving: null, held: _jsx(Animated.View, { accessible: true, accessibilityRole: "progressbar", ...(name ? { accessibilityLabel: name } : {}), accessibilityState: { busy: true }, accessibilityLiveRegion: "polite", onLayout: event => { box.current = event.nativeEvent.layout; }, style: [stretch, { opacity }], children: drawing }) };
    }
    const place = box.current;
    return { held: null, leaving: phase === "leaving" && place ? _jsx(PhysicalLayer, { children: _jsx(Animated.View, { testID: "hjm-placeholder-leaving", pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { direction: environment.direction, position: "absolute", left: place.x, top: place.y, width: place.width, height: place.height, overflow: "hidden", opacity }, children: drawing }) }) : null };
}
//# sourceMappingURL=loading-placeholder.js.map
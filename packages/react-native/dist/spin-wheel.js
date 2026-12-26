import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Triangle from "lucide-react-native/icons/triangle";
import { arcPath } from "@hjmds/design-contracts/components/chart";
import { resolveCellGridCategoryColors } from "@hjmds/design-contracts/components/cell-grid";
import { resolveSpinWheelRest, resolveSpinWheelSlices, resolveSpinWheelTarget, spinWheelRecipe } from "@hjmds/design-contracts/components/spin-wheel";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { settleValue } from "./internal/settle-value.js";
/**
 * SpinWheel (beta): named slices that turn and stop with the drawn result under the pointer. The product decides the
 * result and stores it; the wheel only shows it. Reduced motion, `motion="none"` and an inactive app land at once.
 */
export function SpinWheel({ label, items, resultId, spinKey, onSettle, motion = "system", layoutStyle }) {
    const { colors, environment } = useHjmNativeTheme();
    const slices = resolveSpinWheelSlices(items);
    const rest = resolveSpinWheelRest(slices, resultId, spinKey);
    // Read before the first paint: from onLayout alone only the pointer was drawn at first (2026-12-23).
    const wheelRef = useRef(null);
    const { width: measuredSize, onWidthLayout } = useContainerWidth(wheelRef, undefined);
    const size = measuredSize ?? 0;
    // Degrees, never wrapped while turning; the interpolation below extrapolates past one turn.
    const [rotation] = useState(() => new Animated.Value(rest ?? 0));
    const resting = useRef(rest ?? 0);
    const played = useRef(spinKey);
    const settle = useRef(onSettle);
    settle.current = onSettle;
    const spinning = useRef(false);
    // Where the result rests now. Items added or removed during a spin move its slice, so the landing reads this and not the
    // angle the spin started for, which would leave the pointer on another result.
    const latestRest = useRef(rest);
    latestRest.current = rest;
    const running = useRef(null);
    useLayoutEffect(() => {
        if (played.current === spinKey) {
            // The items changed at rest (one was removed or renamed): the wheel is redrawn with the result still on top.
            if (!spinning.current && rest !== null) {
                resting.current = rest;
                settleValue(rotation, rest);
            }
            return;
        }
        played.current = spinKey;
        if (rest === null)
            return;
        let done = false;
        const land = () => {
            if (done)
                return;
            done = true;
            spinning.current = false;
            const at = latestRest.current ?? rest;
            resting.current = at;
            settleValue(rotation, at);
            settle.current?.();
        };
        if (environment.reducedMotion || motion === "none" || AppState.currentState !== "active") {
            land();
            return;
        }
        spinning.current = true;
        const animation = Animated.timing(rotation, {
            toValue: resolveSpinWheelTarget(resting.current, rest), duration: spinWheelRecipe.durationMs,
            easing: Easing.out(Easing.cubic), useNativeDriver: true,
        });
        animation.start(({ finished }) => { if (finished)
            land(); });
        running.current = { stop: () => animation.stop(), land };
    }, [spinKey, rest, rotation, environment.reducedMotion, motion]);
    useEffect(() => {
        // Leaving the app lands the result: a wheel stopped halfway would point at a slice nobody drew.
        const subscription = AppState.addEventListener("change", (state) => {
            if (state !== "active" && spinning.current) {
                running.current?.stop();
                running.current?.land();
            }
        });
        return () => { subscription.remove(); running.current?.stop(); };
    }, []);
    const radius = size / 2;
    const { from, to } = spinWheelRecipe.label;
    const labelWidth = radius * (to - from);
    const rotate = rotation.interpolate({ inputRange: [0, 360], outputRange: ["0deg", "360deg"] });
    return (_jsx(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: label, style: [{ alignSelf: "center", width: "100%", maxWidth: spinWheelRecipe.maxSize, paddingTop: spinWheelRecipe.pointer / 2 }, layoutStyle], children: _jsxs(View, { ref: wheelRef, style: { width: "100%", aspectRatio: 1 }, onLayout: (event) => onWidthLayout(event.nativeEvent.layout.width), children: [size > 0 ? (
                // Labels stand at computed physical places over the drawn slices, which do not mirror (PhysicalLayer).
                _jsxs(Animated.View, { pointerEvents: "none", style: { width: size, height: size, direction: "ltr", transform: [{ rotate }] }, children: [_jsxs(Svg, { width: "100%", height: "100%", children: [slices.map((slice) => (_jsx(Path, { d: arcPath(radius, radius, radius - 1, 0, slice.startAngle * Math.PI / 180, slice.endAngle * Math.PI / 180), fill: resolveCellGridCategoryColors(slice.tone, environment.theme, colors).background, stroke: colors.surface, strokeWidth: 2 }, slice.id))), _jsx(Circle, { cx: radius, cy: radius, r: radius * spinWheelRecipe.hub, fill: colors.surface })] }), slices.map((slice) => {
                            // Text runs outwards along the middle of its slice; -90 because 0° is 12 o'clock and text runs to 3.
                            const angle = (slice.midAngle - 90) * Math.PI / 180;
                            const middle = radius * (from + to) / 2;
                            return (_jsx(View, { style: { position: "absolute", left: radius + Math.cos(angle) * middle - labelWidth / 2, top: radius + Math.sin(angle) * middle - 16,
                                    width: labelWidth, height: 32, justifyContent: "center", transform: [{ rotate: `${slice.midAngle - 90}deg` }] }, children: _jsx(Text, { variant: slices.length > 12 ? "caption" : slices.length > 6 ? "label" : "title", align: "end", numberOfLines: 1, color: resolveCellGridCategoryColors(slice.tone, environment.theme, colors).content, children: slice.label }) }, slice.id));
                        })] })) : null, _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: -spinWheelRecipe.pointer / 2, left: 0, right: 0, alignItems: "center", transform: [{ rotate: "180deg" }] }, children: _jsx(Triangle, { size: spinWheelRecipe.pointer, color: colors.surface, fill: colors.textBody, strokeWidth: 2 }) })] }) }));
}
//# sourceMappingURL=spin-wheel.js.map
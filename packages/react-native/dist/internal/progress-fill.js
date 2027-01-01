import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { easing, motion } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "../provider.js";
import { ProgressRing } from "./progress-ring.js";
import { settleValue } from "./settle-value.js";
/**
 * True when the value already comes from a continuous gesture (ScrollProgress): easing towards each scroll event would
 * trail the finger, so the fill is drawn at the value it is given.
 */
export const ProgressFollowsSource = createContext(false);
/**
 * Moves a drawn fraction (0–1) from where it is now to the next one. These painters mount only once the value is known,
 * so the first value is drawn as it is and never fills up from zero.
 */
function useProgressMotion(fraction) {
    const reduced = useHjmNativeTheme().environment.reducedMotion;
    const immediate = useContext(ProgressFollowsSource) || reduced;
    const [driver] = useState(() => new Animated.Value(fraction));
    const [settled, setSettled] = useState(fraction);
    const target = useRef(fraction);
    // Layout effect: an immediate value must be on the driver before the frame that shows it.
    useLayoutEffect(() => {
        if (immediate) {
            target.current = fraction;
            settleValue(driver, fraction);
            setSettled(fraction);
            return;
        }
        if (target.current === fraction)
            return;
        target.current = fraction;
        // Width and SVG geometry cannot run on the native driver.
        const animation = Animated.timing(driver, {
            toValue: fraction,
            duration: motion.normal,
            easing: Easing.bezier(...easing.standard),
            useNativeDriver: false,
        });
        animation.start(({ finished }) => { if (finished)
            setSettled(fraction); });
        return () => animation.stop();
    }, [driver, fraction, immediate]);
    return { driver, drawn: immediate ? fraction : settled };
}
const percentRange = ["0%", "100%"];
/** Share over which the least width opens: any amount above zero is a round dot, zero draws nothing. */
const dotShare = 0.001;
export function ProgressBarFill({ fraction, color, height, radius }) {
    const { driver } = useProgressMotion(fraction);
    return _jsx(Animated.View, { style: { backgroundColor: color, borderRadius: radius, height: "100%",
            minWidth: driver.interpolate({ inputRange: [0, dotShare], outputRange: [0, height], extrapolate: "clamp" }), width: driver.interpolate({ inputRange: [0, 1], outputRange: percentRange }) } });
}
/** One moving edge runs through the units in order, instead of every changed unit filling at once. */
export function ProgressSegmentFills({ fraction, count, color, trackColor, height, radius }) {
    const { driver } = useProgressMotion(fraction);
    return Array.from({ length: count }, (_, index) => (_jsx(View, { style: { flex: 1, height, borderRadius: radius, overflow: "hidden", backgroundColor: trackColor }, children: _jsx(Animated.View, { style: { height: "100%", backgroundColor: color, borderRadius: radius,
                minWidth: driver.interpolate({ inputRange: [index / count, index / count + dotShare], outputRange: [0, height], extrapolate: "clamp" }), width: driver.interpolate({ inputRange: [index / count, (index + 1) / count], outputRange: percentRange, extrapolate: "clamp" }) } }) }, index)));
}
export function ProgressRingFill({ fraction, ...ring }) {
    const { driver, drawn } = useProgressMotion(fraction);
    // The ring takes the settled share: handing it the new one at once would draw the end of the move first.
    return _jsx(ProgressRing, { ...ring, fraction: drawn, driver: driver });
}
//# sourceMappingURL=progress-fill.js.map
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
import { ChevronGlyph } from "./lucide-glyph.js";
import { motionCurve } from "./overlay-motion.js";
/** 0 closed, 1 open. Reversing midway continues from where the value is. */
function useDisclosureProgress(open, transition, native, onSettled) {
    const { environment } = useHjmNativeTheme();
    const [progress] = useState(() => new Animated.Value(open ? 1 : 0));
    const target = useRef(open);
    const settled = useRef(onSettled);
    settled.current = onSettled;
    useLayoutEffect(() => {
        if (target.current === open)
            return;
        target.current = open;
        if (environment.reducedMotion) {
            progress.stopAnimation();
            progress.setValue(open ? 1 : 0);
            settled.current?.(open);
            return;
        }
        const step = open ? transition.enter : transition.exit;
        Animated.timing(progress, {
            toValue: open ? 1 : 0, duration: step.duration, easing: motionCurve(step.easing), useNativeDriver: native,
        }).start(({ finished }) => { if (finished)
            settled.current?.(open); });
    }, [environment.reducedMotion, native, open, progress, transition]);
    useEffect(() => () => progress.stopAnimation(), [progress]);
    return progress;
}
/**
 * The content of one disclosure, opening and closing by its own height. LayoutAnimation did this before and animated
 * whatever else committed in the same frame anywhere in the app. The height is read from the committed layout before
 * paint; where a host cannot answer in time (the old architecture) the content appears at full height at once.
 */
export function DisclosurePanel({ open, keepMounted = false, transition, children, style, ...props }) {
    const { environment } = useHjmNativeTheme();
    const [present, setPresent] = useState(open);
    // Outside a running transition the panel has no height of its own, so its content can grow freely.
    const [moving, setMoving] = useState(false);
    const [height, setHeight] = useState(0);
    const content = useRef(null);
    const wasOpen = useRef(open);
    if (open && !present)
        setPresent(true);
    const mounted = open || present;
    // Declared before the progress hook: its layout effect must run first, while the content still has its full size.
    useLayoutEffect(() => {
        if (wasOpen.current === open)
            return;
        wasOpen.current = open;
        if (environment.reducedMotion)
            return;
        let beforePaint = true;
        content.current?.measure?.((_x, _y, _width, measured) => {
            if (beforePaint && measured > 0) {
                setHeight(measured);
                setMoving(true);
            }
        });
        beforePaint = false;
    }, [environment.reducedMotion, open]);
    const progress = useDisclosureProgress(open, transition, false, (nowOpen) => {
        setMoving(false);
        if (!nowOpen)
            setPresent(false);
    });
    if (!mounted && !keepMounted)
        return null;
    return (_jsx(Animated.View, { pointerEvents: open ? "auto" : "none", accessibilityElementsHidden: !open, importantForAccessibility: open ? "auto" : "no-hide-descendants", style: [
            { display: mounted ? "flex" : "none" },
            moving ? { overflow: "hidden", opacity: progress, height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) } : null,
        ], children: _jsx(View, { ...props, ref: content, style: [style, { flexShrink: 0 }], onLayout: event => { props.onLayout?.(event); if (moving && event.nativeEvent.layout.height > 0)
                setHeight(event.nativeEvent.layout.height); }, children: children }) }));
}
/** One chevron turning from the reading end to down, so the mark keeps its identity while the state changes. */
export function DisclosureMark({ open, transition, size, color }) {
    const { environment } = useHjmNativeTheme();
    const progress = useDisclosureProgress(open, transition, true);
    const turn = environment.direction === "rtl" ? "-90deg" : "90deg";
    return (_jsx(Animated.View, { style: { transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", turn] }) }] }, children: _jsx(ChevronGlyph, { direction: "end", size: size, color: color }) }));
}
//# sourceMappingURL=disclosure.js.map
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { marqueeTextRecipe, resolveMarqueePass } from "@hjmds/design-contracts/components/marquee-text";
import { useEffect, useState } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/**
 * MarqueeText (beta): a line that does not fit passes slowly, once unless `loop` (2027-01-01: text that never stops pulls
 * the eye from the rest of the screen); one that fits stands. With reduced motion it stands with an ellipsis. A screen
 * reader hears it once, whole.
 */
export function MarqueeText({ children, variant = "body", tone, emphasis, speed = marqueeTextRecipe.speed, loop = false, paused = false, accessibilityLabel, layoutStyle, testID }) {
    const { environment } = useHjmNativeTheme();
    const line = children.replace(/\s*[\r\n]+\s*/g, " ");
    const [box, setBox] = useState(0);
    const [text, setText] = useState(0);
    const [foreground, setForeground] = useState(AppState.currentState !== "background");
    const [offset] = useState(() => new Animated.Value(0));
    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
        return () => subscription.remove();
    }, []);
    const pass = resolveMarqueePass(text, box, speed);
    const [passed, setPassed] = useState(null);
    const moving = pass !== null && !paused && !environment.reducedMotion && foreground && (loop || passed !== line);
    const rtl = environment.direction === "rtl";
    const distance = pass?.distance ?? 0;
    const duration = pass?.duration ?? 0;
    useEffect(() => {
        offset.setValue(0);
        if (!moving)
            return undefined;
        // The second copy stands where the first began, so jumping back to 0 is not seen.
        const once = Animated.sequence([
            Animated.delay(marqueeTextRecipe.pause),
            Animated.timing(offset, { toValue: rtl ? distance : -distance, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
        ]);
        const motion = loop ? Animated.loop(once) : once;
        motion.start(({ finished }) => { if (finished && !loop)
            setPassed(line); });
        return () => motion.stop();
    }, [moving, distance, duration, rtl, offset, line, loop]);
    const style = { ...(tone === undefined ? {} : { tone }), ...(emphasis === undefined ? {} : { emphasis }), variant };
    return (_jsx(View, { testID: testID, accessible: true, accessibilityRole: "text", accessibilityLabel: accessibilityLabel ?? line, onLayout: (event) => setBox(event.nativeEvent.layout.width), style: [{ alignSelf: "stretch", overflow: "hidden", direction: environment.direction }, layoutStyle], children: _jsxs(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: [_jsx(View, { style: { opacity: moving ? 0 : 1 }, children: _jsx(Text, { ...style, numberOfLines: 1, children: line }) }), _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: 0, start: 0, width: marqueeTextRecipe.measureWidth, flexDirection: "row", opacity: 0 }, children: _jsx(View, { onLayout: (event) => setText(event.nativeEvent.layout.width), children: _jsx(Text, { ...style, numberOfLines: 1, children: line }) }) }), moving ? (_jsx(Animated.View, { pointerEvents: "none", style: { position: "absolute", top: 0, start: 0, width: distance * 2, flexDirection: "row", transform: [{ translateX: offset }] }, children: [0, 1].map((copy) => (_jsx(View, { style: { width: distance }, children: _jsx(View, { style: { width: Math.ceil(text) }, children: _jsx(Text, { ...style, numberOfLines: 1, children: line }) }) }, copy))) })) : null] }) }));
}
//# sourceMappingURL=marquee-text.js.map
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, Platform, Pressable, StyleSheet, View } from "react-native";
import { resolveAspectRatioDescriptor } from "@hjmds/design-contracts/components/aspect-ratio";
import { cardRecipe, resolveCardRadius } from "@hjmds/design-contracts/components/card";
import { flipCardRecipe, resolveFlipCardAngle, validateFlipCard, } from "@hjmds/design-contracts/components/flip-card";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, motion } from "@hjmds/design-contracts/foundations";
import { Surface } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { settleValue } from "./internal/settle-value.js";
export function FlipCard({ face, onFaceChange, front, back, label, faceLabels, flipHint, pressToFlip = flipCardRecipe.defaults.pressToFlip, axis = flipCardRecipe.defaults.axis, sizing = flipCardRecipe.defaults.sizing, aspectRatio, tone = cardRecipe.defaults.tone, disabled = false, active = true, layoutStyle, }) {
    validateFlipCard({ label, faceLabels, pressToFlip, ...(flipHint === undefined ? {} : { flipHint }), sizing,
        ...(aspectRatio === undefined ? {} : { aspectRatio }), axis });
    const target = resolveFlipCardAngle(face);
    const { environment, palette, tokens } = useHjmNativeTheme();
    const reduced = environment.reducedMotion;
    const [angle] = useState(() => new Animated.Value(target));
    const [pressed] = useState(() => new Animated.Value(0));
    const previousFace = useRef(face);
    const interactive = active && !disabled;
    useEffect(() => {
        angle.stopAnimation();
        const settle = () => { settleValue(angle, target); };
        if (!active || AppState.currentState !== "active") {
            settle();
            return;
        }
        // From the current angle: pressing again mid-turn reverses from where the card is, it does not jump.
        const animation = reduced
            ? Animated.timing(angle, { toValue: target, duration: flipCardRecipe.reducedMotionDuration, easing: Easing.bezier(...easing.standard), useNativeDriver: true })
            : Animated.spring(angle, { toValue: target, ...flipCardRecipe.spring, overshootClamping: true, useNativeDriver: true });
        animation.start();
        const app = AppState.addEventListener("change", (state) => { if (state !== "active")
            settle(); });
        return () => { animation.stop(); app.remove(); };
    }, [angle, target, reduced, active]);
    useEffect(() => {
        if (previousFace.current === face)
            return;
        previousFace.current = face;
        // Android reads the changed accessibilityValue; iOS needs the new face spoken. Not while the app is in the background.
        if (Platform.OS === "ios" && AppState.currentState === "active")
            AccessibilityInfo.announceForAccessibility(faceLabels[face]);
    }, [face, faceLabels]);
    const faceStyle = (side) => {
        const visible = side === "front"
            ? angle.interpolate({ inputRange: [0, flipCardRecipe.switchAngle - 0.01, flipCardRecipe.switchAngle, 180], outputRange: [1, 1, 0, 0] })
            : angle.interpolate({ inputRange: [0, flipCardRecipe.switchAngle - 0.01, flipCardRecipe.switchAngle, 180], outputRange: [0, 0, 1, 1] });
        if (reduced) {
            return { opacity: angle.interpolate({ inputRange: [0, 180], outputRange: side === "front" ? [1, 0] : [0, 1] }) };
        }
        const turn = angle.interpolate({ inputRange: [0, 180], outputRange: side === "front" ? ["0deg", "180deg"] : ["180deg", "360deg"] });
        // Perspective first: React Native applies the transform list in order.
        return { opacity: visible, transform: [{ perspective: flipCardRecipe.perspective }, axis === "horizontal" ? { rotateY: turn } : { rotateX: turn }] };
    };
    const radius = resolveCardRadius(tokens.radius);
    const ratio = sizing === "ratio" && aspectRatio !== undefined ? resolveAspectRatioDescriptor({ ratio: aspectRatio }).ratio : undefined;
    const renderFace = (side, content) => {
        const hidden = side !== face;
        return (_jsx(Animated.View, { pointerEvents: hidden ? "none" : "auto", accessibilityElementsHidden: hidden, importantForAccessibility: hidden ? "no-hide-descendants" : "auto", style: [
                ratio === undefined
                    // Both faces sit in one row at full width, the second pulled back over the first; a row stretches its items
                    // to the taller one, so the card takes the taller face's height without measuring either.
                    ? { width: "100%", flexShrink: 0, ...(side === "back" ? { marginLeft: "-100%" } : {}) }
                    : StyleSheet.absoluteFill,
                { direction: environment.direction },
                faceStyle(side),
            ], children: _jsxs(Surface, { tone: tone, elevation: "none", padding: flipCardRecipe.face.padding, layoutStyle: { flex: 1 }, children: [content, _jsx(Animated.View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: resolveColorReference(flipCardRecipe.pressed.overlay, palette), opacity: pressed }] })] }) }, side));
    };
    const frame = [
        // The row is the stacking device, so it is fixed LTR; each face restores the reading direction for its content.
        ratio === undefined ? { flexDirection: "row", direction: "ltr" } : { aspectRatio: ratio, width: "100%" },
        layoutStyle,
    ];
    const faces = _jsxs(_Fragment, { children: [renderFace("front", front), renderFace("back", back)] });
    if (!pressToFlip) {
        // A layer of its own: iOS orders the children of one layer by 3D depth and cuts overlapping ones at the turning axis,
        // and React Native drops a View that only lays out, so without it the turning card cut through the rest of the screen
        // (Diairy's envelope, 2026-12-24). The Pressable below always has one.
        return _jsx(View, { accessibilityLabel: label, collapsable: false, style: frame, children: faces });
    }
    return (_jsx(Pressable, { accessibilityHint: flipHint, accessibilityLabel: label, accessibilityRole: "button", accessibilityState: { disabled: !interactive }, accessibilityValue: { text: faceLabels[face] }, disabled: !interactive, onPress: () => onFaceChange(face === "front" ? "back" : "front"), onPressIn: () => { pressed.stopAnimation(); pressed.setValue(1); }, onPressOut: () => {
            if (reduced) {
                pressed.setValue(0);
                return;
            }
            Animated.timing(pressed, { toValue: 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
        }, style: frame, children: faces }));
}
//# sourceMappingURL=flip-card.js.map
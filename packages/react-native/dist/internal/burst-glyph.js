import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Animated, AppState, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Heart from "lucide-react-native/icons/heart";
import { resolveToggleFeedbackFrame, toggleFeedbackRecipe } from "@hjmds/design-contracts/toggle-feedback";
import { useHjmNativeTheme } from "../provider.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./glyph-appearance.js";
import { LucideGlyph } from "./lucide-glyph.js";
const rest = resolveToggleFeedbackFrame("burst", 1);
const overhang = (toggleFeedbackRecipe.glyphSize - toggleFeedbackRecipe.effectSize) / 2;
/**
 * The heart ToggleFeedbackButton and LikeButton share: red in every state, filled when on and outlined when off, with
 * rays and a small pulse when it is turned on.
 */
export function BurstGlyph({ selected, active = true, plays, icon }) {
    const trigger = plays ?? Number(selected);
    const glyph = useRef(null), rays = useRef(null), previous = useRef(trigger), drawn = useRef(false);
    const [value] = useState(() => new Animated.Value(1));
    const theme = useHjmNativeTheme(), reduced = theme.environment.reducedMotion, red = theme.colors.dangerFill;
    useEffect(() => {
        const entering = trigger > previous.current;
        previous.current = trigger;
        const draw = (p) => {
            drawn.current = true;
            const f = resolveToggleFeedbackFrame("burst", p);
            glyph.current?.setNativeProps?.({ style: { transform: [{ scale: f.scale }] } });
            rays.current?.setNativeProps?.({ d: f.rays, opacity: f.opacity });
        };
        const listener = value.addListener(({ value: p }) => draw(p));
        // Nothing drawn yet: the render already stands at rest, and a host write on mount shows a tree still being measured
        // (see `settleValue`).
        const settle = () => { if (!drawn.current)
            return; value.stopAnimation(); value.setValue(1); draw(1); };
        // SVG geometry cannot use the native driver. Only host props change on each frame.
        if (!entering || reduced || !active || AppState.currentState !== "active")
            settle();
        else {
            value.setValue(0);
            Animated.timing(value, { toValue: 1, duration: toggleFeedbackRecipe.duration, useNativeDriver: false }).start();
        }
        const app = AppState.addEventListener("change", state => { if (state !== "active")
            settle(); });
        return () => { value.stopAnimation(); value.removeListener(listener); app.remove(); };
    }, [trigger, active, reduced, value]);
    return _jsxs(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "relative", width: toggleFeedbackRecipe.glyphSize, height: toggleFeedbackRecipe.glyphSize }, children: [_jsx(View, { ref: glyph, children: icon === undefined || icon === null
                    ? _jsx(LucideGlyph, { icon: Heart, size: toggleFeedbackRecipe.glyphSize, color: red, strokeWidth: 1.7, fill: selected ? red : "none" })
                    : _jsx(GlyphAppearanceProvider, { color: red, size: toggleFeedbackRecipe.glyphSize, children: _jsx(IconInkProvider, { color: red, children: icon }) }) }), _jsx(Svg, { pointerEvents: "none", width: toggleFeedbackRecipe.effectSize, height: toggleFeedbackRecipe.effectSize, viewBox: "0 0 40 40", style: { position: "absolute", left: overhang, top: overhang }, fill: "none", stroke: red, strokeWidth: 1.7, children: _jsx(Path, { ref: rays, d: rest.rays, opacity: 0, strokeLinecap: "round" }) })] });
}
//# sourceMappingURL=burst-glyph.js.map
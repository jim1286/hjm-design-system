import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { memo, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import Svg, { Defs, G, Mask, Path, Rect, Text as SvgText } from "react-native-svg";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveScratchGrid, resolveScratchLabelSize, scratchedCells, scratchPath, scratchRevealRecipe, validateScratchReveal, } from "@hjmds/design-contracts/components/scratch-reveal";
import { easing, fontWeight, motion } from "@hjmds/design-contracts/foundations";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/**
 * ScratchReveal (beta): a cover rubbed off with a finger to see what is under it. Controlled: the product owns `revealed`.
 * Once enough is gone it asks once, and the rest fades away. For a press that turns a card over use FlipCard.
 */
export function ScratchReveal({ children, label, revealed, onReveal, revealAt = scratchRevealRecipe.revealAt, tone = "brand", accessibilityLabel = label, accessibilityHint, disabled = false, layoutStyle }) {
    validateScratchReveal({ label, accessibilityLabel, revealAt });
    const { environment, palette, tokens } = useHjmNativeTheme();
    // `gone`: the cover has faded and is not drawn. `round` gives a new cover its own scratches.
    const [state, setState] = useState({ revealed, gone: revealed, round: 0 });
    if (state.revealed !== revealed)
        setState({ revealed, gone: false, round: revealed ? state.round : state.round + 1 });
    const [size, setSize] = useState(null);
    const measure = ({ nativeEvent: { layout } }) => {
        const width = Math.round(layout.width), height = Math.round(layout.height);
        setSize((now) => (width <= 0 || height <= 0 ? null : now?.width === width && now.height === height ? now : { width, height }));
    };
    const colors = scratchRevealRecipe.tones[tone];
    return (_jsxs(View, { onLayout: measure, style: [{ width: "100%", overflow: "hidden", borderRadius: tokens.radius.lg }, layoutStyle], children: [_jsx(View, { pointerEvents: revealed ? "auto" : "none", accessibilityElementsHidden: !revealed, importantForAccessibility: revealed ? "auto" : "no-hide-descendants", children: children }), state.gone ? null : (
            // Another size is another cover: the scratches were counted on the old one.
            _jsx(Cover, { size: size, label: label, revealAt: revealAt, revealed: revealed, disabled: disabled, reducedMotion: environment.reducedMotion, background: resolveColorReference(colors.background, palette), content: resolveColorReference(colors.content, palette), accessibilityLabel: accessibilityLabel, accessibilityHint: accessibilityHint, onReveal: onReveal, onGone: () => setState((now) => (now.revealed ? { ...now, gone: true } : now)) }, `${state.round}-${size?.width}-${size?.height}`))] }));
}
const activateAction = [{ name: "activate" }];
function Cover({ size, label, revealAt, revealed, disabled, reducedMotion, background, content, accessibilityLabel, accessibilityHint, onReveal, onGone }) {
    const opacity = useRef(new Animated.Value(1)).current;
    const [grid] = useState(() => (size ? resolveScratchGrid(size.width, size.height) : null));
    const [scratched, setScratched] = useState(false);
    const marks = useRef(null);
    const touch = useRef({ cells: new Set(), points: [], asked: false }).current;
    const gone = useRef(onGone);
    gone.current = onGone;
    useEffect(() => {
        if (!revealed)
            return;
        if (reducedMotion) {
            gone.current();
            return;
        }
        const fade = Animated.timing(opacity, { toValue: 0, duration: motion.normal, easing: Easing.bezier(...easing.standard), useNativeDriver: true });
        fade.start(({ finished }) => { if (finished)
            gone.current(); });
        return () => fade.stop();
    }, [opacity, revealed, reducedMotion]);
    const scratch = (on, from, to) => {
        for (const cell of scratchedCells(on, from, to))
            touch.cells.add(cell);
        if (touch.asked || touch.cells.size < revealAt * on.columns * on.rows)
            return;
        touch.asked = true;
        onReveal();
    };
    const down = (at) => {
        if (!grid || revealed)
            return;
        setScratched(true);
        touch.points = [at];
        marks.current?.draw(scratchPath(touch.points));
        scratch(grid, at, at);
    };
    const move = (at) => {
        const from = touch.points.at(-1);
        if (!grid || revealed || !from || Math.hypot(at.x - from.x, at.y - from.y) < scratchRevealRecipe.minMove)
            return;
        touch.points = [...touch.points, at];
        const path = scratchPath(touch.points);
        if (touch.points.length < scratchRevealRecipe.pathPoints)
            marks.current?.draw(path);
        else {
            marks.current?.finish(path);
            touch.points = [at];
        }
        scratch(grid, from, at);
    };
    const end = () => {
        if (touch.points.length > 0)
            marks.current?.finish(scratchPath(touch.points));
        touch.points = [];
    };
    const open = () => { if (!disabled && !revealed)
        onReveal(); };
    return (_jsxs(Animated.View, { accessible: !revealed, accessibilityRole: "button", accessibilityLabel: accessibilityLabel, accessibilityHint: accessibilityHint, accessibilityState: { disabled }, accessibilityElementsHidden: revealed, importantForAccessibility: revealed ? "no-hide-descendants" : "yes", ...(Platform.OS === "ios" ? { onAccessibilityTap: open } : { accessibilityActions: activateAction, onAccessibilityAction: open }), pointerEvents: revealed ? "none" : "auto", style: [StyleSheet.absoluteFill, { opacity }], children: [scratched ? null : _jsx(View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: background }] }), grid ? (_jsx(OwnedTouch, { disabled: disabled || revealed, onDown: down, onMove: move, onEnd: end, children: _jsx(View, { collapsable: false, style: { width: "100%", height: grid.height }, children: _jsx(Picture, { grid: grid, label: label, background: background, content: content, marks: marks }) }) })) : null] }));
}
/** White keeps the cover and black takes it away: mask values, not colours anyone sees. */
const Picture = memo(function Picture({ grid, label, background, content, marks }) {
    // `url(#…)` does not take the colons of a React id.
    const mask = `hjm-scratch-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    const { tokens } = useHjmNativeTheme();
    const face = useHjmTextFace({ weight: fontWeight.semibold });
    const fontSize = resolveScratchLabelSize(label, grid, tokens.typography.title.fontSize);
    const whole = { x: 0, y: 0, width: grid.width, height: grid.height };
    return (_jsxs(Svg, { pointerEvents: "none", width: grid.width, height: grid.height, children: [_jsx(Defs, { children: _jsxs(Mask, { id: mask, maskUnits: "userSpaceOnUse", ...whole, children: [_jsx(Rect, { ...whole, fill: "white" }), _jsx(Marks, { ref: marks, width: grid.brush })] }) }), _jsxs(G, { mask: `url(#${mask})`, children: [_jsx(Rect, { ...whole, fill: background }), _jsx(SvgText, { x: grid.width / 2, y: grid.height / 2 + fontSize * 0.35, textAnchor: "middle", fontSize: fontSize, fill: content, ...(face.fontFamily ? { fontFamily: face.fontFamily } : {}), ...(face.fontWeight ? { fontWeight: face.fontWeight } : {}), children: label })] })] }));
});
/** The scratches hold their own state, so a move sends the path under the finger again and nothing else. */
function Marks({ ref, width }) {
    const [paths, setPaths] = useState({ done: [], draft: "" });
    useImperativeHandle(ref, () => ({
        draw: (draft) => setPaths(({ done }) => ({ done, draft })),
        finish: (path) => setPaths(({ done }) => ({ done: [...done, path], draft: "" })),
    }), []);
    return _jsx(_Fragment, { children: [...paths.done, paths.draft].map((path, index) => (path === "" ? null : _jsx(Mark, { path: path, width: width }, index))) });
}
const Mark = memo(function Mark({ path, width }) {
    return _jsx(Path, { d: path, stroke: "black", strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" });
});
//# sourceMappingURL=scratch-reveal.js.map
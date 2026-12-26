import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { memo, useImperativeHandle, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path, Text as SvgText } from "react-native-svg";
import Eraser from "lucide-react-native/icons/eraser";
import Undo2 from "lucide-react-native/icons/undo-2";
import { spacing } from "@hjmds/design-contracts/foundations";
import { appendDrawingStroke, decodeDrawing, drawingPadInkColors, drawingPadPaper, drawingPadRecipe, drawingPoint, drawingShapeHeight, drawingShapeOr, drawingStrokePath, readDrawingShape, resolveDrawingGuide, undoDrawingStroke, } from "@hjmds/design-contracts/components/drawing-pad";
import { IconButton } from "./actions.js";
import { ColorSwatchPicker } from "./color-picker.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
const inkColor = (ink) => (ink === "eraser" ? drawingPadPaper : drawingPadInkColors[ink]);
function Stroke({ stroke }) {
    return _jsx(Path, { d: drawingStrokePath(stroke.points), stroke: inkColor(stroke.ink), fill: "none", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: stroke.ink === "eraser" ? drawingPadRecipe.width.eraser : drawingPadRecipe.width.ink });
}
/** The finished strokes. Drawing a new one does not redraw them. */
const Strokes = memo(function Strokes({ value }) {
    const strokes = useMemo(() => decodeDrawing(value), [value]);
    return _jsx(_Fragment, { children: strokes.map((stroke, index) => _jsx(Stroke, { stroke: stroke }, index)) });
});
/** The stroke under the finger holds its own state, so a move redraws one path and not the pad, its guide or its colours. */
function Draft({ handle }) {
    const [stroke, show] = useState(null);
    useImperativeHandle(handle, () => ({ show }), []);
    return stroke ? _jsx(Stroke, { stroke: stroke }) : null;
}
const viewBox = (shape) => `0 0 ${drawingPadRecipe.grid} ${drawingShapeHeight(shape)}`;
/** Faint letters and lines in their own layer over the ink: the eraser paints paper below it and cannot reach them. */
const GuideLayer = memo(function GuideLayer({ guide, shape }) {
    const face = useHjmTextFace();
    const marks = resolveDrawingGuide(guide, shape);
    if (marks === null)
        return null;
    const { ink, letter, line, cross } = drawingPadRecipe.guide;
    const color = drawingPadInkColors[ink];
    return (_jsxs(Svg, { pointerEvents: "none", style: StyleSheet.absoluteFill, width: "100%", height: "100%", viewBox: viewBox(shape), children: [marks.crosses === "" ? null : _jsx(Path, { d: marks.crosses, fill: "none", stroke: color, strokeWidth: cross.width, strokeDasharray: [...cross.dash], strokeOpacity: cross.opacity }), _jsx(Path, { d: marks.lines, fill: "none", stroke: color, strokeWidth: line.width, strokeOpacity: line.opacity }), marks.letters.map((mark, index) => (_jsx(SvgText, { x: mark.x, y: mark.y, textAnchor: "middle", fontSize: mark.fontSize, fill: color, fillOpacity: letter.opacity, ...(face.fontFamily ? { fontFamily: face.fontFamily } : {}), ...(face.fontWeight ? { fontWeight: face.fontWeight } : {}), children: mark.text }, index)))] }));
    // The product writes the guide inline, so a new object with the same content must not redraw a hundred letters.
}, (a, b) => a.shape === b.shape && JSON.stringify(a.guide) === JSON.stringify(b.guide));
/** A screen reader hears the letters to trace. Boxes and squares stay silent: they say nothing about what to write. */
const guideReading = (guide) => (guide?.kind === "letters" && guide.text ? { accessibilityValue: { text: guide.text } } : {});
/** DrawingView (beta): a drawing shown small in a row or large on a page. Not a press target. */
export function DrawingView({ label, value, guide, layoutStyle }) {
    const theme = useHjmNativeTheme();
    const shape = readDrawingShape(value);
    return (_jsxs(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: label, ...guideReading(guide), pointerEvents: "none", style: [{ width: "100%", aspectRatio: drawingPadRecipe.shapes[shape], overflow: "hidden", borderRadius: theme.tokens.radius.sm, borderWidth: drawingPadRecipe.border, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }, layoutStyle], children: [_jsx(Svg, { width: "100%", height: "100%", viewBox: viewBox(shape), children: _jsx(Strokes, { value: value }) }), _jsx(GuideLayer, { guide: guide, shape: shape })] }));
}
/**
 * DrawingPad (beta): a pad drawn or written on with a finger, with its colours, eraser and undo below. The eraser paints the
 * paper colour and is undone like a stroke; a guide lies over the ink, so it stays. For a full-screen editor that exports a
 * photo use DrawingEditor.
 */
export function DrawingPad({ label, value, onValueChange, inks, labels, shape, guide, maxLength = drawingPadRecipe.defaultMaxLength, onFull, disabled = false, layoutStyle }) {
    if (inks.length === 0)
        throw new TypeError("DrawingPad requires at least one ink");
    const theme = useHjmNativeTheme();
    const [ink, setInk] = useState(inks[0].ink);
    const [erasing, setErasing] = useState(false);
    const paper = value === "" ? drawingShapeOr(shape) : readDrawingShape(value);
    const draft = useRef(null);
    const active = useRef(null);
    const size = useRef(0);
    const draw = (stroke) => { active.current = { shape: paper, stroke }; draft.current?.show(stroke); };
    const finish = () => {
        const done = active.current;
        active.current = null;
        draft.current?.show(null);
        // Another drawing with another shape came in under the finger: these points mean something else on it.
        if (done === null || done.shape !== paper)
            return;
        const next = appendDrawingStroke(value, done.stroke, maxLength, paper);
        if (next === null)
            onFull?.();
        else
            onValueChange(next);
    };
    const byColor = new Map(inks.map((entry) => [inkColor(entry.ink), entry]));
    return (_jsxs(View, { style: [{ alignSelf: "center", width: "100%", maxWidth: paper === "square" ? drawingPadRecipe.maxSize : drawingPadRecipe.wideMaxSize, gap: spacing.sm }, layoutStyle], children: [_jsx(OwnedTouch, { disabled: disabled, onEnd: finish, onDown: (at) => draw({ ink: erasing ? "eraser" : ink, points: [drawingPoint(at, size.current, paper)] }), onMove: (at) => {
                    const now = active.current;
                    if (now === null || now.shape !== paper)
                        return;
                    draw({ ...now.stroke, points: [...now.stroke.points, drawingPoint(at, size.current, paper)] });
                }, children: _jsx(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: label, ...guideReading(guide), collapsable: false, style: { width: "100%", overflow: "hidden", borderRadius: theme.tokens.radius.md, borderWidth: drawingPadRecipe.border, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }, onLayout: (event) => { size.current = event.nativeEvent.layout.width; }, children: _jsxs(View, { pointerEvents: "none", style: { width: "100%", aspectRatio: drawingPadRecipe.shapes[paper] }, children: [_jsxs(Svg, { pointerEvents: "none", width: "100%", height: "100%", viewBox: viewBox(paper), children: [_jsx(Strokes, { value: value }), _jsx(Draft, { handle: draft })] }), _jsx(GuideLayer, { guide: guide, shape: paper })] }) }) }), _jsxs(View, { style: { flexDirection: "row", alignItems: "center", gap: spacing.xxs }, children: [_jsx(ColorSwatchPicker, { label: labels.inks, labelVisibility: "hidden", layout: "scroll", layoutStyle: { flex: 1 }, disabled: disabled, colors: [...byColor.keys()], value: erasing ? null : inkColor(ink), getColorLabel: (color) => byColor.get(color)?.label ?? color, onValueChange: (color) => { const picked = byColor.get(color); if (picked) {
                            setInk(picked.ink);
                            setErasing(false);
                        } } }), _jsx(IconButton, { label: labels.eraser, tone: erasing ? "primary" : "ghost", selected: erasing, disabled: disabled, onPress: () => setErasing((on) => !on), children: _jsx(SlotGlyph, { icon: Eraser }) }), _jsx(IconButton, { label: labels.undo, tone: "ghost", disabled: disabled || value === "", onPress: () => onValueChange(undoDrawingStroke(value)), children: _jsx(SlotGlyph, { icon: Undo2 }) })] })] }));
}
//# sourceMappingURL=drawing-pad.js.map
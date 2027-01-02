import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useReducer, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Mask, Path, Pattern, Rect } from 'react-native-svg';
import { EditorScreen } from './screen-flows.js';
import { SegmentedControl } from './inputs.js';
import { Sheet } from './overlays.js';
import { ColorPicker, ColorSwatchPicker } from './color-picker.js';
import { Slider } from './slider.js';
import { Notice } from './feedback.js';
import { IconButton } from './actions.js';
import { Icon } from './primitives.js';
import { useHjmNativeTheme } from './provider.js';
import { useMeasureBeforePaint } from './internal/use-measure-before-paint.js';
import { DRAWING_BACKGROUND_COLORS, DRAWING_INK_COLORS, DRAWING_PAPER, DRAWING_TRANSPARENT, drawingEraseRuns, drawingInkPath, drawingReducer, emptyDrawing, drawingHasContent, drawingQuickColors, drawingStrokeColor, drawingEditorRecipe, } from '@hjmds/design-contracts/components/drawing-editor';
import { spacing } from '@hjmds/design-contracts/foundations';
import PaintBucket from 'lucide-react-native/icons/paint-bucket';
import Palette from 'lucide-react-native/icons/palette';
import Redo2 from 'lucide-react-native/icons/redo-2';
import Trash2 from 'lucide-react-native/icons/trash';
import Undo2 from 'lucide-react-native/icons/undo-2';
/** Canvas edge cap: big enough to draw comfortably, small enough to leave the tool rows on screen without scrolling. */
const MAX_CANVAS = drawingEditorRecipe.maxCanvas;
/** How long the brush-size circle stays on the canvas after the size slider is released. */
const SIZE_PREVIEW_MS = drawingEditorRecipe.sizePreviewMs;
/** Shared paint editor extracted from Diairy and Spint (2026-10-27).
 * Tools, history, crop preview and failed-save draft preservation have one owner per renderer.
 * The product supplies localized labels, upload and navigation. Icons are per-file Lucide imports (the required
 * lucide-react-native peer, 2026-11-05); Metro does not tree-shake the package barrel. */
export function DrawingEditor({ labels, onSave, resolveErrorMessage, onCancel, onDirtyChange, cropPreview = 'none', ground = 'paper', safeAreaBottom = 0, testID = 'drawing-editor' }) {
    const { colors } = useHjmNativeTheme();
    const [history, dispatch] = useReducer(drawingReducer, emptyDrawing);
    const [draft, setDraft] = useState(null);
    const strokes = draft ? [...history.present, draft] : history.present;
    const [brushWidth, setBrushWidth] = useState(drawingEditorRecipe.brush.initial);
    const [colorOpen, setColorOpen] = useState(false);
    const [color, setColor] = useState(DRAWING_INK_COLORS[0]);
    const transparent = ground === 'transparent';
    const [chosenBackground, setBackground] = useState(DRAWING_PAPER);
    const background = transparent ? DRAWING_TRANSPARENT : chosenBackground;
    const [backgroundOpen, setBackgroundOpen] = useState(false);
    const [sizePreview, setSizePreview] = useState(false);
    const sizeTimer = useRef(null);
    // A hidden Activity ends the timer as well, and would come back with the preview still up.
    useEffect(() => () => { if (sizeTimer.current) {
        clearTimeout(sizeTimer.current);
        setSizePreview(false);
    } }, []);
    const [recent, setRecent] = useState([]);
    const [tool, setTool] = useState('pen');
    const saving = useRef(false);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState(null);
    const [canvas, setCanvas] = useState(0);
    // Read before the first paint: from onLayout alone the paper came in after its tools (2026-12-23).
    const deskRef = useRef(null);
    const fitCanvas = ({ width, height }) => { if (width > 0)
        setCanvas(Math.floor(Math.min(width, height, MAX_CANVAS))); };
    useMeasureBeforePaint(deskRef, canvas === 0, fitCanvas);
    const active = useRef(null);
    const activeTouch = useRef(null);
    const svg = useRef(null);
    const hasInk = drawingHasContent(strokes, background);
    // The router's guard is the product's, and only the editor knows whether there is a drawing to lose (2026-12-25 Diairy:
    // Android back dropped one without a word).
    const dirtyListener = useRef(onDirtyChange);
    dirtyListener.current = onDirtyChange;
    const reportedDirty = useRef(false);
    useEffect(() => {
        if (reportedDirty.current === hasInk)
            return;
        reportedDirty.current = hasInk;
        dirtyListener.current?.(hasInk);
    }, [hasInk]);
    // Pen and eraser share the slider value: the size shown is the size drawn (2026-10-25; a hidden 2× eraser confused people).
    const strokeWidth = brushWidth;
    const quickColors = drawingQuickColors(recent);
    const scale = canvas / 256;
    const point = (x, y) => [
        Math.max(0, Math.min(256, x / scale)),
        Math.max(0, Math.min(256, y / scale)),
    ];
    const finishStroke = () => {
        if (active.current)
            dispatch({ type: 'add', stroke: active.current });
        active.current = null;
        activeTouch.current = null;
        setDraft(null);
    };
    // A second finger must neither add its points to this stroke nor keep it alive after the owner lifts
    // (the same ownership rule as the handwriting pad, QA BUG-W71).
    const ownerTouch = (event) => event.nativeEvent.changedTouches?.find(touch => touch.identifier === activeTouch.current)
        ?? (event.nativeEvent.identifier === activeTouch.current ? event.nativeEvent : null);
    const pickColor = (next) => { setColor(next); setTool('pen'); };
    const closeColors = (open) => {
        setColorOpen(open);
        if (!open)
            setRecent(previous => previous.includes(color) || quickColors.includes(color) ? previous : [color, ...previous].slice(0, 4));
    };
    const inkPath = (stroke, key, colorOverride) => _jsx(Path, { d: drawingInkPath(stroke), stroke: colorOverride ?? drawingStrokeColor(stroke, background), strokeWidth: stroke.width, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" }, key);
    // A transparent ground cannot paint the eraser in a background colour: each eraser run masks everything drawn before it.
    const paths = transparent
        ? drawingEraseRuns(strokes).reduce((layer, run, runIndex) => run.erase
            ? [_jsxs(G, { mask: `url(#hjm-erase-${runIndex})`, children: [_jsx(Defs, { children: _jsxs(Mask, { id: `hjm-erase-${runIndex}`, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 256, height: 256, children: [_jsx(Rect, { width: "256", height: "256", fill: "#ffffff" }), run.strokes.map((stroke, i) => inkPath(stroke, i, '#000000'))] }) }), layer] }, `e${runIndex}`)]
            : [...layer, ...run.strokes.map((stroke, i) => inkPath(stroke, `${runIndex}-${i}`))], [])
        : strokes.map((stroke, index) => inkPath(stroke, index));
    // The same rule as AlertDialog's and Form's `resolveErrorMessage`: the product's copy, never the raw error.
    const failureMessage = (error) => {
        try {
            return resolveErrorMessage?.(error)?.trim() || labels.failed;
        }
        catch {
            return labels.failed;
        }
    };
    const store = async () => {
        if (saving.current || busy || draft || !hasInk)
            return;
        saving.current = true;
        setBusy(true);
        setFailure(null);
        // Only the product's own failure is the product's to explain; a drawing that could not be exported never reached it.
        let explain = (_error) => labels.failed;
        try {
            const photo = await new Promise((resolve, reject) => {
                if (!svg.current)
                    return reject(new Error('drawing_not_ready'));
                svg.current.toDataURL(resolve);
            });
            explain = failureMessage;
            await onSave({ base64: photo, mimeType: 'image/png' });
        }
        catch (error) {
            setFailure(explain(error));
        }
        finally {
            saving.current = false;
            setBusy(false);
        }
    };
    const glyphs = { undo: Undo2, redo: Redo2, clear: Trash2, palette: Palette, background: PaintBucket };
    const glyph = (name) => _jsx(Icon, { descriptor: { name, decorative: true }, renderGlyph: ({ name: mark, size, color, strokeWidth }) => {
            const Glyph = glyphs[mark];
            return _jsx(Glyph, { size: size, color: color, strokeWidth: strokeWidth });
        } });
    const showSize = (width) => {
        setBrushWidth(width);
        setSizePreview(true);
        if (sizeTimer.current)
            clearTimeout(sizeTimer.current);
    };
    const hideSize = () => {
        if (sizeTimer.current)
            clearTimeout(sizeTimer.current);
        sizeTimer.current = setTimeout(() => setSizePreview(false), SIZE_PREVIEW_MS);
    };
    const lastPoint = draft?.points.at(-1);
    return _jsxs(EditorScreen, { testID: testID, title: labels.title, safeAreaBottom: safeAreaBottom, scroll: "content", initialFocus: "none", dirty: hasInk, submit: { label: labels.save, disabled: !hasInk || !!draft, pending: busy, onAction: () => void store() }, cancel: { label: labels.close, disabled: busy, onAction: onCancel }, discard: { mode: 'confirm', tone: 'danger', title: labels.discardTitle, description: labels.discardBody, confirmLabel: labels.discardConfirm,
            cancelLabel: labels.cancel, fallbackErrorMessage: labels.failed }, notice: failure ? _jsx(Notice, { tone: "danger", title: failure }) : undefined, children: [_jsxs(View, { style: { flex: 1, gap: drawingEditorRecipe.gap }, children: [_jsxs(View, { style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, children: [_jsxs(View, { style: { flexDirection: 'row' }, children: [_jsx(IconButton, { label: labels.undo, tone: "ghost", edge: "start", disabled: busy || !!draft || !history.past.length, onPress: () => dispatch({ type: 'undo' }), children: glyph('undo') }), _jsx(IconButton, { label: labels.redo, tone: "ghost", disabled: busy || !!draft || !history.future.length, onPress: () => dispatch({ type: 'redo' }), children: glyph('redo') })] }), _jsxs(View, { style: { flexDirection: 'row' }, children: [transparent ? null : _jsx(IconButton, { label: labels.background, tone: "ghost", disabled: busy || !!draft, onPress: () => setBackgroundOpen(true), children: glyph('background') }), _jsx(IconButton, { label: labels.clear, tone: "ghost", edge: "end", disabled: busy || !!draft || !strokes.length, onPress: () => dispatch({ type: 'clear' }), children: glyph('clear') })] })] }), _jsx(View, { ref: deskRef, style: { flex: 1, minHeight: drawingEditorRecipe.minCanvas, alignItems: 'center', justifyContent: 'center' }, onLayout: event => fitCanvas(event.nativeEvent.layout), children: canvas ? _jsxs(View, { testID: `${testID}-canvas`, accessibilityLabel: labels.title, style: { width: canvas, height: canvas, borderRadius: drawingEditorRecipe.radius, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }, onStartShouldSetResponder: () => !busy, onMoveShouldSetResponder: () => !busy, onResponderGrant: event => {
                                if (busy || active.current)
                                    return;
                                activeTouch.current = event.nativeEvent.identifier;
                                const points = [point(event.nativeEvent.locationX, event.nativeEvent.locationY)];
                                active.current = tool === 'eraser' ? { erase: true, width: strokeWidth, points } : { color, width: strokeWidth, points };
                                setDraft(active.current);
                            }, onResponderMove: event => {
                                const touch = ownerTouch(event);
                                if (!active.current || !touch)
                                    return;
                                active.current = { ...active.current, points: [...active.current.points, point(touch.locationX, touch.locationY)] };
                                setDraft(active.current);
                            }, onResponderEnd: event => { if (ownerTouch(event))
                                finishStroke(); }, onResponderRelease: finishStroke, 
                            // A stroke keeps its touch: no parent gesture may claim it mid-line.
                            onResponderTerminationRequest: () => false, onResponderTerminate: finishStroke, children: [transparent ? _jsxs(Svg, { pointerEvents: "none", width: canvas, height: canvas, viewBox: "0 0 256 256", style: { position: 'absolute', top: 0, left: 0 }, children: [_jsx(Defs, { children: _jsxs(Pattern, { id: "hjm-drawing-checker", width: drawingEditorRecipe.checker * 2, height: drawingEditorRecipe.checker * 2, patternUnits: "userSpaceOnUse", children: [_jsx(Rect, { width: drawingEditorRecipe.checker * 2, height: drawingEditorRecipe.checker * 2, fill: colors.surface }), _jsx(Rect, { width: drawingEditorRecipe.checker, height: drawingEditorRecipe.checker, fill: colors.border, fillOpacity: 0.35 }), _jsx(Rect, { x: drawingEditorRecipe.checker, y: drawingEditorRecipe.checker, width: drawingEditorRecipe.checker, height: drawingEditorRecipe.checker, fill: colors.border, fillOpacity: 0.35 })] }) }), _jsx(Rect, { width: "256", height: "256", fill: "url(#hjm-drawing-checker)" })] }) : null, _jsxs(Svg, { ref: svg, pointerEvents: "none", width: canvas, height: canvas, viewBox: "0 0 256 256", children: [transparent ? null : _jsx(Rect, { width: "256", height: "256", fill: background }), paths] }), _jsxs(Svg, { pointerEvents: "none", width: canvas, height: canvas, viewBox: "0 0 256 256", style: { position: 'absolute', top: 0, left: 0 }, children: [cropPreview === 'circle' ? _jsxs(_Fragment, { children: [_jsx(Path, { d: "M0 0H256V256H0Z M128 0A128 128 0 1 0 128 256A128 128 0 1 0 128 0Z", fillRule: "evenodd", fill: colors.textBody, fillOpacity: 0.06 }), _jsx(Circle, { cx: 128, cy: 128, r: 127, stroke: colors.textMuted, strokeOpacity: 0.5, strokeWidth: 1, strokeDasharray: "4 4", fill: "none" })] }) : null, sizePreview && !draft ? _jsx(Circle, { cx: 128, cy: 128, r: strokeWidth / 2, fill: tool === 'eraser' ? (transparent ? 'none' : background) : color, stroke: colors.textBody, strokeOpacity: 0.4, strokeWidth: 1 / (scale || 1) }) : null, lastPoint ? _jsx(Circle, { cx: lastPoint[0], cy: lastPoint[1], r: strokeWidth / 2 + 1, fill: "none", stroke: colors.textBody, strokeOpacity: 0.5, strokeWidth: 1 / (scale || 1) }) : null] })] }) : null }), _jsx(SegmentedControl, { label: labels.pen, value: tool, onValueChange: value => setTool(value), disabled: busy, items: [
                            { value: 'pen', label: labels.pen }, { value: 'eraser', label: labels.eraser },
                        ] }), _jsx(Slider, { label: labels.width, min: drawingEditorRecipe.brush.min, max: drawingEditorRecipe.brush.max, step: drawingEditorRecipe.brush.step, value: brushWidth, onValueChange: showSize, onValueChangeEnd: hideSize, disabled: busy, decrementLabel: `${labels.width} −`, incrementLabel: `${labels.width} +` }), _jsxs(View, { style: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, children: [_jsx(ColorSwatchPicker, { label: labels.penColor, labelVisibility: "hidden", layout: "scroll", layoutStyle: { flex: 1 }, colors: quickColors, value: tool === 'pen' && quickColors.includes(color) ? color : null, onValueChange: pickColor, disabled: busy }), _jsx(IconButton, { label: labels.moreColors, tone: "secondary", disabled: busy, onPress: () => setColorOpen(true), children: glyph('palette') })] })] }), _jsx(Sheet, { open: colorOpen, onOpenChange: closeColors, title: labels.moreColors, closeLabel: labels.close, scrollable: true, children: _jsx(ColorPicker, { label: labels.penColor, value: color, onValueChange: pickColor, disabled: busy, labels: { hex: labels.hex, hue: labels.hue, saturation: labels.saturation, brightness: labels.brightness,
                        opacity: labels.opacity, invalid: labels.invalidColor } }) }), _jsx(Sheet, { open: backgroundOpen, onOpenChange: setBackgroundOpen, title: labels.background, closeLabel: labels.close, scrollable: true, children: _jsx(ColorPicker, { label: labels.background, value: background, onValueChange: setBackground, disabled: busy, presets: DRAWING_BACKGROUND_COLORS, labels: { hex: labels.hex, hue: labels.hue, saturation: labels.saturation, brightness: labels.brightness,
                        opacity: labels.opacity, invalid: labels.invalidColor, presets: labels.backgroundPresets } }) })] });
}
//# sourceMappingURL=drawing-editor.js.map
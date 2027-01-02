import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { PanResponder, ScrollView, View } from 'react-native';
import Svg, { Defs, LinearGradient, Pattern, Rect, Stop } from 'react-native-svg';
import { colorPickerRecipe, normalizePickerColor, pickerHexFromHsv, pickerHsv, pickerHueColor, pickerHueStops, pickerOpacity, resolveColorPickerAreaHeight, resolveColorSwatchPitch, withPickerOpacity, } from '@hjmds/design-contracts/components/color-picker';
import { withAlpha } from '@hjmds/design-contracts/colors';
import { radius, spacing } from '@hjmds/design-contracts/foundations';
import { TextField } from './inputs.js';
import { Slider } from './slider.js';
import { ColorEdge, ColorThumb } from './internal/color-thumb.js';
import { FieldLabel, FieldMessage } from './internal/field-frame.js';
import { Text } from './primitives.js';
import { PressableSurface } from './internal/pressable-surface.js';
import { useContainerWidth } from './internal/use-measure-before-paint.js';
import { useHjmNativeTheme } from './provider.js';
import { SheetScrollOwnershipContext } from './internal/sheet-body-scroll.js';
const ColorBar = Slider;
/** One short code beside a 44 swatch; its caption stays over the frame (field-private.ts). */
const labelAbove = { hjmLabelAbove: true };
const svgId = (id) => id.replace(/[^a-zA-Z0-9]/g, '');
/** Light/grey checkerboard under transparent colours, as every editor draws it. */
function Checker({ id }) {
    return _jsxs(_Fragment, { children: [_jsx(Defs, { children: _jsxs(Pattern, { id: `hjmChecker${id}`, width: 12, height: 12, patternUnits: "userSpaceOnUse", children: [_jsx(Rect, { width: 12, height: 12, fill: "#ffffff" }), _jsx(Rect, { width: 6, height: 6, fill: "#d6d6d6" }), _jsx(Rect, { x: 6, y: 6, width: 6, height: 6, fill: "#d6d6d6" })] }) }), _jsx(Rect, { width: "100%", height: "100%", fill: `url(#hjmChecker${id})` })] });
}
/**
 * Controlled sRGB HEX value edited as HSV: a saturation/brightness area, a hue bar, an optional opacity bar, HEX text
 * and preset swatches (2026-10-25 redesign; the first Native candidate used RGB channel sliders). Requires
 * `react-native-svg` for the gradients, like Chart.
 */
export function ColorPicker({ label, labels, value, onValueChange, onDraftValidityChange, alpha = false, disabled = false, presets = [], getPresetLabel, layoutStyle }) {
    const color = normalizePickerColor(value, alpha);
    const palette = [...new Set(presets.map(preset => normalizePickerColor(preset, alpha)))];
    if (![label, labels.hex, labels.hue, labels.saturation, labels.brightness, labels.opacity, labels.invalid].every(text => text.trim()))
        throw new TypeError('ColorPicker labels must not be empty');
    if (palette.length && !labels.presets?.trim())
        throw new TypeError('ColorPicker presets need labels.presets');
    const { colors } = useHjmNativeTheme();
    const id = svgId(useId());
    const opaque = color.slice(0, 7);
    const suffix = alpha ? color.slice(7) : '';
    const [hsv, setHsv] = useState(() => pickerHsv(color));
    const hsvRef = useRef(hsv);
    hsvRef.current = hsv;
    // An external value replaces the HSV only when it names a different colour, so hue survives black and greys.
    useEffect(() => { setHsv(previous => pickerHexFromHsv(previous) === opaque ? previous : pickerHsv(opaque, previous)); }, [opaque]);
    const [draft, setDraft] = useState(color);
    const [invalid, setInvalid] = useState(false);
    const changed = useRef(false);
    // The colour the typed text last reported. When it comes back as `value` the text stays as typed until blur.
    const typed = useRef(null);
    useEffect(() => {
        if (typed.current === color)
            return;
        typed.current = null;
        setDraft(color);
        setInvalid(false);
        changed.current = false;
    }, [color]);
    // A typed 3/6-digit HEX names only the hue, so it keeps the current opacity.
    const parse = (text) => {
        try {
            const digits = text.trim().replace(/^#/, '').length;
            return alpha && (digits === 3 || digits === 6) ? normalizePickerColor(text, false) + suffix : normalizePickerColor(text, alpha);
        }
        catch {
            return undefined;
        }
    };
    const draftValid = parse(draft) !== undefined;
    const draftValidityListener = useRef(onDraftValidityChange);
    draftValidityListener.current = onDraftValidityChange;
    const reportedDraftValidity = useRef(true);
    useEffect(() => {
        if (reportedDraftValidity.current === draftValid)
            return;
        reportedDraftValidity.current = draftValid;
        draftValidityListener.current?.(draftValid);
    }, [draftValid]);
    const emitRef = useRef(() => undefined);
    const emit = (next) => {
        if (disabled)
            return;
        changed.current = false;
        typed.current = null;
        setDraft(next);
        setInvalid(false);
        if (next !== color)
            onValueChange(next);
    };
    emitRef.current = emit;
    const emitHsv = (next) => { if (disabled)
        return; hsvRef.current = next; setHsv(next); emitRef.current(pickerHexFromHsv(next) + suffix); };
    const emitHsvRef = useRef(emitHsv);
    emitHsvRef.current = emitHsv;
    const commit = () => {
        if (disabled || !changed.current)
            return;
        const next = parse(draft);
        if (next === undefined)
            setInvalid(true);
        else
            emit(next);
    };
    // Pressing a Sheet's save button does not blur the field (keyboardShouldPersistTaps), so a code committed only on
    // blur was dropped and the earlier colour saved (2026-12-22 Utilverse QA round 38). A complete code reports at once.
    const type = (text) => {
        if (disabled)
            return;
        changed.current = true;
        setDraft(text);
        setInvalid(false);
        const next = parse(text);
        if (next === undefined || next === color)
            return;
        typed.current = next;
        onValueChange(next);
    };
    // A Sheet decides at touch start whether its body may be pulled; refusing termination later cannot stop that pull,
    // so a downward drag here closed the sheet (2026-12-22 Utilverse QA round 38).
    const sheet = useContext(SheetScrollOwnershipContext);
    const area = useRef({ width: 0, height: 0 });
    const disabledRef = useRef(disabled);
    disabledRef.current = disabled;
    // Every direction is meaningful in a 2D area, so it claims the touch at once and never yields to a parent scroll:
    // a Sheet or screen that scrolled under the finger made the colour jump (2026-10-25 Diairy drawing report).
    const responder = useMemo(() => {
        const update = (x, y) => {
            const { width, height } = area.current;
            if (!width || !height || disabledRef.current)
                return;
            emitHsvRef.current({ ...hsvRef.current, saturation: Math.min(1, Math.max(0, x / width)) * 100, brightness: (1 - Math.min(1, Math.max(0, y / height))) * 100 });
        };
        return PanResponder.create({
            onStartShouldSetPanResponder: () => !disabledRef.current,
            onMoveShouldSetPanResponder: () => !disabledRef.current,
            onPanResponderGrant: event => update(event.nativeEvent.locationX, event.nativeEvent.locationY),
            onPanResponderMove: event => update(event.nativeEvent.locationX, event.nativeEvent.locationY),
            onPanResponderTerminationRequest: () => false,
            onShouldBlockNativeResponder: () => true,
        });
    }, []);
    const { step, largeStep } = colorPickerRecipe;
    const nudge = (channel, delta) => {
        const current = hsvRef.current[channel];
        emitHsv({ ...hsvRef.current, [channel]: Math.min(100, Math.max(0, Math.round(current) + delta)) });
    };
    const thumb = colorPickerRecipe.area.thumbDiameter;
    const bar = colorPickerRecipe.bar;
    const opacity = pickerOpacity(color);
    const edgeColor = withAlpha(colors[colorPickerRecipe.edge.color], colorPickerRecipe.edge.opacity);
    const areaRef = useRef(null);
    const { width: areaWidth, onWidthLayout } = useContainerWidth(areaRef, undefined);
    const { columns } = colorPickerRecipe;
    // Wrapping decides the columns, as on Web. Chosen here from a measured width, they changed the width they were chosen
    // from, and a device pixel of rounding switched them without end in a horizontal scroll (2026-12-24).
    const column = { width: columns.minWidth, maxWidth: '100%', minWidth: 0, flexGrow: 1, flexShrink: 1 };
    return _jsxs(View, { style: [{ gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, opacity: disabled ? 0.5 : 1 }, layoutStyle], children: [_jsxs(View, { children: [_jsx(FieldLabel, { children: label }), _jsx(View, { style: { width: '100%', aspectRatio: 10000 } })] }), _jsxs(View, { style: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: columns.gap }, children: [_jsxs(View, { ref: areaRef, ...responder.panHandlers, onTouchStartCapture: () => sheet?.keepScroll(), accessible: true, accessibilityRole: "adjustable", accessibilityLabel: `${labels.brightness}, ${labels.saturation}`, accessibilityValue: { text: `${labels.brightness} ${Math.round(hsv.brightness)}%, ${labels.saturation} ${Math.round(hsv.saturation)}%` }, accessibilityState: { disabled }, accessibilityActions: disabled ? [] : [
                            { name: 'increment', label: `${labels.brightness} +` }, { name: 'decrement', label: `${labels.brightness} −` },
                            { name: 'saturationIncrement', label: `${labels.saturation} +` }, { name: 'saturationDecrement', label: `${labels.saturation} −` },
                        ], onAccessibilityAction: event => {
                            const action = event.nativeEvent.actionName;
                            if (action === 'increment')
                                nudge('brightness', largeStep);
                            if (action === 'decrement')
                                nudge('brightness', -largeStep);
                            if (action === 'saturationIncrement')
                                nudge('saturation', largeStep);
                            if (action === 'saturationDecrement')
                                nudge('saturation', -largeStep);
                        }, onLayout: (event) => { const { width, height } = event.nativeEvent.layout; area.current = { width, height }; onWidthLayout(width); }, style: { ...column, height: resolveColorPickerAreaHeight(areaWidth ?? columns.minWidth), borderRadius: radius[colorPickerRecipe.area.radius], direction: 'ltr' }, children: [_jsxs(View, { pointerEvents: "none", style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius[colorPickerRecipe.area.radius], overflow: 'hidden' }, children: [_jsxs(Svg, { width: "100%", height: "100%", children: [_jsxs(Defs, { children: [_jsxs(LinearGradient, { id: `hjmWhite${id}`, x1: "0", y1: "0", x2: "1", y2: "0", children: [_jsx(Stop, { offset: "0", stopColor: "#ffffff", stopOpacity: 1 }), _jsx(Stop, { offset: "1", stopColor: "#ffffff", stopOpacity: 0 })] }), _jsxs(LinearGradient, { id: `hjmBlack${id}`, x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx(Stop, { offset: "0", stopColor: "#000000", stopOpacity: 0 }), _jsx(Stop, { offset: "1", stopColor: "#000000", stopOpacity: 1 })] })] }), _jsx(Rect, { width: "100%", height: "100%", fill: pickerHueColor(hsv.hue) }), _jsx(Rect, { width: "100%", height: "100%", fill: `url(#hjmWhite${id})` }), _jsx(Rect, { width: "100%", height: "100%", fill: `url(#hjmBlack${id})` })] }), _jsx(ColorEdge, { color: edgeColor, radius: radius[colorPickerRecipe.area.radius] })] }), _jsx(ColorThumb, { diameter: thumb, border: colorPickerRecipe.area.thumbBorder, style: { left: `${hsv.saturation}%`, top: `${100 - hsv.brightness}%`, marginLeft: -thumb / 2, marginTop: -thumb / 2 }, children: _jsx(View, { style: { flex: 1, backgroundColor: opaque } }) })] }), _jsxs(View, { style: { ...column, gap: spacing.md }, children: [_jsx(ColorBar, { label: labels.hue, min: 0, max: 360, step: step, value: Math.round(hsv.hue), disabled: disabled, decrementLabel: `${labels.hue} −`, incrementLabel: `${labels.hue} +`, getValueText: next => `${next}°`, onValueChange: next => emitHsv({ ...hsvRef.current, hue: next }), hjmColorTrack: { direction: 'ltr', height: bar.height, thumbDiameter: bar.thumbDiameter, thumbBorder: bar.thumbBorder, edgeColor,
                                    fill: _jsxs(Svg, { width: "100%", height: "100%", children: [_jsx(Defs, { children: _jsx(LinearGradient, { id: `hjmHue${id}`, x1: "0", y1: "0", x2: "1", y2: "0", children: pickerHueStops.map(stop => _jsx(Stop, { offset: String(stop.offset), stopColor: stop.color }, stop.offset)) }) }), _jsx(Rect, { width: "100%", height: "100%", fill: `url(#hjmHue${id})` })] }),
                                    thumbFill: _jsx(View, { style: { flex: 1, backgroundColor: pickerHueColor(hsv.hue) } }) } }), alpha ? _jsx(ColorBar, { label: labels.opacity, min: 0, max: 100, step: step, value: opacity, disabled: disabled, decrementLabel: `${labels.opacity} −`, incrementLabel: `${labels.opacity} +`, getValueText: next => `${next}%`, onValueChange: next => emit(withPickerOpacity(color, next)), hjmColorTrack: { direction: 'ltr', height: bar.height, thumbDiameter: bar.thumbDiameter, thumbBorder: bar.thumbBorder, edgeColor,
                                    fill: _jsxs(Svg, { width: "100%", height: "100%", children: [_jsx(Checker, { id: `a${id}` }), _jsx(Defs, { children: _jsxs(LinearGradient, { id: `hjmAlpha${id}`, x1: "0", y1: "0", x2: "1", y2: "0", children: [_jsx(Stop, { offset: "0", stopColor: opaque, stopOpacity: 0 }), _jsx(Stop, { offset: "1", stopColor: opaque, stopOpacity: 1 })] }) }), _jsx(Rect, { width: "100%", height: "100%", fill: `url(#hjmAlpha${id})` })] }),
                                    thumbFill: _jsxs(Svg, { width: "100%", height: "100%", children: [_jsx(Checker, { id: `t${id}` }), _jsx(Rect, { width: "100%", height: "100%", fill: opaque, fillOpacity: opacity / 100 })] }) } }) : null, _jsxs(View, { style: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }, children: [_jsxs(View, { accessible: false, importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true, style: { width: colorPickerRecipe.preview.size, height: colorPickerRecipe.preview.size, borderRadius: colorPickerRecipe.preview.size / 2, overflow: 'hidden' }, children: [_jsxs(Svg, { width: "100%", height: "100%", children: [_jsx(Checker, { id: `p${id}` }), _jsx(Rect, { width: "100%", height: "100%", fill: opaque, fillOpacity: alpha ? opacity / 100 : 1 })] }), _jsx(ColorEdge, { color: edgeColor, radius: colorPickerRecipe.preview.size / 2 })] }), _jsx(View, { style: { flex: 1, minWidth: 0 }, children: _jsx(TextField, { ...labelAbove, label: labels.hex, value: draft, disabled: disabled, autoCapitalize: "none", autoCorrect: false, onValueChange: type, onBlur: commit, onSubmitEditing: commit, ...(invalid ? { invalid: true, accessibilityHint: labels.invalid } : {}) }) }), alpha ? _jsx(View, { style: { minHeight: colorPickerRecipe.minTargetSize, justifyContent: 'center' }, children: _jsx(Text, { variant: "caption", tone: "muted", children: `${opacity}%` }) }) : null] }), _jsx(FieldMessage, { ...(invalid ? { error: labels.invalid } : {}) }), palette.length ? _jsx(ColorSwatchPicker, { label: labels.presets, colors: palette, value: color, alpha: alpha, disabled: disabled, onValueChange: emit, ...(getPresetLabel ? { getColorLabel: getPresetLabel } : {}) }) : null] })] })] });
}
/**
 * A single choice among round colour swatches with radio semantics. Shared by ColorPicker presets and quick colour
 * rows such as a drawing toolbar, so products do not rebuild swatch buttons and selection rings.
 */
export function ColorSwatchPicker({ label, colors: swatchColors, value, onValueChange, alpha = false, disabled = false, getColorLabel, layout = 'wrap', labelVisibility = 'visible', layoutStyle }) {
    if (!label.trim())
        throw new TypeError('ColorSwatchPicker label must not be empty');
    const { colors, environment } = useHjmNativeTheme();
    const swatches = [...new Set(swatchColors.map(color => normalizePickerColor(color, alpha)))];
    const selected = value === null ? null : normalizePickerColor(value, alpha);
    const { swatch, edge } = colorPickerRecipe, edgeColor = withAlpha(colors[edge.color], edge.opacity);
    // Read before the first paint: the swatches are spread over it and otherwise moved apart after it (2026-12-23).
    const rowRef = useRef(null);
    const { width: rowWidth, onWidthLayout } = useContainerWidth(rowRef, undefined);
    const pitch = layout === 'scroll' ? resolveColorSwatchPitch(rowWidth ?? 0, swatches.length) : swatch.target;
    const items = swatches.map(color => {
        const checked = color === selected;
        return _jsx(PressableSurface, { press: "icon", accessibilityRole: "radio", accessibilityLabel: getColorLabel?.(color) ?? color, accessibilityState: { checked, disabled }, disabled: disabled, onPress: () => { if (!checked)
                onValueChange(color); }, style: { width: pitch, height: swatch.target, alignItems: 'center', justifyContent: 'center' }, children: _jsx(View, { style: { width: swatch.diameter + (swatch.ringGap + swatch.ringWidth) * 2, height: swatch.diameter + (swatch.ringGap + swatch.ringWidth) * 2,
                    borderRadius: swatch.target, borderWidth: swatch.ringWidth, borderColor: checked ? colors.textBody : 'transparent', alignItems: 'center', justifyContent: 'center' }, children: _jsx(View, { style: { width: swatch.diameter, height: swatch.diameter, borderRadius: swatch.diameter / 2, backgroundColor: color, borderWidth: colorPickerRecipe.edge.width, borderColor: edgeColor } }) }) }, color);
    });
    return _jsxs(View, { accessibilityRole: "radiogroup", accessibilityLabel: label, style: [{ direction: environment.direction, gap: spacing.xs, opacity: disabled ? 0.5 : 1 }, layoutStyle], children: [labelVisibility === 'visible' ? _jsx(Text, { variant: "body", tone: "body", style: { fontWeight: '500' }, accessibilityElementsHidden: true, importantForAccessibility: "no", children: label }) : null, layout === 'scroll'
                ? _jsx(ScrollView, { ref: rowRef, horizontal: true, showsHorizontalScrollIndicator: false, keyboardShouldPersistTaps: "handled", snapToInterval: pitch, decelerationRate: "fast", onLayout: event => onWidthLayout(event.nativeEvent.layout.width), children: items })
                : _jsx(View, { style: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxs }, children: items })] });
}
//# sourceMappingURL=color-picker.js.map
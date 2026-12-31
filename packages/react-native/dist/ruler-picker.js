import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveRulerIndex, resolveRulerScale, resolveRulerTick, resolveRulerWindow, rulerPickerRecipe } from "@hjmds/design-contracts/components/ruler-picker";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useControllableState } from "./internal/state.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/** Memoized: every step redraws the picker, and none of its ticks. */
const RulerTick = memo(function RulerTick({ x, kind, text, tickColor, labelColor }) {
    const { label, needle, tick } = rulerPickerRecipe;
    return (_jsxs(View, { style: { position: "absolute", top: 0, left: x - label.width / 2, width: label.width, alignItems: "center" }, children: [_jsx(View, { style: { width: tick.width, height: tick[kind], backgroundColor: tickColor } }), text === undefined ? null : (_jsx(View, { style: { position: "absolute", top: needle.height, left: 0, right: 0 }, children: _jsx(Text, { variant: "caption", numeric: "tabular", align: "center", numberOfLines: 1, color: labelColor, children: text }) }))] }));
});
/**
 * RulerPicker (beta): slide the ruler, read the value at the needle. Only the ticks near the screen are drawn. Numbers
 * grow to the right in either reading direction, as on a ruler.
 */
export function RulerPicker({ label, min, max, step = 1, value, defaultValue, onValueChange, onValueCommitted, getValueText, getTickText, decrementLabel, incrementLabel, majorEvery = rulerPickerRecipe.majorEvery, disabled = false, layoutStyle, testID }) {
    if (!label.trim())
        throw new TypeError("RulerPicker label must not be empty");
    if (!Number.isInteger(majorEvery) || majorEvery < 1)
        throw new RangeError("RulerPicker majorEvery must be a positive integer");
    const { palette, environment, tokens } = useHjmNativeTheme();
    const scale = useMemo(() => resolveRulerScale({ min, max, step }), [min, max, step]);
    const [current, setCurrent] = useControllableState({
        ...(value === undefined ? {} : { value }),
        defaultValue: defaultValue ?? min,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const index = scale.indexOf(current);
    const [width, setWidth] = useState(0);
    // Bumped when a turn ends, so a controlled value the product did not accept puts the ruler back.
    const [rest, setRest] = useState(0);
    const ruler = useRef(null);
    // The finger owns the ruler from the start of a drag until it rests; only then do scroll events mean a choice.
    const turning = useRef(false);
    const shown = useRef(index);
    const committed = useRef(index);
    const { tickGap, tick, needle } = rulerPickerRecipe;
    const offset = useRef(index * tickGap);
    // Where the drawn ticks are; kept to whole window steps, so scrolling inside one draws nothing new.
    const [near, setNear] = useState(index);
    const timer = useRef(null);
    const color = (reference) => resolveColorReference(reference, palette);
    const cancel = () => { if (timer.current !== null)
        clearTimeout(timer.current); timer.current = null; };
    useEffect(() => cancel, []);
    useEffect(() => {
        if (turning.current)
            return;
        committed.current = index;
        shown.current = index;
        // Also when the ruler came to rest between two ticks: the needle must stand on the value it shows.
        if (Math.abs(offset.current - index * tickGap) > 0.5)
            ruler.current?.scrollTo({ x: index * tickGap, animated: !environment.reducedMotion });
    }, [index, rest, environment.reducedMotion, tickGap]);
    const show = (next) => {
        if (next === shown.current)
            return;
        shown.current = next;
        setCurrent(scale.valueAt(next));
    };
    const commit = (next) => {
        if (next === committed.current)
            return;
        committed.current = next;
        onValueCommitted?.(scale.valueAt(next));
    };
    const settle = () => {
        cancel();
        if (!turning.current)
            return;
        turning.current = false;
        const next = resolveRulerIndex(offset.current, scale.count);
        show(next);
        commit(next);
        setRest((count) => count + 1);
    };
    // The timer outlives the render that set it; the callbacks it calls must be those of the last one.
    const latestSettle = useRef(settle);
    useEffect(() => { latestSettle.current = settle; });
    const stepBy = (by) => {
        const next = Math.min(scale.count - 1, Math.max(0, shown.current + by));
        if (disabled || next === shown.current)
            return;
        turning.current = false;
        show(next);
        commit(next);
        setRest((count) => count + 1);
    };
    const read = (event) => {
        offset.current = event.nativeEvent.contentOffset.x;
        const { windowStep } = rulerPickerRecipe;
        const start = Math.floor(resolveRulerIndex(offset.current, scale.count) / windowStep) * windowStep;
        if (start !== near)
            setNear(start);
    };
    const chosen = scale.valueAt(index);
    const valueText = getValueText?.(chosen) ?? String(chosen);
    const whole = Number.isInteger(min) && Number.isInteger(max) && Number.isInteger(step);
    const tickColor = color(tick.color);
    const labelColor = color(rulerPickerRecipe.label.color);
    const drawn = new Set();
    // Around the value too, so a value set from outside is drawn before the ruler gets there.
    for (const position of [near, index]) {
        const { first, last } = resolveRulerWindow(position * tickGap, width, scale.count);
        for (let at = first; at <= last; at += 1)
            drawn.add(at);
    }
    return (_jsxs(View, { testID: testID, style: [{ alignSelf: "stretch", gap: tokens.spacing.xs, opacity: disabled ? rulerPickerRecipe.disabledOpacity : 1 }, layoutStyle], children: [_jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: _jsx(Text, { variant: "titleLarge", numeric: "tabular", align: "center", children: valueText }) }), _jsxs(View, { accessible: true, accessibilityRole: "adjustable", accessibilityLabel: label, accessibilityState: { disabled }, 
                // Android reads min, max and now as integers, so decimals are spoken through the text alone.
                accessibilityValue: whole ? { min, max, now: chosen, text: valueText } : { text: valueText }, accessibilityActions: disabled ? [] : [{ name: "increment", label: incrementLabel }, { name: "decrement", label: decrementLabel }], onAccessibilityAction: (event) => {
                    if (event.nativeEvent.actionName === "increment")
                        stepBy(1);
                    if (event.nativeEvent.actionName === "decrement")
                        stepBy(-1);
                }, onLayout: (event) => setWidth(event.nativeEvent.layout.width), style: { height: rulerPickerRecipe.height, direction: "ltr" }, children: [width > 0 ? (_jsx(ScrollView, { ref: ruler, horizontal: true, 
                        // Half a box before the first tick and after the last: offset i * gap puts tick i under the needle.
                        contentContainerStyle: { width: width + (scale.count - 1) * tickGap, height: rulerPickerRecipe.height }, 
                        // The first layout, a new range and a rotated screen all arrive here, when the ruler is long enough to go there.
                        onContentSizeChange: () => { offset.current = shown.current * tickGap; ruler.current?.scrollTo({ x: offset.current, animated: false }); }, showsHorizontalScrollIndicator: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", scrollEnabled: !disabled, bounces: false, overScrollMode: "never", snapToInterval: tickGap, decelerationRate: environment.reducedMotion ? 0 : "fast", scrollEventThrottle: 16, onScrollBeginDrag: (event) => { cancel(); turning.current = true; read(event); }, onScroll: (event) => { read(event); if (turning.current)
                            show(resolveRulerIndex(offset.current, scale.count)); }, 
                        // iOS sends no momentum events when nothing glides, so a drag end waits a moment for one.
                        onScrollEndDrag: (event) => { read(event); cancel(); timer.current = setTimeout(() => latestSettle.current(), rulerPickerRecipe.settleDelay); }, onMomentumScrollBegin: cancel, onMomentumScrollEnd: (event) => { read(event); settle(); }, children: [...drawn].map((at) => {
                            const kind = resolveRulerTick(scale.ordinalAt(at), majorEvery);
                            return _jsx(RulerTick, { x: width / 2 + at * tickGap, kind: kind, tickColor: tickColor, labelColor: labelColor, ...(kind === "major" ? { text: getTickText?.(scale.valueAt(at)) ?? String(scale.valueAt(at)) } : {}) }, at);
                        }) })) : null, _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: 0, left: (width - needle.width) / 2, width: needle.width, height: needle.height, borderRadius: tokens.radius.full, backgroundColor: color(needle.color) } })] })] }));
}
//# sourceMappingURL=ruler-picker.js.map
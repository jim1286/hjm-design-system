import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { getSliderStepTarget, resolveSliderDescriptor, resolveSliderFillFraction, resolveSliderValueFromOffset, sliderRecipe, } from "@hjmds/design-contracts/components/slider";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, } from "react";
import { PanResponder, Text as NativeText, View, } from "react-native";
import { ColorEdge, ColorThumb } from "./internal/color-thumb.js";
import { useControllableState } from "./internal/state.js";
import { logicalTextAlign, resolveNativeFontStyle, resolveNativeTextScaleProps, resolveNativeThumbStyle } from "./internal/styles.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
/** Points of travel before a drag counts as horizontal or vertical intent. */
const sliderIntentSlop = 6;
/** Dependency-free horizontal Slider using the Native responder system. */
export const Slider = forwardRef(function Slider({ label, min, max, step, value, defaultValue, onValueChange, onValueChangeEnd, decrementLabel, incrementLabel, getValueText, disabled = false, onFocus, onBlur, onLayout, layoutStyle, hjmColorTrack, ...viewProps }, forwardedRef) {
    assertNoRemovedStyleProps("Slider", viewProps, ["containerStyle", "controlStyle"]);
    const { colors, environment, palette, textScaling, tokens } = useHjmNativeTheme();
    // Painted colour tracks define a physical colour axis independently of the
    // surrounding labels' reading order; gestures and thumb geometry share it.
    const trackDirection = hjmColorTrack?.direction ?? environment.direction;
    const [currentValue, setCurrentValue] = useControllableState({
        ...(value === undefined ? {} : { value }),
        defaultValue: defaultValue ?? min,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const valueText = getValueText?.(currentValue);
    const descriptor = resolveSliderDescriptor({
        label,
        value: currentValue,
        min,
        max,
        ...(step === undefined ? {} : { step }),
        ...(valueText === undefined ? {} : { valueText }),
    });
    const recipe = sliderRecipe.sizes.medium;
    const thumbDiameter = hjmColorTrack?.thumbDiameter ?? recipe.thumbDiameter;
    // Read before the first paint: from onLayout alone the thumb stood at the start and then jumped (2026-12-23).
    const hostRef = useRef(null);
    useImperativeHandle(forwardedRef, () => hostRef.current, []);
    const { width: measuredWidth, onWidthLayout } = useContainerWidth(hostRef, undefined);
    const layoutWidth = measuredWidth ?? 0;
    const [dragging, setDragging] = useState(false);
    const [focused, setFocused] = useState(false);
    const activeGestureRef = useRef(false);
    const lastInteractionValueRef = useRef(currentValue);
    const currentValueRef = useRef(currentValue);
    const disabledRef = useRef(disabled);
    currentValueRef.current = currentValue;
    disabledRef.current = disabled;
    useEffect(() => {
        if (!activeGestureRef.current)
            lastInteractionValueRef.current = currentValue;
    }, [currentValue]);
    const publish = (next) => {
        const previous = activeGestureRef.current
            ? lastInteractionValueRef.current
            : currentValue;
        lastInteractionValueRef.current = next;
        if (!Object.is(next, previous))
            setCurrentValue(next);
    };
    const finish = () => {
        if (!activeGestureRef.current)
            return;
        activeGestureRef.current = false;
        setDragging(false);
        onValueChangeEnd?.(lastInteractionValueRef.current);
    };
    const updateFromLocation = (locationX) => {
        if (disabled)
            return;
        const extent = layoutWidth - thumbDiameter;
        if (extent <= 0)
            return;
        const offset = locationX - thumbDiameter / 2;
        publish(resolveSliderValueFromOffset(descriptor, offset, extent, trackDirection));
    };
    const performAction = (intent) => {
        if (disabled)
            return;
        const next = getSliderStepTarget(descriptor, intent);
        if (Object.is(next, currentValue))
            return;
        publish(next);
        onValueChangeEnd?.(next);
    };
    const begin = () => {
        activeGestureRef.current = true;
        lastInteractionValueRef.current = currentValueRef.current;
        setDragging(true);
    };
    const beginRef = useRef(begin);
    beginRef.current = begin;
    const updateFromLocationRef = useRef(updateFromLocation);
    const finishRef = useRef(finish);
    updateFromLocationRef.current = updateFromLocation;
    finishRef.current = finish;
    // The responder is taken on touch start so a tap can still seek, but nothing is
    // written until the gesture shows horizontal intent (dx dominates past the slop)
    // or ends as a tap. Writing on grant moved the value 50% -> 88% when a vertical
    // page scroll merely started on the track (2026-09-30 audit, Android). A vertical
    // start leaves the gesture pending, so the ScrollView's termination request ends
    // it with no value change and no onValueChangeEnd. Rejected: claiming only on
    // move, which loses tap-to-seek on the track.
    const gestureIntentRef = useRef("pending");
    const grantLocationRef = useRef(0);
    const panResponder = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onMoveShouldSetPanResponder: (_event, gesture) => !disabledRef.current
            && Math.abs(gesture.dx) > sliderIntentSlop
            && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: (event) => {
            gestureIntentRef.current = "pending";
            grantLocationRef.current = event.nativeEvent.locationX;
        },
        onPanResponderMove: (event, gesture) => {
            if (disabledRef.current)
                return;
            if (gestureIntentRef.current === "pending") {
                const dx = Math.abs(gesture?.dx ?? 0);
                const dy = Math.abs(gesture?.dy ?? 0);
                if (dy > sliderIntentSlop && dy >= dx) {
                    gestureIntentRef.current = "vertical";
                }
                else if (dx > sliderIntentSlop && dx > dy) {
                    gestureIntentRef.current = "horizontal";
                    beginRef.current();
                }
            }
            if (gestureIntentRef.current === "horizontal")
                updateFromLocationRef.current(event.nativeEvent.locationX);
        },
        onPanResponderRelease: (_event, gesture) => {
            if (gestureIntentRef.current === "pending"
                && Math.abs(gesture?.dx ?? 0) <= sliderIntentSlop
                && Math.abs(gesture?.dy ?? 0) <= sliderIntentSlop
                && !disabledRef.current) {
                // A tap: seek once to where the finger went down.
                beginRef.current();
                updateFromLocationRef.current(grantLocationRef.current);
            }
            gestureIntentRef.current = "pending";
            finishRef.current();
        },
        onPanResponderTerminate: () => {
            gestureIntentRef.current = "pending";
            finishRef.current();
        },
        // Yield to a parent scroll until the drag is known to be horizontal.
        onPanResponderTerminationRequest: () => gestureIntentRef.current !== "horizontal",
        onShouldBlockNativeResponder: () => true,
    }), []);
    useEffect(() => {
        if (disabled)
            finishRef.current();
    }, [disabled]);
    const fraction = resolveSliderFillFraction(descriptor);
    const travel = Math.max(0, layoutWidth - thumbDiameter);
    const visualFraction = trackDirection === "rtl" ? 1 - fraction : fraction;
    const thumbLeft = travel * visualFraction;
    const visibleValue = valueText ?? String(currentValue);
    // A given value outside the range is read as text; the numeric value stays inside min–max.
    const rangeValue = Math.min(max, Math.max(min, currentValue));
    const announcedText = valueText ?? (rangeValue === currentValue ? undefined : visibleValue);
    const actionProps = disabled
        ? {}
        : {
            accessibilityActions: [
                { name: "increment", label: incrementLabel },
                { name: "decrement", label: decrementLabel },
            ],
            onAccessibilityAction: (event) => {
                if (event.nativeEvent.actionName === "increment")
                    performAction("increment");
                if (event.nativeEvent.actionName === "decrement")
                    performAction("decrement");
            },
        };
    const labelTextScaleProps = resolveNativeTextScaleProps(textScaling, [
        resolveNativeFontStyle(tokens.fontFamily.ui),
        tokens.typography[recipe.labelVariant],
        { color: colors.textBody, textAlign: logicalTextAlign(environment.direction) },
    ]);
    const valueTextScaleProps = resolveNativeTextScaleProps(textScaling, [
        resolveNativeFontStyle(tokens.fontFamily.ui),
        tokens.typography[recipe.valueLabelVariant],
        {
            color: colors.textMuted,
            fontVariant: ["tabular-nums"],
            textAlign: logicalTextAlign(environment.direction),
        },
    ]);
    return (_jsxs(View, { style: [
            {
                gap: sliderRecipe.header.trackGap,
                opacity: disabled ? sliderRecipe.states.disabledOpacity : 1,
            },
            layoutStyle,
        ], children: [hjmColorTrack ? null : (_jsxs(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                    alignItems: "baseline",
                    direction: environment.direction,
                    flexDirection: "row",
                    gap: sliderRecipe.header.gap,
                    justifyContent: "space-between",
                }, children: [_jsx(NativeText, { ...labelTextScaleProps, style: [labelTextScaleProps.style, { flexShrink: 1, minWidth: 0 }], children: label }), _jsx(NativeText, { ...valueTextScaleProps, style: [valueTextScaleProps.style, { flexShrink: 0 }], children: visibleValue })] })), _jsx(View, { ...viewProps, ...panResponder.panHandlers, ...actionProps, ref: hostRef, accessible: true, accessibilityLabel: label, accessibilityRole: "adjustable", accessibilityState: { disabled }, accessibilityValue: {
                    min,
                    max,
                    now: rangeValue,
                    ...(announcedText === undefined ? {} : { text: announcedText }),
                }, onBlur: (event) => {
                    setFocused(false);
                    onBlur?.(event);
                }, onFocus: (event) => {
                    setFocused(true);
                    onFocus?.(event);
                }, onLayout: (event) => {
                    onWidthLayout(event.nativeEvent.layout.width);
                    onLayout?.(event);
                }, style: [
                    {
                        justifyContent: "center",
                        minHeight: recipe.hitTarget,
                        minWidth: recipe.hitTarget,
                        // Every part stands at a physical `left` or `right` (`visualFraction` already mirrors the value), which a
                        // right-to-left device would mirror again in a right-to-left track (PhysicalLayer).
                        direction: "ltr",
                    },
                ], children: hjmColorTrack ? (_jsxs(_Fragment, { children: [_jsxs(View, { pointerEvents: "none", style: {
                                borderRadius: tokens.radius.full,
                                height: hjmColorTrack.height,
                                left: 0,
                                overflow: "hidden",
                                position: "absolute",
                                right: 0,
                            }, children: [hjmColorTrack.fill, _jsx(ColorEdge, { color: hjmColorTrack.edgeColor, radius: hjmColorTrack.height / 2 })] }), _jsx(ColorThumb, { border: hjmColorTrack.thumbBorder, diameter: thumbDiameter, ...(focused ? { ring: colors.contentBrand } : {}), 
                            // A share of the track, not `thumbLeft`: the ColorPicker narrows the track into a column after the slider has
                            // measured itself, and the handle stood outside it until `onLayout` (2026-12-24).
                            style: { left: `${visualFraction * 100}%`, marginLeft: -thumbDiameter * visualFraction, zIndex: 2 }, children: hjmColorTrack.thumbFill })] })) : (_jsxs(_Fragment, { children: [_jsx(View, { pointerEvents: "none", style: {
                                backgroundColor: resolveColorReference(sliderRecipe.colors.trackUnfilled, palette),
                                borderRadius: tokens.radius.full,
                                height: recipe.trackHeight,
                                left: thumbDiameter / 2,
                                position: "absolute",
                                right: thumbDiameter / 2,
                            } }), _jsx(View, { pointerEvents: "none", style: {
                                backgroundColor: resolveColorReference(sliderRecipe.colors.trackFilled, palette),
                                borderRadius: tokens.radius.full,
                                height: recipe.trackHeight,
                                ...(environment.direction === "rtl"
                                    ? { right: thumbDiameter / 2 }
                                    : { left: thumbDiameter / 2 }),
                                position: "absolute",
                                width: travel * fraction,
                            } }), focused ? (_jsx(View, { pointerEvents: "none", style: {
                                borderColor: colors.contentBrand,
                                borderRadius: tokens.radius[sliderRecipe.radius],
                                borderWidth: sliderRecipe.states.focus.width,
                                height: thumbDiameter + sliderRecipe.states.focus.offset * 2,
                                left: thumbLeft - sliderRecipe.states.focus.offset,
                                position: "absolute",
                                width: thumbDiameter + sliderRecipe.states.focus.offset * 2,
                                zIndex: 1,
                            } })) : null, _jsx(View, { pointerEvents: "none", style: {
                                ...resolveNativeThumbStyle(sliderRecipe.thumbShadow),
                                backgroundColor: resolveColorReference(sliderRecipe.colors.thumb, palette),
                                borderRadius: tokens.radius.full,
                                height: thumbDiameter,
                                left: thumbLeft,
                                opacity: dragging ? sliderRecipe.states.draggedOpacity : 1,
                                position: "absolute",
                                width: thumbDiameter,
                                zIndex: 2,
                            } })] })) })] }));
});
//# sourceMappingURL=slider.js.map
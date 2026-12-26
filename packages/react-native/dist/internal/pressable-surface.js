import { jsx as _jsx } from "react/jsx-runtime";
import { pressFeedback, pressScale, spring } from "@hjmds/design-contracts/foundations";
import { forwardRef, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
import { settleValue } from "./settle-value.js";
/**
 * Keys that place the control among its siblings. They stay on the touch target; everything else (fill, border,
 * radius, padding, content layout, shadow, opacity) belongs to the face that shrinks inside it.
 */
const placementKeys = new Set([
    "alignSelf", "aspectRatio", "bottom", "cursor", "display", "end", "flex", "flexBasis", "flexGrow", "flexShrink", "height",
    "inset", "insetBlock", "insetBlockEnd", "insetBlockStart", "insetInline", "insetInlineEnd", "insetInlineStart", "left",
    "margin", "marginBlock", "marginBlockEnd", "marginBlockStart", "marginBottom", "marginEnd", "marginHorizontal",
    "marginInline", "marginInlineEnd", "marginInlineStart", "marginLeft", "marginRight", "marginStart", "marginTop",
    "marginVertical", "maxHeight", "maxWidth", "minHeight", "minWidth", "pointerEvents", "position", "right", "start", "top",
    "transform", "transformOrigin", "width", "zIndex",
]);
function splitPressableStyle(style) {
    const target = {};
    const face = {};
    for (const [key, value] of Object.entries(StyleSheet.flatten(style) ?? {})) {
        if (placementKeys.has(key))
            target[key] = value;
        else
            face[key] = value;
        // Logical margins resolve against the target's own direction, logical padding against the face's.
        if (key === "direction")
            target[key] = value;
    }
    return { target, face };
}
/**
 * The host props behind `PressableSurface`, for a control whose Pressable is created by someone else (a router's
 * `renderLink`). Spread the result over that Pressable last.
 */
export function usePressableSurface({ press, style, layoutStyle, children, feedback = true, scrollAware = false, }, { disabled, onPressIn, onPressOut, onTouchStart, onTouchMove }) {
    const { environment } = useHjmNativeTheme();
    const [scale] = useState(() => new Animated.Value(1));
    const [held, setHeld] = useState(false);
    const touchStart = useRef(null);
    const responds = feedback && disabled !== true;
    const animated = press !== "none" && !environment.reducedMotion;
    const release = () => {
        setHeld(false);
        if (animated)
            Animated.spring(scale, { toValue: 1, ...spring[pressFeedback.pressOut], useNativeDriver: true }).start();
    };
    // A press that turns the control off (submit → pending) never reports its own release, and must not stay shrunk.
    useEffect(() => {
        if (responds && animated)
            return;
        settleValue(scale, 1);
        if (!responds)
            setHeld(false);
    }, [animated, responds, scale]);
    useEffect(() => () => scale.stopAnimation(), [scale]);
    const pressed = held && responds;
    const resolved = typeof style === "function" ? style({ pressed }) : style;
    const content = typeof children === "function" ? children({ pressed }) : children;
    const parts = press === "none" ? null : splitPressableStyle(resolved);
    return {
        ...(scrollAware ? { unstable_pressDelay: pressFeedback.scrollDelay } : {}),
        onPressIn: (event) => {
            if (responds) {
                setHeld(true);
                // react-native-web reports a keyboard activation here too; it answers at once, without travel.
                const nativeEvent = event?.nativeEvent;
                if (animated && !(nativeEvent && "key" in nativeEvent)) {
                    Animated.spring(scale, { toValue: pressScale[press], ...spring[pressFeedback.pressIn], useNativeDriver: true }).start();
                }
            }
            onPressIn?.(event);
        },
        onPressOut: (event) => {
            if (responds)
                release();
            onPressOut?.(event);
        },
        ...(onTouchStart || scrollAware ? { onTouchStart: (event) => {
                if (scrollAware)
                    touchStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
                onTouchStart?.(event);
            } } : {}),
        ...(onTouchMove || scrollAware ? { onTouchMove: (event) => {
                const start = touchStart.current;
                if (start && Math.hypot(event.nativeEvent.pageX - start.x, event.nativeEvent.pageY - start.y) > pressFeedback.cancelDistance) {
                    touchStart.current = null;
                    release();
                }
                onTouchMove?.(event);
            } } : {}),
        style: () => parts === null ? [resolved, layoutStyle] : [parts.target, layoutStyle],
        children: parts === null ? content : (
        // Grows to the target's fixed or minimum height and shrinks with a fixed one, so the face always has the box the
        // single host had.
        _jsx(Animated.View, { style: [{ flexGrow: 1, flexShrink: 1 }, parts.face, { transform: [{ scale }] }], children: content })),
    };
}
/**
 * The one press response of HJM Native controls. The touch target keeps its size and place; only the face inside it
 * shrinks, on the native driver, from wherever the last movement left it.
 */
export const PressableSurface = forwardRef(function PressableSurface({ press, style, layoutStyle, feedback, scrollAware, children, ...props }, ref) {
    const surface = usePressableSurface({
        press, style, layoutStyle, children,
        ...(feedback === undefined ? {} : { feedback }),
        ...(scrollAware === undefined ? {} : { scrollAware }),
    }, props);
    return _jsx(Pressable, { ...props, ...surface, ref: ref });
});
/** `pressMotion` prop → the control's own step. */
export function resolvePressTarget(motion = pressFeedback.defaultMotion, target) {
    return motion === "none" ? "none" : target;
}
//# sourceMappingURL=pressable-surface.js.map
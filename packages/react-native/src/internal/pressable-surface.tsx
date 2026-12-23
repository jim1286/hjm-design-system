import { pressFeedback, pressScale, spring, type PressMotion } from "@hjmds/design-contracts/foundations";
import { forwardRef, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type View,
  type ViewStyle,
} from "react-native";

import { useHjmNativeTheme } from "../provider.js";
import { settleValue } from "./settle-value.js";

export type { PressMotion };
/** Which `pressScale` step the face shrinks to. `none` draws one host, without a face (rows, keypads, steppers). */
export type PressTarget = keyof typeof pressScale | "none";
type PressState = Readonly<{ pressed: boolean }>;

/**
 * Keys that place the control among its siblings. They stay on the touch target; everything else (fill, border,
 * radius, padding, content layout, shadow, opacity) belongs to the face that shrinks inside it.
 */
const placementKeys: ReadonlySet<string> = new Set([
  "alignSelf", "aspectRatio", "bottom", "cursor", "display", "end", "flex", "flexBasis", "flexGrow", "flexShrink", "height",
  "inset", "insetBlock", "insetBlockEnd", "insetBlockStart", "insetInline", "insetInlineEnd", "insetInlineStart", "left",
  "margin", "marginBlock", "marginBlockEnd", "marginBlockStart", "marginBottom", "marginEnd", "marginHorizontal",
  "marginInline", "marginInlineEnd", "marginInlineStart", "marginLeft", "marginRight", "marginStart", "marginTop",
  "marginVertical", "maxHeight", "maxWidth", "minHeight", "minWidth", "pointerEvents", "position", "right", "start", "top",
  "transform", "transformOrigin", "width", "zIndex",
]);

/** Only the keys are read here; RN 0.88 types `flatten` by its own style, which a whole ViewStyle does not match. */
type PlacementStyle = Pick<ViewStyle, "width" | "margin" | "flex">;

function splitPressableStyle(style: StyleProp<ViewStyle>): Readonly<{ target: ViewStyle; face: ViewStyle }> {
  const target: Record<string, unknown> = {};
  const face: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(StyleSheet.flatten(style as StyleProp<PlacementStyle>) ?? {})) {
    if (placementKeys.has(key)) target[key] = value;
    else face[key] = value;
    // Logical margins resolve against the target's own direction, logical padding against the face's.
    if (key === "direction") target[key] = value;
  }
  return { target, face };
}

type PressableSurfaceOwnProps = Readonly<{
  press: PressTarget;
  /** The control's paint. Placement keys found in it (width, flex, margin, position…) move to the touch target. */
  style?: StyleProp<ViewStyle> | ((state: PressState) => StyleProp<ViewStyle>);
  /** The caller's placement, always on the touch target and after `style`. */
  layoutStyle?: StyleProp<ViewStyle>;
  /** `false` while the control accepts no press but stays enabled for assistive technology (a pending button). */
  feedback?: boolean;
  /** Cards and rows that live in a scroller: answer after 70ms and let go after 8px of travel. */
  scrollAware?: boolean;
  children?: ReactNode | ((state: PressState) => ReactNode);
}>;
export type PressableSurfaceProps = Omit<PressableProps, "children" | "style" | "unstable_pressDelay"> & PressableSurfaceOwnProps;

type PressHandlers = Pick<PressableProps, "disabled" | "onPressIn" | "onPressOut" | "onTouchStart" | "onTouchMove">;
type PressHostProps = Pick<PressableProps, "onPressIn" | "onPressOut" | "onTouchStart" | "onTouchMove" | "unstable_pressDelay">
  & Readonly<{ style: () => StyleProp<ViewStyle>; children: ReactNode }>;

/**
 * The host props behind `PressableSurface`, for a control whose Pressable is created by someone else (a router's
 * `renderLink`). Spread the result over that Pressable last.
 */
export function usePressableSurface({
  press,
  style,
  layoutStyle,
  children,
  feedback = true,
  scrollAware = false,
}: PressableSurfaceOwnProps, { disabled, onPressIn, onPressOut, onTouchStart, onTouchMove }: PressHandlers): PressHostProps {
  const { environment } = useHjmNativeTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const [held, setHeld] = useState(false);
  const touchStart = useRef<Readonly<{ x: number; y: number }> | null>(null);
  const responds = feedback && disabled !== true;
  const animated = press !== "none" && !environment.reducedMotion;

  const release = () => {
    setHeld(false);
    if (animated) Animated.spring(scale, { toValue: 1, ...spring[pressFeedback.pressOut], useNativeDriver: true }).start();
  };
  // A press that turns the control off (submit → pending) never reports its own release, and must not stay shrunk.
  useEffect(() => {
    if (responds && animated) return;
    settleValue(scale, 1);
    if (!responds) setHeld(false);
  }, [animated, responds, scale]);
  useEffect(() => () => scale.stopAnimation(), [scale]);

  const pressed = held && responds;
  const resolved = typeof style === "function" ? style({ pressed }) : style;
  const content = typeof children === "function" ? children({ pressed }) : children;
  const parts = press === "none" ? null : splitPressableStyle(resolved);

  return {
    ...(scrollAware ? { unstable_pressDelay: pressFeedback.scrollDelay } : {}),
    onPressIn: (event: GestureResponderEvent) => {
      if (responds) {
        setHeld(true);
        // react-native-web reports a keyboard activation here too; it answers at once, without travel.
        const nativeEvent: object | undefined = (event as GestureResponderEvent | undefined)?.nativeEvent;
        if (animated && !(nativeEvent && "key" in nativeEvent)) {
          Animated.spring(scale, { toValue: pressScale[press], ...spring[pressFeedback.pressIn], useNativeDriver: true }).start();
        }
      }
      onPressIn?.(event);
    },
    onPressOut: (event: GestureResponderEvent) => {
      if (responds) release();
      onPressOut?.(event);
    },
    ...(onTouchStart || scrollAware ? { onTouchStart: (event: GestureResponderEvent) => {
      if (scrollAware) touchStart.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
      onTouchStart?.(event);
    } } : {}),
    ...(onTouchMove || scrollAware ? { onTouchMove: (event: GestureResponderEvent) => {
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
      <Animated.View style={[{ flexGrow: 1, flexShrink: 1 }, parts.face, { transform: [{ scale }] }]}>{content}</Animated.View>
    ),
  };
}

/**
 * The one press response of HJM Native controls. The touch target keeps its size and place; only the face inside it
 * shrinks, on the native driver, from wherever the last movement left it.
 */
export const PressableSurface: ReturnType<typeof forwardRef<ComponentRef<typeof View>, PressableSurfaceProps>> = forwardRef<ComponentRef<typeof View>, PressableSurfaceProps>(
  function PressableSurface({ press, style, layoutStyle, feedback, scrollAware, children, ...props }, ref) {
    const surface = usePressableSurface({
      press, style, layoutStyle, children,
      ...(feedback === undefined ? {} : { feedback }),
      ...(scrollAware === undefined ? {} : { scrollAware }),
    }, props);
    return <Pressable {...props} {...surface} ref={ref} />;
  },
);

/** `pressMotion` prop → the control's own step. */
export function resolvePressTarget(motion: PressMotion = pressFeedback.defaultMotion, target: PressTarget): PressTarget {
  return motion === "none" ? "none" : target;
}

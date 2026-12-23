import type { Animated } from "react-native";

/**
 * Stops `value` and puts it at rest, writing only when it is somewhere else.
 *
 * Until a value has run on the native driver, `setValue` reaches the host through `setNativeProps`, which on Fabric mounts
 * the newest committed tree at once. React runs effects before it renders the state that a layout effect set, so writing
 * the resting value again on mount painted the tree of `useMeasureBeforePaint` before its measured render (2026-12-23,
 * iOS: 0.1–0.6 s of an empty SwipeDeck beside a disabled IconButton).
 */
export function settleValue(value: Animated.Value, rest: number): void {
  // Answers at once unless the value is on the native driver, whose writes do not touch the committed tree.
  let current: number | undefined;
  value.stopAnimation((at) => { current = at; });
  if (current !== rest) value.setValue(rest);
}

import type { ReactTestInstance } from "react-test-renderer";
import { Animated, Pressable, StyleSheet } from "react-native";

/** The shrinking face inside a control (internal/pressable-surface.tsx), or null for one that only changes colour. */
export function pressableFace(node: ReactTestInstance): ReactTestInstance | null {
  const face = node.findAllByType(Animated.View)[0];
  const transform = face && (StyleSheet.flatten(face.props.style) as { transform?: readonly object[] }).transform;
  return transform?.length === 1 && "scale" in transform[0]! ? face! : null;
}

/**
 * What a control draws and where it stands, whichever host carries it: the touch target's placement merged with the
 * painted face. The pressed look is not a parameter: send `onPressIn` and read this again.
 */
export function pressableStyle(found: ReactTestInstance): Record<string, any> {
  // A search by label returns the component around the host, whose props are not yet the drawn ones.
  const node = found.type === Pressable ? found : found.findAllByType(Pressable)[0] ?? found;
  const own = StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) as Record<string, unknown> | undefined;
  const face = pressableFace(node);
  if (!face) return { ...own };
  const { flexGrow: _grow, flexShrink: _shrink, transform: _transform, ...paint } = StyleSheet.flatten(face.props.style) as Record<string, unknown>;
  return { ...paint, ...own };
}

export function pressableScale(node: ReactTestInstance): number {
  const face = pressableFace(node);
  return face ? (StyleSheet.flatten(face.props.style) as unknown as { transform: [{ scale: { current: number } }] }).transform[0].scale.current : 1;
}

import type { ReactNode } from "react";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";

type Point = Readonly<{ x: number; y: number }>;
export type OwnedTouchProps = Readonly<{
  disabled: boolean;
  onDown: (at: Point) => void;
  onMove: (at: Point) => void;
  /** Lifted, or taken away. */
  onEnd: () => void;
  /** One native host View. */
  children: ReactNode;
}>;

/**
 * One finger that belongs to this area from its first move. A JS responder is not enough: an iOS scroll view keeps its own
 * pan under one (overlays.tsx, 26.5 simulator), so a page or sheet moved under a drawing, and in a browser the scroll took
 * the touch and nothing was drawn (Utilverse 그림일기, 2026-12-22). A pan recognizer that starts at 0 pt begins before the
 * scroll view's (about 10 pt), which then cannot. The root is its own because Android delivers no gesture inside a Modal
 * without one; nested in the app's root it does nothing.
 */
export function OwnedTouch({ disabled, onDown, onMove, onEnd, children }: OwnedTouchProps) {
  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(!disabled)
    .minDistance(0)
    .maxPointers(1)
    .onBegin((event) => onDown({ x: event.x, y: event.y }))
    .onUpdate((event) => onMove({ x: event.x, y: event.y }))
    // A flick can end before a move is reported.
    // A cancelled one ends at the average of all fingers (gesture-handler 3.3.0), where nobody drew.
    .onEnd((event, success) => { if (success) onMove({ x: event.x, y: event.y }); })
    .onFinalize(() => onEnd());
  return <GestureHandlerRootView style={rootStyle}><GestureDetector gesture={pan}>{children}</GestureDetector></GestureHandlerRootView>;
}
const rootStyle = { width: "100%" } as const;

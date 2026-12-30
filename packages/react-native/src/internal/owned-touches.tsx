import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";

type Point = Readonly<{ x: number; y: number }>;
export type OwnedTouchesProps = Readonly<{
  disabled: boolean;
  /** `id` belongs to one finger until its `onUp`; a later finger may get it again. */
  onDown: (id: number, at: Point) => void;
  onMove: (id: number, at: Point) => void;
  /** Once for every finger that came down: lifted, or taken away by a call, a system gesture or `disabled`. */
  onUp: (id: number) => void;
  /** One native host View. */
  children: ReactNode;
}>;

/**
 * Every finger on this area, which belongs to it from the first one down (OwnedTouch is one finger's). A manual gesture and
 * not a pan: the iOS pan recognizer of gesture-handler 3.3.0 raises its least number of touches to 20 whenever a finger
 * joins (RNPanHandler.m), so whether it goes on when one of them lifts is UIKit's choice, and it starts only once a finger
 * moves while people here hold still. The manual one is started with the first finger, which stops a scroll view or a sheet
 * around it, and has to be ended with the last one. Neither needs Reanimated: the state is set from the JS thread.
 */
export function OwnedTouches({ disabled, onDown, onMove, onUp, children }: OwnedTouchesProps) {
  const latest = useRef({ onDown, onMove, onUp });
  latest.current = { onDown, onMove, onUp };
  const held = useRef(new Set<number>()).current;
  const started = useRef(false);
  // The same gesture through every render: people's fingers stay down while the rings around them are drawn.
  const { gesture, releaseAll } = useMemo(() => {
    const release = (id: number) => { if (held.delete(id)) latest.current.onUp(id); };
    const releaseAll = () => { started.current = false; for (const id of [...held]) release(id); };
    const gesture = Gesture.Manual()
      .runOnJS(true)
      .enabled(!disabled)
      .onTouchesDown((event, manager) => {
        // A finger whose end never arrived would hold its place for good.
        for (const id of [...held]) if (!event.allTouches.some((touch) => touch.id === id)) release(id);
        for (const { id, x, y } of event.changedTouches) {
          release(id);
          held.add(id);
          latest.current.onDown(id, { x, y });
        }
        if (!started.current) { started.current = true; manager.activate(); }
      })
      .onTouchesMove((event) => { for (const { id, x, y } of event.changedTouches) if (held.has(id)) latest.current.onMove(id, { x, y }); })
      .onTouchesUp((event, manager) => {
        for (const { id } of event.changedTouches) release(id);
        if (held.size === 0) { started.current = false; manager.end(); }
      })
      .onTouchesCancelled((event) => { for (const { id } of event.changedTouches) release(id); })
      .onFinalize(releaseAll);
    return { gesture, releaseAll };
  }, [disabled, held]);
  useEffect(() => { if (disabled) releaseAll(); }, [disabled, releaseAll]);
  return <GestureHandlerRootView style={rootStyle}><GestureDetector gesture={gesture}>{children}</GestureDetector></GestureHandlerRootView>;
}
const rootStyle = { width: "100%", flexGrow: 1 } as const;

import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useMemo, useRef } from "react";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
/**
 * Every finger on this area, which belongs to it from the first one down (OwnedTouch is one finger's). A manual gesture and
 * not a pan: the iOS pan recognizer of gesture-handler 3.3.0 raises its least number of touches to 20 whenever a finger
 * joins (RNPanHandler.m), so whether it goes on when one of them lifts is UIKit's choice, and it starts only once a finger
 * moves while people here hold still. The manual one is started with the first finger, which stops a scroll view or a sheet
 * around it, and has to be ended with the last one. Neither needs Reanimated: the state is set from the JS thread.
 */
export function OwnedTouches({ disabled, onDown, onMove, onUp, children }) {
    const latest = useRef({ onDown, onMove, onUp });
    latest.current = { onDown, onMove, onUp };
    const held = useRef(new Set()).current;
    const started = useRef(false);
    // The same gesture through every render: people's fingers stay down while the rings around them are drawn.
    const { gesture, releaseAll } = useMemo(() => {
        const release = (id) => { if (held.delete(id))
            latest.current.onUp(id); };
        const releaseAll = () => { started.current = false; for (const id of [...held])
            release(id); };
        const gesture = Gesture.Manual()
            .runOnJS(true)
            .enabled(!disabled)
            .onTouchesDown((event, manager) => {
            // A finger whose end never arrived would hold its place for good.
            for (const id of [...held])
                if (!event.allTouches.some((touch) => touch.id === id))
                    release(id);
            for (const { id, x, y } of event.changedTouches) {
                release(id);
                held.add(id);
                latest.current.onDown(id, { x, y });
            }
            if (!started.current) {
                started.current = true;
                manager.activate();
            }
        })
            .onTouchesMove((event) => { for (const { id, x, y } of event.changedTouches)
            if (held.has(id))
                latest.current.onMove(id, { x, y }); })
            .onTouchesUp((event, manager) => {
            for (const { id } of event.changedTouches)
                release(id);
            if (held.size === 0) {
                started.current = false;
                manager.end();
            }
        })
            .onTouchesCancelled((event) => { for (const { id } of event.changedTouches)
            release(id); })
            .onFinalize(releaseAll);
        return { gesture, releaseAll };
    }, [disabled, held]);
    useEffect(() => { if (disabled)
        releaseAll(); }, [disabled, releaseAll]);
    return _jsx(GestureHandlerRootView, { style: rootStyle, children: _jsx(GestureDetector, { gesture: gesture, children: children }) });
}
const rootStyle = { width: "100%", flexGrow: 1 };
//# sourceMappingURL=owned-touches.js.map
import { jsx as _jsx } from "react/jsx-runtime";
import { useRef } from "react";
import { Gesture, GestureDetector, GestureHandlerRootView, State } from "react-native-gesture-handler";
/**
 * One finger that belongs to this area from its first move. A JS responder is not enough: an iOS scroll view keeps its own
 * pan under one (overlays.tsx, 26.5 simulator), so a page or sheet moved under a drawing, and in a browser the scroll took
 * the touch and nothing was drawn (Utilverse 그림일기, 2026-12-22). A pan recognizer that starts at 0 pt begins before the
 * scroll view's (about 10 pt), which then cannot. The root is its own because Android delivers no gesture inside a Modal
 * without one; nested in the app's root it does nothing.
 */
export function OwnedTouch({ disabled, onDown, onMove, onEnd, children }) {
    // A ref: a render during the touch builds a new gesture whose handlers finish this one.
    const ended = useRef(null);
    const pan = Gesture.Pan()
        .runOnJS(true)
        .enabled(!disabled)
        .minDistance(0)
        .maxPointers(1)
        .onBegin((event) => { ended.current = null; onDown({ x: event.x, y: event.y }); })
        .onUpdate((event) => onMove({ x: event.x, y: event.y }))
        // A flick can end before a move is reported. A cancelled touch ends at the average of all fingers (gesture-handler
        // 3.3.0), a place nobody touched.
        .onEnd((event, success) => {
        ended.current = success;
        if (success)
            onMove({ x: event.x, y: event.y });
    })
        // A tap without a move never becomes a pan: it finalizes as FAILED without onEnd, and so does a second finger, which
        // is still counted then.
        .onFinalize((event) => onEnd({ lifted: ended.current ?? (event.state === State.FAILED && event.numberOfPointers <= 1) }));
    return _jsx(GestureHandlerRootView, { style: rootStyle, children: _jsx(GestureDetector, { gesture: pan, children: children }) });
}
const rootStyle = { width: "100%" };
//# sourceMappingURL=owned-touch.js.map
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import { spacing } from "@hjmds/design-contracts/foundations";
import { resolveSwipeAreaDirection, swipeAreaDirections, swipeAreaRecipe } from "@hjmds/design-contracts/components/swipe-area";
import { IconButton } from "./actions.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";
const glyphs = { up: ArrowUp, left: ArrowLeft, down: ArrowDown, right: ArrowRight };
/**
 * SwipeArea (beta): a board moved by swiping anywhere on it. It owns the touch
 * (internal/owned-touch.tsx), so a scrolling body around it stays still; put display-only content inside. With
 * a screen reader on, four arrow buttons below do the same.
 */
export function SwipeArea({ children, onSwipe, directionLabels, disabled = false, layoutStyle }) {
    const start = useRef(null);
    const [screenReader, setScreenReader] = useState(false);
    useEffect(() => {
        let mounted = true;
        void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => { if (mounted)
            setScreenReader(enabled); }, () => { });
        const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
        return () => { mounted = false; subscription.remove(); };
    }, []);
    const move = (at) => {
        const from = start.current;
        if (from === null || disabled)
            return;
        const direction = resolveSwipeAreaDirection(at.x - from.x, at.y - from.y);
        if (direction === null)
            return;
        // One swipe a touch: the next move waits for a new touch.
        start.current = null;
        onSwipe(direction);
    };
    return (_jsxs(View, { style: [{ gap: spacing[swipeAreaRecipe.gap] }, layoutStyle], children: [_jsx(OwnedTouch, { disabled: disabled, onDown: (at) => { start.current = at; }, onMove: move, onEnd: () => { start.current = null; }, children: _jsx(View, { collapsable: false, children: children }) }), screenReader ? (_jsx(View, { style: { flexDirection: "row", justifyContent: "center", gap: spacing[swipeAreaRecipe.gap] }, children: swipeAreaDirections.map((direction) => (_jsx(IconButton, { label: directionLabels[direction], tone: "secondary", disabled: disabled, onPress: () => onSwipe(direction), children: _jsx(SlotGlyph, { icon: glyphs[direction] }) }, direction))) })) : null] }));
}
//# sourceMappingURL=swipe-area.js.map
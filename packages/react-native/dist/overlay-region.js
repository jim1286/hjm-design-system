import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Contained overlays (docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md §2, 2026-12-08). A host that runs someone
// else's UI inside part of its window (Utilverse mini-apps) needs that UI's Sheet, Dialog, AlertDialog, Menu and
// ImageViewer to stay inside that part: as window-level Modals they covered the host's top bar and could paint a fake
// one. Everything below `OverlayRegion` presents in the region's own layer and is clipped to the region.
//
// This is the only HJM module that imports react-native-teleport (an optional peer), so it is its own subpath and is
// not re-exported from the root entry: an app without the peer would fail to bundle the root.
import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { Portal as TeleportPortal, PortalHost, PortalProvider } from "react-native-teleport";
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext } from "./keyboard.js";
import { OverlayContainmentContext, } from "./internal/overlay-region-context.js";
// Open order is stack order: a presenter registers (and mounts its portal) only while visible, and teleport appends
// portals that arrive in later commits after earlier ones, so the last registered entry is also drawn on top. A
// presenter nested in another waits for that one to register, so nesting never depends on effect order.
function createOverlayStack() {
    let entries = [];
    const listeners = new Set();
    const publish = (next) => {
        entries = next;
        for (const listener of [...listeners])
            listener();
    };
    return {
        register(entry) {
            publish([...entries.filter((item) => item !== entry), entry]);
            return () => {
                if (entries.includes(entry))
                    publish(entries.filter((item) => item !== entry));
            };
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        getSnapshot: () => entries,
        isTopmost: (entry) => entries[entries.length - 1] === entry,
        isOpen: (entry) => entries.includes(entry),
    };
}
/**
 * Keeps HJM overlays opened below it (Sheet, Dialog, AlertDialog, Menu, ImageViewer and what opens them: Select,
 * DatePicker, TimePicker) inside this view instead of the window. Outside a region they stay window-level Modals.
 *
 * While an overlay is open the region blocks touches to its content, hides the content from screen readers, sends
 * Android back to the topmost overlay, and gives overlays its own safe-area insets and keyboard viewport. What is
 * outside the region (a host top bar) stays visible, pressable and reachable by screen readers. ImmersiveOverlay,
 * ContextMenu, message reactions and the photo cropper are still window-level (overlay-stack.md).
 *
 * Grid and DescriptionList/StatisticGroup breakpoints, ToastRegion and FloatingActionButton read the region's measured
 * size instead of the window's. Which public exports present where is listed in `@hjmds/react-native/embeddability.json`.
 */
export function OverlayRegion({ children, safeAreaInsets, active = true, layoutStyle }) {
    // The teleport host registry is process-wide by name, and two hosts sharing one name is undefined behaviour, so
    // every mounted region gets its own name.
    const hostName = `hjm-overlay-region${useId()}`;
    const [stack] = useState(createOverlayStack);
    const entries = useSyncExternalStore(stack.subscribe, stack.getSnapshot, stack.getSnapshot);
    const open = entries.length > 0;
    const rootRef = useRef(null);
    const [layerFrame, setLayerFrame] = useState(null);
    // A field in the region owns the keyboard while it has focus: a keyboard-avoiding layout around the region stays put
    // and the region's own overlays and screens meet the keyboard against the region (NestedKeyboardOwnersContext).
    const keyboardOwners = useContext(NestedKeyboardOwnersContext);
    const [claimKey] = useState(() => ({}));
    useEffect(() => () => keyboardOwners?.claim(claimKey, false), [claimKey, keyboardOwners]);
    // Keyboards report window coordinates; the layer (an absolute fill of this root) is compared with them. Its size is
    // also the viewport layout below reads instead of the window (useRegionViewport).
    const measure = useCallback(() => {
        rootRef.current?.measureInWindow((_x, y, width, height) => {
            setLayerFrame((previous) => (previous?.y === y && previous.width === width && previous.height === height
                ? previous
                : { y, width, height }));
        });
    }, []);
    // The root may have moved without resizing since its last layout (a bar above it changed); re-read on open.
    useEffect(() => {
        if (open)
            measure();
    }, [open, measure]);
    useEffect(() => {
        const topmost = entries[entries.length - 1];
        if (!active || !topmost)
            return;
        // Re-registered whenever the stack changes, so it is the newest listener and runs before a host navigator's
        // (BackHandler calls the newest first). The press is consumed even when the overlay refuses to close (busy, not
        // dismissible): a Modal's onRequestClose swallowed it the same way.
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            topmost.requestClose();
            return true;
        });
        return () => subscription.remove();
    }, [active, entries]);
    const Portal = useMemo(() => {
        function RegionPortal({ children: content }) {
            return _jsx(TeleportPortal, { hostName: hostName, children: content });
        }
        return RegionPortal;
    }, [hostName]);
    const { top, right, bottom, left } = safeAreaInsets;
    const containment = useMemo(() => ({
        Portal,
        safeAreaInsets: { top, right, bottom, left },
        layerFrame,
        register: stack.register,
        subscribe: stack.subscribe,
        isTopmost: stack.isTopmost,
        isOpen: stack.isOpen,
    }), [Portal, top, right, bottom, left, layerFrame, stack]);
    return (
    // Clips everything below it, overlays and negative offsets included: a failed teleport also renders in place,
    // so it fails inward. Not collapsable, so the clip is a real native view.
    _jsx(View, { ref: rootRef, collapsable: false, onLayout: measure, style: [styles.root, layoutStyle, styles.clip], children: _jsxs(PortalProvider, { children: [_jsx(View, { collapsable: false, style: styles.content, 
                    // accessibilityViewIsModal is iOS-only and hides only siblings of the view that has it; hide the content
                    // explicitly so both platforms read only the overlay.
                    accessibilityElementsHidden: open, importantForAccessibility: open ? "no-hide-descendants" : "auto", 
                    // Focus and blur bubble through the React tree, so a field in a portalled overlay reports here as well.
                    onFocusCapture: keyboardOwners ? () => keyboardOwners.claim(claimKey, true) : undefined, onBlurCapture: keyboardOwners ? () => keyboardOwners.claim(claimKey, false) : undefined, children: _jsx(KeyboardAvoidanceContext.Provider, { value: false, children: _jsx(NestedKeyboardOwnersContext.Provider, { value: null, children: _jsx(OverlayContainmentContext.Provider, { value: containment, children: children }) }) }) }), _jsx(PortalHost, { name: hostName, style: StyleSheet.absoluteFill })] }) }));
}
const styles = StyleSheet.create({
    root: { flex: 1 },
    clip: { overflow: "hidden" },
    content: { flex: 1 },
});
//# sourceMappingURL=overlay-region.js.map
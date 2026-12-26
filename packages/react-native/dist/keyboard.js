import { jsx as _jsx } from "react/jsx-runtime";
import { resolveKeyboardAvoidanceBehavior, resolveKeyboardInset, } from "@hjmds/design-contracts/components/native-platform";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Platform, View, } from "react-native";
import { useFocusedInputReveal } from "./internal/focused-input-reveal.js";
import { KeyboardGlideContext, keyboardTimingOf, keyboardUnderWay, useKeyboardGlide } from "./internal/keyboard-glide.js";
import { keyboardOverlap } from "./internal/keyboard-overlap.js";
import { RegionKeyboardOwnershipContext } from "./internal/region-keyboard-ownership.js";
/**
 * Keeps bottom actions above the keyboard. Products were each choosing
 * `KeyboardAvoidingView`'s behavior themselves and re-discovering that a
 * BottomCTA disappears under the keyboard; the platform answer is fixed, so it
 * lives in the contract and this renderer just applies it.
 */
/**
 * True inside a region that already keeps itself above the keyboard (KeyboardAvoiding, a keyboard-aware
 * Sheet or Dialog). Nested layouts skip their own avoidance: both measuring at the same keyboard event
 * would each see the full overlap and pad twice.
 */
export const KeyboardAvoidanceContext = createContext(false);
export const NestedKeyboardOwnersContext = createContext(null);
const liftOf = (overlap) => ({ inset: overlap, docked: overlap > 0 });
/**
 * Height of the keyboard overlapping `host`'s bottom edge. Padding only the real overlap keeps hosts above
 * a tab bar or toolbar from showing an empty band (2026-10-16). A keyboard claimed by a nested OverlayRegion
 * (NestedKeyboardOwnersContext, which the caller provides with `nestedOwners`) overlaps nothing of the host's own; inside
 * such a region, a keyboard the region does not own (RegionKeyboardOwnershipContext) overlaps nothing of the host's either.
 * `overlap` is the keyboard as it is. A host that moves with it lays out by `glide.layout` (keyboard-glide.ts), which
 * follows once the motion has ended; `roomLost` says what that takes from the host's content.
 * The overlap depends on the host's frame as much as on the keyboard's, so the host passes its layout changes to
 * `onHostLayout` and a shown keyboard is measured again against the new frame.
 */
export function useKeyboardAvoidanceHost(host, enabled = true, roomLost) {
    const [{ overlap, timing, event }, setLift] = useState({ overlap: 0, timing: null, event: 0 });
    // Inside an OverlayRegion that sits in an avoiding layout, only the region's own keyboard is this host's to meet.
    const region = useContext(RegionKeyboardOwnershipContext);
    // The overlap last set, read by the keyboard listeners without re-subscribing.
    const current = useRef(0);
    const claims = useRef(new Map());
    const target = useMemo(() => liftOf(overlap), [overlap]);
    const glide = useKeyboardGlide({ target, timing, event, ...(roomLost ? { roomLost } : {}) });
    const { meet: meetGlide } = glide;
    // `timing` null: the keyboard did not move, only what it means to this host (a region took it, the frame changed).
    const apply = useCallback((next, timing) => {
        const value = Math.max(0, next);
        if (value === current.current)
            return;
        current.current = value;
        setLift({ overlap: value, timing, event: meetGlide(liftOf(value), timing) });
    }, [meetGlide]);
    // Measures the shown keyboard against the host's current frame; set by the listeners below.
    const remeasure = useRef(() => { });
    const nestedOwners = useMemo(() => ({
        claim(key, focused, holds = () => true) {
            if (focused) {
                claims.current.set(key, holds);
                // Focus moved from a field of the host's into the region: the host's lift goes at once.
                apply(0, null);
            }
            else
                claims.current.delete(key);
        },
    }), [apply]);
    useEffect(() => {
        if (!enabled) {
            apply(0, null);
            return;
        }
        // iOS reports the frame before the animation, Android only after it ends;
        // subscribing to both keeps one code path for the measured height.
        const showEvent = Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow";
        const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
        // The keyboard on screen, kept until it hides: a region field whose focus arrives after the keyboard event (iOS
        // posts it before a text view's begin-editing) is met when the region takes the keyboard.
        let shown = null;
        let shownTiming = null;
        // A region whose focused field was removed (a sheet closed on its save with the field still focused) gets no blur:
        // React Native blurs the field from its unmount, and the native blur event finds no component to deliver to. The
        // claim stayed, so a field of the host's own met no keyboard of its own: the draft page's 고치기 field stayed under
        // the keyboard after a sheet in the preview was saved (2026-12-18 Utilverse QA round 19 다1). Read at each meeting.
        const claimed = () => {
            for (const [key, holds] of claims.current)
                if (!holds())
                    claims.current.delete(key);
            return claims.current.size > 0;
        };
        const yields = () => claimed() || (region !== null && !region.owns());
        const meet = (timing) => {
            if (!shown || yields()) {
                apply(0, timing);
                return;
            }
            const asked = shown;
            const frame = shown.endCoordinates;
            if (frame?.screenY === undefined || !host.current) {
                apply(frame?.height ?? 0, timing);
                return;
            }
            host.current.measureInWindow((_x, y, _width, viewHeight) => {
                // React Native answers within the call, react-native-web after it: by then the keyboard may have hidden, or gone to
                // another host, and the lift for it stayed (2026-12-24, a footer left at the height of a keyboard that was gone).
                if (shown === asked && !yields())
                    apply(keyboardOverlap(frame, y + viewHeight), timing);
            });
        };
        const show = Keyboard.addListener(showEvent, (event) => { shown = event; shownTiming = keyboardTimingOf(event); meet(shownTiming); });
        const hide = Keyboard.addListener(hideEvent, (event) => { shown = null; apply(0, keyboardTimingOf(event)); });
        // Only the region taking the keyboard re-measures. Releasing it is followed by the next field's keyboard event or
        // the hide, so focus moving between two region fields does not drop the lift for a moment.
        // The field's focus follows the keyboard event at once, so the motion joins a keyboard still on its way; beside one
        // that already stands it is the region's own.
        const unsubscribe = region?.subscribe(() => { if (region.owns() && shown)
            meet(keyboardUnderWay(shownTiming) ? shownTiming : keyboardTimingOf(shown)); });
        // A host whose frame moves under a shown keyboard meets it again. The avoiding layout around a region lifts on the
        // keyboard event (iOS posts it before the field's focus) and drops the lift when the region's field claims the
        // keyboard; the region's layout measured in between saw the frame shrunk by that lift, met no overlap and kept
        // its footer under the keyboard once the frame grew back (2026-12-18 Utilverse QA round 17, a draft's 후보 input).
        remeasure.current = () => { if (shown)
            meet(null); };
        return () => { shown = null; remeasure.current = () => { }; show.remove(); hide.remove(); unsubscribe?.(); };
    }, [apply, enabled, host, region]);
    const onHostLayout = useCallback(() => remeasure.current(), []);
    return { overlap, glide, nestedOwners, onHostLayout };
}
export function useKeyboardOverlap(host, enabled = true) {
    return useKeyboardAvoidanceHost(host, enabled).overlap;
}
/**
 * After the keyboard settles, scroll the focused input inside `scroll` into view. A shrunken ScrollView
 * does not do this by itself, so lower fields stayed hidden (2026-10-16 keyboard audit).
 * Returns an onScroll handler that tracks the offset; merge it with any host handler.
 */
export function useScrollFocusedInputIntoView(scroll, enabled = true, margin = 16) {
    return useFocusedInputReveal(scroll, { enabled, margin, mode: "keyboard" }).onScroll;
}
export function KeyboardAvoiding({ children, offset, safeAreaBottom, style }) {
    const host = useRef(null);
    const insetOf = (height) => resolveKeyboardInset(height, {
        ...(offset === undefined ? {} : { offset }),
        ...(safeAreaBottom === undefined ? {} : { safeAreaBottom }),
    });
    // Children are opaque here, and moving all of them would take a header along. A ScreenLayout inside registers its
    // footer and body with this glide; without one there is nothing to move and the padding applies at once.
    const { glide, nestedOwners, onHostLayout } = useKeyboardAvoidanceHost(host, true, (from, to) => insetOf(to.inset) - insetOf(from.inset));
    return _jsx(View, { ref: host, onLayout: onHostLayout, style: [{ paddingBottom: insetOf(glide.layout.inset) }, style], children: _jsx(NestedKeyboardOwnersContext.Provider, { value: nestedOwners, children: _jsx(KeyboardGlideContext.Provider, { value: glide.scope, children: _jsx(KeyboardAvoidanceContext.Provider, { value: true, children: children }) }) }) });
}
export function useInsideKeyboardAvoidance() { return useContext(KeyboardAvoidanceContext); }
/** Re-exported so a product does not import the contract twice for one value. */
export { resolveKeyboardAvoidanceBehavior };
//# sourceMappingURL=keyboard.js.map
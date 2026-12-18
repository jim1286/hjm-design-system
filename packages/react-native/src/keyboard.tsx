import type { ComponentRef } from "react";
import {
  keyboardTransitionDuration,
  resolveKeyboardAvoidanceBehavior,
  resolveKeyboardInset,
  type KeyboardAvoidanceDescriptor,
} from "@hjmds/design-contracts/components/native-platform";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Keyboard,
  LayoutAnimation,
  type KeyboardEvent,
  Platform,
  View,
  type ScrollView,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useFocusedInputReveal } from "./internal/focused-input-reveal.js";
import { RegionKeyboardOwnershipContext } from "./internal/region-keyboard-ownership.js";

export type KeyboardAvoidingProps = KeyboardAvoidanceDescriptor &
  Readonly<{
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
  }>;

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

/**
 * Fields inside an OverlayRegion (a contained host region such as a Utilverse mini-app preview) raise a keyboard that
 * belongs to that region: its overlays and screens meet the keyboard inside it, against the region's own frame. A
 * keyboard-avoiding layout around the region (a ScreenLayout with a footer under the preview) must then stay where it
 * is; lifting its footer as well squeezed the region between the header and a footer floating on the keyboard, and a
 * sheet open in it lost its lower fields and its button (2026-12-08 Utilverse 초안 preview, a 거래 입력 sheet).
 * The region claims the keyboard while one of its fields has focus (focus events bubble through the React tree,
 * portals included) and releases it on blur. `holds` says whether the claiming field still has focus: a field removed
 * while focused sends no blur (below), so a claim is read through it rather than kept until a release that never comes.
 */
export type NestedKeyboardOwners = Readonly<{ claim(key: object, focused: boolean, holds?: () => boolean): void }>;
export const NestedKeyboardOwnersContext = createContext<NestedKeyboardOwners | null>(null);

/**
 * Height of the keyboard overlapping `host`'s bottom edge. Padding only the real overlap keeps hosts above
 * a tab bar or toolbar from showing an empty band (2026-10-16). A keyboard claimed by a nested OverlayRegion
 * (NestedKeyboardOwnersContext, which the caller provides with `nestedOwners`) overlaps nothing of the host's own; inside
 * such a region, a keyboard the region does not own (RegionKeyboardOwnershipContext) overlaps nothing of the host's either.
 * The overlap depends on the host's frame as much as on the keyboard's, so the host passes its layout changes to
 * `onHostLayout` and a shown keyboard is measured again against the new frame.
 */
export function useKeyboardAvoidanceHost(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled = true): { overlap: number; nestedOwners: NestedKeyboardOwners; onHostLayout: () => void } {
  const [overlap, setOverlap] = useState(0);
  // Inside an OverlayRegion that sits in an avoiding layout, only the region's own keyboard is this host's to meet.
  const region = useContext(RegionKeyboardOwnershipContext);
  // The overlap last set, read by the keyboard listeners without re-subscribing.
  const current = useRef(0);
  const claims = useRef(new Map<object, () => boolean>());
  // Measures the shown keyboard against the host's current frame; set by the listeners below.
  const remeasure = useRef<() => void>(() => {});
  const nestedOwners = useMemo<NestedKeyboardOwners>(() => ({
    claim(key, focused, holds = () => true) {
      if (focused) {
        claims.current.set(key, holds);
        // Focus moved from a field of the host's into the region: the host's lift goes at once.
        current.current = 0;
        setOverlap(0);
      } else claims.current.delete(key);
    },
  }), []);
  useEffect(() => {
    if (!enabled) { current.current = 0; setOverlap(0); return; }
    // iOS reports the frame before the animation, Android only after it ends;
    // subscribing to both keeps one code path for the measured height.
    const showEvent = Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const apply = (next: number) => {
      const value = Math.max(0, next);
      // LayoutAnimation.configureNext animates the next commit of the whole app, not this host's: configured while
      // the overlap stays the same (a keyboard of a nested region, a hide with nothing lifted), it animated whatever
      // committed next. 2026-12-17 Utilverse QA: a sheet opened from a focused region field met the keyboard hide,
      // and its own relayout ran as a 200ms layout animation past its native enter motion; React Native then put
      // the panel back at its pre-enter offset (RCTViewComponentView updateLayoutMetrics re-applies the transform
      // from the stale shadow props), leaving only the scrim. Only a real change of the lift animates.
      if (value === current.current) return;
      current.current = value;
      LayoutAnimation.configureNext({ duration: keyboardTransitionDuration, update: { type: LayoutAnimation.Types.easeInEaseOut } });
      setOverlap(value);
    };
    // The keyboard on screen, kept until it hides: a region field whose focus arrives after the keyboard event (iOS
    // posts it before a text view's begin-editing) is met when the region takes the keyboard.
    let shown: KeyboardEvent | null = null;
    // A region whose focused field was removed (a sheet closed on its save with the field still focused) gets no blur:
    // React Native blurs the field from its unmount, and the native blur event finds no component to deliver to. The
    // claim stayed, so a field of the host's own met no keyboard of its own: the draft page's 고치기 field stayed under
    // the keyboard after a sheet in the preview was saved (2026-12-18 Utilverse QA round 19 다1). Read at each meeting.
    const claimed = () => {
      for (const [key, holds] of claims.current) if (!holds()) claims.current.delete(key);
      return claims.current.size > 0;
    };
    const meet = () => {
      if (!shown || claimed() || (region && !region.owns())) { apply(0); return; }
      const keyboardHeight = shown.endCoordinates?.height ?? 0;
      const keyboardTop = shown.endCoordinates?.screenY;
      if (keyboardTop === undefined || !host.current) { apply(keyboardHeight); return; }
      host.current.measureInWindow((_x, y, _width, viewHeight) => apply(Math.min(keyboardHeight, y + viewHeight - keyboardTop)));
    };
    const show = Keyboard.addListener(showEvent, (event) => { shown = event; meet(); });
    const hide = Keyboard.addListener(hideEvent, () => { shown = null; apply(0); });
    // Only the region taking the keyboard re-measures. Releasing it is followed by the next field's keyboard event or
    // the hide, so focus moving between two region fields does not drop the lift for a moment.
    const unsubscribe = region?.subscribe(() => { if (region.owns() && shown) meet(); });
    // A host whose frame moves under a shown keyboard meets it again. The avoiding layout around a region lifts on the
    // keyboard event (iOS posts it before the field's focus) and drops the lift when the region's field claims the
    // keyboard; the region's layout measured in between saw the frame shrunk by that lift, met no overlap and kept
    // its footer under the keyboard once the frame grew back (2026-12-18 Utilverse QA round 17, a draft's 후보 input).
    remeasure.current = () => { if (shown) meet(); };
    return () => { remeasure.current = () => {}; show.remove(); hide.remove(); unsubscribe?.(); };
  }, [enabled, host, region]);
  const onHostLayout = useCallback(() => remeasure.current(), []);
  return { overlap, nestedOwners, onHostLayout };
}

export function useKeyboardOverlap(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled = true): number {
  return useKeyboardAvoidanceHost(host, enabled).overlap;
}

/**
 * After the keyboard settles, scroll the focused input inside `scroll` into view. A shrunken ScrollView
 * does not do this by itself, so lower fields stayed hidden (2026-10-16 keyboard audit).
 * Returns an onScroll handler that tracks the offset; merge it with any host handler.
 */
export function useScrollFocusedInputIntoView(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, enabled = true, margin = 16) {
  return useFocusedInputReveal(scroll, { enabled, margin, mode: "keyboard" }).onScroll;
}

export function KeyboardAvoiding({ children, offset, safeAreaBottom, style }: KeyboardAvoidingProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const { overlap: height, nestedOwners, onHostLayout } = useKeyboardAvoidanceHost(host);
  const inset = resolveKeyboardInset(height, {
    ...(offset === undefined ? {} : { offset }),
    ...(safeAreaBottom === undefined ? {} : { safeAreaBottom }),
  });
  return <View ref={host} onLayout={onHostLayout} style={[{ paddingBottom: inset }, style]}><NestedKeyboardOwnersContext.Provider value={nestedOwners}><KeyboardAvoidanceContext.Provider value>{children}</KeyboardAvoidanceContext.Provider></NestedKeyboardOwnersContext.Provider></View>;
}

export function useInsideKeyboardAvoidance() { return useContext(KeyboardAvoidanceContext); }

/** Re-exported so a product does not import the contract twice for one value. */
export { resolveKeyboardAvoidanceBehavior };

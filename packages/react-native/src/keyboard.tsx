import type { ComponentRef } from "react";
import {
  keyboardTransitionDuration,
  resolveKeyboardAvoidanceBehavior,
  resolveKeyboardInset,
  type KeyboardAvoidanceDescriptor,
} from "@hjmds/design-contracts/components/native-platform";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Keyboard,
  LayoutAnimation,
  Platform,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { inputVisibilityFrame } from "./internal/field-visibility.js";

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
 * portals included) and releases it on blur.
 */
export type NestedKeyboardOwners = Readonly<{ claim(key: object, focused: boolean): void }>;
export const NestedKeyboardOwnersContext = createContext<NestedKeyboardOwners | null>(null);

/**
 * Height of the keyboard overlapping `host`'s bottom edge. Padding only the real overlap keeps hosts above
 * a tab bar or toolbar from showing an empty band (2026-10-16). A keyboard claimed by a nested OverlayRegion
 * (NestedKeyboardOwnersContext, which the caller provides with `nestedOwners`) overlaps nothing of the host's own.
 */
export function useKeyboardAvoidanceHost(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled = true): { overlap: number; nestedOwners: NestedKeyboardOwners } {
  const [overlap, setOverlap] = useState(0);
  const claims = useRef(new Set<object>());
  const nestedOwners = useMemo<NestedKeyboardOwners>(() => ({
    claim(key, focused) {
      if (focused) {
        claims.current.add(key);
        // Focus moved from a field of the host's into the region: the host's lift goes at once.
        setOverlap(0);
      } else claims.current.delete(key);
    },
  }), []);
  useEffect(() => {
    if (!enabled) { setOverlap(0); return; }
    // iOS reports the frame before the animation, Android only after it ends;
    // subscribing to both keeps one code path for the measured height.
    const showEvent = Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const apply = (next: number) => {
      LayoutAnimation.configureNext({ duration: keyboardTransitionDuration, update: { type: LayoutAnimation.Types.easeInEaseOut } });
      setOverlap(Math.max(0, next));
    };
    const show = Keyboard.addListener(showEvent, (event) => {
      if (claims.current.size > 0) { apply(0); return; }
      const keyboardHeight = event.endCoordinates?.height ?? 0;
      const keyboardTop = event.endCoordinates?.screenY;
      if (keyboardTop === undefined || !host.current) { apply(keyboardHeight); return; }
      host.current.measureInWindow((_x, y, _width, viewHeight) => apply(Math.min(keyboardHeight, y + viewHeight - keyboardTop)));
    });
    const hide = Keyboard.addListener(hideEvent, () => apply(0));
    return () => { show.remove(); hide.remove(); };
  }, [enabled, host]);
  return { overlap, nestedOwners };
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
  const offset = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    const shown = Keyboard.addListener("keyboardDidShow", () => {
      const focused = TextInput.State.currentlyFocusedInput?.();
      const input = focused ? inputVisibilityFrame(focused) : null;
      const view = scroll.current as unknown as ComponentRef<typeof View> | null;
      if (!input || !view || typeof input.measureInWindow !== "function") return;
      view.measureInWindow((_sx, scrollTop, _sw, scrollHeight) => {
        input.measureInWindow((_ix, inputTop, _iw, inputHeight) => {
          const hiddenBelow = inputTop + inputHeight - (scrollTop + scrollHeight - margin);
          const hiddenAbove = scrollTop + margin - inputTop;
          if (hiddenBelow > 0) scroll.current?.scrollTo({ y: offset.current + hiddenBelow, animated: true });
          else if (hiddenAbove > 0) scroll.current?.scrollTo({ y: Math.max(0, offset.current - hiddenAbove), animated: true });
        });
      });
    });
    return () => shown.remove();
  }, [enabled, margin, scroll]);
  return (event: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = event.nativeEvent.contentOffset.y; };
}

export function KeyboardAvoiding({ children, offset, safeAreaBottom, style }: KeyboardAvoidingProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const { overlap: height, nestedOwners } = useKeyboardAvoidanceHost(host);
  const inset = resolveKeyboardInset(height, {
    ...(offset === undefined ? {} : { offset }),
    ...(safeAreaBottom === undefined ? {} : { safeAreaBottom }),
  });
  return <View ref={host} style={[{ paddingBottom: inset }, style]}><NestedKeyboardOwnersContext.Provider value={nestedOwners}><KeyboardAvoidanceContext.Provider value>{children}</KeyboardAvoidanceContext.Provider></NestedKeyboardOwnersContext.Provider></View>;
}

export function useInsideKeyboardAvoidance() { return useContext(KeyboardAvoidanceContext); }

/** Re-exported so a product does not import the contract twice for one value. */
export { resolveKeyboardAvoidanceBehavior };

import { useCallback, useContext, useEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { Keyboard, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from "react-native";
import { inputVisibilityFrame } from "./field-visibility.js";
import { RegionKeyboardOwnershipContext } from "./region-keyboard-ownership.js";

/**
 * Keeps the focused input of one scroll host inside that host's visible viewport (the part above its fixed footer and
 * the keyboard). The viewport is measured, not computed from keyboard heights: the footer, the keyboard lift and an
 * OverlayRegion's frame are all already in that measurement.
 *
 * `keyboard` hosts (ScreenLayout, the public useScrollFocusedInputIntoView) reveal once the keyboard has shown, as since
 * the 2026-10-16 keyboard audit. `focus` hosts (a scrollable Sheet) also follow focus that moves inside them and their
 * own size changes. 2026-12-13 Utilverse restaurant-log sheet: with the keyboard already up, focusing the multi-line memo
 * field low in the body raised no keyboard event, so the body never followed and the field sat under the footer with
 * only its first line showing; nothing followed the field as it grew a line either. Focus bubbles through the React tree
 * (portals included), so the host learns of it without each field reporting; growth changes the host's content size.
 */
export type FocusedInputRevealHost = Readonly<{
  /** Tracks the scroll offset; merge with any handler of the host. */
  onScroll(event: NativeSyntheticEvent<NativeScrollEvent>): void;
  /** `focus` hosts: on a View around the scroller. Bubble phase, so the focused input is already current. */
  focusProps: Readonly<{ onFocus(): void }>;
  /** `focus` hosts: the scroller's onLayout (its viewport changed: keyboard lift, footer) and onContentSizeChange. */
  onViewportChange(): void;
}>;

export function useFocusedInputReveal(
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>,
  options: Readonly<{ enabled?: boolean; margin?: number; mode: "keyboard" | "focus" }>,
): FocusedInputRevealHost {
  const { enabled = true, margin = 16, mode } = options;
  const offset = useRef(0);
  // A `focus` host only moves for the input whose focus came through it; the keyboard event alone does not say whose
  // input it is. Comparing identities needs no blur bookkeeping, whichever order a focus switch reports blur and focus.
  const focusedInside = useRef<unknown>(null);
  // A `keyboard` host inside an OverlayRegion whose keyboard belongs to a field outside it has nothing of its own to
  // reveal: it scrolled its body by how far that outside field sat below it (2026-12-17 Utilverse draft page, the
  // preview's body jumped up when 바꾸고 싶은 점 under it took focus).
  const region = useContext(RegionKeyboardOwnershipContext);
  const reveal = useCallback(() => {
    if (!enabled || (mode === "focus" && focusedInside.current === null)) return;
    if (mode === "keyboard" && region && !region.owns()) return;
    const focused = TextInput.State.currentlyFocusedInput?.();
    if (mode === "focus" && focused !== focusedInside.current) return;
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
  }, [enabled, margin, mode, region, scroll]);
  useEffect(() => {
    if (!enabled) return;
    // After the keyboard settles; a shrunken ScrollView does not reveal its input by itself (2026-10-16 keyboard audit).
    const shown = Keyboard.addListener("keyboardDidShow", reveal);
    return () => shown.remove();
  }, [enabled, reveal]);
  return useMemo(() => ({
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = event.nativeEvent.contentOffset.y; },
    focusProps: {
      onFocus: () => { focusedInside.current = TextInput.State.currentlyFocusedInput?.() ?? null; reveal(); },
    },
    onViewportChange: reveal,
  }), [reveal]);
}

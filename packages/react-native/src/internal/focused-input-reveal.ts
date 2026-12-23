import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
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
/**
 * Whose field has the keyboard. A page also hears the keyboard of a sheet over it, and the sheet's field is inside the
 * page's scroller in both the React and the host tree, so neither tells them apart. Focus bubbles through the overlay
 * the field is in first, and that one signs it with its panel; a `keyboard` host leaves the field alone unless that panel
 * holds its scroller too. The host tree is asked and not a context: the public hook is usually called by the component
 * that renders the overlay around the scroller, which stands outside the overlay's context.
 */
const overlayInputs = new WeakMap<object, object>();
export function signOverlayInput(input: unknown, panel: unknown): void {
  if (typeof input === "object" && input !== null && typeof panel === "object" && panel !== null && !overlayInputs.has(input)) overlayInputs.set(input, panel);
}
const leavesOut = (host: unknown, node: unknown) => (host as { contains?: (node: unknown) => boolean }).contains?.(node) === false;

export type FocusedInputRevealHost = Readonly<{
  /** Tracks the scroll offset; merge with any handler of the host. */
  onScroll(event: NativeSyntheticEvent<NativeScrollEvent>): void;
  /**
   * `focus` hosts: on a View around the scroller. Bubble phase, so the focused input is already current. A `keyboard`
   * host whose viewport follows the keyboard with a motion takes it too: iOS announces the keyboard before the focus, so
   * there is no field to reveal yet when the rise starts.
   */
  focusProps: Readonly<{ onFocus(): void }>;
  /**
   * `focus` hosts: the viewport or the content changed (the keyboard lift, a field growing a line). Call it from a layout
   * effect of the commit that changed them, as well as from the scroller's onLayout and onContentSizeChange: under the
   * New Architecture the measures in a layout effect read that commit's layout synchronously, so the body scrolls in the
   * same frame as the cut. The scroll is not animated: the viewport was cut at once, and an animated catch-up left the
   * focused field hidden under the cut until it slid back (2026-12-17 Utilverse iOS 27 QA, 레시피 적기 sheet: about 0.6 s
   * from the keyboard lift, the onLayout round trip plus UIKit's scroll animation).
   */
  onViewportChange(): void;
  /** The keyboard has started to rise: scroll along with it, to where the field has to be once the viewport is cut. */
  onRise(): void;
  /** Undoes a scroll past the content's end, meant for a shorter viewport than the one that came; false if there was none. */
  returnToContent(animated: boolean): boolean;
}>;

export function useFocusedInputReveal(
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>,
  options: Readonly<{
    enabled?: boolean;
    margin?: number;
    mode: "keyboard" | "focus";
    /** How much of the viewport's end a running keyboard motion is still going to cut off (keyboard-glide.ts). */
    pendingCut?: () => number;
    /** How much of the viewport's end is covered at rest, with room for it at the content's end. */
    covered?: number;
  }>,
): FocusedInputRevealHost {
  const { enabled = true, margin = 16, mode, pendingCut, covered = 0 } = options;
  const cut = useRef({ pendingCut, covered });
  cut.current = { pendingCut, covered };
  const offset = useRef(0);
  // A `focus` host only moves for the input whose focus came through it; the keyboard event alone does not say whose
  // input it is. Comparing identities needs no blur bookkeeping, whichever order a focus switch reports blur and focus.
  const focusedInside = useRef<unknown>(null);
  // A `keyboard` host inside an OverlayRegion whose keyboard belongs to a field outside it has nothing of its own to
  // reveal: it scrolled its body by how far that outside field sat below it (2026-12-17 Utilverse draft page, the
  // preview's body jumped up when 바꾸고 싶은 점 under it took focus).
  const region = useContext(RegionKeyboardOwnershipContext);
  const reveal = useCallback((animated: boolean) => {
    if (!enabled || (mode === "focus" && focusedInside.current === null)) return;
    if (mode === "keyboard" && region && !region.owns()) return;
    const focused = TextInput.State.currentlyFocusedInput?.();
    if (mode === "focus" && focused !== focusedInside.current) return;
    const inner = scroll.current?.getInnerViewRef?.() ?? null;
    // Another screen kept mounted under this one's navigator hears the keyboard as well.
    if (mode === "keyboard" && focused && inner) {
      const panel = overlayInputs.get(focused);
      if (leavesOut(inner, focused) || (panel && leavesOut(panel, inner))) return;
    }
    const input = focused ? inputVisibilityFrame(focused) : null;
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    if (!input || !view || typeof input.measureInWindow !== "function") return;
    view.measureInWindow((_sx, scrollTop, _sw, scrollHeight) => {
      input.measureInWindow((_ix, inputTop, _iw, inputHeight) => {
        const pending = cut.current.pendingCut?.() ?? 0;
        const viewportEnd = scrollTop + scrollHeight - pending;
        const viewportBottom = viewportEnd - cut.current.covered - margin;
        const hiddenBelow = inputTop + inputHeight - viewportBottom;
        const hiddenAbove = scrollTop + margin - inputTop;
        const scrollDown = (by: number) => scroll.current?.scrollTo({ y: offset.current + by, animated });
        if (hiddenAbove > 0) {
          scroll.current?.scrollTo({ y: Math.max(0, offset.current - hiddenAbove), animated });
          return;
        }
        // A Sheet also keeps the field after the focused one in view, taken as one more field of the focused one's size,
        // as far as there is room above the focused field and content below it. With the keyboard up a sheet's body is a
        // strip between its title and its lifted footer, and the minimal reveal left the next control cut off at the
        // body's edge just above the footer while its label showed: a tap where it was pressed the footer's 저장하기
        // (Utilverse QA rounds 35–37: a 「돈 받음」 toggle, a subject chip row and a 「낼 날」 date field). Only a `focus`
        // host knows the input is its own; a `keyboard` host also hears a sheet's keyboard over it, and moving more than
        // the minimum there would scroll the page behind the sheet. A strip with no room for a second field (a 375×667
        // phone under the number pad) still shows the next field cut off: that is the screen's size, not the reveal.
        if (mode === "keyboard" || !inner) {
          if (hiddenBelow > 0) scrollDown(hiddenBelow);
          return;
        }
        const ahead = inputTop + 2 * inputHeight - viewportBottom;
        if (ahead <= 0) return;
        inner.measureInWindow((_cx, contentTop, _cw, contentHeight) => {
          const roomAbove = inputTop - (scrollTop + margin);
          const contentBelow = contentTop + contentHeight - viewportEnd;
          const by = Math.max(hiddenBelow, Math.min(ahead, roomAbove, contentBelow));
          if (by > 0) scrollDown(by);
        });
      });
    });
  }, [enabled, margin, mode, region, scroll]);
  const returnToContent = useCallback((animated: boolean) => {
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    const inner = scroll.current?.getInnerViewRef?.() ?? null;
    if (!enabled || !view || !inner || offset.current <= 0) return false;
    let returned = false;
    view.measureInWindow((_sx, scrollTop, _sw, scrollHeight) => inner.measureInWindow((_cx, contentTop, _cw, contentHeight) => {
      const past = scrollTop + scrollHeight - (contentTop + contentHeight);
      if (past <= 0.5) return;
      returned = true;
      scroll.current?.scrollTo({ y: Math.max(0, offset.current - past), animated });
    }));
    return returned;
  }, [enabled, scroll]);
  useEffect(() => {
    if (!enabled) return;
    // After the keyboard settles; a shrunken ScrollView does not reveal its input by itself (2026-10-16 keyboard audit).
    const shown = Keyboard.addListener("keyboardDidShow", () => reveal(true));
    return () => shown.remove();
  }, [enabled, reveal]);
  return useMemo(() => ({
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = event.nativeEvent.contentOffset.y; },
    focusProps: {
      // Focus moving to another field is a scroll the person follows, so it animates.
      onFocus: () => {
        if (mode === "keyboard") { if ((cut.current.pendingCut?.() ?? 0) > 0) reveal(true); return; }
        focusedInside.current = TextInput.State.currentlyFocusedInput?.() ?? null;
        reveal(true);
      },
    },
    onViewportChange: () => reveal(false),
    onRise: () => reveal(true),
    returnToContent,
  }), [mode, returnToContent, reveal]);
}

/**
 * Keeps a scroll host in step with the glide that lifts it. The scroll starts with the keyboard and aims at the cut
 * viewport; at the cut itself nothing is left to do unless the content changed on the way, or the platform would not
 * scroll past the end of the taller viewport (Android). A rise that turns back has scrolled for nothing.
 * `goal` is the keyboard being met; `viewport` names anything else that resizes the host.
 */
export function useRevealWithGlide(host: FocusedInputRevealHost, glide: Readonly<{ layout: Readonly<{ inset: number }>; rising: boolean }>, goal: number, viewport = ""): void {
  const { layout: { inset }, rising } = glide;
  const latest = useRef(host);
  latest.current = host;
  const before = useRef({ inset, rising, viewport });
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = { inset, rising, viewport };
    if (rising) latest.current.onRise();
    else if (previous.rising && previous.inset === inset) latest.current.returnToContent(true);
    else if (previous.inset !== inset ? inset > 0 : previous.viewport !== viewport) {
      if (!latest.current.returnToContent(false)) latest.current.onViewportChange();
    }
  }, [goal, inset, rising, viewport]);
}

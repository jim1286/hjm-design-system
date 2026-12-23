import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { Keyboard, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from "react-native";
import { inputVisibilityFrame } from "./field-visibility.js";
import { RegionKeyboardOwnershipContext } from "./region-keyboard-ownership.js";
import { useScrollerState } from "./scroller-state.js";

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

/** The focused field inside the scrolled content, whatever the offset, and how much of the viewport is left to show it. */
type FieldPlace = Readonly<{ input: unknown; top: number; bottom: number; room: number; contentHeight: number | null }>;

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
   * The keyboard cut the viewport. Call it from a layout effect of the commit that did: under the
   * New Architecture the measures in a layout effect read that commit's layout synchronously, so the body scrolls in the
   * same frame as the cut. The scroll is not animated: the viewport was cut at once, and an animated catch-up left the
   * focused field hidden under the cut until it slid back (2026-12-17 Utilverse iOS 27 QA, 레시피 적기 sheet: about 0.6 s
   * from the keyboard lift, the onLayout round trip plus UIKit's scroll animation).
   */
  onViewportChange(): void;
  /**
   * The layout in or around the scroller changed: call it from onContentSizeChange and onLayout. Keeps the focused field
   * in view when the change moved or resized it, or shortened the viewport, and only if it was in view until then: a
   * photo that loads while the reader has scrolled elsewhere must not pull the screen back. 2026-12-23 Spint 한마디: a
   * preview above the field grew with every line typed and pushed the field under the footer.
   */
  onLayoutChange(): void;
  /** The keyboard has started to rise: scroll along with it, to where the field has to be once the viewport is cut. */
  onRise(): void;
  /**
   * The content now starts `shift` further down than it did, before a scroller whose own edge moved with it, and the last
   * offset it can stand at is `end`. Keeps the offset, less what would hide a field that was in view behind the edge. For
   * the layout effect of that commit: the platform bounds the offset while it still has the old size of one of the two.
   */
  carryOver(shift: number, end: number): void;
  /**
   * Undoes a scroll past the content's end, meant for a shorter viewport than the one that came; false if there was none.
   * Animated, it also turns back a scroll of ours that is still on its way there. `cover` is what is about to stand over
   * the viewport's start: a field in view is brought out from behind it as well.
   */
  returnToContent(animated: boolean, cover?: number): boolean;
  /**
   * Whether the scroller has come to stand where the animated `returnToContent` leaves it. Asks for that way back only
   * where no scroll of ours is on it. On Android a new request cancels the one that runs, and is told as the end of a
   * scroll: asked at every end, it went on cancelling itself (2026-12-24 review). `stopped`: ours no longer runs.
   */
  comeBack(cover: number, stopped?: boolean): boolean;
  /** A finger drags the scroller: ours has ended, and none starts against the finger. */
  grab(): void;
  /**
   * The finger is gone. `yields`: until the next scroll of ours the content stays where it was put, as long as the
   * platform keeps it there; `comeBack` then waits for that alone and `carryOver` moves nothing.
   */
  letGo(event: NativeSyntheticEvent<NativeScrollEvent>, yields: boolean): void;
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
    /** The platform itself reveals the field when the keyboard comes up; only changes after that are followed here. */
    systemReveals?: boolean;
  }>,
): FocusedInputRevealHost {
  const { enabled = true, margin = 16, mode, pendingCut, covered = 0, systemReveals = false } = options;
  const cut = useRef({ pendingCut, covered });
  cut.current = { pendingCut, covered };
  const at = useScrollerState(scroll, () => ({
    offset: 0,
    // Where the last scroll of ours is still on its way to. Until it arrives, the field counts as standing there. Only a
    // person's own scroll moves away from it, which ends it.
    aim: null as number | null,
    place: null as FieldPlace | null,
    // A `focus` host only moves for the input whose focus came through it; the keyboard event alone does not say whose
    // input it is. Comparing identities needs no blur bookkeeping, whichever order a focus switch reports blur and focus.
    focusedInside: null as unknown,
    /** The scroller is under a finger, or stands where one has put it (`letGo`). */
    person: null as "holds" | "left" | null,
  }));
  // Also true for a host mounted while the keyboard is up (the next step of a form), which hears no event for it.
  const raised = useRef(false);
  const scrollTo = useCallback((y: number, animated: boolean) => {
    const to = Math.max(0, y), state = at();
    // Standing there already, nothing runs and nothing will be reported.
    state.aim = state.aim === null && to === state.offset ? null : to;
    if (state.person === "left") state.person = null;
    scroll.current?.scrollTo({ y: to, animated });
  }, [at, scroll]);
  // A `keyboard` host inside an OverlayRegion whose keyboard belongs to a field outside it has nothing of its own to
  // reveal: it scrolled its body by how far that outside field sat below it (2026-12-17 Utilverse draft page, the
  // preview's body jumped up when 바꾸고 싶은 점 under it took focus).
  const region = useContext(RegionKeyboardOwnershipContext);
  const measure = useCallback((read: (now: FieldPlace) => void) => {
    if (!enabled || (mode === "focus" && at().focusedInside === null)) return;
    if (mode === "keyboard" && region && !region.owns()) return;
    const focused = TextInput.State.currentlyFocusedInput?.();
    if (!focused || (mode === "focus" && focused !== at().focusedInside)) return;
    const inner = scroll.current?.getInnerViewRef?.() ?? null;
    // Another screen kept mounted under this one's navigator hears the keyboard as well.
    if (mode === "keyboard" && inner) {
      const panel = overlayInputs.get(focused);
      if (leavesOut(inner, focused) || (panel && leavesOut(panel, inner))) return;
    }
    const frame = inputVisibilityFrame(focused);
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    if (!view || typeof frame.measureInWindow !== "function") return;
    view.measureInWindow((_sx, scrollTop, _sw, scrollHeight) => {
      const room = scrollHeight - (cut.current.pendingCut?.() ?? 0) - cut.current.covered;
      const withContent = (contentTop: number, contentHeight: number | null) => {
        const report = (top: number, height: number) => read({ input: focused, top: top - contentTop, bottom: top + height - contentTop, room, contentHeight });
        frame.measureInWindow((_ix, top, _iw, height) => {
          // A field that cannot show whole with its label and support line shows the part that is written in.
          if (height > room - 2 * margin && frame !== focused) focused.measureInWindow((_fx, inputTop, _fw, inputHeight) => report(inputTop, inputHeight));
          else report(top, height);
        });
      };
      // Against the content and not the viewport: while a finger scrolls, iOS hears of the offset before the layout tree
      // that is measured here does, and the two would not add up.
      if (typeof inner?.measureInWindow === "function") inner.measureInWindow((_cx, contentTop, _cw, contentHeight) => withContent(contentTop, contentHeight));
      else withContent(scrollTop - at().offset, null);
    });
  }, [at, enabled, margin, mode, region, scroll]);
  const bringIn = useCallback((now: FieldPlace, animated: boolean, atEnd = false) => {
    at().place = now;
    const height = now.bottom - now.top;
    const { offset } = at();
    const above = offset + margin - now.top;
    const below = now.bottom - (offset + now.room - margin);
    if (height > now.room - 2 * margin) {
      // Taller than the room: the end, where writing goes on, stands at the edge. Bringing in whichever edge was out
      // would send the body to the other one at every line. A field that fills the room already is left where it is,
      // unless its end was showing and has just grown out of it.
      if (Math.abs(below) >= 0.5 && (atEnd || above <= 0 || below < 0)) scrollTo(offset + below, animated);
      return;
    }
    if (above > 0) { scrollTo(offset - above, animated); return; }
    // A Sheet also keeps the field after the focused one in view, taken as one more field of the focused one's size,
    // as far as there is room above the focused field and content below it. With the keyboard up a sheet's body is a
    // strip between its title and its lifted footer, and the minimal reveal left the next control cut off at the
    // body's edge just above the footer while its label showed: a tap where it was pressed the footer's 저장하기
    // (Utilverse QA rounds 35–37: a 「돈 받음」 toggle, a subject chip row and a 「낼 날」 date field). Only a `focus`
    // host knows the input is its own; a `keyboard` host also hears a sheet's keyboard over it, and moving more than
    // the minimum there would scroll the page behind the sheet. A strip with no room for a second field (a 375×667
    // phone under the number pad) still shows the next field cut off: that is the screen's size, not the reveal.
    const next = mode === "keyboard" || now.contentHeight === null ? 0
      : Math.min(below + height, -above, now.contentHeight - (offset + now.room + cut.current.covered));
    const by = Math.max(below, next);
    if (by > 0) scrollTo(offset + by, animated);
  }, [at, margin, mode, scrollTo]);
  const reveal = useCallback((animated: boolean) => measure(now => bringIn(now, animated)), [bringIn, measure]);
  const follow = useCallback(() => {
    if (mode === "keyboard" && !raised.current && !((cut.current.pendingCut?.() ?? 0) > 0)) return;
    measure(now => {
      const was = at().place;
      at().place = now;
      if (!was || was.input !== now.input) return;
      const same = (a: number, b: number) => Math.abs(a - b) < 0.5;
      if (same(was.top, now.top) && same(was.bottom, now.bottom) && same(was.room, now.room)) return;
      const { aim, offset } = at();
      const from = aim ?? offset;
      const endShown = was.bottom - from <= was.room + 0.5 && was.bottom > from;
      const topShown = was.top - from >= -0.5;
      // Of a field taller than the room only its end can be asked for.
      if (endShown && (topShown || was.bottom - was.top > was.room - 2 * margin)) bringIn(now, false, true);
    });
  }, [at, bringIn, margin, measure, mode]);
  const carryOver = useCallback((shift: number, end: number) => {
    const state = at(), was = state.place;
    let y = Math.min(state.offset, Math.max(0, end));
    if (state.person === "left") {
      // Not even to where it stands: it may still glide, and has moved on since it last said so.
      state.place = state.person = null;
      if (y === state.offset) return;
    } else if (was) {
      state.place = { ...was, top: was.top + shift, bottom: was.bottom + shift };
      if (was.bottom > state.offset && was.top < state.offset + was.room) y = Math.min(y, Math.max(0, was.top + shift - margin));
    }
    scrollTo(y, false);
    // What is measured next counts from here; the event of this scroll comes later, if it moved at all.
    state.offset = y;
    state.aim = null;
  }, [at, margin, scrollTo]);
  /** How far `from` is beyond where the scroller may stay. */
  const beyond = useCallback((from: number, cover: number) => {
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    const inner = scroll.current?.getInnerViewRef?.() ?? null;
    if (!enabled || !view || !inner || from <= 0) return 0;
    const { place } = at();
    let over = 0;
    // Sizes alone. Where the content stands includes the offset the platform last reported, and right after a scroll of
    // ours (`carryOver`) that is still the old one: the same excess was taken off twice (2026-12-24 review).
    view.measureInWindow((_sx, _scrollTop, _sw, scrollHeight) => inner.measureInWindow((_cx, _contentTop, _cw, contentHeight) => {
      let last = contentHeight - scrollHeight + (cut.current.pendingCut?.() ?? 0);
      if (cover > 0 && place && place.bottom > from && place.top < from + place.room) last = Math.min(last, place.top - cover - margin);
      over = from - Math.max(0, last);
    }));
    return over > 0.5 ? over : 0;
  }, [at, enabled, margin, scroll]);
  const returnToContent = useCallback((animated: boolean, cover = 0) => {
    const { aim, offset, person } = at();
    if (animated && person !== null) return false;
    const from = animated ? aim ?? offset : offset;
    const over = beyond(from, cover);
    if (over === 0) return false;
    scrollTo(from - over, animated);
    return true;
  }, [at, beyond, scrollTo]);
  const comeBack = useCallback((cover: number, stopped = false) => {
    const state = at();
    if (state.person !== null) return state.person === "left" && beyond(state.offset, 0) === 0;
    if (stopped) state.aim = null;
    return !returnToContent(true, cover) && state.aim === null;
  }, [at, beyond, returnToContent]);
  useEffect(() => {
    if (!enabled) return;
    // After the keyboard settles; a shrunken ScrollView does not reveal its input by itself (2026-10-16 keyboard audit).
    const shown = Keyboard.addListener("keyboardDidShow", () => {
      raised.current = true;
      if (systemReveals) measure(now => { at().place = now; });
      else reveal(true);
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => { raised.current = false; });
    raised.current = Keyboard.isVisible();
    return () => { shown.remove(); hidden.remove(); };
  }, [at, enabled, measure, reveal, systemReveals]);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    const state = at();
    if (state.aim !== null) {
      const left = y - state.aim;
      // Android cuts the target down to a whole pixel. Above it, no more than `beyond` lets stand counts as arrived: a
      // scroll that was still a pixel short was asked for again, and each new one began with that pixel (2026-12-24).
      if ((left > -1 && left <= 0.5) || Math.abs(left) > Math.abs(state.offset - state.aim) + 1) state.aim = null;
    }
    state.offset = y;
  }, [at]);
  return useMemo(() => ({
    onScroll,
    focusProps: {
      // Focus moving to another field is a scroll the person follows, so it animates.
      onFocus: () => {
        if (mode === "keyboard") {
          // The keyboard can be up already: focus moving between fields, or a first focus the app reports after the
          // keyboard's own events. Before it is announced there is nothing to do; its events follow.
          if (!raised.current && !((cut.current.pendingCut?.() ?? 0) > 0)) return;
          if (systemReveals) measure(now => { at().place = now; });
          else reveal(true);
          return;
        }
        at().focusedInside = TextInput.State.currentlyFocusedInput?.() ?? null;
        reveal(true);
      },
    },
    onViewportChange: () => reveal(false),
    onLayoutChange: follow,
    onRise: () => {
      const state = at();
      if (state.person === "left") state.person = null;
      reveal(true);
    },
    carryOver,
    returnToContent,
    comeBack,
    grab: () => { const state = at(); state.person = "holds"; state.aim = null; },
    letGo: (event: NativeSyntheticEvent<NativeScrollEvent>, yields: boolean) => { onScroll(event); at().person = yields ? "left" : null; },
  }), [at, carryOver, comeBack, follow, measure, mode, onScroll, returnToContent, reveal, systemReveals]);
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

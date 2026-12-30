import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import { Keyboard, Platform, StyleSheet, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from "react-native";
import { inputVisibilityFrame } from "./field-visibility.js";
import { afterMount } from "./keyboard-glide.js";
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
   * offset it can stand at is `end`. Keeps the offset, less what would newly hide a field that was in view behind the edge:
   * what had been scrolled out of it stays out. For the layout effect of that commit: the platform bounds the offset while
   * it still has the old size of one of the two.
   */
  carryOver(shift: number, end: number): void;
  /**
   * Undoes a scroll past the content's end, meant for a shorter viewport than the one that came; false if there was none.
   * Animated, it also turns back a scroll of ours that is still on its way there. `cover` is what is about to stand over
   * the viewport's start: a field in view is brought out from behind it as well.
   */
  returnToContent(animated: boolean, cover?: number): boolean;
  /**
   * Whether the scroller has come to stand where the animated `returnToContent` leaves it, and then keeps it there. Asks
   * for that way back only where no scroll of ours is on it. On Android a new request cancels the one that runs, and is
   * told as the end of a scroll: asked at every end, it went on cancelling itself (2026-12-24 review).
   */
  comeBack(cover: number): boolean;
  /** A finger may have stopped the scroll of ours that was running. */
  interrupted(): void;
  /**
   * The line of an error that has just come up. The topmost of those that came together is brought in, at the end of the
   * viewport, so its field shows above it. 2026-12-30 Utilverse QA: 저장하기 pressed with the number pad up said nothing,
   * since the choice that was missing, and why, stood under the footer. Someone who has gone on to another field, whose
   * error is about the one they left, is left there: with an input focused only a press that moved no focus counts.
   */
  onError(line: unknown): void;
  /** A finger came down anywhere in the surface: see `onError`. */
  onPressStart(): void;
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
    pressed: false,
    errors: [] as unknown[],
  }));
  // Also true for a host mounted while the keyboard is up (the next step of a form), which hears no event for it.
  const raised = useRef(false);
  /**
   * Puts the scroller at `y` at once and ends the scroll of ours that runs. A scroll without animation does not end it on
   * Android: it ran on to where the field had stood before a footer moved (2026-12-24 review). By default `y` is where the
   * scroller stands, and a scroll to that very place does nothing: iOS ignores it, also while an animated one is about to
   * leave from there, and Android starts none and reports none (2026-12-24, React Native 0.88 and a real UIScrollView). So
   * it goes by a step aside, the thinnest line there is, into the content, where neither platform cuts it off.
   */
  const halt = useCallback((y = at().offset) => {
    const view = scroll.current, state = at(), line = StyleSheet.hairlineWidth, aside = y > 0 ? Math.max(0, y - line) : line;
    // Content that fits leaves Android no step to take, and the scroll would run on once the viewport is cut (2026-12-24: a
    // Sheet with one field scrolled it out at the top). A new one of a line ends it there; it goes no further than that.
    if (Platform.OS !== "ios") view?.scrollTo({ y: aside, animated: true });
    view?.scrollTo({ y: aside, animated: false });
    // Only the start of an animated scroll ends the one before it on Android.
    view?.scrollTo({ y, animated: true });
    view?.scrollTo({ y, animated: false });
    state.aim = standsAt(state.offset, y) ? null : y;
  }, [at, scroll]);
  const scrollTo = useCallback((y: number, animated: boolean) => {
    const to = Math.max(0, y), state = at();
    if (animated && state.aim !== null && standsAt(state.offset, to)) { halt(); return; }
    // One that goes there anyway is left to run: Android cuts this one off at the end the content still has.
    if (!animated && state.aim !== null && !standsAt(state.aim, to)) { halt(to); return; }
    // Standing there already, nothing runs and nothing will be reported.
    state.aim = state.aim === null && standsAt(state.offset, to) ? null : to;
    scroll.current?.scrollTo({ y: to, animated });
  }, [at, halt, scroll]);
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
      const room = Math.max(0, scrollHeight - (cut.current.pendingCut?.() ?? 0) - cut.current.covered);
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
    // A strip lower than the margins still has the end of the field in it, or the field would count as out of view after.
    const below = now.bottom - (offset + now.room - Math.min(margin, now.room / 2));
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
    if (by > 0) { scrollTo(offset + by, animated); return; }
    // It shows where the scroller stands, but one of ours may still be on its way from before the room changed: Android
    // tells of the keyboard ahead of the commit that moves a Sheet's footer into the scroller.
    const { aim } = at();
    if (aim !== null && now.top < aim) halt();
  }, [at, halt, margin, mode, scrollTo]);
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
      const endShown = was.bottom - from <= was.room + 0.5 && was.bottom >= from;
      const topShown = was.top - from >= -0.5;
      // Of a field taller than the room only its end can be asked for.
      if (endShown && (topShown || was.bottom - was.top > was.room - 2 * margin)) bringIn(now, false, true);
    });
  }, [at, bringIn, margin, measure, mode]);
  const carryOver = useCallback((shift: number, end: number) => {
    const state = at(), was = state.place, from = state.aim ?? state.offset;
    let y = Math.min(from, Math.max(0, end));
    if (was) {
      state.place = { ...was, top: was.top + shift, bottom: was.bottom + shift };
      if (was.bottom > from && was.top < from + was.room) y = Math.min(y, Math.max(0, shift + Math.max(from, was.top - margin)));
    }
    // Not taken for arrived: an event from before it may still come, and the field would count as out of view.
    scrollTo(y, false);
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
    const { aim, offset } = at(), from = aim ?? offset;
    const over = beyond(from, cover);
    if (over === 0) return false;
    if (animated && standsAt(offset, from - over)) halt();
    else scrollTo(from - over, animated);
    return true;
  }, [at, beyond, halt, scrollTo]);
  const comeBack = useCallback((cover: number) => {
    const asked = returnToContent(true, cover);
    if (at().aim !== null) return false;
    if (!asked) halt();
    return true;
  }, [at, halt, returnToContent]);
  const showError = useCallback(() => {
    const state = at(), lines = state.errors;
    state.errors = [];
    if (state.focusedInside !== null && state.focusedInside === TextInput.State.currentlyFocusedInput?.() && !state.pressed) return;
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    const inner = scroll.current?.getInnerViewRef?.() ?? null;
    if (!view || !inner) return;
    view.measureInWindow((_sx, _sy, _sw, scrollHeight) => inner.measureInWindow((_cx, contentTop, _cw, contentHeight) => {
      let first: Readonly<{ top: number; bottom: number }> | null = null;
      for (const line of lines) {
        (line as Partial<ComponentRef<typeof View>>).measureInWindow?.((_x, y, _w, height) => {
          const top = y - contentTop;
          if (height > 0 && (first === null || top < first.top)) first = { top, bottom: top + height };
        });
      }
      const place = first as Readonly<{ top: number; bottom: number }> | null;
      if (!place) return;
      const cutOff = cut.current.pendingCut?.() ?? 0;
      const room = scrollHeight - cutOff - cut.current.covered, from = state.aim ?? state.offset;
      if (place.top >= from && place.bottom <= from + room) return;
      scrollTo(Math.min(place.bottom + margin - room, contentHeight - scrollHeight + cutOff), true);
    }));
  }, [at, margin, scroll, scrollTo]);
  const errorTask = useRef<(() => void) | null>(null);
  useEffect(() => () => errorTask.current?.(), []);
  const onError = useCallback((line: unknown) => {
    const { errors } = at();
    errors.push(line);
    // Once mounted: until then the scroller has the content's old height, and could not go to a line at its end.
    if (errors.length === 1) errorTask.current = afterMount(showError);
  }, [at, showError]);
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
  return useMemo(() => ({
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const state = at();
      if (state.aim !== null) {
        const left = y - state.aim;
        if (standsAt(y, state.aim) || Math.abs(left) > Math.abs(state.offset - state.aim) + 1) state.aim = null;
      }
      state.offset = y;
    },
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
        at().pressed = false;
        reveal(true);
      },
    },
    onViewportChange: () => reveal(false),
    onLayoutChange: follow,
    onRise: () => reveal(true),
    carryOver,
    returnToContent,
    comeBack,
    interrupted: () => { at().aim = null; },
    onError,
    onPressStart: () => { at().pressed = true; },
  }), [at, carryOver, comeBack, follow, measure, mode, onError, returnToContent, reveal, systemReveals]);
}

/**
 * Whether a scroller at `offset` has nothing left to go to `target`. Android rounds a target to a whole pixel. Above it, no
 * more than `beyond` lets stand: a scroll that was still a pixel short was asked for again, and each new one began with
 * that pixel (2026-12-24).
 */
function standsAt(offset: number, target: number): boolean {
  const left = offset - target;
  return left > -1 && left <= 0.5;
}

/**
 * What went into the scroller for a low room (a Dialog's title and actions, a Sheet's footer) leaves it again. After a
 * keyboard that turned back before it cut the surface, `held` keeps it in there until the content has scrolled back: taken
 * out at once, all of it jumped home in one frame (2026-12-24 review). Where the scroller stands is all that ends a hold.
 * The end of a scroll is not listened for: Android also tells of the end of one that was cancelled, and takes the buttons'
 * taps for as long as it is asked to tell and a scroll runs. The scroller takes no drag meanwhile: Android does not tell of
 * one the system takes away, so a surface waiting for its end could wait for ever, and one that let go under the finger
 * would move its content.
 *
 * `lead`: how far down the content the body starts. `goal`, `rising`: the keyboard motion, whose every turn asks again.
 */
export function useWayBack(host: FocusedInputRevealHost, { held, lead, goal, rising, end }: Readonly<{ held: boolean; lead?: RefObject<number>; goal: number; rising: boolean; end(): void }>) {
  const { comeBack, interrupted, onScroll } = host;
  const latest = useRef(end);
  latest.current = end;
  /** Ends the hold where letting go moves nothing. */
  const settle = useCallback(() => { if (comeBack(lead?.current ?? 0)) latest.current(); }, [comeBack, lead]);
  useLayoutEffect(() => { if (held) settle(); }, [held, settle, goal, rising]);
  return {
    settle,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => { onScroll(event); if (held) settle(); },
    // A drag from before the hold ends a scroll of ours without a word: ask anew. So may a touch in UIKit; an Android scroll
    // runs on under one.
    onScrollBeginDrag: () => { interrupted(); if (held) settle(); },
    onTouchStart: held && Platform.OS === "ios" ? () => { interrupted(); settle(); } : undefined,
  };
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
      const fit = () => { if (!latest.current.returnToContent(false)) latest.current.onViewportChange(); };
      fit();
      // Android runs a scroll before the mount it was asked with (MountItemDispatcher): the scroller is still tall and cuts
      // it off, at 0 where the content just fills it, and reports nothing. It stood as a scroll on its way, so nobody asked
      // again and the field's end stayed under the footer (2026-12-26 Spint letter). Ask once more from where it stands.
      if (Platform.OS === "android") return afterMount(() => { latest.current.interrupted(); fit(); });
    }
  }, [goal, inset, rising, viewport]);
}

import { createContext, useContext, type ComponentProps } from "react";
import { Animated, type GestureResponderHandlers, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";

/** One scroller's hold on the sheet, on the native driver throughout. */
export type BodyPull = ReturnType<typeof createBodyPull>;

function createBodyPull() {
  const offsetY = new Animated.Value(0);
  const gate = new Animated.Value(0);
  /** How far the sheet follows this scroller's top overscroll: nothing while the gate is shut. */
  const pull = Animated.multiply(
    offsetY.interpolate({ inputRange: [-1, 0], outputRange: [1, 0], extrapolateRight: "clamp" }),
    gate,
  );
  return { offsetY, gate, pull, pin: Animated.multiply(pull, -1), viewport: { height: 0 } };
}

/**
 * Lists shown together each have a pull of their own. With one for all, a list still gliding wrote its offset over that of
 * the list under the finger and shut its gate, and the sheet stayed (2026-12-24 review).
 *
 * The first scroller gets `own`, which the sheet's motion holds from the start: a sheet with one list, nearly every one,
 * never has its native nodes rebuilt. What a scroller leaves goes to the next, so there are never more than lists at once.
 */
export function createBodyPulls() {
  const own = createBodyPull();
  const free = [own], taken = new Map<string, BodyPull>();
  return {
    own,
    /** The same one for the same scroller, however often it renders. */
    of(id: string): BodyPull {
      const pull = taken.get(id) ?? free.pop() ?? createBodyPull();
      taken.set(id, pull);
      return pull;
    },
    release(id: string) {
      const pull = taken.get(id);
      if (pull && taken.delete(id)) free.push(pull);
    },
  };
}

/**
 * A Sheet whose body is not itself scrollable lends its pull-to-dismiss scroll wiring to the scrollers nested in
 * its body (an embedded SearchScreen). The sheet then reads that scroller's offset: a scrolled list scrolls back up
 * instead of dragging the sheet, and only a pull that starts at the list's top moves the sheet.
 *
 * 2026-10-30: Spint's city sheet nested SearchScreen's own ScrollView inside a plain Sheet body. The body responder
 * could not see the list offset, so pulling a scrolled list back up moved the list and the sheet together
 * (reproduced on the iOS 27 simulator).
 */
export type SheetBodyScroll = Readonly<{
  /** A scroller's own part, by its `useId`. `join` it from a layout effect; `release` it when it is gone for good. */
  pulls: Pick<ReturnType<typeof createBodyPulls>, "of" | "release"> & Readonly<{ join(pull: BodyPull): void }>;
  /** Spread on the nested `Animated.ScrollView`. */
  scrollProps(pull: BodyPull): Pick<ComponentProps<typeof Animated.ScrollView>, "onLayout" | "scrollEventThrottle" | "scrollEnabled" | "onScrollBeginDrag" | "onScrollEndDrag">;
  /**
   * A native scroll event into the sheet, of the caller's own: ask for it once and keep it. `heard` is called after the
   * sheet. It was one event for every scroller, with listeners added to it. Each then heard of the others' scrolling, and
   * React Native keeps only the last view an event was attached to (2026-12-24 review).
   */
  scrollEvent(pull: BodyPull, heard?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void): ReturnType<typeof Animated.event>;
  /** Spread on a View wrapping the scroller: carries Android's pull responder. */
  wrapperProps: GestureResponderHandlers;
  /**
   * A touch on the scroller begins, which stands at `offset`. The scroller says it itself: more than one can take turns in
   * one open sheet (tabs), and what the sheet last heard may be about another.
   */
  startTouch(offset: number): void;
}>;

export const SheetBodyScrollContext = createContext<SheetBodyScroll | null>(null);

export function useSheetBodyScroll(): SheetBodyScroll | null {
  return useContext(SheetBodyScrollContext);
}

/**
 * True where the nearest ground is a Sheet's body, so a scroller there is one the sheet's pull to dismiss answers to. An
 * overlay opened from the sheet ends it, unlike SheetScrollOwnershipContext, which only says whom a touch must hold.
 */
export const SheetBodyContext = createContext(false);

/** Present even below a scrollable Sheet: an inner input must prevent its outer body from dragging. */
export const SheetScrollOwnershipContext = createContext<Readonly<{ keepScroll(): void }> | null>(null);

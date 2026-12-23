import { createContext, useContext, type ComponentProps } from "react";
import type { Animated, GestureResponderHandlers, NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/**
 * A Sheet whose body is not itself scrollable lends its pull-to-dismiss scroll wiring to the one scroller nested in
 * its body (an embedded SearchScreen). The sheet then reads that scroller's offset: a scrolled list scrolls back up
 * instead of dragging the sheet, and only a pull that starts at the list's top moves the sheet.
 *
 * 2026-10-30: Spint's city sheet nested SearchScreen's own ScrollView inside a plain Sheet body. The body responder
 * could not see the list offset, so pulling a scrolled list back up moved the list and the sheet together
 * (reproduced on the iOS 27 simulator).
 */
export type SheetBodyScroll = Readonly<{
  /** Spread on the nested `Animated.ScrollView`. */
  scrollProps: Pick<ComponentProps<typeof Animated.ScrollView>, "onLayout" | "scrollEventThrottle" | "scrollEnabled" | "onScrollBeginDrag" | "onScrollEndDrag">;
  /**
   * A native scroll event into the sheet, of the caller's own: ask for it once and keep it. `heard` is called after the
   * sheet. It was one event for every scroller, with listeners added to it. Each then heard of the others' scrolling, and
   * React Native keeps only the last view an event was attached to (2026-12-24 review).
   */
  scrollEvent(heard?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void): ReturnType<typeof Animated.event>;
  /** Pins the scroller's content to the sheet while an iOS top overscroll moves the sheet. */
  contentStyle: ComponentProps<typeof Animated.View>["style"];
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

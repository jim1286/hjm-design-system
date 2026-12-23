import { isWebRenderer } from "./web-a11y.js";

type Direction = "ltr" | "rtl";

/*
 * Offsets of a horizontal ScrollView that carries the reading direction itself. Such a row opens at its reading start and
 * keeps a short row there on iOS and Android, which a left-to-right scroller around a right-to-left row does not. In a
 * right-to-left row their `contentOffset.x` and `scrollTo({ x })` still count from the physical left edge (React Native
 * 0.88: RCTScrollViewComponentView, ReactHorizontalScrollView), and no scroll event tells the opening position. So rows
 * remember the distance from the reading start, which also survives a change of either width. A browser counts down from 0.
 */

/** Distance scrolled from the reading start, from a scroll event's `x`. */
export function readingScrollOffset(x: number, contentWidth: number, viewport: number, direction: Direction): number {
  if (direction === "ltr") return x;
  return Math.max(0, isWebRenderer ? -x : contentWidth - viewport - x);
}

/** Left edge of the viewport in content coordinates, where `onLayout` measures the items. Negative in a short right-to-left row. */
export function physicalScrollOffset(reading: number, contentWidth: number, viewport: number, direction: Direction): number {
  if (direction === "ltr") return reading;
  const room = contentWidth - viewport;
  return room - Math.min(reading, Math.max(0, room));
}

/** The `x` for `scrollTo` that puts the viewport's left edge at `physical`. */
export function scrollToX(physical: number, contentWidth: number, viewport: number, direction: Direction): number {
  return direction === "rtl" && isWebRenderer ? physical - (contentWidth - viewport) : physical;
}

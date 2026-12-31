"use client";

import type { FocusEvent } from "react";
import { revealInScroller } from "./reveal-in-scroller.js";

/**
 * `onFocus` of a row that scrolls sideways: brings the control reached by key whole into view. Chromium scrolls only to a
 * control that is fully out of sight and leaves one that is half cut where it is. Focus from a press is left alone, or the
 * control would move from under the pointer before the click lands.
 */
export function revealFocused(event: FocusEvent<HTMLElement>): void {
  if (event.target !== event.currentTarget && event.target.matches(":focus-visible")) revealInScroller(event.currentTarget, event.target, "inline");
}

"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, type MouseEvent, type RefObject } from "react";
import { pointerTravelled, trackPointerTravel } from "./pointer-travel.js";

/**
 * The smallest scroll of `scroller` alone that brings `item` whole inside its content box: the padding (and any
 * `scroll-padding`) stays clear, so the item's corners and ring are never cut and the ends of the content reach their
 * resting place. `scrollIntoView` would also move the page and stop at the padding's outer edge. An item larger than that box
 * shows its reading start, as `resolveScrollRevealOffset` does on Native. `rest` asks for the content's own end instead,
 * where a heading above the first row shows too, as long as the item is still whole there.
 */
function revealDistance(scroller: HTMLElement, item: Element, axis: "inline" | "block", rest?: "start" | "end"): number {
  const style = getComputedStyle(scroller), frame = scroller.getBoundingClientRect(), bounds = item.getBoundingClientRect();
  const block = axis === "block";
  // An opening popup is still scaled down; scroll offsets are in its own, unscaled pixels.
  const scale = (block ? frame.height / scroller.offsetHeight : frame.width / scroller.offsetWidth) || 1;
  const origin = block ? frame.top + scroller.clientTop * scale : frame.left + scroller.clientLeft * scale;
  const start = ((block ? bounds.top : bounds.left) - origin) / scale;
  const end = ((block ? bounds.bottom : bounds.right) - origin) / scale;
  const room = (...values: string[]) => Math.max(...values.map((value) => Number.parseFloat(value) || 0));
  const near = block ? room(style.paddingTop, style.scrollPaddingTop) : room(style.paddingLeft, style.scrollPaddingLeft);
  const far = block ? scroller.clientHeight - room(style.paddingBottom, style.scrollPaddingBottom)
    : scroller.clientWidth - room(style.paddingRight, style.scrollPaddingRight);
  if (rest) {
    const toRest = (rest === "start" ? 0 : scroller.scrollHeight - scroller.clientHeight) - scroller.scrollTop;
    // scrollHeight is a whole number while rows may not be.
    if (start - toRest >= near - 1 && end - toRest <= far + 1) return toRest;
  }
  if (end - start > far - near) return !block && style.direction === "rtl" ? end - far : start - near;
  return start < near ? start - near : end > far ? end - far : 0;
}

export function revealInScroller(scroller: HTMLElement, item: Element, axis: "inline" | "block", rest?: "start" | "end"): void {
  const distance = revealDistance(scroller, item, axis, rest);
  if (distance) scroller.scrollBy({ [axis === "block" ? "top" : "left"]: distance, behavior: "instant" });
}

/**
 * Keeps the chosen option of a sideways-scrolling row in view. It is brought in when the choice or the options change, by
 * value: products build `items` inline, and a new array must not undo the reader's own scroll. Sizes also change under the
 * same values (a longer name, a count, a narrower screen); the option then stays in view only if it was before, which is
 * noted as the row scrolls because a ResizeObserver reports after the fact. Returns the same reveal for a focused option.
 */
export function useChosenInRail(scroller: RefObject<HTMLElement | null>, enabled: boolean, value: string | null, items: readonly Readonly<{ value: string }>[]): (option: Element | null) => void {
  const inView = useRef(true);
  const chosen = () => scroller.current?.querySelector('[data-state="checked"]') ?? null;
  const reveal = (option: Element | null) => {
    if (enabled && scroller.current && option) revealInScroller(scroller.current, option, "inline");
  };
  const order = items.map((item) => item.value).join("\n");
  useLayoutEffect(() => { inView.current = true; reveal(chosen()); }, [value, order, enabled]);
  useLayoutEffect(() => {
    const rail = scroller.current;
    if (!enabled || !rail || typeof ResizeObserver === "undefined") return;
    const note = () => {
      const option = chosen();
      if (option && rail.clientWidth > 0) inView.current = Math.abs(revealDistance(rail, option, "inline")) < 1;
    };
    const size = () => `${rail.clientWidth}:${rail.scrollWidth}`;
    let settled = size();
    const observer = new ResizeObserver(() => { settled = size(); if (inView.current) reveal(chosen()); else note(); });
    // A scroll event can land between a new size and its observer (an earlier reveal or focus still being reported). What it
    // finds then is the size's doing, not the reader's.
    const scrolled = () => { if (size() === settled) note(); };
    observer.observe(rail);
    for (const option of rail.firstElementChild?.children ?? []) observer.observe(option);
    rail.addEventListener("scroll", scrolled, { passive: true });
    return () => { observer.disconnect(); rail.removeEventListener("scroll", scrolled); };
  }, [items, enabled]);
  return reveal;
}

/** Brings a row of a popup list into view; the first and last rows also show what stands beyond them. */
export function revealRow(scroller: HTMLElement, row: Element): void {
  const rows = scroller.querySelectorAll(':is([role="option"], [role^="menuitem"]):not([aria-disabled="true"], :disabled)');
  revealInScroller(scroller, row, "block", row === rows[0] ? "start" : row === rows[rows.length - 1] ? "end" : undefined);
}

/**
 * Keeps the active row of a popup list in view while DOM focus stays on its input or trigger (`aria-activedescendant`), which
 * the browser does not do. `placed` is whether the list is mounted with its first position and height: measured before that,
 * nothing scrolls. It is not the height itself, which changes as the page scrolls and would undo the reader's own scroll.
 * `place` is the row's place among primitives (its index, whether rows are hidden while loading), for a row that moves or
 * comes back under the same id. `pointedAt` is the question a row's `onMouseMove` asks before it becomes the active row:
 * true when the pointer moved onto it, false when a scroll or an opening list brought the row under a resting pointer. The
 * row the pointer picked is not brought into view: a list must not move under the pointer. `followKey` is called with every
 * key that chooses a row: Home on the row that is already active changes nothing, yet the reader may have scrolled it away.
 */
export function useActiveRowInView(activeId: string | undefined, placed: boolean, place?: string | number | boolean): Readonly<{ pointedAt: (event: MouseEvent, rowId: string) => boolean; followKey: () => void }> {
  const pointed = useRef<string | undefined>(undefined);
  const [keys, countKey] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    const row = activeId === undefined || !placed ? null : document.getElementById(activeId);
    const list = row?.closest<HTMLElement>('[role="listbox"], [role="menu"]');
    if (row && list && pointed.current === activeId) return;
    pointed.current = undefined;
    if (!row || !list) return;
    revealRow(list, row);
  }, [activeId, placed, place, keys]);
  useEffect(trackPointerTravel, []);
  const pointedAt = useCallback((event: MouseEvent, rowId: string) => {
    if (!pointerTravelled(event)) return false;
    pointed.current = rowId;
    return true;
  }, []);
  // Counted, not scrolled at once: the key's own choice is committed together with it.
  const followKey = useCallback(() => { pointed.current = undefined; countKey(); }, []);
  return { pointedAt, followKey };
}

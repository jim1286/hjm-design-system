import type { PointerEventHandler } from "react";

/**
 * Whether the point lies in the card's edge at rest. A pressed card is drawn smaller around its own centre, and the card
 * is what shrinks also when the press is on the activator that covers it.
 */
function withinRestingEdge(target: Element, x: number, y: number): boolean {
  const card = target.closest(".hjm-card") ?? target;
  const { left, top, width, height } = card.getBoundingClientRect();
  const scale = Number.parseFloat(getComputedStyle(card).scale) || 1;
  return Math.abs(x - (left + width / 2)) <= width / scale / 2 && Math.abs(y - (top + height / 2)) <= height / scale / 2;
}

/**
 * A pressed card shrinks and clips its content, so nothing can hold its outer pixels as the buttons' pseudo-element
 * does. Capturing the mouse keeps the click on the card wherever the button is let go inside its original edge; touch
 * pointers are captured by the browser already. Capture also sends the card a click when the button is let go elsewhere,
 * which is how a person takes a press back, so that click is dropped.
 */
export function holdPressTarget<T extends Element = HTMLElement>(own?: PointerEventHandler<T>): PointerEventHandler<T> {
  return (event) => {
    own?.(event);
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const target: Element = event.currentTarget;
    const { pointerId } = event;
    target.setPointerCapture(pointerId);
    const press = new AbortController();
    target.addEventListener("lostpointercapture", () => press.abort(), { signal: press.signal });
    target.addEventListener("pointerup", (up) => {
      const { clientX, clientY, pointerId: released } = up as PointerEvent;
      if (released !== pointerId || withinRestingEdge(target, clientX, clientY)) return;
      const drop = (click: Event) => { click.preventDefault(); click.stopImmediatePropagation(); };
      target.addEventListener("click", drop, { capture: true, once: true });
      // The click follows in the same task; without one, the next real click must not be the one dropped.
      setTimeout(() => target.removeEventListener("click", drop, { capture: true }));
    }, { signal: press.signal });
  };
}

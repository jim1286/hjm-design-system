import type { PointerEventHandler } from "react";

/**
 * A pressed card shrinks and clips its content, so nothing can hold its outer pixels as the buttons' pseudo-element
 * does. Capturing the mouse keeps the click on the card wherever the button is let go inside its original edge; touch
 * pointers are captured by the browser already.
 */
export function holdPressTarget<T extends Element = HTMLElement>(own?: PointerEventHandler<T>): PointerEventHandler<T> {
  return (event) => {
    own?.(event);
    if (event.pointerType === "mouse" && event.button === 0) event.currentTarget.setPointerCapture(event.pointerId);
  };
}

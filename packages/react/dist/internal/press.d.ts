import type { PointerEventHandler } from "react";
/**
 * A pressed card shrinks and clips its content, so nothing can hold its outer pixels as the buttons' pseudo-element
 * does. Capturing the mouse keeps the click on the card wherever the button is let go inside its original edge; touch
 * pointers are captured by the browser already. Capture also sends the card a click when the button is let go elsewhere,
 * which is how a person takes a press back, so that click is dropped.
 */
export declare function holdPressTarget<T extends Element = HTMLElement>(own?: PointerEventHandler<T>): PointerEventHandler<T>;
//# sourceMappingURL=press.d.ts.map
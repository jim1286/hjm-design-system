import type { FocusEvent } from "react";
/**
 * `onFocus` of a row that scrolls sideways: brings the control reached by key whole into view. Chromium scrolls only to a
 * control that is fully out of sight and leaves one that is half cut where it is. Focus from a press is left alone, or the
 * control would move from under the pointer before the click lands.
 */
export declare function revealFocused(event: FocusEvent<HTMLElement>): void;
//# sourceMappingURL=reveal-focused.d.ts.map
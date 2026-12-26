import type { MouseEvent as ReactMouseEvent } from "react";
/** Follows the pointer over the whole page, so a popup knows where it rested before opening. Run once per mounted list. */
export declare function trackPointerTravel(): void;
/** For `onMouseMove` of a row: true when the reader moved the pointer, false when the row came to a resting one. */
export declare function pointerTravelled(event: ReactMouseEvent): boolean;
//# sourceMappingURL=pointer-travel.d.ts.map
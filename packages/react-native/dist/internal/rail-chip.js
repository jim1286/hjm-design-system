import { createContext } from "react";
/**
 * The widest a chip may get on the sideways-scrolling row around it, or null outside one. Such a row gives its children
 * no width to stop at, so the row has to say it. An overlay opened from the row starts over with null.
 */
export const RailChipWidthContext = createContext(null);
//# sourceMappingURL=rail-chip.js.map
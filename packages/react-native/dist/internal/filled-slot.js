import { createContext } from "react";
/**
 * True directly inside a slot that its row stretched to the tallest neighbour (CollectionRail items). React Native
 * stretches the slot, not what is in it, so a Surface or Card reads this and grows into the height. Surface
 * turns it off for its own content, which is not that slot.
 */
export const FilledSlotContext = createContext(false);
//# sourceMappingURL=filled-slot.js.map
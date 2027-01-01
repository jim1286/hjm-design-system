import { createContext, useContext } from "react";
// Apart from the theme context, and always one stable function per provider, so a product that passes a new callback on
// each render re-renders no control (2027-01-01).
export const HapticsContext = createContext(() => undefined);
/** Call only where a person changed a value or crossed a threshold: never on a plain press, a mount or a prop change. */
export function useHaptics() {
    return useContext(HapticsContext);
}
//# sourceMappingURL=haptics.js.map
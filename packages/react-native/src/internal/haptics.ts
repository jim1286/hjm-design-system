import type { HapticIntent } from "@hjmds/design-contracts/components/native-platform";
import { createContext, useContext } from "react";

/** Plays the product's haptic for an intent; silent until a HjmNativeProvider above is given `haptics`. */
export type PlayHaptic = (intent: HapticIntent) => void;

// Apart from the theme context, and always one stable function per provider, so a product that passes a new callback on
// each render re-renders no control (2027-01-01).
export const HapticsContext = createContext<PlayHaptic>(() => undefined);

/** Call only where a person changed a value or crossed a threshold: never on a plain press, a mount or a prop change. */
export function useHaptics(): PlayHaptic {
  return useContext(HapticsContext);
}

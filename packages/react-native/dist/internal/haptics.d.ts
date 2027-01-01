import type { HapticIntent } from "@hjmds/design-contracts/components/native-platform";
/** Plays the product's haptic for an intent; silent until a HjmNativeProvider above is given `haptics`. */
export type PlayHaptic = (intent: HapticIntent) => void;
export declare const HapticsContext: import("react").Context<PlayHaptic>;
/** Call only where a person changed a value or crossed a threshold: never on a plain press, a mount or a prop change. */
export declare function useHaptics(): PlayHaptic;
//# sourceMappingURL=haptics.d.ts.map
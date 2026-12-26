import { type SpinWheelItem } from "@hjmds/design-contracts/components/spin-wheel";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { SpinWheelItem };
export type SpinWheelProps = Readonly<{
    /** Accessible name of the wheel. The product announces the result. */
    label: string;
    /** 2–24 slices, clockwise from the pointer. */
    items: readonly SpinWheelItem[];
    /** The result the product already drew, or `null` before the first spin. */
    resultId: string | null;
    /** A new key spins the wheel to `resultId`. The first key rests there without a spin. */
    spinKey: string;
    /** Once each spin stops (at once when it does not animate): show the result and play the haptic here, not before. */
    onSettle?: () => void;
    /** `none` lands at once. */
    motion?: "system" | "none";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * SpinWheel (beta): named slices that turn and stop with the drawn result under the pointer. The product decides the
 * result and stores it; the wheel only shows it. Reduced motion, `motion="none"` and an inactive app land at once.
 */
export declare function SpinWheel({ label, items, resultId, spinKey, onSettle, motion, layoutStyle }: SpinWheelProps): import("react").JSX.Element;
//# sourceMappingURL=spin-wheel.d.ts.map
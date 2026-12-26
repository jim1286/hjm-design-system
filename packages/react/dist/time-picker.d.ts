import { type Ref } from "react";
import { type TimePickerHandle, type TimePickerOptions } from "@hjmds/design-contracts/components/time-picker";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { TimePickerHandle } from "@hjmds/design-contracts/components/time-picker";
export type TimePickerProps = TimePickerOptions & Readonly<{
    ref?: Ref<TimePickerHandle>;
    layoutStyle?: HjmCompositionStyleProp;
    className?: string;
}>;
/** One draft and one confirmation for every column. Inline mode delegates confirmation to its form. */
export declare function TimePicker({ ref, ...given }: TimePickerProps): import("react").JSX.Element;
//# sourceMappingURL=time-picker.d.ts.map
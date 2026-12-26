import { type Ref } from "react";
import { type TimePickerHandle, type TimePickerOptions } from "@hjmds/design-contracts/components/time-picker";
import { type SheetProps } from "./overlays.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { TimePickerHandle } from "@hjmds/design-contracts/components/time-picker";
export type TimePickerProps = TimePickerOptions & Readonly<{
    ref?: Ref<TimePickerHandle>;
    layoutStyle?: HjmCompositionStyleProp;
    safeAreaInsets?: SheetProps["safeAreaInsets"];
}>;
export declare function TimePicker({ selectionStyle, ref, ...given }: TimePickerProps): import("react").JSX.Element;
//# sourceMappingURL=time-picker.d.ts.map
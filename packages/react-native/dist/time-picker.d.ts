import { type Ref } from "react";
import { type TimePickerHandle, type TimePickerOptions } from "@hjmds/design-contracts/components/time-picker";
import { type SheetProps } from "./overlays.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { TimePickerHandle } from "@hjmds/design-contracts/components/time-picker";
export type TimePickerProps = TimePickerOptions & Readonly<{
    ref?: Ref<TimePickerHandle>;
    layoutStyle?: HjmCompositionStyleProp;
    safeAreaInsets?: SheetProps["safeAreaInsets"];
    /** `hidden` leaves out the large time over the columns, for a product that draws it itself (unreleased, 2027-01-01 Unairplane). */
    readoutVisibility?: "visible" | "hidden";
}>;
export declare function TimePicker({ selectionStyle, ref, readoutVisibility, ...given }: TimePickerProps): import("react").JSX.Element;
//# sourceMappingURL=time-picker.d.ts.map
import { type SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
export type SheetStepsProps<Id extends string = string> = Readonly<{
    /** Every step in order; the order decides which way the content slides. */
    steps: readonly SheetStep<Id>[];
    step: Id;
    /** Omitted on the first step and on a finished one. */
    back?: Readonly<{
        label: string;
        onPress: () => void;
        disabled?: boolean;
    }>;
    /** The current step's content only. */
    children: ReactNode;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** The steps of one task inside an open Sheet. The product owns the step, its data and the sheet's footer action. */
export declare function SheetSteps<Id extends string = string>({ steps, step, back, children, layoutStyle }: SheetStepsProps<Id>): import("react").JSX.Element;
//# sourceMappingURL=sheet-steps.d.ts.map
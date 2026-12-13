import { type ComposeStepsAccessibleName, type StepStatus, type StepsDescriptor, type StepsPresentation, type StepsStatusLabels } from "@hjmds/design-contracts/components/steps";
import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type StepsProps<Id extends string = string> = Readonly<{
    descriptor: StepsDescriptor<Id>;
    statusLabels: StepsStatusLabels;
    composeAccessibleName: ComposeStepsAccessibleName;
    presentation?: StepsPresentation;
    /** Required localized toggle label for compact presentation. */
    overviewLabel?: string;
    /** Vertical-only slot. Keep drafts in the product's controlled state. */
    renderStepContent?: (id: Id) => ReactNode;
    /**
     * Vertical-only slot at the end of a step's row, beside its label: a short value of that step, such as the time
     * spent on the current one. Return null for steps without one. It stays its own accessibility element (the row's
     * name is the step), so give it its own label. Added 2026-12-08 for Utilverse 만들기, whose timer sat in
     * `renderStepContent` as a separate block under the step it measured.
     */
    renderStepTrailing?: (id: Id) => ReactNode;
    /**
     * `visible` (default) draws each step's status word ("완료", "진행 중") under its label in vertical rows and the compact
     * header. `hidden` leaves it to the mark and the label, for steps whose wording already says it ("정했어요" ·
     * "그리고 있어요"); the status stays in each step's accessibility hint either way (2026-12-08 Utilverse 만들기:
     * "완료 / 진행 중 / 대기" under every step repeated the check mark, the highlighted number and the wording).
     */
    statusLabelVisibility?: "visible" | "hidden";
    renderMark?: (status: StepStatus, position: number) => ReactNode;
    onStepPress?: (id: Id) => void;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** All presentations share one resolver: changing the layout never skips form validation. */
export declare function Steps<Id extends string>({ descriptor, statusLabels, composeAccessibleName, presentation, overviewLabel, renderStepContent, renderStepTrailing, renderMark, onStepPress, statusLabelVisibility, layoutStyle }: StepsProps<Id>): import("react").JSX.Element;
//# sourceMappingURL=steps.d.ts.map
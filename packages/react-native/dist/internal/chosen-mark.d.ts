/**
 * The chosen mark (selectionTreatmentContract.chosen, 2026-12-08): the trailing brand check that ListRow, Select,
 * Combobox and Menu draw for the value the user picked. Rows of a selectable set render it unchosen too, so the empty
 * box keeps choosing from moving trailing content or rewrapping the label. Decorative: the row's own
 * `accessibilityState` (selected / checked) is what assistive tech announces. A check is not a direction mark, so it
 * does not mirror in RTL (same rule as `selection-mark.tsx`). Not named `SelectionMark`: that is the checkbox box.
 */
export declare function ChosenMark({ selected, followsTrailing, rowGap, markTestID }: Readonly<{
    selected: boolean;
    /** A trailing value precedes the mark: it sits the tighter mark gap after it instead of the row's own gap. */
    followsTrailing?: boolean;
    /** The containing row's gap, which `followsTrailing` replaces. */
    rowGap?: number;
    /** testID of the mark's View (named apart from `testID` so a test query finds the View, not this component). */
    markTestID?: string;
}>): import("react").JSX.Element;
//# sourceMappingURL=chosen-mark.d.ts.map
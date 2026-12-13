/**
 * The chosen mark (selectionTreatmentContract.chosen, 2026-12-08): the trailing brand check that ListRow, Select,
 * Combobox and Menu draw for the value the user picked. Rows of a selectable set render it unchosen too, so the empty
 * box keeps choosing from moving trailing content or rewrapping the label. Decorative: the row's own state
 * (aria-selected / aria-checked / aria-pressed / aria-current) is what assistive tech announces. Not named
 * `SelectionMark` because TransferList and Native already use that name for the checkbox box.
 */
export declare function ChosenMark({ selected, className }: Readonly<{
    selected: boolean;
    className?: string;
}>): import("react").JSX.Element;
//# sourceMappingURL=chosen-mark.d.ts.map
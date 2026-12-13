"use client";

import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
import { classNames } from "../internal.js";
import { Icon } from "../supplemental-display.js";

/**
 * The chosen mark (selectionTreatmentContract.chosen, 2026-12-08): the trailing brand check that ListRow, Select,
 * Combobox and Menu draw for the value the user picked. Rows of a selectable set render it unchosen too, so the empty
 * box keeps choosing from moving trailing content or rewrapping the label. Decorative: the row's own state
 * (aria-selected / aria-checked / aria-pressed / aria-current) is what assistive tech announces. Not named
 * `SelectionMark` because TransferList and Native already use that name for the checkbox box.
 */
export function ChosenMark({ selected, className }: Readonly<{ selected: boolean; className?: string }>) {
  const { mark } = selectionTreatmentContract.chosen;
  return (
    <span className={classNames("hjm-selection-check", className)} aria-hidden="true">
      {selected ? <Icon name={mark.icon} size={mark.glyph} weight={mark.weight} /> : null}
    </span>
  );
}

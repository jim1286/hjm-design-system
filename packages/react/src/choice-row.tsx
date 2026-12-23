"use client";

import { useState, type ReactNode } from "react";
import { resolveChoiceRow, type ChoiceRowItem as ChoiceRowItemContract } from "@hjmds/design-contracts/choice-row";
import { selectionGroupRecipe, type ListRowDensity } from "@hjmds/design-contracts/recipes";
import { List } from "./advanced-display.js";
import { ListRow, type ListRowLeadingIcon } from "./display.js";
import { Stack, Text } from "./layout.js";
import { Sheet } from "./overlays.js";
import { Icon } from "./supplemental-display.js";

/**
 * A choice. `leading` is the product picture for that choice (theme artwork, flag); the sheet draws it in the
 * recipe-owned box (choiceRowRecipe.itemLeading) and the row shows the confirmed choice's picture unless the row
 * gets its own `leading` (2026-10-23 utilverse shell theme row).
 */
export type ChoiceRowItem<Value extends string = string> = ChoiceRowItemContract<Value> & Readonly<{ leading?: ReactNode }>;
/** A synchronous save closes the sheet at once. Only an async save can fail inside the sheet, so only it needs
 * `errorLabel`; a rejected promise keeps the sheet open with that message (2026-10-23 product adoption). */
export type ChoiceRowSave<Value extends string = string> =
  | Readonly<{ onValueChange: (value: Value) => void; errorLabel?: never }>
  | Readonly<{ onValueChange: (value: Value) => Promise<void>; errorLabel: string }>;
export type ChoiceRowProps<Value extends string = string> = ChoiceRowSave<Value> & Readonly<{
  title: string;
  items: readonly ChoiceRowItem<Value>[];
  /** The product-confirmed value; update it only after the save succeeds. */
  value: Value | null;
  closeLabel: string;
  sheetTitle?: string;
  sheetDescription?: string;
  placeholder?: string;
  /** Row picture; defaults to the confirmed item's `leading`. */
  leading?: ReactNode;
  /**
   * The row's Lucide mark drawn by ListRow (`ListRow leadingIcon`), so a ChoiceRow carries the same colour plate as the
   * settings rows around it (2026-12-07 Utilverse settings page). Exclusive with `leading`; item pictures stay in the sheet.
   */
  leadingIcon?: ListRowLeadingIcon;
  /** Replaces the down arrow that says the row opens its choices; `null` leaves the end empty. */
  trailing?: ReactNode;
  /** ListRow density, so the row matches the surrounding settings rows. */
  density?: ListRowDensity;
  disabled?: boolean;
  loading?: boolean;
  /**
   * Controlled sheet state, both or neither. The row still opens the sheet through `onOpenChange(true)`; the host
   * passes them to close the sheet itself, as when its screen loses focus (2026-12-07 Utilverse settings: the theme
   * and language sheets are modals above the navigator and stayed over the next route, and only the screen, not
   * ChoiceRow, knows it left). A host close does not cancel a save that is already running.
   */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}>;

export function ChoiceRow<Value extends string = string>(props: ChoiceRowProps<Value>) {
  const { title, items, value, closeLabel, errorLabel, sheetTitle, sheetDescription, placeholder, leading, trailing, density, disabled = false, loading = false } = props;
  const { selected, valueLabel } = resolveChoiceRow({ title, items, value, ...(placeholder === undefined ? {} : { placeholder }) });
  if (!closeLabel.trim() || (errorLabel !== undefined && !errorLabel.trim())) throw new TypeError("ChoiceRow text must not be empty");
  if ((props.open === undefined) !== (props.onOpenChange === undefined)) throw new TypeError("ChoiceRow open and onOpenChange go together");
  const [ownOpen, setOwnOpen] = useState(false);
  const open = props.open ?? ownOpen;
  const setOpen = (next: boolean) => { if (props.open === undefined) setOwnOpen(next); props.onOpenChange?.(next); };
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const choose = (next: Value) => {
    if (pending) return;
    // Picking the row that is already checked confirms it, so the quick-pick sheet simply closes.
    if (next === value) { setOpen(false); return; }
    setFailed(false);
    const result: void | Promise<void> = props.onValueChange(next);
    if (!result) { setOpen(false); return; }
    setPending(true);
    result.then(() => { setPending(false); setOpen(false); }, () => { setPending(false); setFailed(true); });
  };
  if (leading !== undefined && props.leadingIcon !== undefined) throw new TypeError("ChoiceRow takes leading or leadingIcon, not both");
  const rowLeading = props.leadingIcon === undefined ? leading ?? items.find((item) => item.value === selected?.value)?.leading : undefined;
  const pictured = items.some((item) => item.leading != null);
  const sheetTitleText = sheetTitle ?? title;
  return <>
    <ListRow title={title} description={valueLabel} {...(rowLeading == null ? {} : { leading: rowLeading })} {...(props.leadingIcon === undefined ? {} : { leadingIcon: props.leadingIcon })} trailing={trailing === undefined ? <Icon name="chevronDown" size="sm" tone="secondary" decorative /> : trailing} {...(density === undefined ? {} : { density })} disabled={disabled} loading={loading}
      aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { setFailed(false); setOpen(true); }} />
    {/* The iOS / GitHub Mobile choice sheet, as Native (2026-12-07 Utilverse theme and language sheets): a small visible
        question, then the choices as one filled card. Each choice is a selectable ListRow (`selected`), so the chosen one
        carries the shared chosen check (selectionTreatmentContract.chosen) and `aria-pressed`, and every row keeps the
        check's box so choosing never shifts a label. `aria-current` was dropped (2026-12-08): it names the current point
        of a navigation set (page, step, location), not a chosen setting value. */}
    <Sheet open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }} title={sheetTitleText} closeLabel={closeLabel} busy={pending}
      titleVisibility="visible"
      {...(sheetDescription === undefined ? {} : { description: sheetDescription })}>
      <Stack gap="sm">
        <List label={sheetTitleText} appearance="filled">
          {items.map((item) => {
            const chosen = item.value === value;
            return <ListRow key={item.value} title={item.label} {...(item.description === undefined ? {} : { description: item.description })}
              {...(pictured ? { leading: <span className="hjm-choice-row__item-leading" aria-hidden="true">{item.leading}</span> } : {})}
              selected={chosen} disabled={pending || item.disabled === true}
              onClick={() => choose(item.value)} />;
          })}
        </List>
        {failed && errorLabel !== undefined ? <Text as="p" role="alert" tone="danger" variant={selectionGroupRecipe.error.textVariant}>{errorLabel}</Text> : null}
      </Stack>
    </Sheet>
  </>;
}

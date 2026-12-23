import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { resolveChoiceRow, type ChoiceRowItem as ChoiceRowItemContract } from "@hjmds/design-contracts/choice-row";
import { glyph } from "@hjmds/design-contracts/foundations";
import { choiceRowRecipe, selectionGroupRecipe, type ListRowDensity } from "@hjmds/design-contracts/recipes";
import { List, ListRow, type ListRowLeadingIcon } from "./data-display.js";
import { Sheet } from "./overlays.js";
import { Stack, Text } from "./primitives.js";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";

/**
 * A choice. `leading` is the product picture for that choice (theme artwork, flag); the sheet draws it in the
 * recipe-owned box (choiceRowRecipe.itemLeading) and the row shows the confirmed choice's picture unless the row
 * gets its own `leading` (2026-10-23 utilverse shell theme row).
 */
export type ChoiceRowItem<Value extends string = string> = ChoiceRowItemContract<Value> & Readonly<{ leading?: ReactNode }>;

const itemLeadingBox = {
  width: choiceRowRecipe.itemLeading.size,
  height: choiceRowRecipe.itemLeading.size,
  alignItems: choiceRowRecipe.itemLeading.align,
  justifyContent: choiceRowRecipe.itemLeading.align,
  overflow: "hidden",
} as const;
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
  /** Replaces the down arrow that says the row opens choices (the mark of a closed Select). */
  trailing?: ReactNode;
  /** Spoken result of activating the row, e.g. "Opens the language list". */
  accessibilityHint?: string;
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
  const { title, items, value, closeLabel, errorLabel, sheetTitle, sheetDescription, placeholder, leading, trailing, accessibilityHint, density, disabled = false, loading = false } = props;
  const { selected, valueLabel } = resolveChoiceRow({ title, items, value, ...(placeholder === undefined ? {} : { placeholder }) });
  if (!closeLabel.trim() || (errorLabel !== undefined && !errorLabel.trim())) throw new TypeError("ChoiceRow text must not be empty");
  if ((props.open === undefined) !== (props.onOpenChange === undefined)) throw new TypeError("ChoiceRow open and onOpenChange go together");
  const { colors } = useHjmNativeTheme();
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
  // Any picture puts every item in the recipe box (empty when missing) so the labels share one start line.
  const pictured = items.some((item) => item.leading != null);
  const sheetTitleText = sheetTitle ?? title;
  return <>
    <ListRow title={title} description={valueLabel} {...(rowLeading == null ? {} : { leading: rowLeading })} {...(props.leadingIcon === undefined ? {} : { leadingIcon: props.leadingIcon })} trailing={trailing === undefined ? <ChevronGlyph direction="down" size={glyph.sm} color={colors.textMuted} /> : trailing} {...(density === undefined ? {} : { density })} disabled={disabled} loading={loading}
      accessibilityState={{ expanded: open }} {...(accessibilityHint === undefined ? {} : { accessibilityHint })}
      onPress={() => { setFailed(false); setOpen(true); }} />
    {/* The iOS / GitHub Mobile choice sheet (2026-12-07 Utilverse theme and language sheets, which the user found awkward):
        a small visible question, then the choices as one grouped card whose chosen row carries a trailing check. The
        earlier centred 18pt title over a column of outlined radio boxes read as a form, not a quick pick. Each choice is a
        selectable ListRow (`selected`): the chosen one draws the shared chosen check (selectionTreatmentContract.chosen)
        and reports `selected`, the iOS Settings idiom, and every row keeps the check's box so choosing never shifts a
        label (2026-12-08; the hand-drawn trailing check had a thinner stroke and no reserved box). */}
    <Sheet open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }} title={sheetTitleText} closeLabel={closeLabel} busy={pending}
      // Locale and region lists outgrow the screen; the header stays fixed while the choices scroll.
      scrollable titleVisibility="visible"
      {...(sheetDescription === undefined ? {} : { description: sheetDescription })}>
      <Stack gap="sm">
        <List label={sheetTitleText} appearance="filled">
          {items.map((item) => {
            const chosen = item.value === value;
            return <ListRow key={item.value} title={item.label} {...(item.description === undefined ? {} : { description: item.description })}
              {...(pictured ? { leading: <View testID="hjm-choice-row-item-leading" style={itemLeadingBox}>{item.leading}</View> } : {})}
              selected={chosen} disabled={pending || item.disabled === true}
              onPress={() => choose(item.value)} />;
          })}
        </List>
        {failed && errorLabel !== undefined ? (
          <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" tone="danger" variant={selectionGroupRecipe.error.textVariant}>{errorLabel}</Text>
        ) : null}
      </Stack>
    </Sheet>
  </>;
}

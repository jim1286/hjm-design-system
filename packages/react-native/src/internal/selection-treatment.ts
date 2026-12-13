import { resolveColorReference, type ColorReferencePalette } from "@hjmds/design-contracts/color-references";
import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";

/**
 * Native side of selectionTreatmentContract (2026-12-08). Rows read the `current` and `active` treatments here instead
 * of picking `surfaceSelected` / `bg` themselves, so the same meaning looks the same in every component. The `chosen`
 * check is `chosen-mark.tsx`.
 */

/** `current` row fill: borderless `selection.background`, transparent otherwise. The row keeps its own radius. */
export function resolveCurrentRowStyle(palette: ColorReferencePalette, current: boolean): { backgroundColor: string } {
  return { backgroundColor: current ? resolveColorReference(selectionTreatmentContract.current.background, palette) : "transparent" };
}

/** The `current` row's main label: the selection content colour one weight step up (600), the non-colour cue. */
export function resolveCurrentLabelStyle(palette: ColorReferencePalette, current: boolean): { color?: string; fontWeight?: typeof selectionTreatmentContract.current.labelFontWeight } {
  return current
    ? { color: resolveColorReference(selectionTreatmentContract.current.content, palette), fontWeight: selectionTreatmentContract.current.labelFontWeight }
    : {};
}

/**
 * `active` row fill: the canvas while a row is pressed or is the hardware-keyboard candidate. Touch has no keyboard
 * position to ring, so Native keeps the fill only, as before (the brand inset ring is the Web picture).
 */
export function resolveActiveRowStyle(palette: ColorReferencePalette, active: boolean): { backgroundColor: string } {
  return { backgroundColor: active ? resolveColorReference(selectionTreatmentContract.active.background, palette) : "transparent" };
}

import type { MouseEvent, ReactNode } from "react";

/** Class of a frame that holds its own label (fieldRecipe.inside): every rule of the two-line field hangs on it. */
export const fieldInsideClass = "hjm-field-inside";

/** A label there is something to read of. Fields named only for assistive technology keep the one-line frame. */
export function isVisibleFieldLabel(label: ReactNode): boolean {
  return label !== undefined && label !== null && label !== "" && typeof label !== "boolean";
}

/**
 * The label line over the value, between the affixes of the frame. An editor is named by the real `<label for>`. Inside
 * a button the label is drawn only, because a label in its own control would press it twice and be read as part of its
 * content: the button names itself by `labelId` (the required mark stays out of the name) or by `aria-label`.
 */
export function FieldInsideStack({ label, required = false, htmlFor, labelId, children }: Readonly<{
  label: ReactNode; required?: boolean; htmlFor?: string; labelId?: string; children: ReactNode;
}>) {
  const mark = required ? <span aria-hidden="true"> *</span> : null;
  return (
    <span className="hjm-field__stack">
      {htmlFor === undefined
        ? <span className="hjm-field__label" aria-hidden="true"><span {...(labelId === undefined ? {} : { id: labelId })}>{label}</span>{mark}</span>
        : <label className="hjm-field__label" htmlFor={htmlFor}>{label}{mark}</label>}
      {children}
    </span>
  );
}

/**
 * A press on the label, the padding or a decorative affix goes to the editor. Taken on mouse down and prevented, so an
 * editor that already has focus keeps it: the default would blur it first, which validates, or closes a Combobox.
 */
export function pressFieldFrame(event: MouseEvent<HTMLElement>): void {
  if (event.button !== 0 || event.defaultPrevented || ownsPress(event)) return;
  event.preventDefault();
  event.currentTarget.querySelector<HTMLElement>(".hjm-field__input")?.focus();
}

/** Whether something inside the frame (the editor, a button) takes the press itself. */
export function ownsPress(event: MouseEvent<HTMLElement>): boolean {
  const control = (event.target as Element).closest("input, textarea, select, button, a, [contenteditable], [tabindex]");
  return control !== null && control !== event.currentTarget && event.currentTarget.contains(control);
}

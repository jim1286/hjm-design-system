import type { MouseEvent, ReactNode } from "react";
/** Class of a frame that holds its own label (fieldRecipe.inside): every rule of the two-line field hangs on it. */
export declare const fieldInsideClass = "hjm-field-inside";
/** A label there is something to read of. Fields named only for assistive technology keep the one-line frame. */
export declare function isVisibleFieldLabel(label: ReactNode): boolean;
/**
 * The label line over the value, between the affixes of the frame. An editor is named by the real `<label for>`. Inside
 * a button the label is drawn only, because a label in its own control would press it twice and be read as part of its
 * content: the button names itself by `labelId` (the required mark stays out of the name) or by `aria-label`.
 */
export declare function FieldInsideStack({ label, required, htmlFor, labelId, children }: Readonly<{
    label: ReactNode;
    required?: boolean;
    htmlFor?: string;
    labelId?: string;
    children: ReactNode;
}>): import("react").JSX.Element;
/**
 * A press on the label, the padding or a decorative affix goes to the editor. Taken on mouse down and prevented, so an
 * editor that already has focus keeps it: the default would blur it first, which validates, or closes a Combobox.
 */
export declare function pressFieldFrame(event: MouseEvent<HTMLElement>): void;
/** Whether something inside the frame (the editor, a button) takes the press itself. */
export declare function ownsPress(event: MouseEvent<HTMLElement>): boolean;
//# sourceMappingURL=field-inside.d.ts.map
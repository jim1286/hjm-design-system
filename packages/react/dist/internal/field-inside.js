import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Class of a frame that holds its own label (fieldRecipe.inside): every rule of the two-line field hangs on it. */
export const fieldInsideClass = "hjm-field-inside";
/** A label there is something to read of. Fields named only for assistive technology keep the one-line frame. */
export function isVisibleFieldLabel(label) {
    return label !== undefined && label !== null && label !== "" && typeof label !== "boolean";
}
/**
 * The label line over the value, between the affixes of the frame. An editor is named by the real `<label for>`. Inside
 * a button the label is drawn only, because a label in its own control would press it twice and be read as part of its
 * content: the button names itself by `labelId` (the required mark stays out of the name) or by `aria-label`.
 */
export function FieldInsideStack({ label, required = false, htmlFor, labelId, children }) {
    const mark = required ? _jsx("span", { "aria-hidden": "true", children: " *" }) : null;
    return (_jsxs("span", { className: "hjm-field__stack", children: [htmlFor === undefined
                ? _jsxs("span", { className: "hjm-field__label", "aria-hidden": "true", children: [_jsx("span", { ...(labelId === undefined ? {} : { id: labelId }), children: label }), mark] })
                : _jsxs("label", { className: "hjm-field__label", htmlFor: htmlFor, children: [label, mark] }), children] }));
}
/**
 * A press on the label, the padding or a decorative affix goes to the editor. Taken on mouse down and prevented, so an
 * editor that already has focus keeps it: the default would blur it first, which validates, or closes a Combobox.
 */
export function pressFieldFrame(event) {
    if (event.button !== 0 || event.defaultPrevented || ownsPress(event))
        return;
    event.preventDefault();
    event.currentTarget.querySelector(".hjm-field__input")?.focus();
}
/** Whether something inside the frame (the editor, a button) takes the press itself. */
export function ownsPress(event) {
    const control = event.target.closest("input, textarea, select, button, a, [contenteditable], [tabindex]");
    return control !== null && control !== event.currentTarget && event.currentTarget.contains(control);
}
//# sourceMappingURL=field-inside.js.map
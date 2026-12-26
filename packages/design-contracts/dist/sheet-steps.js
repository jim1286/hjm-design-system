export const sheetStepsRecipe = {
    headingLevel: "level3",
    /** Header row to body. */
    gap: "md",
    headerGap: "xs",
};
/** The order of `steps` decides which way the content slides; an unchanged step keeps the forward default. */
export function resolveSheetStepDirection(steps, from, to) {
    const index = (id) => steps.findIndex((step) => step.id === id);
    return index(to) < index(from) ? "backward" : "forward";
}
export function resolveSheetStep(steps, step) {
    if (new Set(steps.map(({ id }) => id)).size !== steps.length)
        throw new TypeError("SheetSteps ids must be unique");
    const current = steps.find(({ id }) => id === step);
    if (!current)
        throw new TypeError(`SheetSteps has no step: ${step}`);
    if (!current.title.trim())
        throw new TypeError("SheetSteps title must not be empty");
    return current;
}
export function validateSheetStepBack(back) {
    if (back && !back.label.trim())
        throw new TypeError("SheetSteps back label must not be empty");
}
//# sourceMappingURL=sheet-steps.js.map
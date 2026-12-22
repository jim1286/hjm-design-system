// SheetSteps (beta, 2026-12-23 redesign): the steps of one task inside an open sheet (diairy's handwriting picker: method →
// text → review; utilverse's report: reason → done). The family-drawer composition already joined Sheet and
// ContentTransition, but each product still worked out the slide direction, the back row and where focus goes.
export type SheetStep<Id extends string = string> = Readonly<{ id: Id; title: string; description?: string }>;

export const sheetStepsRecipe = {
  headingLevel: "level3",
  /** Header row to body. */
  gap: "md",
  headerGap: "xs",
} as const;

/** The order of `steps` decides which way the content slides; an unchanged step keeps the forward default. */
export function resolveSheetStepDirection<Id extends string>(steps: readonly SheetStep<Id>[], from: Id, to: Id): "forward" | "backward" {
  const index = (id: Id) => steps.findIndex((step) => step.id === id);
  return index(to) < index(from) ? "backward" : "forward";
}

export function resolveSheetStep<Id extends string>(steps: readonly SheetStep<Id>[], step: Id): SheetStep<Id> {
  if (new Set(steps.map(({ id }) => id)).size !== steps.length) throw new TypeError("SheetSteps ids must be unique");
  const current = steps.find(({ id }) => id === step);
  if (!current) throw new TypeError(`SheetSteps has no step: ${step}`);
  if (!current.title.trim()) throw new TypeError("SheetSteps title must not be empty");
  return current;
}

export function validateSheetStepBack(back: Readonly<{ label: string }> | undefined): void {
  if (back && !back.label.trim()) throw new TypeError("SheetSteps back label must not be empty");
}

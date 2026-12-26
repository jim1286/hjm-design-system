export type SheetStep<Id extends string = string> = Readonly<{
    id: Id;
    title: string;
    description?: string;
}>;
export declare const sheetStepsRecipe: {
    readonly headingLevel: "level3";
    /** Header row to body. */
    readonly gap: "md";
    readonly headerGap: "xs";
};
/** The order of `steps` decides which way the content slides; an unchanged step keeps the forward default. */
export declare function resolveSheetStepDirection<Id extends string>(steps: readonly SheetStep<Id>[], from: Id, to: Id): "forward" | "backward";
export declare function resolveSheetStep<Id extends string>(steps: readonly SheetStep<Id>[], step: Id): SheetStep<Id>;
export declare function validateSheetStepBack(back: Readonly<{
    label: string;
}> | undefined): void;
//# sourceMappingURL=sheet-steps.d.ts.map
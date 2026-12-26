import { type ResultStatus } from "./result.js";
export type CompletionScreenDescriptor = Readonly<{
    status: ResultStatus;
    title: string;
    description?: string;
}>;
export declare const completionScreenRecipe: {
    readonly defaults: {
        readonly status: ResultStatus;
    };
    /** Outcome to the product's own summary under it. */
    readonly gap: "xl";
};
export declare function validateCompletionScreen(descriptor: CompletionScreenDescriptor): void;
//# sourceMappingURL=completion-screen.d.ts.map
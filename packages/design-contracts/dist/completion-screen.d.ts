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
    /**
     * Once per mount: the icon grows from `iconScale` on the spring while it fades in, then title, description and content
     * rise with `stagger`. A finished flow is rare enough to move for; a plain Result stays still (2027-01-01).
     */
    readonly entrance: {
        readonly iconScale: 0.8;
        readonly iconSpring: "expressive";
        readonly iconFade: 120;
    };
};
export declare function validateCompletionScreen(descriptor: CompletionScreenDescriptor): void;
//# sourceMappingURL=completion-screen.d.ts.map
export type HandwritingSize = "body" | "title";
export declare const handwritingRecipe: {
    /** One face, one weight: a bolder one would be faked by the phone. */
    readonly face: "NanumPenScript";
    /** The face draws small for its size. These stand as tall as `body` and `title` of the interface font beside them. */
    readonly sizes: {
        body: {
            fontSize: number;
            lineHeight: number;
        };
        title: {
            fontSize: number;
            lineHeight: number;
        };
    };
    readonly defaults: {
        readonly size: HandwritingSize;
    };
};
//# sourceMappingURL=handwriting.d.ts.map
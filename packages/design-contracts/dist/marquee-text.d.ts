export declare const marqueeTextRecipe: {
    /** dp a second: slow enough to read while it passes. */
    readonly speed: 30;
    /** ms the line stands at its beginning before each pass. */
    readonly pause: 1500;
    /** dp between the end of the line and the copy that follows it. */
    readonly gap: 32;
    /** Room the hidden copy is measured in; a longer line counts as this long. */
    readonly measureWidth: 10000;
};
export type MarqueePass = Readonly<{
    distance: number;
    duration: number;
}>;
/** null: the line fits (or nothing is measured yet) and stands still. */
export declare function resolveMarqueePass(textWidth: number, boxWidth: number, speed?: number): MarqueePass | null;
//# sourceMappingURL=marquee-text.d.ts.map
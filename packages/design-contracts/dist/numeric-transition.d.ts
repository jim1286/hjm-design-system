export declare const digitTransitionRecipe: {
    readonly distance: 12;
    readonly duration: 200;
    readonly easing: "standard";
    /**
     * Digits are drawn one by one only while they move, and separate glyphs cannot shrink together the way a fitted hero value
     * does. A longer text may already be shrunk, so it changes at once.
     */
    readonly maxLength: 10;
};
export type DigitTransitionCell = Readonly<{
    /** Counted from the end, so 999 → 1,000 keeps the ones over the ones. */
    place: number;
    previous: string | null;
    current: string | null;
}>;
/** Pairs two formatted numbers from their last character. */
export declare function resolveDigitTransition(previous: string, current: string): readonly DigitTransitionCell[];
/** Other digit scripts, right-to-left text and exponents do not read digit by digit from the end. */
export declare function canTransitionDigits(previous: string, current: string): boolean;
//# sourceMappingURL=numeric-transition.d.ts.map
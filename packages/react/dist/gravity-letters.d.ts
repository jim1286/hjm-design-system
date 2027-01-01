import type { HjmCompositionStyleProp } from "./composition-style.js";
export type GravityLettersProps = Readonly<{
    glyphs: readonly string[];
    active?: boolean;
    replayKey?: string | number; /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Decorative only: provide the meaningful heading outside this hidden presentation.
 * @deprecated Use `Heading` (2027-01-01): falling letters delay reading the title. Kept until the next major.
 */
export declare function GravityLetters({ glyphs, active, replayKey, layoutStyle }: GravityLettersProps): import("react").JSX.Element;
//# sourceMappingURL=gravity-letters.d.ts.map
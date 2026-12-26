import { type ReactNode } from "react";
/** The colour and edge a bare glyph should take where it is drawn. */
export type GlyphAppearance = Readonly<{
    color: string;
    size: number;
}>;
export declare const GlyphAppearanceContext: import("react").Context<Readonly<{
    color: string;
    size: number;
}> | null>;
export declare function GlyphAppearanceProvider({ color, size, children }: Readonly<GlyphAppearance & {
    children?: ReactNode;
}>): import("react").JSX.Element;
export declare const IconInkContext: import("react").Context<string | null>;
export declare function IconInkProvider({ color, children }: Readonly<{
    color: string;
    children?: ReactNode;
}>): import("react").JSX.Element;
export declare function useIconInk(): string | null;
/**
 * The colour and size for a glyph that was given none: the enclosing control slot's content colour and glyph edge, or,
 * outside any such slot, the theme's body text colour at the default `glyph.md` edge.
 */
export declare function useGlyphAppearance(): GlyphAppearance;
//# sourceMappingURL=glyph-appearance.d.ts.map
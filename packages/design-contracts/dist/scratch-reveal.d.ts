export type ScratchRevealTone = "brand" | "soft";
export type ScratchPoint = Readonly<{
    x: number;
    y: number;
}>;
export type ScratchGrid = Readonly<{
    width: number;
    height: number;
    columns: number;
    rows: number;
    brush: number;
}>;
export declare const scratchRevealRecipe: {
    /** Opaque, or what is underneath would show before it is scratched. */
    readonly tones: {
        readonly brand: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly soft: {
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceAccent";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
        };
    };
    /** A fingertip wide, but on a small card at most this share of its shorter side: one touch must not open it. */
    readonly brush: {
        readonly size: 44;
        readonly share: 0.4;
    };
    /** A finger this near its last point adds nothing to the line. */
    readonly minMove: 4;
    /** Points in one path. A longer scratch goes on in a new path, so a move sends only the last one again. */
    readonly pathPoints: 32;
    /** Side of a counted cell, and the most cells along one side. */
    readonly cell: {
        readonly size: 10;
        readonly max: 48;
    };
    /** Share of the cover to scratch before the rest goes. */
    readonly revealAt: 0.5;
    readonly label: {
        readonly inset: 16;
    };
};
export declare function validateScratchReveal(input: Readonly<{
    label: string;
    accessibilityLabel: string;
    revealAt: number;
}>): void;
export declare function resolveScratchGrid(width: number, height: number): ScratchGrid;
/** Cells whose centre a finger moving straight from one point to another scratches. Both points the same: a touch. */
export declare function scratchedCells(grid: ScratchGrid, from: ScratchPoint, to: ScratchPoint): number[];
/** SVG path of a scratch. One point is a dot; the caller draws it with round ends. */
export declare function scratchPath(points: readonly ScratchPoint[]): string;
/** Text drawn in SVG does not wrap: a label wider than the cover gets smaller. Widths are estimates, Hangul a full em. */
export declare function resolveScratchLabelSize(label: string, grid: Pick<ScratchGrid, "width" | "height">, size: number): number;
//# sourceMappingURL=scratch-reveal.d.ts.map
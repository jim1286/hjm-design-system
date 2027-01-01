export type PaperShape = "ticket" | "stamp" | "receipt";
/** Direction of the tear line: `horizontal` keeps the stub below, `vertical` at the end side. */
export type PaperTear = "horizontal" | "vertical";
export type PaperInsets = Readonly<{
    top: number;
    right: number;
    bottom: number;
    left: number;
}>;
export declare const paperPieceRecipe: {
    readonly line: 1;
    readonly ticket: {
        readonly corner: 16;
        /** Radius of the two notches the tear line runs between. */
        readonly notch: 10;
        /** Dash and gap of the tear line, and how far it stays off the notches. */
        readonly dash: readonly [number, number];
        readonly dashGap: 8;
    };
    /** Spacing and radius of the holes, as on Unairplane's 120-wide stamp. */
    readonly stamp: {
        readonly pitch: 8;
        readonly bite: 2.6;
    };
    readonly receipt: {
        readonly tooth: 12;
        readonly depth: 6;
    };
    /** Below this neither corners nor holes fit. */
    readonly minSize: 32;
    /**
     * The stub coming off: 30 away from the body, turned -2.5deg, a tenth past its place and back. PassPrinter's 190/13 had
     * no mass, so Reanimated ran it four times as heavy; with a mass of 1 that damping would bounce for twice as far.
     */
    readonly torn: {
        readonly distance: 30;
        readonly rotate: -2.5;
        readonly spring: {
            stiffness: number;
            damping: number;
            mass: number;
        };
    };
};
/** Room the content keeps so that it never touches a cut edge. The renderers add the notch beside a tear line. */
export declare const PAPER_INSETS: Readonly<Record<PaperShape, PaperInsets>>;
export type PaperOutlineOptions = Readonly<{
    /** Ticket only: where the tear line lies, a y for `horizontal` and an x for `vertical`. Without it there are no notches. */
    splitAt?: number | null | undefined;
    tear?: PaperTear | undefined;
    corner?: number | undefined;
    notch?: number | undefined;
    /** Half the line's width, so the line stays inside the box instead of being cut in half by it. */
    inset?: number | undefined;
}>;
export type PaperOutline = Readonly<{
    /** The whole piece, one closed path: it carries the fill and the line. */
    outline: string;
    /** The dashed line between the notches, and the two pieces once torn: `first` above or left of it, `second` the rest. */
    tear: Readonly<{
        line: string;
        first: string;
        second: string;
    }> | null;
}>;
/**
 * Outline of a `width` × `height` piece. Null while the box is too small to hold one. A split that leaves no room for its
 * notches (a layout still settling) is drawn as a ticket without them rather than as a broken path.
 */
export declare function resolvePaperOutline(shape: PaperShape, width: number, height: number, options?: PaperOutlineOptions): PaperOutline | null;
//# sourceMappingURL=paper-piece.d.ts.map
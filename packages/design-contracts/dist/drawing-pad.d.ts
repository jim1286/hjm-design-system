/**
 * DrawingPad / DrawingView (2026-12-22 Utilverse parts loop: a picture diary kept every touch point as JSON numbers, so
 * half a minute of drawing passed the 16 KB a stored record may hold, and each segment was its own View). The drawing is
 * one short string: strokes joined by ".", each an ink letter and then four characters a point on a 1024 grid.
 * DrawingEditor stays the full-screen editor that exports a PNG; this pair is a pad inside a form and its thumbnail.
 */
/** DrawingEditor's pen colours by name. They and the white paper are the same in both themes: a yellow sun stays yellow. */
export declare const drawingPadInkColors: {
    readonly black: "#333d4b";
    readonly red: "#e03131";
    readonly orange: "#f08c00";
    readonly yellow: "#ffd43b";
    readonly green: "#087f5b";
    readonly blue: "#3f66a5";
    readonly purple: "#7048e8";
    readonly pink: "#f783ac";
    readonly brown: "#8d6e63";
};
export declare const drawingPadPaper = "#ffffff";
export type DrawingInk = keyof typeof drawingPadInkColors;
export type DrawingPadInk = DrawingInk | "eraser";
export type DrawingPadStroke = Readonly<{
    ink: DrawingPadInk;
    points: readonly (readonly [number, number])[];
}>;
export declare const drawingPadRecipe: {
    readonly grid: 1024;
    /** Stroke widths on the grid: about 4pt and 16pt on a phone-wide pad. */
    readonly width: {
        readonly ink: 11;
        readonly eraser: 46;
    };
    /** Points nearer than this to the line through their neighbours are dropped when the finger lifts. */
    readonly tolerance: 3;
    /** A bend is rounded over at most this much of each side. Without it a drawn square came out as a circle. */
    readonly bend: 28;
    /** Leaves room for the tools and one text field under the paper on a phone sheet. */
    readonly maxSize: 320;
    /** `wide` and `strip` are at most half as tall, so they may take the whole width of a large phone. */
    readonly wideMaxSize: 480;
    /** The line around the paper. The grid lies inside it. */
    readonly border: 1;
    /** Width ÷ height. A whole number, because it is also the digit stored in front of the strokes. */
    readonly shapes: {
        readonly square: 1;
        readonly wide: 2;
        readonly strip: 3;
    };
    /**
     * Faint letters and lines over the ink. One dark ink at low opacity: it tints the white paper and leaves dark ink as it
     * is, so the writing reads as lying on top although the guide is never under the eraser.
     */
    readonly guide: {
        readonly ink: "black";
        readonly margin: 32;
        /** Letters stay on one row while a box is at least this large (75pt on a 320pt pad); below it the largest boxes win. */
        readonly oneRow: 240;
        readonly maxBoxes: 100;
        readonly grid: {
            readonly min: 4;
            readonly max: 32;
        };
        /** Of the box. Fixed shares of the em, not the font's own metrics: iOS and Android report different ones. */
        readonly letter: {
            readonly size: 0.72;
            readonly baseline: 0.36;
            readonly opacity: 0.2;
        };
        readonly line: {
            readonly width: 3;
            readonly opacity: 0.32;
        };
        readonly cross: {
            readonly width: 2;
            readonly dash: readonly [12, 12];
            readonly opacity: 0.2;
        };
    };
    /** Fits a private text field of a mini-app record with room to spare. */
    readonly defaultMaxLength: 8000;
};
/** Paper shape, width to height: `square` 1:1, `wide` 2:1, `strip` 3:1 (one line: a name, a signature). */
export type DrawingShape = keyof typeof drawingPadRecipe.shapes;
/** Faint marks on the paper. Never part of the stored drawing, and the eraser does not reach them. */
export type DrawingGuide = 
/** Letters to trace, one box each, up to 100. A space is an empty box, so "가   " is a model and three boxes to fill. */
Readonly<{
    kind: "letters";
    text: string;
}>
/** Empty boxes to write in, 1–100. Their size and rows follow from the count. */
 | Readonly<{
    kind: "boxes";
    count: number;
}>
/** Squared paper: `columns` squares across, 4–32. */
 | Readonly<{
    kind: "grid";
    columns: number;
}>;
/** Height of the paper on the 1024-wide grid. Both axes keep one unit, so a shape never stretches a stroke. */
export declare const drawingShapeHeight: (shape: DrawingShape) => number;
/** An unknown name (untyped code) draws the square. */
export declare const drawingShapeOr: (shape: unknown) => DrawingShape;
export declare function readDrawingShape(value: string): DrawingShape;
/**
 * Where a touch lies on the grid. It is measured from the outer edge of a paper `width` wide, and the grid lies inside the
 * border (2026-12-25: read from the outer edge, the ink ran up to 1.4pt from the finger). Outside the paper it is held at
 * the edge.
 */
export declare function drawingPoint(touch: Readonly<{
    x: number;
    y: number;
}>, width: number, shape: DrawingShape): readonly [number, number];
export declare function encodeDrawingStroke(stroke: DrawingPadStroke): string;
/** Text that is not a drawing (an old value, a hand edit) loses only the strokes that cannot be read. */
export declare function decodeDrawing(value: string): DrawingPadStroke[];
/** Ramer–Douglas–Peucker with its own stack: a long scribble must not overflow the call stack. */
export declare function simplifyDrawingPoints(points: readonly (readonly [number, number])[], tolerance?: number): (readonly [number, number])[];
/** The drawing with one more stroke, or `null` when it would pass `maxLength`. `shape` marks an empty drawing only. */
export declare function appendDrawingStroke(value: string, stroke: DrawingPadStroke, maxLength?: number, shape?: DrawingShape): string | null;
/** The drawing without its last stroke; `""` when none is left, also after a shape mark. */
export declare function undoDrawingStroke(value: string): string;
/**
 * A path through the points with each bend rounded over `bend` at most, or half a side when it is shorter: a curve, whose
 * simplified points lie close together, stays round, and a corner between two long lines stays a corner.
 */
export declare function drawingStrokePath(points: readonly (readonly [number, number])[]): string;
export type DrawingGuideMarks = Readonly<{
    letters: readonly Readonly<{
        text: string;
        x: number;
        y: number;
        fontSize: number;
    }>[];
    /** Path data: box or grid lines, and the dashed middle lines of each box. */
    lines: string;
    crosses: string;
}>;
/** One entry a written letter: NFC first (a Mac file name spells 가 as two), marks and joined parts stay with their letter. */
export declare function splitGuideLetters(text: string): string[];
/** Columns and box side for `count` boxes in reading order. */
export declare function resolveGuideBoxes(count: number, shape: DrawingShape): Readonly<{
    columns: number;
    rows: number;
    size: number;
}>;
/** What to draw over the ink, or `null` for nothing. A count out of range is brought into it. */
export declare function resolveDrawingGuide(guide: DrawingGuide | undefined, shape: DrawingShape): DrawingGuideMarks | null;
//# sourceMappingURL=drawing-pad.d.ts.map
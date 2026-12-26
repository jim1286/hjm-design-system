import { DRAWING_INK_COLORS } from "./drawing-editor.js";
import { stroke as strokeWidth } from "./foundations.js";
/**
 * DrawingPad / DrawingView (2026-12-22 Utilverse parts loop: a picture diary kept every touch point as JSON numbers, so
 * half a minute of drawing passed the 16 KB a stored record may hold, and each segment was its own View). The drawing is
 * one short string: strokes joined by ".", each an ink letter and then four characters a point on a 1024 grid.
 * DrawingEditor stays the full-screen editor that exports a PNG; this pair is a pad inside a form and its thumbnail.
 */
/** DrawingEditor's pen colours by name. They and the white paper are the same in both themes: a yellow sun stays yellow. */
export const drawingPadInkColors = {
    black: DRAWING_INK_COLORS[0], red: DRAWING_INK_COLORS[2], orange: DRAWING_INK_COLORS[3], yellow: DRAWING_INK_COLORS[4], green: DRAWING_INK_COLORS[5],
    blue: DRAWING_INK_COLORS[6], purple: DRAWING_INK_COLORS[7], pink: DRAWING_INK_COLORS[9], brown: DRAWING_INK_COLORS[10],
};
export const drawingPadPaper = "#ffffff";
export const drawingPadRecipe = {
    grid: 1024,
    /** Stroke widths on the grid: about 4pt and 16pt on a phone-wide pad. */
    width: { ink: 11, eraser: 46 },
    /** Points nearer than this to the line through their neighbours are dropped when the finger lifts. */
    tolerance: 3,
    /** A bend is rounded over at most this much of each side. Without it a drawn square came out as a circle. */
    bend: 28,
    /** Leaves room for the tools and one text field under the paper on a phone sheet. */
    maxSize: 320,
    /** `wide` and `strip` are at most half as tall, so they may take the whole width of a large phone. */
    wideMaxSize: 480,
    /** The line around the paper. The grid lies inside it. */
    border: strokeWidth.default,
    /** Width ÷ height. A whole number, because it is also the digit stored in front of the strokes. */
    shapes: { square: 1, wide: 2, strip: 3 },
    /**
     * Faint letters and lines over the ink. One dark ink at low opacity: it tints the white paper and leaves dark ink as it
     * is, so the writing reads as lying on top although the guide is never under the eraser.
     */
    guide: {
        ink: "black",
        margin: 32,
        /** Letters stay on one row while a box is at least this large (75pt on a 320pt pad); below it the largest boxes win. */
        oneRow: 240,
        maxBoxes: 100,
        grid: { min: 4, max: 32 },
        /** Of the box. Fixed shares of the em, not the font's own metrics: iOS and Android report different ones. */
        letter: { size: 0.72, baseline: 0.36, opacity: 0.2 },
        line: { width: 3, opacity: 0.32 },
        cross: { width: 2, dash: [12, 12], opacity: 0.2 },
    },
    /** Fits a private text field of a mini-app record with room to spare. */
    defaultMaxLength: 8000,
};
/** Height of the paper on the 1024-wide grid. Both axes keep one unit, so a shape never stretches a stroke. */
export const drawingShapeHeight = (shape) => Math.floor(drawingPadRecipe.grid / drawingPadRecipe.shapes[shape]);
/** An unknown name (untyped code) draws the square. */
export const drawingShapeOr = (shape) => typeof shape === "string" && Object.hasOwn(drawingPadRecipe.shapes, shape) ? shape : "square";
// A drawing that is not square starts with "#2" or "#3" (width ÷ height) as its own part. "#" is no ink letter, so a reader
// from before shapes skips that part and still draws every stroke; a drawing without it is square, as all old ones are.
const shapeMark = (shape) => (shape === "square" ? "" : `#${drawingPadRecipe.shapes[shape]}`);
export function readDrawingShape(value) {
    const names = Object.keys(drawingPadRecipe.shapes);
    const first = value.split(".", 1)[0];
    return names.find((name) => name !== "square" && shapeMark(name) === first) ?? "square";
}
/**
 * Where a touch lies on the grid. It is measured from the outer edge of a paper `width` wide, and the grid lies inside the
 * border (2026-12-25: read from the outer edge, the ink ran up to 1.4pt from the finger). Outside the paper it is held at
 * the edge.
 */
export function drawingPoint(touch, width, shape) {
    const { grid, border } = drawingPadRecipe;
    const scale = grid / Math.max(width - border * 2, 1);
    const hold = (at, size) => Math.max(0, Math.min(size - 1, Math.round((at - border) * scale)));
    return [hold(touch.x, grid), hold(touch.y, drawingShapeHeight(shape))];
}
// Stored text: the order and letters never change, a new ink goes last with a new letter ("x" is the eraser).
const inks = ["black", "red", "orange", "yellow", "green", "blue", "purple", "pink", "brown"];
const letters = "kroygbpiw";
const digits = "0123456789abcdefghijklmnopqrstuv";
const pair = (value) => digits[value >> 5] + digits[value & 31];
const clampGrid = (value) => Math.max(0, Math.min(drawingPadRecipe.grid - 1, Math.round(value)));
export function encodeDrawingStroke(stroke) {
    const letter = stroke.ink === "eraser" ? "x" : letters[inks.indexOf(stroke.ink)];
    if (letter === undefined)
        throw new TypeError(`Unsupported drawing ink: ${String(stroke.ink)}`);
    return letter + stroke.points.map(([x, y]) => pair(clampGrid(x)) + pair(clampGrid(y))).join("");
}
/** Text that is not a drawing (an old value, a hand edit) loses only the strokes that cannot be read. */
export function decodeDrawing(value) {
    return value.split(".").flatMap((text) => {
        const ink = text[0] === "x" ? "eraser" : inks[letters.indexOf(text[0] ?? "?")];
        if (ink === undefined || !/^.(?:[0-9a-v]{4})+$/.test(text))
            return [];
        const points = [];
        const read = (at) => digits.indexOf(text[at]) * 32 + digits.indexOf(text[at + 1]);
        for (let at = 1; at < text.length; at += 4)
            points.push([read(at), read(at + 2)]);
        return [{ ink, points }];
    });
}
const distanceToSegment = ([px, py], [ax, ay], [bx, by]) => {
    const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
/** Ramer–Douglas–Peucker with its own stack: a long scribble must not overflow the call stack. */
export function simplifyDrawingPoints(points, tolerance = drawingPadRecipe.tolerance) {
    if (points.length < 3)
        return [...points];
    const keep = new Set([0, points.length - 1]);
    const stack = [[0, points.length - 1]];
    while (stack.length > 0) {
        const [first, last] = stack.pop();
        let farthest = -1, most = tolerance;
        for (let index = first + 1; index < last; index += 1) {
            const distance = distanceToSegment(points[index], points[first], points[last]);
            if (distance > most) {
                most = distance;
                farthest = index;
            }
        }
        if (farthest > 0) {
            keep.add(farthest);
            stack.push([first, farthest], [farthest, last]);
        }
    }
    return points.filter((_, index) => keep.has(index));
}
/** The drawing with one more stroke, or `null` when it would pass `maxLength`. `shape` marks an empty drawing only. */
export function appendDrawingStroke(value, stroke, maxLength = drawingPadRecipe.defaultMaxLength, shape = "square") {
    const text = encodeDrawingStroke({ ink: stroke.ink, points: simplifyDrawingPoints(stroke.points) });
    const before = value === "" ? shapeMark(shape) : value;
    const next = before === "" ? text : `${before}.${text}`;
    return next.length > maxLength ? null : next;
}
/** The drawing without its last stroke; `""` when none is left, also after a shape mark. */
export function undoDrawingStroke(value) {
    const at = value.lastIndexOf(".");
    const left = at < 0 ? "" : value.slice(0, at);
    return left === shapeMark(readDrawingShape(left)) ? "" : left;
}
/**
 * A path through the points with each bend rounded over `bend` at most, or half a side when it is shorter: a curve, whose
 * simplified points lie close together, stays round, and a corner between two long lines stays a corner.
 */
export function drawingStrokePath(points) {
    const [first, ...rest] = points;
    if (!first)
        return "";
    if (rest.length === 0)
        return `M${first[0]},${first[1]}l0.1,0.1`;
    const round = (value) => Math.round(value * 10) / 10;
    const toward = ([x, y], [tx, ty]) => {
        const length = Math.hypot(tx - x, ty - y);
        const share = length === 0 ? 0 : Math.min(0.5, drawingPadRecipe.bend / length);
        return `${round(x + (tx - x) * share)},${round(y + (ty - y) * share)}`;
    };
    let path = `M${first[0]},${first[1]}`;
    rest.forEach((point, index) => {
        const next = rest[index + 1];
        path += next ? `L${toward(point, index === 0 ? first : rest[index - 1])}Q${point[0]},${point[1]} ${toward(point, next)}` : `L${point[0]},${point[1]}`;
    });
    return path;
}
const tenth = (value) => Math.round(value * 10) / 10;
const whole = (value, min, max) => typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : min;
/** One entry a written letter: NFC first (a Mac file name spells 가 as two), marks and joined parts stay with their letter. */
export function splitGuideLetters(text) {
    return text.normalize("NFC").replace(/\r?\n/g, " ").match(/\P{M}\p{M}*(?:\u200d\P{M}\p{M}*)*/gu)?.slice(0, drawingPadRecipe.guide.maxBoxes) ?? [];
}
/** Columns and box side for `count` boxes in reading order. */
export function resolveGuideBoxes(count, shape) {
    const { grid, guide } = drawingPadRecipe;
    const width = grid - guide.margin * 2, height = drawingShapeHeight(shape) - guide.margin * 2;
    const fit = (columns) => {
        const rows = Math.ceil(count / columns);
        return { columns, rows, size: Math.floor(Math.min(width / columns, height / rows)) };
    };
    let best = fit(count);
    if (best.size >= guide.oneRow)
        return best;
    // From one row down, so on a tie the wider arrangement stays.
    for (let columns = count - 1; columns >= 1; columns -= 1) {
        const next = fit(columns);
        if (next.size > best.size)
            best = next;
    }
    return best;
}
/** What to draw over the ink, or `null` for nothing. A count out of range is brought into it. */
export function resolveDrawingGuide(guide, shape) {
    const { grid, guide: recipe } = drawingPadRecipe;
    const height = drawingShapeHeight(shape);
    if (guide?.kind === "grid") {
        const columns = whole(guide.columns, recipe.grid.min, recipe.grid.max), step = grid / columns;
        let lines = "";
        for (let at = 1; at < columns; at += 1)
            lines += `M${tenth(at * step)},0V${height}`;
        for (let at = 1; at * step < height - 1; at += 1)
            lines += `M0,${tenth(at * step)}H${grid}`;
        return { letters: [], lines, crosses: "" };
    }
    const texts = guide?.kind === "letters" ? splitGuideLetters(String(guide.text ?? ""))
        : guide?.kind === "boxes" ? Array.from({ length: whole(guide.count, 1, recipe.maxBoxes) }, () => "") : [];
    if (texts.length === 0)
        return null;
    const { columns, rows, size } = resolveGuideBoxes(texts.length, shape);
    const left = (grid - columns * size) / 2, top = (height - rows * size) / 2, half = size / 2, fontSize = tenth(size * recipe.letter.size);
    const letters = [];
    let lines = "", crosses = "";
    texts.forEach((text, index) => {
        const x = left + (index % columns) * size, y = top + Math.floor(index / columns) * size;
        lines += `M${x},${y}h${size}v${size}h${-size}z`;
        crosses += `M${x + half},${y}v${size}M${x},${y + half}h${size}`;
        if (text.trim() !== "")
            letters.push({ text, x: x + half, y: tenth(y + half + fontSize * recipe.letter.baseline), fontSize });
    });
    return { letters, lines, crosses };
}
//# sourceMappingURL=drawing-pad.js.map
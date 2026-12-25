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
} as const;
export const drawingPadPaper = "#ffffff";
export type DrawingInk = keyof typeof drawingPadInkColors;
export type DrawingPadInk = DrawingInk | "eraser";
export type DrawingPadStroke = Readonly<{ ink: DrawingPadInk; points: readonly (readonly [number, number])[] }>;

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
  /** The line around the paper. The grid lies inside it. */
  border: strokeWidth.default,
  /** Fits a private text field of a mini-app record with room to spare. */
  defaultMaxLength: 8000,
} as const;

/**
 * Where a touch lies on the grid. It is measured from the outer edge of a paper `width` wide, and the grid lies inside the
 * border (2026-12-25: read from the outer edge, the ink ran up to 1.4pt from the finger). Outside the paper it is held at
 * the edge.
 */
export function drawingPoint(touch: Readonly<{ x: number; y: number }>, width: number): readonly [number, number] {
  const { grid, border } = drawingPadRecipe;
  const scale = grid / Math.max(width - border * 2, 1);
  const hold = (at: number) => Math.max(0, Math.min(grid - 1, Math.round((at - border) * scale)));
  return [hold(touch.x), hold(touch.y)];
}

// Stored text: the order and letters never change, a new ink goes last with a new letter ("x" is the eraser).
const inks = ["black", "red", "orange", "yellow", "green", "blue", "purple", "pink", "brown"] as const satisfies readonly DrawingInk[];
const letters = "kroygbpiw";
const digits = "0123456789abcdefghijklmnopqrstuv";
const pair = (value: number) => digits[value >> 5]! + digits[value & 31]!;
const clampGrid = (value: number) => Math.max(0, Math.min(drawingPadRecipe.grid - 1, Math.round(value)));

export function encodeDrawingStroke(stroke: DrawingPadStroke): string {
  const letter = stroke.ink === "eraser" ? "x" : letters[inks.indexOf(stroke.ink)];
  if (letter === undefined) throw new TypeError(`Unsupported drawing ink: ${String(stroke.ink)}`);
  return letter + stroke.points.map(([x, y]) => pair(clampGrid(x)) + pair(clampGrid(y))).join("");
}

/** Text that is not a drawing (an old value, a hand edit) loses only the strokes that cannot be read. */
export function decodeDrawing(value: string): DrawingPadStroke[] {
  return value.split(".").flatMap((text): DrawingPadStroke[] => {
    const ink = text[0] === "x" ? "eraser" : inks[letters.indexOf(text[0] ?? "?")];
    if (ink === undefined || !/^.(?:[0-9a-v]{4})+$/.test(text)) return [];
    const points: [number, number][] = [];
    const read = (at: number) => digits.indexOf(text[at]!) * 32 + digits.indexOf(text[at + 1]!);
    for (let at = 1; at < text.length; at += 4) points.push([read(at), read(at + 2)]);
    return [{ ink, points }];
  });
}

const distanceToSegment = ([px, py]: readonly [number, number], [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) => {
  const dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};

/** Ramer–Douglas–Peucker with its own stack: a long scribble must not overflow the call stack. */
export function simplifyDrawingPoints(points: readonly (readonly [number, number])[], tolerance: number = drawingPadRecipe.tolerance): (readonly [number, number])[] {
  if (points.length < 3) return [...points];
  const keep = new Set([0, points.length - 1]);
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop()!;
    let farthest = -1, most = tolerance;
    for (let index = first + 1; index < last; index += 1) {
      const distance = distanceToSegment(points[index]!, points[first]!, points[last]!);
      if (distance > most) { most = distance; farthest = index; }
    }
    if (farthest > 0) { keep.add(farthest); stack.push([first, farthest], [farthest, last]); }
  }
  return points.filter((_, index) => keep.has(index));
}

/** The drawing with one more stroke, or `null` when it would pass `maxLength`. */
export function appendDrawingStroke(value: string, stroke: DrawingPadStroke, maxLength: number = drawingPadRecipe.defaultMaxLength): string | null {
  const text = encodeDrawingStroke({ ink: stroke.ink, points: simplifyDrawingPoints(stroke.points) });
  const next = value === "" ? text : `${value}.${text}`;
  return next.length > maxLength ? null : next;
}

/** The drawing without its last stroke. */
export function undoDrawingStroke(value: string): string {
  const at = value.lastIndexOf(".");
  return at < 0 ? "" : value.slice(0, at);
}

/**
 * A path through the points with each bend rounded over `bend` at most, or half a side when it is shorter: a curve, whose
 * simplified points lie close together, stays round, and a corner between two long lines stays a corner.
 */
export function drawingStrokePath(points: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  if (rest.length === 0) return `M${first[0]},${first[1]}l0.1,0.1`;
  const round = (value: number) => Math.round(value * 10) / 10;
  const toward = ([x, y]: readonly [number, number], [tx, ty]: readonly [number, number]) => {
    const length = Math.hypot(tx - x, ty - y);
    const share = length === 0 ? 0 : Math.min(0.5, drawingPadRecipe.bend / length);
    return `${round(x + (tx - x) * share)},${round(y + (ty - y) * share)}`;
  };
  let path = `M${first[0]},${first[1]}`;
  rest.forEach((point, index) => {
    const next = rest[index + 1];
    path += next ? `L${toward(point, index === 0 ? first : rest[index - 1]!)}Q${point[0]},${point[1]} ${toward(point, next)}` : `L${point[0]},${point[1]}`;
  });
  return path;
}

import { describe, expect, it } from "vitest";
import {
  appendDrawingStroke, decodeDrawing, drawingPadRecipe, drawingPoint, drawingShapeHeight, drawingShapeOr, drawingStrokePath, encodeDrawingStroke, readDrawingShape, resolveDrawingGuide, resolveGuideBoxes,
  simplifyDrawingPoints, splitGuideLetters, undoDrawingStroke, type DrawingGuide, type DrawingShape,
} from "../src/drawing-pad.js";
import { resolveSpinWheelRest, resolveSpinWheelSlices, resolveSpinWheelTarget } from "../src/spin-wheel.js";
import { resolveSwipeAreaDirection } from "../src/swipe-area.js";

const items = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `i${index}`, label: `벌칙 ${index}` }));

describe("SpinWheel", () => {
  it("stops with the drawn slice under the pointer, for every slice and any start", () => {
    for (const count of [2, 3, 7, 9, 17, 24]) {
      const slices = resolveSpinWheelSlices(items(count));
      for (const slice of slices) for (const [key, from] of [["a", 0], ["draw-17", 200], ["긴 열쇠", 1999.5]] as const) {
        const target = resolveSpinWheelTarget(from, resolveSpinWheelRest(slices, slice.id, key)!);
        expect(target - from).toBeGreaterThanOrEqual(1800);
        // The wheel turned `target` clockwise, so the pointer is over the slice at -target.
        const under = ((-target % 360) + 360) % 360;
        expect(under).toBeGreaterThan(slice.startAngle);
        expect(under).toBeLessThan(slice.endAngle);
      }
    }
  });
  it("never puts one colour on two neighbours", () => {
    for (let count = 2; count <= 24; count += 1) {
      const tones = resolveSpinWheelSlices(items(count)).map((slice) => slice.tone);
      tones.forEach((tone, index) => expect(tone).not.toBe(tones[(index + 1) % count]));
    }
  });
  it("refuses what it cannot draw and rests nowhere without a result", () => {
    expect(() => resolveSpinWheelSlices(items(1))).toThrow(RangeError);
    expect(() => resolveSpinWheelSlices(items(25))).toThrow(RangeError);
    expect(resolveSpinWheelRest(resolveSpinWheelSlices(items(3)), null, "a")).toBeNull();
  });
});

it("SwipeArea names a direction only after the distance, by the longer side", () => {
  expect(resolveSwipeAreaDirection(20, -10)).toBeNull();
  expect(resolveSwipeAreaDirection(30, -10)).toBe("right");
  expect(resolveSwipeAreaDirection(-30, 12)).toBe("left");
  expect(resolveSwipeAreaDirection(8, -40)).toBe("up");
  expect(resolveSwipeAreaDirection(8, 40)).toBe("down");
});

describe("DrawingPad value", () => {
  const circle = Array.from({ length: 400 }, (_, index) => [Math.round(512 + 300 * Math.cos(index / 63)), Math.round(512 + 300 * Math.sin(index / 63))] as const);
  it("keeps ink and points through the string", () => {
    const stroke = { ink: "green", points: [[0, 1023], [512, 7]] } as const;
    expect(decodeDrawing(encodeDrawingStroke(stroke))).toEqual([stroke]);
  });
  it("stores a long curve in few points that stay on it", () => {
    const kept = simplifyDrawingPoints(circle);
    expect(kept.length).toBeLessThan(60);
    for (const [x, y] of kept) expect(Math.abs(Math.hypot(x - 512, y - 512) - 300)).toBeLessThan(2);
  });
  it("undoes one stroke, refuses one past the limit and skips text it cannot read", () => {
    const one = appendDrawingStroke("", { ink: "black", points: [[1, 1]] })!;
    const two = appendDrawingStroke(one, { ink: "eraser", points: circle })!;
    expect(undoDrawingStroke(two)).toBe(one);
    expect(undoDrawingStroke(one)).toBe("");
    expect(appendDrawingStroke(one, { ink: "black", points: circle }, 40)).toBeNull();
    expect(decodeDrawing(`${one}.oops.k12`)).toHaveLength(1);
    expect(decodeDrawing("")).toEqual([]);
  });
  it("marks a wide drawing once, keeps its shape and leaves nothing after the last undo", () => {
    const dot = { ink: "black", points: [[1, 1]] } as const, limit = drawingPadRecipe.defaultMaxLength;
    const one = appendDrawingStroke("", dot, limit, "wide")!;
    expect(one).toBe("#2.k0101");
    const two = appendDrawingStroke(one, { ink: "red", points: [[2, 2]] }, limit, "strip")!;
    expect(two).toBe("#2.k0101.r0202");
    expect(readDrawingShape(two)).toBe("wide");
    expect(decodeDrawing(two)).toHaveLength(2);
    expect(undoDrawingStroke(two)).toBe(one);
    expect(undoDrawingStroke(one)).toBe("");
    expect(appendDrawingStroke("", dot, 7, "wide")).toBeNull();
    expect(appendDrawingStroke("", dot, 8, "wide")).toBe(one);
    for (const value of ["", "k0101", "#9.k0101", "#2k.k0101"]) expect(readDrawingShape(value)).toBe("square");
    expect(drawingShapeOr("toString")).toBe("square");
  });
  it("puts a touch where the grid is drawn, inside the border, on every shape", () => {
    for (const shape of ["square", "wide", "strip"] as const) {
      const width = 322, drawn = (width - 2) / drawingPadRecipe.grid;
      for (const at of [[1, 1], [40, 30], [161, 53], [300, 100]] as const) {
        const point = drawingPoint({ x: at[0], y: at[1] }, width, shape);
        expect(Math.abs(1 + point[0] * drawn - at[0])).toBeLessThan(0.17);
        expect(Math.abs(1 + point[1] * drawn - at[1])).toBeLessThan(0.17);
      }
      expect(drawingPoint({ x: -40, y: 999 }, width, shape)).toEqual([0, drawingShapeHeight(shape) - 1]);
      expect(drawingPoint({ x: width, y: 0 }, width, shape)).toEqual([1023, 0]);
    }
  });
});

describe("DrawingPad guide", () => {
  it("gives a written letter one box, a space an empty one", () => {
    expect(splitGuideLetters("사과".normalize("NFD"))).toEqual(["사", "과"]);
    const marks = resolveDrawingGuide({ kind: "letters", text: "가  " }, "square")!;
    expect(marks.letters.map((letter) => letter.text)).toEqual(["가"]);
    expect(marks.lines.match(/z/g)).toHaveLength(3);
  });
  it("keeps every box inside the margin and a short word on one row", () => {
    for (const shape of ["square", "wide", "strip"] as const satisfies readonly DrawingShape[]) for (let count = 1; count <= 100; count += 1) {
      const { columns, rows, size } = resolveGuideBoxes(count, shape);
      expect(columns * rows).toBeGreaterThanOrEqual(count);
      expect(size).toBeGreaterThan(0);
      expect(columns * size).toBeLessThanOrEqual(1024 - 64);
      expect(rows * size).toBeLessThanOrEqual(drawingShapeHeight(shape) - 64);
    }
    expect(resolveGuideBoxes(4, "square")).toEqual({ columns: 4, rows: 1, size: 240 });
    expect(resolveGuideBoxes(5, "square")).toEqual({ columns: 3, rows: 2, size: 320 });
  });
  it("brings a size out of range into it and draws nothing for what it does not know", () => {
    const boxes = (count: unknown) => resolveDrawingGuide({ kind: "boxes", count } as DrawingGuide, "square")!.lines.match(/z/g)!.length;
    expect([Number.NaN, -3, "5", 4, 500].map(boxes)).toEqual([1, 1, 1, 4, 100]);
    const squares = (columns: number) => resolveDrawingGuide({ kind: "grid", columns }, "wide")!.lines;
    expect(squares(8).match(/V/g)).toHaveLength(7);
    expect(squares(8).match(/H/g)).toHaveLength(3);
    expect(squares(1)).toBe(squares(4));
    expect(resolveDrawingGuide(undefined, "square")).toBeNull();
    expect(resolveDrawingGuide({ kind: "letters", text: "" }, "square")).toBeNull();
    expect(resolveDrawingGuide({ kind: "photo" } as unknown as DrawingGuide, "square")).toBeNull();
  });
});

it("keeps the corner between two long lines and rounds a tight curve", () => {
  expect(drawingStrokePath([[0, 0], [200, 0], [200, 200]])).toBe("M0,0L172,0Q200,0 200,28L200,200");
  expect(drawingStrokePath([[0, 0], [20, 0], [20, 20]])).toBe("M0,0L10,0Q20,0 20,10L20,20");
});

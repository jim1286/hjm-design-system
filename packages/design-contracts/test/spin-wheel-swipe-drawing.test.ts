import { describe, expect, it } from "vitest";
import { appendDrawingStroke, decodeDrawing, drawingPadRecipe, drawingPoint, drawingStrokePath, encodeDrawingStroke, simplifyDrawingPoints, undoDrawingStroke } from "../src/drawing-pad.js";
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
  it("puts a touch where the grid is drawn, inside the border, and holds it at the edge", () => {
    const width = 322, drawn = (width - 2) / drawingPadRecipe.grid;
    for (const at of [[1, 1], [40, 30], [161, 53], [300, 300]] as const) {
      const point = drawingPoint({ x: at[0], y: at[1] }, width);
      expect(Math.abs(1 + point[0] * drawn - at[0])).toBeLessThan(0.17);
      expect(Math.abs(1 + point[1] * drawn - at[1])).toBeLessThan(0.17);
    }
    expect(drawingPoint({ x: -40, y: 999 }, width)).toEqual([0, 1023]);
    expect(drawingPoint({ x: 322, y: 0 }, width)).toEqual([1023, 0]);
  });
});

it("keeps the corner between two long lines and rounds a tight curve", () => {
  expect(drawingStrokePath([[0, 0], [200, 0], [200, 200]])).toBe("M0,0L172,0Q200,0 200,28L200,200");
  expect(drawingStrokePath([[0, 0], [20, 0], [20, 20]])).toBe("M0,0L10,0Q20,0 20,10L20,20");
});

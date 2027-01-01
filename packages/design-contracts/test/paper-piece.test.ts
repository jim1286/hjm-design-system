import { describe, expect, it } from "vitest";
import { resolvePaperOutline, type PaperShape } from "../src/paper-piece.js";

const ends = (path: string) => [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)(?= [MLAZ]|$)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);

describe("resolvePaperOutline", () => {
  it("keeps every shape closed and inside its box", () => {
    for (const shape of ["ticket", "stamp", "receipt"] satisfies PaperShape[]) {
      const drawn = resolvePaperOutline(shape, 240, 160)!;
      expect(drawn.outline.endsWith("Z")).toBe(true);
      for (const [x, y] of ends(drawn.outline)) {
        expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(240);
        expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(160);
      }
    }
  });
  it("cuts the notches at the tear line, inward, in both directions", () => {
    const across = resolvePaperOutline("ticket", 240, 160, { splitAt: 100.5, notch: 10 })!;
    expect(across.outline).toContain("L239.5 90.5 A10 10 0 0 0 239.5 110.5");
    expect(across.tear?.line).toBe("M18.5 100.5 L221.5 100.5");
    const down = resolvePaperOutline("ticket", 240, 160, { splitAt: 100.5, notch: 10, tear: "vertical" })!;
    expect(down.outline).toContain("L90.5 159.5 A10 10 0 0 1 110.5 159.5");
    expect(down.tear?.line).toBe("M100.5 18.5 L100.5 141.5");
  });
  it("draws a plain ticket while the split leaves no room for notches", () => {
    expect(resolvePaperOutline("ticket", 240, 160, { splitAt: 8 })?.tear).toBeNull();
    expect(resolvePaperOutline("ticket", 240, 160)?.tear).toBeNull();
  });
  it("returns nothing for a box that is not laid out yet", () => {
    expect(resolvePaperOutline("stamp", 0, 0)).toBeNull();
    expect(resolvePaperOutline("receipt", Number.NaN, 100)).toBeNull();
  });
});

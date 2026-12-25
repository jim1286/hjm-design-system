import { describe, expect, it } from "vitest";
import {
  cellGridCategoryTones,
  cellGridRecipe,
  cellGridSelectionUsesContent,
  resolveCellGridCategoryColors,
  resolveCellGridGlyphSize,
  resolveCellGridLayout,
  resolveCellGridSelectedInset,
  resolveCellGridTone,
  validateCellGrid,
  type CellGridCategoryTone,
} from "../src/cell-grid.js";
import { THEMES } from "../src/colors.js";
import { datavizSeriesCount, datavizSeriesPalette } from "../src/dataviz.js";
import { glyph, resolveInnerRadius } from "../src/foundations.js";
import { contrastRatio } from "../src/palette-contrast.js";
import { semanticColors } from "../src/semantic-colors.js";

const cells = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `cell ${index}` }));
const valid = { label: "Board", variant: "board", columns: 3, cells: cells(9), gap: "xxs", aspectRatio: "square" } as const;

describe("CellGrid contract", () => {
  it("accepts the column range of each variant and rejects the rest", () => {
    expect(() => validateCellGrid(valid)).not.toThrow();
    expect(() => validateCellGrid({ ...valid, columns: 1 })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, columns: 11 })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, columns: 2.5 })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, variant: "keypad", columns: 2 })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, variant: "keypad", columns: 6 })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, variant: "keypad", columns: 4 })).not.toThrow();
  });

  it("caps the grid at 100 cells and needs at least one", () => {
    expect(() => validateCellGrid({ ...valid, columns: 10, cells: cells(100) })).not.toThrow();
    expect(() => validateCellGrid({ ...valid, columns: 10, cells: cells(101) })).toThrow(RangeError);
    expect(() => validateCellGrid({ ...valid, cells: [] })).toThrow(RangeError);
  });

  it("rejects duplicate or empty ids and empty names", () => {
    expect(() => validateCellGrid({ ...valid, label: " " })).toThrow(TypeError);
    expect(() => validateCellGrid({ ...valid, cells: [...cells(2), { id: "c0", accessibilityLabel: "again" }] })).toThrow(/unique/);
    expect(() => validateCellGrid({ ...valid, cells: [{ id: "", accessibilityLabel: "x" }] })).toThrow(TypeError);
    expect(() => validateCellGrid({ ...valid, cells: [{ id: "a", accessibilityLabel: "" }] })).toThrow(/accessibilityLabel/);
  });

  it("floors the cell width so no fractional seam opens, and centres the remainder", () => {
    // 343pt slot, 9 columns, framed with the 4pt board gap: (343 − 8 − 32) / 9 = 33.67 → 33.
    const layout = resolveCellGridLayout({ variant: "board", columns: 9, cellCount: 81, gap: "xxs", framed: true, aspectRatio: "square", width: 343 });
    expect(layout).toMatchObject({ rows: 9, cellWidth: 33, cellHeight: 33, gap: 4, framePadding: 4, frameRadius: "lg" });
    expect(layout.boardWidth).toBe(33 * 9 + 4 * 8 + 8);
    expect(layout.boardWidth).toBeLessThanOrEqual(343);
    expect(layout.boardHeight).toBe(layout.boardWidth);
  });

  it("rejects a column count whose cells would fall under the variant minimum (D11)", () => {
    // 10 columns on the same slot would be 29pt cells, under the 32pt board floor.
    expect(() => resolveCellGridLayout({ variant: "board", columns: 10, cellCount: 100, gap: "xxs", framed: true, aspectRatio: "square", width: 343 })).toThrow(RangeError);
    expect(() => resolveCellGridLayout({ variant: "board", columns: 10, cellCount: 100, gap: "xxs", framed: true, aspectRatio: "square", width: 400 })).not.toThrow();
    // Keypad keys keep the 44pt touch target.
    expect(() => resolveCellGridLayout({ variant: "keypad", columns: 5, cellCount: 20, gap: "xs", framed: false, aspectRatio: "landscape", width: 240 })).toThrow(RangeError);
  });

  it("draws smaller cells instead of rejecting them only when asked", () => {
    const slot = { variant: "board", columns: 10, cellCount: 100, gap: "xxs", framed: true, aspectRatio: "square" } as const;
    expect(resolveCellGridLayout({ ...slot, width: 343, belowMinimum: "shrink" })).toMatchObject({ cellWidth: 29, cellHeight: 29, boardWidth: 334 });
    expect(resolveCellGridLayout({ ...slot, width: 20, belowMinimum: "shrink" })).toMatchObject({ cellWidth: 1, cellHeight: 1 });
    expect(() => resolveCellGridLayout({ ...slot, width: 343, belowMinimum: "reject" })).toThrow(RangeError);
    // A slot with room for them gives the same board either way.
    expect(resolveCellGridLayout({ ...slot, width: 400, belowMinimum: "shrink" })).toEqual(resolveCellGridLayout({ ...slot, width: 400 }));
  });

  it("keeps keypad keys at least the large button height", () => {
    const layout = resolveCellGridLayout({ variant: "keypad", columns: 4, cellCount: 20, gap: "xs", framed: false, aspectRatio: "landscape", width: 220 });
    expect(layout.cellWidth).toBe(49);
    expect(layout.cellHeight).toBe(cellGridRecipe.variants.keypad.minCellHeight);
    expect(layout.frameRadius).toBeNull();
    expect(layout.cellRadius).toBe("md");
  });

  it("fits a bounded height by shrinking a board, keeping its cell ratio", () => {
    const free = resolveCellGridLayout({ variant: "board", columns: 3, cellCount: 9, gap: "xxs", framed: true, aspectRatio: "square", width: 343 });
    const bounded = resolveCellGridLayout({ variant: "board", columns: 3, cellCount: 9, gap: "xxs", framed: true, aspectRatio: "square", width: 343, height: 200 });
    expect(free.cellWidth).toBe(109);
    expect(bounded.boardHeight).toBeLessThanOrEqual(200);
    expect(bounded.cellWidth).toBe(bounded.cellHeight);
    // A height equal to the free board's own height changes nothing (the measurement can feed back without shrinking it).
    expect(resolveCellGridLayout({ variant: "board", columns: 3, cellCount: 9, gap: "xxs", framed: true, aspectRatio: "square", width: 343, height: free.boardHeight })).toEqual(free);
  });

  it("gives framed board cells the concentric radius and the neutral plate of the frame", () => {
    expect(resolveCellGridLayout({ variant: "board", columns: 3, cellCount: 9, gap: "xxs", framed: true, aspectRatio: "square", width: 300 }).cellRadius).toBe(resolveInnerRadius("lg", "xxs"));
    expect(resolveCellGridLayout({ variant: "board", columns: 3, cellCount: 9, gap: "xxs", framed: false, aspectRatio: "square", width: 300 }).cellRadius).toBe("sm");
    expect(resolveCellGridTone("board", "neutral", true)).toBe(cellGridRecipe.variants.board.neutral.framed);
    expect(resolveCellGridTone("board", "neutral", false).background).toEqual(cellGridRecipe.frame.background);
    expect(resolveCellGridTone("keypad", "brand", false)).toBe(cellGridRecipe.tones.brand);
  });
});

describe("CellGrid tones and content (design 2 §1)", () => {
  it("gives quiet its own roles per variant: a lightly outlined function key, an unpainted board place", () => {
    expect(resolveCellGridTone("keypad", "quiet", false)).toEqual({ background: semanticColors.surface.default, content: semanticColors.content.primary, border: semanticColors.border.default });
    expect(resolveCellGridTone("board", "quiet", true)).toEqual({ background: null, content: semanticColors.content.secondary, border: null });
    expect(resolveCellGridTone("board", "quiet", false).background).toBeNull();
  });

  it("names as many category tones as the chart series palette has colours", () => {
    // Exhaustive record: adding or removing a category name without the palette (or the reverse) fails here.
    const named: Record<CellGridCategoryTone, true> = {
      category1: true, category2: true, category3: true, category4: true, category5: true, category6: true, category7: true, category8: true,
    };
    expect(Object.keys(named)).toEqual([...cellGridCategoryTones]);
    expect(cellGridCategoryTones).toHaveLength(datavizSeriesCount);
    expect(cellGridRecipe.category.count).toBe(datavizSeriesCount);
  });

  it("fills category cells with the series palette in order and reaches 4.5:1 ink in both themes (16 cells)", () => {
    for (const theme of ["light", "dark"] as const) {
      cellGridCategoryTones.forEach((tone, index) => {
        const colors = resolveCellGridCategoryColors(tone, theme, THEMES[theme]);
        expect(colors.background).toBe(datavizSeriesPalette[theme][index]);
        expect(contrastRatio(colors.content, colors.background)).toBeGreaterThanOrEqual(cellGridRecipe.category.minimumContrast);
      });
    }
    // Teal is the reason for the third ink: neither the badge inks reach 4.5 on it, the dark canvas does.
    expect(resolveCellGridCategoryColors("category3", "light", THEMES.light).content).toBe(THEMES.dark.bg);
    expect(resolveCellGridCategoryColors("category1", "light", THEMES.light).content).toBe(THEMES.light.onStatusFill);
  });

  it("outlines a selected filled cell with its own ink and the rest with the brand stroke", () => {
    expect(cellGridSelectionUsesContent("brand")).toBe(true);
    expect(cellGridSelectionUsesContent("category5")).toBe(true);
    for (const tone of ["neutral", "quiet", "muted", "success", "warning", "danger"] as const) expect(cellGridSelectionUsesContent(tone)).toBe(false);
  });

  it("moves only the ink outline of a filled cell inside, and only when asked", () => {
    expect(cellGridRecipe.defaults.selectedEdge).toBe("flush");
    for (const tone of ["brand", ...cellGridCategoryTones] as const) {
      expect(resolveCellGridSelectedInset(tone, "flush")).toBe(0);
      expect(resolveCellGridSelectedInset(tone, "inset")).toBe(2);
    }
    for (const tone of ["neutral", "quiet", "muted", "success", "warning", "danger"] as const) expect(resolveCellGridSelectedInset(tone, "inset")).toBe(0);
  });

  it("sizes content glyphs from the cell width", () => {
    expect(resolveCellGridGlyphSize(43)).toBe(glyph.sm);
    expect(resolveCellGridGlyphSize(44)).toBe(glyph.md);
    expect(resolveCellGridGlyphSize(43)).toBe(20);
    expect(resolveCellGridGlyphSize(44)).toBe(24);
  });

  it("rejects a keypad nobody can press and accepts a display-only board", () => {
    expect(() => validateCellGrid({ ...valid, variant: "keypad", columns: 3, interactive: false })).toThrow(new TypeError("CellGrid keypad needs onCellPress"));
    expect(() => validateCellGrid({ ...valid, interactive: false })).not.toThrow();
    // The size and name rules still apply to a display-only grid.
    expect(() => validateCellGrid({ ...valid, interactive: false, columns: 11 })).toThrow(RangeError);
  });
});

describe("resolveInnerRadius", () => {
  it("returns the largest radius token at or below outer − padding", () => {
    expect(resolveInnerRadius("lg", "xs")).toBe("sm");
    expect(resolveInnerRadius("xl", "sm")).toBe("md");
    expect(resolveInnerRadius("lg", "xxs")).toBe("md");
  });
  it("falls back to sm when the padding reaches the radius and keeps a capsule a capsule", () => {
    expect(resolveInnerRadius("lg", "md")).toBe("sm");
    expect(resolveInnerRadius("sm", "xxxl")).toBe("sm");
    expect(resolveInnerRadius("full", "md")).toBe("full");
  });
});

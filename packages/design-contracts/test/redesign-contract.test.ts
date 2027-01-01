import { describe, expect, it } from "vitest";
import { ACCENTS, THEMES, accentFill } from "../src/colors.js";
import { fixedColor, resolveColorReference } from "../src/color-references.js";
import { chartBarPath, chartRecipe, resolveBarGeometry } from "../src/chart.js";
import { defineHjmDesignProfile } from "../src/design-profile.js";
import { motion, pressScale, resolvePressScale, resolveSpringCurve, sampleSpring, spring, springSettleDuration } from "../src/foundations.js";
import { contrastRatio } from "../src/palette-contrast.js";
import { resolveButtonColors, resolveButtonDepth, resolveButtonRadius, resolveSurfaceEdge } from "../src/base-recipes.js";
import { resolveSwitchThumbColor, switchRecipe } from "../src/component-recipes.js";
import { resolveNumberFieldHoldInterval } from "../src/number-field.js";
import * as contracts from "../src/index.js";
import { resolveSheetOverdrag, sheetDragRecipe, sheetPanelBehavior } from "../src/sheet.js";
import { productProfileInput } from "./fixtures/product-profile.js";

const themes = ["light", "dark"] as const;
const product = defineHjmDesignProfile(productProfileInput);
const paletteOf = (theme: "light" | "dark", colors = THEMES[theme]) =>
  ({ theme: colors, statusAccents: ACCENTS[theme], statusAccentFills: accentFill });

/** Every spring a contract hands to a renderer, found by its numbers. */
function springsIn(value: unknown, path: string, seen = new Set<object>()): ReadonlyArray<readonly [string, Record<string, unknown>]> {
  if (typeof value !== "object" || value === null || seen.has(value)) return [];
  seen.add(value);
  const record = value as Record<string, unknown>;
  if ("stiffness" in record || "damping" in record) return [[path, record]];
  return Object.entries(record).flatMap(([key, child]) => springsIn(child, `${path}.${key}`, seen));
}

describe("spring sampling", () => {
  it("names stiffness, damping and mass in every contract spring, so no driver fills one in", () => {
    const found = [...springsIn(contracts, "contracts"), ...springsIn(sheetPanelBehavior, "sheetPanelBehavior")];
    expect(found.length).toBeGreaterThan(Object.keys(spring).length);
    for (const [path, config] of found) {
      for (const key of ["stiffness", "damping", "mass"]) expect(config[key], `${path}.${key}`).toBeGreaterThan(0);
    }
    expect(sheetPanelBehavior.spring).toEqual({ ...spring.sheet, overshootClamping: true });
  });
  it("agrees with a numerical integration in every damping regime, including a released velocity", () => {
    for (const config of [spring.press, spring.sheet, { stiffness: 400, damping: 40, mass: 1 }, { stiffness: 100, damping: 8, mass: 2 }]) {
      let position = 300;
      let speed = 1500;
      const step = 1e-6;
      for (let index = 0; index < 100_000; index += 1) {
        speed += ((-config.stiffness * position - config.damping * speed) / config.mass) * step;
        position += speed * step;
      }
      expect(sampleSpring(config, { from: 300, to: 0, velocity: 1.5 }, 100)).toBeCloseTo(position, 1);
    }
  });

  it("samples one CSS curve per spring that ends settled", () => {
    for (const config of Object.values(spring)) {
      const { duration, easing } = resolveSpringCurve(config);
      const stops = easing.slice("linear(".length, -1).split(", ").map(Number);
      expect(duration).toBe(springSettleDuration(config));
      expect(Math.abs(1 - sampleSpring(config, { from: 0, to: 1 }, duration))).toBeLessThan(0.002);
      expect([stops[0], stops.at(-1)]).toEqual([0, 1]);
      expect(stops.every(Number.isFinite)).toBe(true);
    }
    expect(motion.spring).toBe(spring);
    expect(() => sampleSpring({ stiffness: 0, damping: 1, mass: 1 }, { from: 0, to: 1 }, 1)).toThrow(RangeError);
  });
});

it("keeps the full size when a press may not scale", () => {
  expect(resolvePressScale("icon")).toBe(pressScale.icon);
  expect(resolvePressScale("icon", "none")).toBe(1);
  expect(resolvePressScale("surface", "scale", true)).toBe(1);
});

describe("tinted buttons", () => {
  it("keeps weak labels readable in the default and a product palette", () => {
    for (const [name, palette] of Object.entries({ default: THEMES, product: product.palette })) for (const theme of themes) for (const tone of ["weak", "dangerWeak"] as const) {
      const paint = resolveButtonColors(tone, palette[theme], theme);
      expect(contrastRatio(paint.content, paint.background!), `${name} ${theme} ${tone}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("never raises a quiet tone, and follows a profile's radii per size", () => {
    expect(resolveButtonDepth("raised", "weak", "medium")).toBe(0);
    expect(resolveButtonDepth("raised", "primary", "medium")).toBeGreaterThan(0);
    expect((["small", "medium", "large"] as const).map((size) => resolveButtonRadius("rounded", size))).toEqual([10, 12, 16]);
    expect(resolveButtonRadius("rounded", "large", product.tokens.radius)).toBe(6);
  });
});

it("draws a shadow or a line, never both", () => {
  const light = { elevated: true, shadowVisible: true, theme: "light" } as const;
  expect(resolveSurfaceEdge(light)).toBe(false);
  expect(resolveSurfaceEdge({ ...light, bordered: true })).toBe(false);
  expect(resolveSurfaceEdge({ ...light, theme: "dark" })).toBe(true);
  expect(resolveSurfaceEdge({ ...light, shadowVisible: false })).toBe(true);
  expect(resolveSurfaceEdge({ ...light, theme: "dark", bordered: false })).toBe(false);
  expect(resolveSurfaceEdge({ elevated: false, shadowVisible: true, theme: "light", borderAlways: true })).toBe(true);
});

it("keeps the switch visible: a 3:1 off track, a white thumb, and never a thumb lost on a near-white plate", () => {
  for (const theme of themes) {
    const palette = paletteOf(theme);
    const track = resolveColorReference(switchRecipe.colors.trackOff, palette);
    for (const ground of [THEMES[theme].bg, THEMES[theme].surface]) expect(contrastRatio(track, ground)).toBeGreaterThanOrEqual(3);
    expect([resolveSwitchThumbColor(true, palette), resolveSwitchThumbColor(false, palette)]).toEqual(["#ffffff", "#ffffff"]);
  }
  const mono = paletteOf("dark", { ...THEMES.dark, primary: "#f2f2f2", onPrimary: "#111111" });
  expect(resolveSwitchThumbColor(true, mono)).toBe("#111111");
  expect(resolveColorReference(fixedColor("#ffffff"), mono)).toBe("#ffffff");
});

it("resists a pull past the open sheet and speeds up a held stepper within its limits", () => {
  expect(resolveSheetOverdrag(-10)).toBe(0);
  expect(resolveSheetOverdrag(10)).toBeLessThan(10 * sheetDragRecipe.overdrag.resistance);
  expect(resolveSheetOverdrag(5000)).toBeLessThan(sheetDragRecipe.overdrag.max);
  expect([0, 1, 5, 40].map(resolveNumberFieldHoldInterval)).toEqual([100, 90, 50, 50]);
});

it("splits a stack with a gap from its inner pieces and rounds only its outer ends, both ways from zero", () => {
  const series = [[10, 10], [5, -4], [0, -6]].map((values, index) => ({ id: String(index), label: String(index), values }));
  for (const orientation of ["vertical", "horizontal"] as const) {
    const g = resolveBarGeometry({ categories: ["A", "B"], series, width: 300, height: 300, layout: "stacked", orientation });
    const vertical = orientation === "vertical";
    const at = (index: number, seriesIndex: number) => g.bars.find((bar) => bar.index === index && bar.seriesIndex === seriesIndex)!;
    const span = (bar: (typeof g.bars)[number]) => vertical ? [bar.y, bar.y + bar.height] : [bar.x, bar.x + bar.width];
    const ends = (from: number, to: number) => [g.value(from), g.value(to)].sort((a, b) => a - b);
    // The zero series on top does not end the stack; the piece under it does.
    expect([at(0, 0), at(0, 1), at(0, 2), at(1, 0), at(1, 1), at(1, 2)].map((bar) => bar.outerEnd)).toEqual([false, true, false, true, false, true]);
    expect(span(at(0, 1))).toEqual(ends(10, 15).map((edge) => expect.closeTo(edge, 6)));
    const [low, high] = ends(0, 10) as [number, number];
    const gap = chartRecipe.bar.stackGap;
    expect(span(at(0, 0))).toEqual((vertical ? [low + gap, high] : [low, high - gap]).map((edge) => expect.closeTo(edge, 6)));
    const [nearLow, nearHigh] = ends(-4, 0) as [number, number];
    expect(span(at(1, 1))).toEqual((vertical ? [nearLow, nearHigh - gap] : [nearLow + gap, nearHigh]).map((edge) => expect.closeTo(edge, 6)));
  }
  const box = { x: 0, y: 0, width: 10, height: 4 };
  const base = { radius: 4, vertical: true, negative: false } as const;
  expect(chartBarPath(box, { ...base, layout: "grouped", outerEnd: true }).match(/A2 2/g)).toHaveLength(4);
  expect(chartBarPath(box, { ...base, layout: "stacked", outerEnd: false })).toBe("M0 0H10V4H0V0Z");
  expect(chartBarPath(box, { ...base, layout: "stacked", outerEnd: true })).toBe("M2 0H8A2 2 0 0 1 10 2V4H0V2A2 2 0 0 1 2 0Z");
  expect(chartBarPath(box, { ...base, vertical: false, layout: "stacked", outerEnd: true, negative: true })).toBe("M2 0H10V4H2A2 2 0 0 1 0 2V2A2 2 0 0 1 2 0Z");
});

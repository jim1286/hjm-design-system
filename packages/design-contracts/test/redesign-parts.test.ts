import { describe, expect, it } from "vitest";
import { journeyProgressRecipe, resolveJourneyProgress, validateJourneyWaypoints } from "../src/journey-progress.js";
import { listMotionRecipe, resolveListMotionChange, resolveListMotionCrossing, resolveListMotionLines, resolveListMotionMoved } from "../src/list-motion.js";
import { canTransitionDigits, digitTransitionRecipe, resolveDigitTransition } from "../src/numeric-transition.js";
import { contrastRatio } from "../src/palette-contrast.js";
import { proportionBarRecipe, resolvePercentLabels, resolveProportionBar } from "../src/proportion-bar.js";
import { resolveColorReference } from "../src/color-references.js";
import { ACCENTS, accentFill, accentTint, compositeColor, THEMES } from "../src/colors.js";
import { noticeRecipe } from "../src/component-recipes.js";
import { validateRefreshingContent } from "../src/refreshing-content.js";
import { resolveSheetStep, resolveSheetStepDirection, type SheetStep } from "../src/sheet-steps.js";

describe("ProportionBar", () => {
  const bar = (values: readonly number[], extra = {}) => resolveProportionBar({ label: "이동", emptyLabel: "기록 없음", segments: values.map((value, index) => ({ id: `s${index}`, label: `구간 ${index + 1}`, value, ...extra })) }, "light");

  it("rounds to whole percentages that add up to 100", () => {
    expect(resolvePercentLabels([1, 1, 1])).toEqual(["34%", "33%", "33%"]);
    expect(resolvePercentLabels([1, 1, 1, 1, 1, 1, 1]).reduce((sum, text) => sum + Number.parseInt(text, 10), 0)).toBe(100);
  });
  it("never reads a present part as nothing or a part as the whole", () => {
    expect(resolvePercentLabels([1, 999])).toEqual(["<1%", ">99%"]);
    expect(resolvePercentLabels([0, 5])).toEqual(["0%", "100%"]);
  });
  it("keeps a zero part in the names but not on the bar", () => {
    const resolved = bar([0, 3]);
    expect(resolved.drawn.map(({ id }) => id)).toEqual(["s1"]);
    expect(resolved.accessibilityLabel).toBe("이동: 구간 1 0%, 구간 2 100%");
  });
  it("says it is empty instead of listing zeros", () => {
    for (const resolved of [bar([]), bar([0, 0])]) {
      expect(resolved.empty).toBe(true);
      expect(resolved.accessibilityLabel).toBe("이동: 기록 없음");
    }
  });
  it("draws readable content on a light and a dark product colour", () => {
    for (const color of ["#ffffff", "#101010", "#ffd400"]) {
      expect(contrastRatio(bar([1], { color }).segments[0]!.contentColor, color)).toBeGreaterThanOrEqual(proportionBarRecipe.minContrast);
    }
  });
  // 2026-12-23 iOS capture: at text contrast one icon in three turned black.
  it.each(["light", "dark"] as const)("draws the icons of neighbouring %s series in one colour", (theme) => {
    const { segments } = resolveProportionBar({ label: "이동", emptyLabel: "없음", segments: ["walk", "bus", "subway", "wait"].map((id) => ({ id, label: id, value: 1 })) }, theme);
    expect(new Set(segments.map(({ contentColor }) => contentColor)).size, JSON.stringify(segments.map(({ color, contentColor }) => [color, contentColor, contrastRatio(contentColor, color)]))).toBe(1);
  });
  it("rejects negative values and repeated ids", () => {
    expect(() => bar([-1])).toThrow(RangeError);
    expect(() => resolveProportionBar({ label: "a", emptyLabel: "b", segments: [{ id: "x", label: "x", value: 1 }, { id: "x", label: "y", value: 1 }] }, "dark")).toThrow("unique");
  });
});

describe("JourneyProgress", () => {
  it("shows an observed arrival and never rounds up to it", () => {
    expect(resolveJourneyProgress({ label: "여정", progress: 1, certainty: "confirmed" })).toMatchObject({ arrived: true, valueNow: 100, line: "solid" });
    expect(resolveJourneyProgress({ label: "여정", progress: 0.996, certainty: "confirmed" })).toMatchObject({ arrived: false, valueNow: 99, valueText: "99%" });
  });
  it("never states an estimate as a fact", () => {
    expect(resolveJourneyProgress({ label: "여정", progress: 1, certainty: "estimated", valueText: "곧 도착, 예상" })).toMatchObject({ arrived: false, valueNow: null, line: "dashed" });
    expect(() => resolveJourneyProgress({ label: "여정", progress: 0.5, certainty: "estimated" })).toThrow("valueText");
    expect(() => resolveJourneyProgress({ label: "여정", progress: null, certainty: "confirmed" })).toThrow("valueText");
  });
  it("rests in the middle of a plain line when the position is unknown", () => {
    expect(resolveJourneyProgress({ label: "여정", progress: null, certainty: "estimated", valueText: "위치 모름" })).toMatchObject({ position: 0.5, line: "none", valueNow: null });
  });
  it("rests on an end when a clock drifts past it", () => {
    expect(resolveJourneyProgress({ label: "여정", progress: 1.2, certainty: "confirmed" }).position).toBe(1);
    expect(resolveJourneyProgress({ label: "여정", progress: -0.1, certainty: "confirmed" })).toMatchObject({ position: 0, line: "none", valueNow: 0 });
  });
  it("rejects a waypoint outside the line", () => {
    expect(() => validateJourneyWaypoints([{ id: "a", progress: 1.1 }])).toThrow(RangeError);
    expect(journeyProgressRecipe.marker.regular).toBe(32);
  });
});

describe("ListMotion", () => {
  it("names the one row that was moved", () => {
    const order = ["a", "b", "c", "d"];
    expect(resolveListMotionMoved(order, ["d", "a", "b", "c"], "a")).toBe("d");
    expect(resolveListMotionMoved(order, ["b", "c", "d", "a"], null)).toBe("a");
    expect(resolveListMotionMoved(order, ["a", "c", "b", "d"], null)).toBe("c");
    expect(resolveListMotionMoved(order, ["a", "c", "b", "d"], "b")).toBe("b");
    expect(resolveListMotionMoved(order, ["d", "c", "b", "a"], "a")).toBeNull();
    expect(resolveListMotionMoved(order, order, "a")).toBeNull();
  });
  it("fades a passed row around the moment the two meet", () => {
    const row = (from: number, to: number) => ({ from, to, height: 50 });
    expect(resolveListMotionCrossing(row(50, 0), row(0, 50))).toEqual([0, 0.25, 0.75, 1]);
    // Three rows further: the nearest is met first.
    const [near, far] = [resolveListMotionCrossing(row(150, 0), row(100, 150))!, resolveListMotionCrossing(row(150, 0), row(0, 50))!];
    expect(near[0]).toBe(0);
    expect(near[3]).toBeLessThan(far[1]);
    expect(resolveListMotionCrossing(row(50, 0), row(100, 100))).toBeNull();
    expect(resolveListMotionCrossing(null, row(0, 0))).toBeNull();
  });
  it("matches every line with the one it goes on from", () => {
    const lines = (previous: string[], next: string[]) => resolveListMotionLines(resolveListMotionChange(previous, next), previous, next);
    const { out, in: back } = listMotionRecipe.separator;
    expect(lines(["a", "b", "c"], ["a", "c"])).toEqual([null, { from: 1, hidden: null }]);
    expect(lines(["a", "b", "c"], ["b", "c"])).toEqual([null, { from: 2, hidden: null }]);
    expect(lines(["a", "b"], ["a", "x", "b"])).toEqual([null, { from: 1, hidden: null }, { from: null, hidden: [0, back] }]);
    expect(lines(["a", "b"], ["a", "b", "x"])).toEqual([null, { from: 1, hidden: null }, { from: null, hidden: [0, back] }]);
    expect(lines(["a", "b", "c", "d"], ["a", "c", "b", "d"])).toEqual([null, { from: 1, hidden: null }, { from: 2, hidden: [out, back] }, { from: 3, hidden: null }]);
  });
  it("names one added, removed or reordered row", () => {
    expect(resolveListMotionChange(["a", "b"], ["a", "c", "b"])).toEqual({ kind: "insert", id: "c", index: 1 });
    expect(resolveListMotionChange(["a", "b"], ["a", "b", "c"])).toEqual({ kind: "insert", id: "c", index: 2 });
    expect(resolveListMotionChange(["a", "b", "c"], ["b", "c"])).toEqual({ kind: "remove", id: "a", index: 0 });
    expect(resolveListMotionChange(["a"], [])).toEqual({ kind: "remove", id: "a", index: 0 });
    expect(resolveListMotionChange(["a", "b"], ["b", "a"])).toEqual({ kind: "move" });
  });
  it("shows a load, a filter and a refetch at once", () => {
    for (const [from, to] of [[[], ["a"]], [["a", "b", "c"], ["a"]], [["a", "b"], ["a", "c"]], [["a", "b"], ["c", "d", "e"]], [["a"], ["a"]]] as const) {
      expect(resolveListMotionChange(from, to)).toEqual({ kind: "none" });
    }
  });
  it("leaves a long list still", () => {
    const ids = Array.from({ length: listMotionRecipe.maxItems + 1 }, (_, index) => String(index));
    expect(resolveListMotionChange(ids, ids.slice(1))).toEqual({ kind: "none" });
    expect(() => resolveListMotionChange([], ["a", "a"])).toThrow("unique");
  });
});

describe("digit transition", () => {
  it("pairs digits from the end", () => {
    expect(resolveDigitTransition("999", "1,000").map(({ previous, current }) => [previous, current])).toEqual([[null, "1"], [null, ","], ["9", "0"], ["9", "0"], ["9", "0"]]);
    expect(resolveDigitTransition("128", "129").filter(({ previous, current }) => previous !== current)).toHaveLength(1);
  });
  it("leaves out long values, other scripts and exponents", () => {
    expect(canTransitionDigits("1,234", "₩1,235")).toBe(true);
    expect(canTransitionDigits("5", "5")).toBe(false);
    expect(canTransitionDigits("1", "١٢")).toBe(false);
    expect(canTransitionDigits("1E3", "1E4")).toBe(false);
    expect(canTransitionDigits("1", "1".repeat(digitTransitionRecipe.maxLength + 1))).toBe(false);
  });
});

it("moves a sheet by the order of its steps", () => {
  const steps: readonly SheetStep[] = [{ id: "method", title: "방법" }, { id: "review", title: "확인" }];
  expect(resolveSheetStepDirection(steps, "method", "review")).toBe("forward");
  expect(resolveSheetStepDirection(steps, "review", "method")).toBe("backward");
  expect(() => resolveSheetStep(steps, "gone")).toThrow("no step");
});

it("requires words for the wait", () => {
  expect(() => validateRefreshingContent({ refreshingLabel: " " })).toThrow(TypeError);
});

// 2026-12-23 iOS capture: info alone sat on a deeper blue than the other four tones.
describe("Notice tones", () => {
  it.each(["light", "dark"] as const)("mix every %s surface at one ratio and keep text readable", (theme) => {
    const palette = { theme: THEMES[theme], statusAccents: ACCENTS[theme], statusAccentFills: accentFill };
    for (const tone of ["info", "success", "warning", "attention", "danger"] as const) {
      const { background, foreground } = noticeRecipe.tones[tone];
      expect(background.alpha).toBe(accentTint.weak);
      for (const ground of [THEMES[theme].bg, THEMES[theme].surface]) {
        const face = compositeColor(resolveColorReference({ ...background, alpha: 1 } as never, palette as never), accentTint.weak, ground);
        for (const ink of [THEMES[theme].text, THEMES[theme].textBody, resolveColorReference(foreground, palette as never)]) expect(contrastRatio(ink, face), `${tone} ${ink} on ${face}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  areaPath, arcPath, describeChart, linePath, nearestChartIndex, nearestScatterPoint, niceTicks, observedIndices,
  resolveBarGeometry, resolveChartDomain, resolveLineGeometry, resolvePieGeometry, resolveRadarGeometry,
  resolveScatterGeometry, scaleLinear, seriesExtremes, splitSegments, stackValues, stepChartIndex, validateChartSeries,
  resolveChartSummary, resolveChartCategoryTicks, resolveChartCategoryLabels, chartRecipe, estimateChartLabelWidth, fitChartLabel,
} from "../src/chart.js";
import { spacing, typography } from "../src/foundations.js";

const categories = ["3월", "4월", "5월", "6월"];
const week = ["월", "화", "수", "목", "금", "토", "일"];
const ops = { id: "ops", label: "OPS", values: [0.8, null, 0.9, 1.0] };

it("resolves summary values and extrema from the named primary series, not paint order", () => {
  const past = { id: "past", label: "과거", values: [9, 8, 7, 6] };
  const result = resolveChartSummary(categories, [past, ops], 1, { seriesId: "ops", label: "기록" });
  expect(result.label).toBe("기록");
  expect(result.category).toBe("4월");
  expect(result.value).toBeNull();
  expect(result.items.map(item => [item.series.id, item.index, item.value])).toEqual([["ops", 1, null], ["past", 0, 8]]);
  expect(result.high).toEqual({ category: "6월", value: 1 });
  expect(result.low).toEqual({ category: "3월", value: .8 });
  expect(() => resolveChartSummary(categories, [ops], 0, { seriesId: "unknown" })).toThrow(/Unknown/);
  expect(resolveChartSummary(categories, [{ ...ops, values: [0, null, null, null] }], 0, {}).value).toBe(0);
  expect(resolveChartSummary(categories, [ops], 99, {}).category).toBeNull();
});

it("shows every category that fits the measured width and thins only what does not", () => {
  const months = Array.from({ length: 8 }, (_, i) => `${i + 3}월`);
  expect(resolveChartCategoryTicks(months, 276)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  // A narrow plot keeps ordered, evenly spread labels with both ends, each pair at least a label step apart
  // (2026-12-19: [0, 2, 5, 7] put 3월 and 5월 34px apart under a 38px step).
  expect(resolveChartCategoryTicks(months, 120)).toEqual([0, 4, 7]);
  expect(resolveChartCategoryTicks(["2025", "2026"], 80)).toEqual([0, 1]);
  expect(resolveChartCategoryTicks(["2026"], 276)).toEqual([0]);
  expect(resolveChartCategoryTicks([], 276)).toEqual([]);
  expect(resolveChartCategoryTicks(months, 0)).toEqual([]);
  expect(resolveChartCategoryTicks(["아주 긴 첫 번째 기간", "아주 긴 마지막 기간"], 100)).toEqual([0]);
  // One bar has no span between its first and last band centers and still gets its label.
  expect(resolveChartCategoryTicks(["2026"], 0)).toEqual([0]);
});

// 2026-12-19 Utilverse trend screen: 26 and 28 daily bars at about 300pt. Spreading the average count over whole
// positions put some neighbours one position closer than the step and the labels ran into each other.
it("keeps every pair of shown category labels at least one label step apart", () => {
  const caption = 11, gap = spacing.sm;
  const days = (count: number) => Array.from({ length: count }, (_, i) => `12/${i + 1}`);
  const months = Array.from({ length: 12 }, (_, i) => `${i + 1}월`);
  for (const [labels, width, fontSize] of [[days(26), 290, caption], [days(28), 290, caption], [months, 250, caption], [days(28), 290, caption * 1.3]] as const) {
    const ticks = resolveChartCategoryTicks(labels, width, fontSize);
    const step = Math.max(...labels.map(label => estimateChartLabelWidth(label, fontSize))) + gap;
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBe(labels.length - 1);
    for (let i = 1; i < ticks.length; i += 1) expect((ticks[i]! - ticks[i - 1]!) * width / (labels.length - 1)).toBeGreaterThanOrEqual(step);
  }
  // A larger drawn label thins further instead of overlapping.
  expect(resolveChartCategoryTicks(days(28), 290, caption * 1.3).length).toBeLessThan(resolveChartCategoryTicks(days(28), 290).length);
});

// 2026-12-19 Utilverse trend screen (402pt iPhone): with 26 and 28 daily bars the last label "12. 19." was centred on a
// band half a step inside the plot and its end was cut; without a value axis the first label left the chart on the left.
// Pulling the end labels inside the plot then put "12/19" over the 12/18 bar (QA round 30): the geometry now narrows the
// plot so every drawn label sits centred on its own bar inside the chart.
it("centres every vertical bar's category label on its bar inside the chart and keeps the drawn boxes apart", () => {
  const caption = 11;
  const dates = (count: number) => Array.from({ length: count }, (_, i) => { const day = new Date(2026, 10, 22 + i - (count - 28)); return `${day.getMonth() + 1}/${day.getDate()}`; });
  const box = (label: { index: number; x: number }, labels: readonly string[], fontSize: number) => {
    const half = estimateChartLabelWidth(labels[label.index]!, fontSize) / 2;
    return [label.x - half, label.x + half] as const;
  };
  for (const [count, width, showAxis, fontSize] of [[28, 330, true, caption], [26, 330, true, caption], [28, 330, false, caption], [28, 330, true, caption * 1.3], [7, 330, true, caption]] as const) {
    const days = dates(count);
    const insets = showAxis ? chartRecipe.insets.axis : chartRecipe.insets.plot;
    const g = resolveBarGeometry({ categories: days, series: [{ id: "n", label: "N", values: days.map((_, i) => i % 6) }], width, height: 180,
      insets, ...(showAxis ? { valueLabels: { format: String, fontSize } } : {}), categoryLabels: { fontSize } });
    const labels = resolveChartCategoryLabels(days, g.centers, [0, width], fontSize);
    expect(labels[0]!.index).toBe(0);
    expect(labels.at(-1)!.index).toBe(count - 1);
    for (const label of labels) {
      expect(label.x).toBeCloseTo(g.centers[label.index]!, 6);
      const [left, right] = box(label, days, fontSize);
      expect(left).toBeGreaterThanOrEqual(-1e-6);
      expect(right).toBeLessThanOrEqual(width + 1e-6);
    }
    // Neighbours keep the published rhythm (widest label + spacing.sm between categories) and their drawn boxes never touch.
    const step = Math.max(...days.map(day => estimateChartLabelWidth(day, fontSize))) + spacing.sm;
    for (let i = 1; i < labels.length; i += 1) {
      expect(g.centers[labels[i]!.index]! - g.centers[labels[i - 1]!.index]!).toBeGreaterThanOrEqual(step - 0.01);
      expect(box(labels[i]!, days, fontSize)[0] - box(labels[i - 1]!, days, fontSize)[1]).toBeGreaterThanOrEqual(spacing.xxs - 0.01);
    }
    // The plot gives up only the room the end labels lack: seven wide bands keep the insets.
    if (count === 7) expect(g.plot.right).toBe(width - insets.right);
    else expect(g.plot.right).toBeLessThan(width - insets.right);
  }
});

// 2026-12-19 Utilverse 「추세」 QA round 31: 28 days showed 11/22, 11/27, 12/3, 12/8, 12/14, 12/19, gaps of 5 and 6 days
// in turn. A stride that divides the span keeps every gap the same.
it("prefers labels the same number of categories apart", () => {
  const positions = (count: number, width: number) => Array.from({ length: count }, (_, i) => 20 + i * width / (count - 1));
  const days = (count: number) => Array.from({ length: count }, (_, i) => `12/${i + 1}`);
  for (const [count, width] of [[28, 290], [26, 290], [13, 290], [7, 290], [28, 200]] as const) {
    const indices = resolveChartCategoryLabels(days(count), positions(count, width), [0, width + 40]).map(label => label.index);
    expect(indices[0]).toBe(0);
    expect(indices.at(-1)).toBe(count - 1);
    const gaps = indices.slice(1).map((index, k) => index - indices[k]!);
    expect(new Set(gaps).size).toBe(1);
  }
  expect(resolveChartCategoryLabels(days(28), positions(28, 290), [0, 330]).map(label => label.index)).toEqual([0, 9, 18, 27]);
});

// Widths in em measured from the font files (2026-12-24): the widest of Pretendard, SF at 11pt, Apple SD Gothic Neo,
// Noto Sans CJK KR, Helvetica and Arial in regular and medium, and of Menlo and SF Mono with their Hangul fallback.
it("never estimates a label narrower than the UI fonts draw it, nor a Korean label far wider", () => {
  for (const [label, proportional, monospace] of [
    ["2021년 정규시즌 전체", 9.17, 9.77], ["1,500,000원", 5.77, 6.45], ["4,000원", 3.75, 3.96], ["1시간 30분", 4.69, 4.97], ["-0.750", 3.25, 3.71], ["W", 0.99, 0.62], ["m", 0.94, 0.62], ["@", 1.02, 0.62],
  ] as const) {
    const estimate = estimateChartLabelWidth(label, 1);
    expect(estimate).toBeGreaterThanOrEqual(Math.max(proportional, monospace));
    expect(estimate).toBeLessThanOrEqual(Math.max(proportional, monospace) * 1.15);
  }
  // An accent keeps its letter's class instead of counting as an unlisted script.
  expect(estimateChartLabelWidth("é", 11)).toBe(estimateChartLabelWidth("e", 11));
  // 2026-12-24 Yajalal player OPS: a 96px label at a point 49px from the edge moved 14px although it had room.
  const seasons = ["2021년 정규시즌 전체", "2025년 정규시즌 전체"];
  expect(resolveChartCategoryLabels(seasons, [49, 279], [0, 288])[0]!.x - 49).toBeLessThan(7);
});

it("centres an end label where the chart has room and pulls it in only as far as the bound", () => {
  const months = Array.from({ length: 8 }, (_, i) => `${i + 3}월`);
  const plot = [40, 340] as const, positions = months.map((_, i) => plot[0] + i * (plot[1] - plot[0]) / 7);
  const labels = resolveChartCategoryLabels(months, positions, plot);
  expect(labels.map(label => label.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(labels[0]!.x - estimateChartLabelWidth("3월", 11) / 2).toBe(plot[0]);
  expect(labels.at(-1)!.x + estimateChartLabelWidth("10월", 11) / 2).toBe(plot[1]);
  expect(labels[3]!.x).toBe(positions[3]);
  // LineChart's own bounds: the value-axis gutter holds the first label, and the narrow right margin moves the last a little.
  const wide = resolveChartCategoryLabels(months, positions, [0, 348]);
  expect(wide[0]!.x).toBe(plot[0]);
  expect(wide.at(-1)!.x).toBe(348 - estimateChartLabelWidth("10월", 11) / 2);
  // Tight widths drop labels instead of letting a pulled-in end label crowd its neighbour; two that cannot keep the
  // gap leave the first alone, and no room or no categories draws none.
  const tight = resolveChartCategoryLabels(months, months.map((_, i) => i * 255 / 7), [0, 255]);
  expect(tight.map(label => label.index)).toEqual([0, 2, 5, 7]);
  expect(resolveChartCategoryLabels(["아주 긴 첫 번째 기간", "아주 긴 마지막 기간"], [0, 100], [0, 100]).map(label => label.index)).toEqual([0]);
  expect(resolveChartCategoryLabels(["2026"], [150], [0, 300])).toEqual([{ index: 0, x: 150 }]);
  expect(resolveChartCategoryLabels([], [], [0, 300])).toEqual([]);
  expect(resolveChartCategoryLabels(months, positions, [0, 0])).toEqual([]);
  expect(() => resolveChartCategoryLabels(months, [0], plot)).toThrow(RangeError);
});

// 2026-12-19 Utilverse trend screen: a 1px floor on every bar drew a coloured line for each zero — along the baseline of
// an empty day and on top of a stack under its zero series.
it("gives zero values no bar length, in stacks and groups, and keeps a tiny non-zero value visible", () => {
  const days = ["12. 13.", "12. 14.", "12. 15."];
  const series = [{ id: "a", label: "A", values: [2, 0, 0] }, { id: "b", label: "B", values: [0, 0, 1] }, { id: "c", label: "C", values: [0, 0, 0.001] }];
  for (const layout of ["stacked", "grouped"] as const) {
    for (const orientation of ["vertical", "horizontal"] as const) {
      const g = resolveBarGeometry({ categories: days, series, width: 300, height: 180, layout, orientation });
      const length = (bar: { width: number; height: number }) => orientation === "vertical" ? bar.height : bar.width;
      // Every observed value keeps its entry (focus, value labels, motion), but only non-zero ones have length.
      expect(g.bars).toHaveLength(9);
      for (const bar of g.bars) {
        if (bar.value === 0) expect(length(bar)).toBe(0);
        else expect(length(bar)).toBeGreaterThanOrEqual(1);
      }
    }
  }
  // A zero bar sits on the baseline, where it grows from when its value changes.
  const g = resolveBarGeometry({ categories: days, series, width: 300, height: 180, layout: "stacked" });
  expect(g.bars.find(bar => bar.index === 1 && bar.seriesIndex === 0)).toMatchObject({ y: g.value(0), height: 0 });
});

describe("chart validation", () => {
  it("rejects mismatched lengths, empty labels and duplicate ids", () => {
    expect(() => validateChartSeries(categories, [{ ...ops, values: [1] }])).toThrow(RangeError);
    expect(() => validateChartSeries(categories, [{ ...ops, label: " " }])).toThrow(TypeError);
    expect(() => validateChartSeries(categories, [ops, ops])).toThrow(/Duplicate/);
    expect(() => validateChartSeries(categories, [])).toThrow(TypeError);
  });
});

describe("scales and ticks", () => {
  it("produces nice ticks", () => {
    expect(niceTicks(0, 100, 4)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(0.2, 0.95, 4)).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(niceTicks(3, 3)).toEqual([3]);
  });
  it("zooms lines but includes zero when asked, and widens flat series", () => {
    expect(resolveChartDomain([0.8, 0.9])).toEqual([0.8, 0.9]);
    expect(resolveChartDomain([5, 8], { includeZero: true })).toEqual([0, 8]);
    const [min, max] = resolveChartDomain([2, 2]);
    expect(min).toBeLessThan(2); expect(max).toBeGreaterThan(2);
    expect(resolveChartDomain([null, null])).toEqual([0, 1]);
  });
  // 2026-12-08 iPhone report: a 7-day spend BarChart with no spending drew −1원…1원 in 0.5원 steps.
  it("keeps an all-zero bar series at a zero-based domain with whole ticks", () => {
    const g = resolveBarGeometry({ categories: week, series: [{ id: "spend", label: "지출", values: [0, 0, 0, 0, 0, 0, 0] }], width: 320, height: 180 });
    expect(g.domain).toEqual([0, 1]);
    expect(g.ticks).toEqual([0, 1]);
    expect(resolveChartDomain([0, 0])).toEqual([0, 1]);
  });
  it("gives a single non-zero value a zero baseline and whole ticks", () => {
    const g = resolveBarGeometry({ categories: week, series: [{ id: "spend", label: "지출", values: [0, 0, 0, 4000, 0, 0, 0] }], width: 320, height: 180 });
    expect(g.domain).toEqual([0, 4000]);
    expect(g.ticks).toEqual([0, 1000, 2000, 3000, 4000]);
    // A flat non-negative line is widened by whole units and never below zero.
    expect(resolveChartDomain([1])).toEqual([0, 2]);
    expect(resolveChartDomain([5])).toEqual([4, 6]);
    expect(resolveChartDomain([-5])).toEqual([-6, -4]);
  });
  it("keeps ticks whole for whole-number data and fractional for fractional data", () => {
    expect(niceTicks(0, 10, 4)).toEqual([0, 2.5, 5, 7.5, 10]);
    expect(niceTicks(0, 10, 4, true)).toEqual([0, 5, 10]);
    expect(niceTicks(0, 3, 4, true)).toEqual([0, 1, 2, 3]);
    expect(resolveBarGeometry({ categories: ["A", "B"], series: [{ id: "n", label: "N", values: [0, 10] }], width: 200, height: 100 }).ticks).toEqual([0, 5, 10]);
    expect(resolveBarGeometry({ categories: ["A", "B"], series: [{ id: "r", label: "R", values: [0, 0.4] }], width: 200, height: 100 }).ticks).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
  });
  it("sizes the value-axis gutter to the widest formatted label", () => {
    const won = (value: number) => `${new Intl.NumberFormat("ko-KR").format(value)}원`;
    const fontSize = 11, margin = chartRecipe.insets.axis.left;
    const g = resolveBarGeometry({ categories: week, series: [{ id: "spend", label: "지출", values: [0, 1200, 0, 4000, 800, 0, 2500] }], width: 320, height: 180, insets: chartRecipe.insets.axis, valueLabels: { format: won, fontSize } });
    const widest = Math.max(...g.ticks.map(tick => estimateChartLabelWidth(won(tick), fontSize)));
    expect(estimateChartLabelWidth("4,000원", fontSize)).toBeGreaterThan(36 - chartRecipe.axis.labelGap);
    // The right-aligned label ending labelGap before the plot starts inside the margin, not off the canvas.
    expect(g.plot.left - chartRecipe.axis.labelGap - widest).toBeGreaterThanOrEqual(margin);
    // Text scale widens the gutter with the glyphs; horizontal bars leave the left side to category labels.
    const scaled = resolveBarGeometry({ categories: week, series: [{ id: "spend", label: "지출", values: [0, 1200, 0, 4000, 800, 0, 2500] }], width: 320, height: 180, insets: chartRecipe.insets.axis, valueLabels: { format: won, fontSize: fontSize * 1.3 } });
    expect(scaled.plot.left).toBeGreaterThan(g.plot.left);
    expect(resolveBarGeometry({ categories: week, series: [{ id: "spend", label: "지출", values: [0, 1, 0, 4, 0, 0, 2] }], width: 320, height: 180, insets: chartRecipe.insets.axis, orientation: "horizontal", valueLabels: { format: won, fontSize } }).plot.left).toBe(margin);
    // LineChart labels its own ticks (rank charts), so the gutter follows those labels.
    const line = resolveLineGeometry({ categories, series: [ops], width: 300, height: 120, insets: chartRecipe.insets.axis, valueLabels: { format: value => `#${value}`, fontSize, ticks: [1, 5, 10] } });
    expect(line.plot.left).toBe(margin + Math.ceil(estimateChartLabelWidth("#10", fontSize)) + chartRecipe.axis.labelGap);
    const scatter = resolveScatterGeometry({ points: [{ id: "a", label: "A", x: 1, y: 40000 }, { id: "b", label: "B", x: 2, y: 90000 }], width: 300, height: 200, yLabels: { format: won, fontSize } });
    expect(scatter.plot.left - chartRecipe.axis.labelGap - Math.max(...scatter.yTicks.map(tick => estimateChartLabelWidth(won(tick), fontSize)))).toBeGreaterThanOrEqual(margin);
  });
  // 2026-12-14 Utilverse study-time QA: a fixed 48px right inset cut "1시간 30분" past the longest horizontal bar.
  it("sizes a horizontal bar chart's right gutter to the widest value label past a bar end", () => {
    const duration = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}시간${minutes % 60 ? ` ${minutes % 60}분` : ""}` : `${minutes}분`;
    const fontSize = 11, margin = 8, width = 320;
    const input = { categories: ["수학", "영어"], series: [{ id: "m", label: "분", values: [90, 45] }], width, height: 120, orientation: "horizontal" as const, insets: { top: 4, right: margin, bottom: 4, left: 72 } };
    const g = resolveBarGeometry({ ...input, barValueLabels: { format: duration, fontSize } });
    const longest = g.bars.find(bar => bar.value === 90)!;
    expect(estimateChartLabelWidth("1시간 30분", fontSize)).toBeGreaterThan(48 - chartRecipe.bar.valueGap);
    // The label starting valueGap past the longest bar ends inside the margin.
    expect(longest.x + longest.width + chartRecipe.bar.valueGap + estimateChartLabelWidth("1시간 30분", fontSize)).toBeLessThanOrEqual(width - margin);
    // Without labels the plot runs to the margin; stacked bars reserve room for each stack's total.
    expect(resolveBarGeometry(input).plot.right).toBe(width - margin);
    const stacked = resolveBarGeometry({ ...input, series: [{ id: "a", label: "A", values: [60, 10] }, { id: "b", label: "B", values: [30, null] }], layout: "stacked", barValueLabels: { format: duration, fontSize } });
    expect(stacked.plot.right).toBe(g.plot.right);
    // Vertical bars label above each bar, not in a right gutter.
    expect(resolveBarGeometry({ ...input, orientation: "vertical", barValueLabels: { format: duration, fontSize } }).plot.right).toBe(width - margin);
  });
  // 2026-12-24: at 320px "60점" lay on the taller bar beside it.
  it("draws no value above grouped vertical bars when one would lie on another bar or value", () => {
    const score = (value: number) => `${value}점`;
    const two = [{ id: "a", label: "A", values: [60, 70] }, { id: "b", label: "B", values: [76, 65] }];
    const input = { categories: ["1", "2"], series: two, height: 180, barValueLabels: { format: score, fontSize: 11 } };
    const five = { ...input, width: 320, categories: ["1", "2", "3", "4", "5"], series: two.map(item => ({ ...item, values: [60, 66, 76, 70, 65] })) };
    expect(resolveBarGeometry({ ...input, width: 100 }).valueLabelsFit).toBe(false);
    expect(resolveBarGeometry(five).valueLabelsFit).toBe(false);
    expect(resolveBarGeometry({ ...input, width: 320 }).valueLabelsFit).toBe(true);
    // Labelling changes nothing else, and the rule leaves the other arrangements alone.
    expect(resolveBarGeometry(five).bars).toEqual(resolveBarGeometry({ ...five, barValueLabels: undefined }).bars);
    expect(resolveBarGeometry({ ...input, width: 100, series: [two[0]!] }).valueLabelsFit).toBe(true);
    expect(resolveBarGeometry({ ...input, width: 100, layout: "stacked" }).valueLabelsFit).toBe(true);
    expect(resolveBarGeometry({ ...input, width: 100, orientation: "horizontal" }).valueLabelsFit).toBe(true);
  });
  // 2026-12-16 Utilverse QA: a fixed 72px left inset left empty room beside "수학" and cut longer category names.
  it("sizes a horizontal bar chart's left gutter to the widest category label, up to its share of the width", () => {
    const fontSize = 11, margin = 4, width = 320;
    const input = { series: [{ id: "m", label: "분", values: [90, 45] }], width, height: 120, orientation: "horizontal" as const, insets: { top: 4, right: 8, bottom: 4, left: margin } };
    const short = resolveBarGeometry({ ...input, categories: ["수학", "영어"], categoryLabels: { fontSize } });
    expect(short.plot.left).toBe(margin + Math.ceil(estimateChartLabelWidth("수학", fontSize)) + chartRecipe.bar.categoryGap);
    expect(short.plot.left).toBeLessThan(72);
    expect(short.categoryLabelWidth).toBeGreaterThanOrEqual(estimateChartLabelWidth("수학", fontSize));
    expect(fitChartLabel("수학", fontSize, short.categoryLabelWidth)).toBe("수학");
    // A name past the cap: the gutter stops at categoryMaxRatio of the width and the label is shortened to fit it.
    const name = "아주 긴 과목 이름이 들어간 분류";
    const long = resolveBarGeometry({ ...input, categories: [name, "영어"], categoryLabels: { fontSize } });
    expect(long.plot.left).toBe(margin + Math.floor(width * chartRecipe.bar.categoryMaxRatio));
    const drawn = fitChartLabel(name, fontSize, long.categoryLabelWidth);
    expect(drawn.endsWith("\u2026")).toBe(true);
    expect(drawn.length).toBeLessThan(name.length);
    expect(estimateChartLabelWidth(drawn, fontSize)).toBeLessThanOrEqual(long.categoryLabelWidth);
    // Without categoryLabels the inset alone stands, and vertical bars keep their category labels below the plot.
    expect(resolveBarGeometry({ ...input, categories: ["수학", "영어"] }).plot.left).toBe(margin);
    expect(resolveBarGeometry({ ...input, categories: ["수학", "영어"], orientation: "vertical", categoryLabels: { fontSize } })).toMatchObject({ plot: { left: margin }, categoryLabelWidth: 0 });
  });
  it("inverts so the smallest value is on top", () => {
    const y = scaleLinear([1, 10], [100, 0], true);
    expect(y(1)).toBe(0); expect(y(10)).toBe(100);
  });
});

describe("line geometry", () => {
  const g = resolveLineGeometry({ categories, series: [ops], width: 300, height: 120 });
  it("keeps gaps as null and splits segments there", () => {
    expect(g.plots[0]![1]).toBeNull();
    expect(splitSegments(g.plots[0]!)).toHaveLength(2);
    expect(observedIndices([ops])).toEqual([0, 2, 3]);
  });
  it("builds linear, monotone and step paths", () => {
    const points = [{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 5 }];
    expect(linePath(points)).toBe("M0,10L10,0L20,5");
    expect(linePath(points, "monotone")).toMatch(/^M0,10C/);
    expect(linePath(points, "step")).toContain("H5V0H10");
    expect(areaPath(points, 20)).toMatch(/Z$/);
  });
  it("stacks positive and negative values separately", () => {
    const stacks = stackValues([{ id: "a", label: "A", values: [1, -2] }, { id: "b", label: "B", values: [2, -1] }]);
    expect(stacks[1]![0]).toEqual([1, 3]);
    expect(stacks[1]![1]).toEqual([-2, -3]);
  });
});

describe("bar geometry", () => {
  it("anchors bars at zero and groups series side by side", () => {
    const g = resolveBarGeometry({ categories: ["A", "B"], series: [{ id: "x", label: "X", values: [10, 20] }, { id: "y", label: "Y", values: [5, null] }], width: 200, height: 100 });
    expect(g.domain[0]).toBe(0);
    expect(g.bars).toHaveLength(3);
    const [a, , c] = g.bars;
    expect(c!.x).toBeGreaterThan(a!.x);
    expect(a!.y + a!.height).toBeCloseTo(g.value(0));
  });
  it("lays horizontal bars along x", () => {
    const g = resolveBarGeometry({ categories: ["A"], series: [{ id: "x", label: "X", values: [10] }], width: 200, height: 100, orientation: "horizontal" });
    expect(g.bars[0]!.width).toBeGreaterThan(g.bars[0]!.height);
  });
});

describe("polar geometry", () => {
  it("drops negative and missing pie values and sums to 100%", () => {
    const slices = resolvePieGeometry([3, null, -1, 1], { cx: 50, cy: 50, radius: 40, innerRadius: 20 });
    expect(slices.map(s => s.index)).toEqual([0, 3]);
    expect(slices.reduce((sum, s) => sum + s.percent, 0)).toBeCloseTo(100);
    expect(resolvePieGeometry([0, null], { cx: 0, cy: 0, radius: 1 })).toEqual([]);
    expect(arcPath(0, 0, 10, 0, 0, Math.PI * 2)).toContain("A10,10");
  });
  it("puts radar values on one shared domain", () => {
    const g = resolveRadarGeometry({ categories: ["컨택", "파워", "선구안"], series: [{ id: "p", label: "P", values: [100, 50, null] }], cx: 50, cy: 50, radius: 40, domain: [0, 100] });
    expect(g.rings).toHaveLength(4);
    expect(g.polygons[0]!.points[0]!.y).toBeCloseTo(10);
    expect(g.polygons[0]!.points[2]!.value).toBeNull();
    // Short names change nothing; long ones shrink the polygon to a floor, and past it the name is cut, not the value.
    const input = { series: [{ id: "p", label: "P", values: [1, 2, 3, 4] }], cx: 120, cy: 120, radius: 76 };
    const reach = (names: string[]) => { const geometry = resolveRadarGeometry({ ...input, categories: names, axisLabels: { width: 240, fontSize: 11 } }); return { names: geometry.axes.map(axis => axis.drawnLabel), radius: 120 - geometry.axes[0]!.end.y }; };
    expect(reach(["위", "힘", "아래", "발"])).toEqual({ names: ["위", "힘", "아래", "발"], radius: 76 });
    const shrunk = reach(["위", "수비범위", "아래", "발"]);
    expect(shrunk.names[1]).toBe("수비범위");
    expect(shrunk.radius).toBeLessThan(76);
    const cut = reach(["위", "클러치 상황 집중력", "아래", "발"]);
    expect(cut.names[1]).toMatch(/^클러치.*\u2026$/);
    expect(cut.radius).toBeCloseTo(76 * chartRecipe.radar.minRadiusRatio);
    // The room is the width the chart is given: the same names keep the full polygon and stay whole in a wider drawing.
    const wide = resolveRadarGeometry({ ...input, cx: 200, categories: ["위", "클러치 상황 집중력", "아래", "발"], axisLabels: { width: 400, fontSize: 11 } });
    expect(wide.axes[1]!.drawnLabel).toBe("클러치 상황 집중력");
    expect(wide.axes[1]!.end.x - 200).toBeCloseTo(76);
    // The value under the top name stays off the polygon.
    const top = resolveRadarGeometry({ ...input, categories: ["위", "힘", "아래", "발"], axisLabels: { width: 240, fontSize: 11, values: ["1", "2", "3", "4"] } }).axes[0]!;
    expect(top.labelAt.y + chartRecipe.radar.valueLine).toBeLessThan(top.end.y - 11 / 2);
    expect(() => resolveRadarGeometry({ categories: ["a", "b"], series: [{ id: "p", label: "P", values: [1, 2] }], cx: 0, cy: 0, radius: 1 })).toThrow(RangeError);
  });
});

describe("focus and accessibility", () => {
  it("finds the nearest category and steps over gaps", () => {
    expect(nearestChartIndex([0, 100, 200], 140)).toBe(1);
    expect(nearestChartIndex([0, 100, 200], 140, [0, 2])).toBe(2);
    expect(stepChartIndex([0, 2, 3], 0, 1)).toBe(2);
    expect(stepChartIndex([0, 2, 3], 3, 1)).toBe(3);
    expect(stepChartIndex([0, 2, 3], null, -1)).toBe(3);
  });
  it("finds scatter points within reach only", () => {
    const g = resolveScatterGeometry({ points: [{ id: "a", label: "A", x: 1, y: 1 }, { id: "b", label: "B", x: 2, y: 2 }], width: 200, height: 200 });
    expect(nearestScatterPoint(g.points, g.points[1]!.px + 3, g.points[1]!.py)).toBe(1);
    expect(nearestScatterPoint(g.points, -500, -500)).toBeNull();
  });
  it("reports extremes and a product-formatted text alternative", () => {
    expect(seriesExtremes([null, 3, 9, 1])).toEqual({ max: 2, min: 3 });
    expect(describeChart(["3월", "4월"], [{ id: "a", label: "OPS", values: [0.8, null] }], v => v.toFixed(3), "기록 없음")).toBe("OPS: 3월 0.800, 4월 기록 없음");
  });
});

describe("line emphasis and low-sample observations", () => {
  const months = ["8월", "9월", "10월"];
  const current = { id: "2026", label: "2026", values: [0.4, 0.44, null], emphasis: "primary" as const };
  const past = { id: "2025", label: "2025", values: [0.343, 0.323, 1], emphasis: "context" as const, lowSample: [false, false, true] };
  const g = resolveLineGeometry({ categories: months, series: [current, past], width: 300, height: 120 });
  it("keeps a low-sample outlier out of the line and the automatic domain, pinned inside the plot", () => {
    expect(g.domain[1]).toBeLessThan(1);
    expect(g.plots[1]![2]).toBeNull();
    expect(g.lowSample[1]![2]).toMatchObject({ index: 2, value: 1, y: g.plot.top });
    expect(g.lowSample[0]!.every(point => point === null)).toBe(true);
    expect(observedIndices([current, past])).toEqual([0, 1, 2]);
  });
  it("paints context series beneath primary ones", () => {
    expect(g.paintOrder).toEqual([1, 0]);
  });
  it("rejects lowSample flags that do not match the values", () => {
    expect(() => validateChartSeries(months, [{ ...past, lowSample: [true] }])).toThrow(RangeError);
  });
});

describe("chart tone", () => {
  it("paints only a single series in the brand ink and defaults to the dataviz palette", async () => {
    const { chartRecipe: recipe, usesChartBrandSeries } = await import("../src/chart.js");
    expect(recipe.defaults.tone).toBe("dataviz");
    expect(recipe.brandSeries).toEqual({ source: "theme", key: "contentBrand" });
    expect(usesChartBrandSeries("brand", 1)).toBe(true);
    expect(usesChartBrandSeries("brand", 2)).toBe(false);
    expect(usesChartBrandSeries("dataviz", 1)).toBe(false);
  });
});

// 2026-12-23 screen review: a stack of 39 rose past its top grid line at 30.
describe("bars and stacks end on a tick", () => {
  const box = { width: 300, height: 180 };
  const stack = [{ id: "a", label: "A", values: [12, 20, 9] }, { id: "b", label: "B", values: [10, 19, 4] }];
  const days = ["월", "화", "수"];
  const single = (...values: (number | null)[]) => ({ ...box, categories: values.map((_, i) => String(i)), series: [{ id: "n", label: "N", values }] });

  it("rounds a vertical domain out to the ticks", () => {
    const g = resolveBarGeometry({ ...box, categories: days, series: stack, layout: "stacked" });
    expect(g.domain).toEqual([0, 40]);
    expect(g.ticks).toEqual([0, 10, 20, 30, 40]);
    expect(Math.min(...g.bars.map(bar => bar.y))).toBeGreaterThan(g.value(g.ticks.at(-1)!));
  });

  it("keeps the first and last tick on the domain ends for any values, signs and fractions", () => {
    for (const values of [[39], [41], [1], [101], [-39], [-10.5, 29.5], [-7, 3], [0.3], [0.7, 0.1], [1234567], [0.00012, 0.00039], [-1, 99]]) {
      const g = resolveBarGeometry(single(...values));
      expect([g.ticks[0], g.ticks.at(-1)], String(values)).toEqual([...g.domain]);
      expect(g.domain[0]).toBeLessThanOrEqual(Math.min(0, ...values));
      expect(g.domain[1]).toBeGreaterThanOrEqual(Math.max(0, ...values));
      expect(Object.is(g.domain[0], -0)).toBe(false);
    }
    expect(resolveBarGeometry(single(0.3)).domain).toEqual([0, 0.3]);
  });

  it("follows the product's domain and nice: false", () => {
    expect(resolveBarGeometry({ ...single(39), domain: [0, 39] }).domain).toEqual([0, 39]);
    expect(resolveBarGeometry({ ...single(39), nice: false }).domain).toEqual([0, 39]);
    // The native chart passes an absent domain as undefined.
    expect(resolveBarGeometry({ ...single(39), domain: undefined, nice: undefined, includeZero: undefined }).domain).toEqual([0, 40]);
  });

  it("keeps the longest horizontal bar at full length", () => {
    const g = resolveBarGeometry({ ...single(41, 12), orientation: "horizontal" });
    expect(g.domain).toEqual([0, 41]);
    expect(Math.max(...g.bars.map(bar => bar.x + bar.width))).toBeCloseTo(g.plot.right);
  });

  it("starts a stacked area at zero and ends it on a tick, and leaves a line on its observed range", () => {
    for (const includeZero of [undefined, true] as const) {
      const g = resolveLineGeometry({ ...box, categories: days, series: stack, stacked: true, includeZero });
      expect(g.domain).toEqual([0, 40]);
    }
    expect(resolveLineGeometry({ ...box, categories: days, series: [{ id: "n", label: "N", values: [31, 39, 35] }] }).domain).toEqual([31, 39]);
  });

  it("leaves room for a value label above the tallest bar", () => {
    for (const insets of [chartRecipe.insets.plot, chartRecipe.insets.axis]) {
      const g = resolveBarGeometry({ ...single(40), insets });
      // Both renderers draw the baseline 4 above the bar; Pretendard's ascent is under 0.95em.
      expect(Math.min(...g.bars.map(bar => bar.y)) - 4 - typography[chartRecipe.chrome.labelVariant].fontSize * 0.95).toBeGreaterThanOrEqual(0);
    }
  });
});

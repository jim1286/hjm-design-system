import { datavizSeriesPalette } from "@hjmds/design-contracts/dataviz";
import { contrastRatio } from "@hjmds/design-contracts/palette-contrast";
import { act } from "react";
import { page } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BarChart, ChartLegend, LineChart, PieChart, RadarChart, ScatterChart, Sparkline } from "../src/chart.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const months = ["3월", "4월", "5월", "6월"];
const ops = [{ id: "ops", label: "OPS", values: [0.8, null, 0.9, 1.0] }];
const format = (value: number) => value.toFixed(3);
const render = (node: React.ReactNode) => act(async () => root.render(<HjmProvider reducedMotion>{node}</HjmProvider>));
const slider = () => host.querySelector<HTMLElement>('[role="slider"]')!;
const press = (key: string) => act(async () => { slider().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })); });

it("draws a line with a gap, a text alternative and the latest observation focused by default", async () => {
  await render(<LineChart categories={months} series={ops} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" />);
  // The missing April splits the line into two segments; it is never drawn as zero.
  expect(host.querySelectorAll(".hjm-chart__line")).toHaveLength(2);
  const description = document.getElementById(slider().getAttribute("aria-describedby")!)!;
  expect(description.textContent).toBe("OPS: 3월 0.800, 4월 기록 없음, 5월 0.900, 6월 1.000");
  expect(slider().getAttribute("aria-label")).toBe("월별 OPS");
  expect(slider().getAttribute("aria-valuetext")).toBe("6월 1.000");
  // The SVG is presentational; the slider and description carry the meaning.
  expect(host.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
});

it("steps keyboard focus over observed categories only", async () => {
  const onFocusChange = vi.fn();
  await render(<LineChart categories={months} series={ops} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" onFocusChange={onFocusChange} />);
  await press("ArrowLeft");
  expect(slider().getAttribute("aria-valuetext")).toBe("5월 0.900");
  await press("ArrowLeft");
  // April has no value, so it is skipped.
  expect(slider().getAttribute("aria-valuetext")).toBe("3월 0.800");
  await press("End");
  expect(slider().getAttribute("aria-valuetext")).toBe("6월 1.000");
  expect(onFocusChange.mock.calls.map(([index, detail]) => [index, detail.scrubbing])).toEqual([[2, false], [0, false], [3, false]]);
});

it("scrubs with a pointer and returns to the latest point on release", async () => {
  const onFocusChange = vi.fn();
  await render(<LineChart categories={months} series={ops} width={360} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" extremes={{ high: "최고", low: "최저" }} onFocusChange={onFocusChange} />);
  const plot = slider(), rect = plot.getBoundingClientRect();
  expect(host.querySelector(".hjm-chart__extreme")).not.toBeNull();
  await act(async () => { plot.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, button: 0, clientX: rect.left + 2, clientY: rect.top + 40, bubbles: true })); });
  expect(slider().getAttribute("aria-valuetext")).toBe("3월 0.800");
  expect(host.querySelector(".hjm-chart__bubble")!.textContent).toBe("3월");
  // High/low markers hide while scrubbing so they never cover the cursor.
  expect(host.querySelector(".hjm-chart__extreme")).toBeNull();
  await act(async () => { plot.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, button: 0, bubbles: true })); });
  expect(slider().getAttribute("aria-valuetext")).toBe("6월 1.000");
  expect(host.querySelector(".hjm-chart__bubble")).toBeNull();
  expect(onFocusChange.mock.calls.at(-1)).toEqual([null, { scrubbing: false }]);
  expect(getComputedStyle(plot).touchAction).toBe("pan-y");
});

// 2026-12-22: a touch that turns into a page scroll reaches the chart as pointercancel, not as a pick.
it("a touch the page scroll cancels keeps the bar chart's selection", async () => {
  await render(<BarChart accessibilityLabel="홈런" categories={["3월", "4월", "5월"]} series={[{ id: "hr", label: "홈런", values: [3, 4, 5] }]} formatValue={v => String(v)} missingLabel="—" defaultFocusIndex={1} />);
  const plot = host.querySelector<HTMLElement>('[role="slider"]')!;
  const rect = plot.getBoundingClientRect();
  const before = plot.getAttribute("aria-valuetext");
  await act(async () => { plot.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, button: 0, clientX: rect.left + 2, clientY: rect.top + 40, bubbles: true })); });
  expect(plot.getAttribute("aria-valuetext")).not.toBe(before);
  await act(async () => { plot.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, button: 0, bubbles: true })); });
  expect(plot.getAttribute("aria-valuetext")).toBe(before);
});

it("dims unfocused bars and starts without a focus", async () => {
  const series = [{ id: "hr", label: "홈런", values: [2, 6, null, 7] }];
  await render(<BarChart categories={months} series={series} accessibilityLabel="월별 홈런" formatValue={String} missingLabel="기록 없음" showValues />);
  expect(host.querySelectorAll(".hjm-chart__bar")).toHaveLength(3);
  expect(slider().getAttribute("aria-valuetext")).toBe("월별 홈런");
  await press("ArrowRight");
  expect(slider().getAttribute("aria-valuetext")).toBe("3월 2");
  // Resting bars step back by colour and stay opaque, so no grid line shows through them.
  const bars = [...host.querySelectorAll(".hjm-chart__bar")].map((bar) => getComputedStyle(bar));
  expect(bars.map((style) => style.opacity)).toEqual(["1", "1", "1"]);
  expect(bars[1]!.fill).toBe(bars[2]!.fill);
  expect(bars[1]!.fill).not.toBe(bars[0]!.fill);
  await press("Escape");
  expect(slider().getAttribute("aria-valuetext")).toBe("월별 홈런");
});

// 2026-12-08 iPhone report ("최근 7일" spend): the fixed 36px gutter cut "4,000원" to "000원". Real glyph boxes must
// start inside the SVG at default and enlarged text, and an all-zero week reads 0원…1원 instead of −1원…1원.
it.each([1, 1.3])("fits formatted value labels inside the bar chart (textScale %s)", async textScale => {
  const won = (value: number) => `${new Intl.NumberFormat("ko-KR").format(value)}원`;
  const week = ["월", "화", "수", "목", "금", "토", "일"];
  const labels = () => [...host.querySelectorAll<SVGTextElement>('.hjm-chart__label[text-anchor="end"]')];
  await act(async () => root.render(<HjmProvider reducedMotion textScale={textScale}><BarChart categories={week} series={[{ id: "spend", label: "지출", values: [0, 1200, 0, 4000, 800, 0, 2500] }]} showAxis accessibilityLabel="최근 7일" formatValue={won} missingLabel="—" /></HjmProvider>));
  expect(labels().map(label => label.textContent)).toEqual(["0원", "1,000원", "2,000원", "3,000원", "4,000원"]);
  for (const label of labels()) expect(label.getBBox().x).toBeGreaterThanOrEqual(0);
  await act(async () => root.render(<HjmProvider reducedMotion textScale={textScale}><BarChart categories={week} series={[{ id: "spend", label: "지출", values: [0, 0, 0, 0, 0, 0, 0] }]} showAxis accessibilityLabel="최근 7일" formatValue={won} missingLabel="—" /></HjmProvider>));
  expect(labels().map(label => label.textContent)).toEqual(["0원", "1원"]);
});

// 2026-12-24: inherited rtl flipped text-anchor start/end, so value labels ran from the gutter into the plot.
it("keeps chart labels at the same x in a right-to-left page and leaves the legend right-to-left", async () => {
  const names = ["수학", "국어"];
  const two = [{ id: "a", label: "A", values: [80, 90] }, { id: "b", label: "B", values: [60, 70] }];
  const charts = [
    <LineChart categories={months} series={ops} showAxis accessibilityLabel="선" formatValue={format} missingLabel="—" />,
    <BarChart categories={names} series={two} showAxis accessibilityLabel="세로 막대" formatValue={String} missingLabel="—" />,
    <BarChart categories={names} series={two} orientation="horizontal" showValues accessibilityLabel="가로 막대" formatValue={String} missingLabel="—" />,
    <ScatterChart points={[{ id: "a", label: "A", x: 1, y: 10 }, { id: "b", label: "B", x: 2, y: 30 }]} accessibilityLabel="산점도" xLabel="X" yLabel="Y" formatX={String} formatY={String} />,
    <RadarChart categories={["힘", "속도", "정확", "수비", "공격"]} series={[{ id: "a", label: "A", values: [50, 80, 60, 70, 40] }]} accessibilityLabel="레이더" formatValue={String} missingLabel="—" />,
  ];
  const labelStarts = () => {
    const left = host.querySelector(".hjm-chart__plot svg, .hjm-chart svg")!.getBoundingClientRect().left;
    return [...host.querySelectorAll(".hjm-chart svg text")].map(label => Math.round(label.getBoundingClientRect().left - left));
  };
  for (const chart of charts) {
    await render(<div dir="ltr">{chart}</div>);
    const expected = labelStarts();
    expect(expected.length).toBeGreaterThan(0);
    await render(<div dir="rtl">{chart}</div>);
    expect(labelStarts()).toEqual(expected);
  }
  await render(<div dir="rtl">{charts[1]}</div>);
  expect(getComputedStyle(host.querySelector(".hjm-chart-legend")!).direction).toBe("rtl");
  // Each label keeps the reading order of its own first letter.
  expect(getComputedStyle(host.querySelector(".hjm-chart__label")!).unicodeBidi).toBe("plaintext");
  // The axis names stay on their axes' sides, and a unit in Latin letters still follows its Arabic name.
  await render(<div dir="rtl"><ScatterChart points={[{ id: "a", label: "A", x: 1, y: 10 }]} accessibilityLabel="산점도" xLabel="السعر (USD)" yLabel="Y" formatX={String} formatY={String} /></div>);
  const axisNames = [...host.querySelectorAll<HTMLElement>(".hjm-chart__axis-titles [dir=auto]")];
  expect(axisNames.map(name => getComputedStyle(name).direction)).toEqual(["ltr", "rtl"]);
  expect(axisNames[0]!.getBoundingClientRect().left).toBeLessThan(axisNames[1]!.getBoundingClientRect().left);
});

// 2026-12-19 Utilverse trend screen: 26 and 28 daily bars at about 300px drew 9–10 category labels into each other,
// because vertical bars thinned by a fixed one-in-n/12 rule instead of the width the labels need.
it.each([26, 28])("labels only the %s vertical bar categories whose glyph boxes fit apart", async count => {
  const days = Array.from({ length: count }, (_, i) => `12/${i + 1}`);
  const values = days.map((_, i) => (i % 5) + 1);
  const categoryLabels = () => [...host.querySelectorAll<SVGTextElement>('.hjm-chart__label[text-anchor="middle"]')].filter(label => days.includes(label.textContent ?? ""));
  host.style.width = "300px";
  for (const props of [{ series: [{ id: "n", label: "횟수", values }] }, { layout: "stacked" as const, showLegend: false, series: [{ id: "a", label: "A", values }, { id: "b", label: "B", values }] }]) {
    await render(<BarChart categories={days} showAxis accessibilityLabel="일별" formatValue={String} missingLabel="—" {...props} />);
    const labels = categoryLabels();
    expect(labels[0]!.textContent).toBe("12/1");
    expect(labels.at(-1)!.textContent).toBe(`12/${count}`);
    expect(labels.length).toBeLessThan(9);
    for (let i = 1; i < labels.length; i += 1) expect(labels[i]!.getBBox().x).toBeGreaterThan(labels[i - 1]!.getBBox().x + labels[i - 1]!.getBBox().width);
  }
  // Horizontal bars keep one row, and one label, per category.
  await render(<BarChart categories={days} orientation="horizontal" series={[{ id: "n", label: "횟수", values }]} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
  expect([...host.querySelectorAll('.hjm-chart__label[text-anchor="end"]')].filter(label => days.includes(label.textContent ?? ""))).toHaveLength(count);
});

it("words the pressed bar's bubble with cursorLabel, as LineChart does", async () => {
  const days = ["12/1", "12/2", "12/3"];
  const bars = (extra: object) => <BarChart categories={days} series={[{ id: "n", label: "횟수", values: [1, 2, 3] }]} showFocusLabel accessibilityLabel="일별" formatValue={String} missingLabel="—" {...extra} />;
  await render(bars({ cursorLabel: (index: number) => `12월 ${index + 1}일 · ${index + 1}회` }));
  await press("ArrowRight");
  expect(host.querySelector(".hjm-chart__bubble")!.textContent).toBe("12월 1일 · 1회");
  // Without it the bubble on the same bar keeps the category and its value.
  await render(bars({}));
  expect(host.querySelector(".hjm-chart__bubble")!.textContent).toBe("12/1 1");
});

// 2026-12-19 Utilverse trend screen (402pt iPhone): the last of 26–28 daily labels, centred on a band half a step inside
// the plot, was cut at the right edge ("12. 19." → "12. 19"); without a value axis the first one left on the left.
it.each([26, 28])("keeps both end category labels of %s vertical bars inside the chart, with and without an axis", async count => {
  const days = Array.from({ length: count }, (_, i) => { const day = new Date(2026, 11, 19 - (count - 1 - i)); return `${day.getMonth() + 1}. ${day.getDate()}.`; });
  const values = days.map((_, i) => (i % 7) * 8);
  host.style.width = "332px";
  for (const showAxis of [true, false]) {
    await render(<BarChart categories={days} series={[{ id: "n", label: "열기", values }]} showAxis={showAxis} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
    const svg = host.querySelector("svg")!;
    const labels = [...host.querySelectorAll<SVGTextElement>(".hjm-chart__label")].filter(label => days.includes(label.textContent ?? ""));
    expect(labels[0]!.textContent).toBe(days[0]);
    expect(labels.at(-1)!.textContent).toBe(days.at(-1));
    for (const label of labels) {
      expect(label.getBBox().x).toBeGreaterThanOrEqual(0);
      expect(label.getBBox().x + label.getBBox().width).toBeLessThanOrEqual(Number(svg.getAttribute("width")));
    }
    for (let i = 1; i < labels.length; i += 1) expect(labels[i]!.getBBox().x).toBeGreaterThan(labels[i - 1]!.getBBox().x + labels[i - 1]!.getBBox().width);
  }
});

// 2026-12-19 Utilverse trend screen: every zero drew a 1px coloured line — along the baseline of an empty day and on
// top of a stack under its zero series — and a zero series on top took the stack's rounded end.
it("draws no area for zero values and rounds the stack's top drawn segment", async () => {
  const days = ["12/13", "12/14", "12/15"];
  const series = [{ id: "a", label: "A", values: [2, 0, 1] }, { id: "b", label: "B", values: [0, 0, 0] }];
  for (const layout of ["stacked", "grouped"] as const) {
    await render(<BarChart categories={days} series={series} layout={layout} showLegend={false} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
    const bars = [...host.querySelectorAll<SVGPathElement>(".hjm-chart__bar")];
    // Every observed value keeps its path (focus, motion); only the non-zero ones enclose any area.
    expect(bars).toHaveLength(6);
    expect(bars.filter(bar => bar.getBBox().height > 0)).toHaveLength(2);
    // The stack's visible segment carries the rounded value end (a quadratic curve), not the zero series above it.
    for (const bar of bars) expect(/[QA]/.test(bar.getAttribute("d")!)).toBe(bar.getBBox().height > 0);
  }
});

// 2026-12-19 Utilverse trend screen: a bar picked in 7일 came back in 4주 after 13주 and 26주, which had no such day,
// because the selection stayed stored while its label was missing.
it("follows an uncontrolled bar selection's label and ends it for good when the label is gone", async () => {
  const onFocusChange = vi.fn();
  const week = ["12/13", "12/14", "12/15"];
  const bars = (labels: readonly string[], values: readonly number[]) => render(<BarChart categories={labels} series={[{ id: "n", label: "열기", values }]} showFocusLabel
    accessibilityLabel="추세" formatValue={String} missingLabel="—" onFocusChange={onFocusChange} />);
  await bars(week, [1, 2, 3]);
  await press("ArrowRight");
  expect(host.querySelector(".hjm-chart__bubble")!.textContent).toBe("12/13 1");
  await bars(["12/12", ...week].reverse(), [3, 2, 1, 0]);
  expect(host.querySelector(".hjm-chart__bubble")!.textContent).toBe("12/13 1");
  onFocusChange.mockClear();
  await bars(["11/22", "11/29", "12/6"], [10, 20, 30]);
  expect(host.querySelector(".hjm-chart__bubble")).toBeNull();
  expect(slider().getAttribute("aria-valuetext")).toBe("추세");
  expect(onFocusChange.mock.calls).toEqual([[null, { scrubbing: false }]]);
  await bars(week, [1, 2, 3]);
  expect(host.querySelector(".hjm-chart__bubble")).toBeNull();
  expect(onFocusChange).toHaveBeenCalledTimes(1);
});

it("stacks bars and labels the stack total", async () => {
  const series = [{ id: "a", label: "단타", values: [3, 4, 5, 6] }, { id: "b", label: "홈런", values: [1, 2, 3, 4] }];
  await render(<BarChart categories={months} series={series} layout="stacked" orientation="horizontal" accessibilityLabel="안타" formatValue={String} missingLabel="-" showValues />);
  expect(host.querySelectorAll(".hjm-chart__bar")).toHaveLength(8);
  expect([...host.querySelectorAll(".hjm-chart__value")].map((node) => node.textContent)).toEqual(["4", "6", "8", "10"]);
  expect(slider().getAttribute("aria-orientation")).toBe("vertical");
});

// 2026-12-24: at 320px "60점" lay on the taller bar beside it.
it("draws grouped vertical values only when all of them stay clear of the other bars", async () => {
  const chart = (count: number) => render(<BarChart categories={["1", "2", "3", "4", "5"].slice(0, count)} showValues accessibilityLabel="점수" formatValue={(value) => `${value}점`} missingLabel="—"
    series={[{ id: "a", label: "A", values: [60, 66, 76, 70, 65].slice(0, count) }, { id: "b", label: "B", values: [76, 72, 70, 78, 74].slice(0, count) }]} />);
  host.style.width = "300px";
  await chart(2);
  expect([...host.querySelectorAll(".hjm-chart__value")].map((node) => node.textContent)).toEqual(["60점", "66점", "76점", "72점"]);
  await chart(5);
  expect(host.querySelectorAll(".hjm-chart__bar")).toHaveLength(10);
  expect(host.querySelectorAll(".hjm-chart__value")).toHaveLength(0);
  expect(document.getElementById(slider().getAttribute("aria-describedby")!)!.textContent).toContain("60점");
});

it("horizontal bars give the names the room they need and keep them inside the chart", async () => {
  const plotStart = async (names: readonly string[]) => {
    await render(<BarChart categories={names} orientation="horizontal" series={[{ id: "n", label: "점수", values: [80, 90] }]} accessibilityLabel="과목" formatValue={String} missingLabel="—" />);
    const left = host.querySelector("svg")!.getBoundingClientRect().left;
    for (const label of host.querySelectorAll(".hjm-chart__label")) expect(label.getBoundingClientRect().left).toBeGreaterThanOrEqual(left);
    return host.querySelector(".hjm-chart__bar")!.getBoundingClientRect().left - left;
  };
  expect(await plotStart(["수학", "국어"])).toBeLessThan(60);
  await plotStart(["아주 길어서 줄여야 하는 과목 이름", "국어"]);
  expect(host.querySelector(".hjm-chart__label")!.textContent).toMatch(/…$/);
});

it("selects pie slices from legend buttons and from the slice itself", async () => {
  const onSelect = vi.fn();
  const data = [{ id: "ff", label: "직구", value: 60 }, { id: "sl", label: "슬라이더", value: 40 }, { id: "x", label: "기타", value: null }];
  await render(<PieChart data={data} accessibilityLabel="구종" formatValue={(v) => `${v}개`} onSelect={onSelect} centerContent={<strong>구종</strong>} />);
  expect(host.querySelectorAll(".hjm-chart__slice")).toHaveLength(2);
  expect(host.querySelector(".hjm-chart__pie-center")!.textContent).toBe("구종");
  const buttons = [...host.querySelectorAll<HTMLButtonElement>(".hjm-chart-legend__button")];
  expect(buttons.map((button) => button.textContent)).toEqual(["직구60개 · 60%", "슬라이더40개 · 40%", "기타—"]);
  await act(async () => buttons[1]!.click());
  expect(onSelect).toHaveBeenLastCalledWith("sl");
  expect(buttons[1]!.getAttribute("aria-pressed")).toBe("true");
  expect(host.querySelector('[data-id="sl"]')!.hasAttribute("data-selected")).toBe(true);
  await act(async () => host.querySelector<SVGPathElement>('[data-id="sl"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(onSelect).toHaveBeenLastCalledWith(null);
});

it("makes slices the buttons when the legend is hidden", async () => {
  const onSelect = vi.fn();
  await render(<PieChart data={[{ id: "a", label: "가", value: 1 }, { id: "b", label: "나", value: 3 }]} accessibilityLabel="비율" formatValue={String} onSelect={onSelect} showLegend={false} />);
  const slice = host.querySelector<SVGPathElement>('[data-id="b"]')!;
  expect(slice.getAttribute("role")).toBe("button");
  expect(slice.getAttribute("aria-label")).toBe("나 3 · 75%");
  slice.focus();
  await act(async () => { slice.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  expect(onSelect).toHaveBeenLastCalledWith("b");
});

it("renders radar polygons with a legend for several series", async () => {
  const axes = ["컨택", "파워", "선구안", "수비"];
  const series = [{ id: "a", label: "A", values: [80, 90, null, 70] }, { id: "b", label: "B", values: [70, 60, 80, 90] }];
  await render(<RadarChart categories={axes} series={series} domain={[0, 100]} accessibilityLabel="능력치" formatValue={String} missingLabel="없음" />);
  expect(host.querySelectorAll(".hjm-chart__polygon")).toHaveLength(2);
  expect(host.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("능력치");
  expect(host.querySelectorAll(".hjm-chart-legend__item")).toHaveLength(2);
  expect(host.querySelector(".hjm-visually-hidden")!.textContent).toContain("A: 컨택 80, 파워 90, 선구안 없음");
});

it("focuses scatter points along the x axis with the keyboard", async () => {
  const points = [{ id: "b", label: "나", x: 0.3, y: 20 }, { id: "a", label: "가", x: 0.25, y: 10 }];
  const onFocusChange = vi.fn();
  await render(<ScatterChart points={points} accessibilityLabel="타율과 홈런" xLabel="타율" yLabel="홈런" formatX={(v) => v.toFixed(3)} formatY={String} onFocusChange={onFocusChange} />);
  expect(host.querySelectorAll(".hjm-chart__point")).toHaveLength(2);
  await press("ArrowRight");
  expect(slider().getAttribute("aria-valuetext")).toBe("가, 타율 0.250, 홈런 10");
  await press("ArrowRight");
  expect(slider().getAttribute("aria-valuetext")).toBe("나, 타율 0.300, 홈런 20");
  expect(onFocusChange).toHaveBeenLastCalledWith("b");
});

it("keeps an unlabeled sparkline decorative and names a labeled one", async () => {
  await render(<><Sparkline values={[1, 3, null, 2, 4]} /><Sparkline values={[1, 2]} accessibilityLabel="최근 흐름" /></>);
  const [decorative, labeled] = [...host.querySelectorAll("svg.hjm-sparkline")];
  expect(decorative!.getAttribute("aria-hidden")).toBe("true");
  expect(decorative!.querySelectorAll(".hjm-chart__line")).toHaveLength(2);
  expect(labeled!.getAttribute("role")).toBe("img");
  expect(labeled!.getAttribute("aria-label")).toBe("최근 흐름");
});

it("names the series of multi-series charts unless a summary or the product already does", async () => {
  const series = [{ id: "a", label: "단타", values: [3, 4, 5, 6] }, { id: "b", label: "홈런", values: [1, 2, 3, 4] }];
  const legend = () => [...host.querySelectorAll(".hjm-chart-legend__item")].map((item) => item.textContent);
  await render(<BarChart categories={months} series={series} layout="stacked" accessibilityLabel="안타" formatValue={String} missingLabel="-" />);
  expect(legend()).toEqual(["단타", "홈런"]);
  await render(<BarChart categories={months} series={series} layout="stacked" showLegend={false} accessibilityLabel="안타" formatValue={String} missingLabel="-" />);
  expect(legend()).toEqual([]);
  await render(<LineChart categories={months} series={ops} accessibilityLabel="OPS" formatValue={format} missingLabel="-" />);
  expect(legend()).toEqual([]);
  // The summary already lists every series with its value; a second legend would repeat it.
  await render(<LineChart summary={{ label: "OPS" }} categories={months} series={[ops[0]!, { id: "b", label: "B", values: [0.7, 0.8, 0.9, 0.95] }]} accessibilityLabel="OPS" formatValue={format} missingLabel="-" />);
  expect(legend()).toEqual(["OPS1.000", "B0.950"]);
});

it("bridges sparkline gaps without inventing values and keeps isolated points", async () => {
  await render(<><Sparkline values={[1, 3, null, 2, 4]} /><Sparkline values={[1, null, 2, null, 3]} missingConnection="none" /></>);
  const [bridged, broken] = [...host.querySelectorAll("svg.hjm-sparkline")];
  expect(bridged!.querySelectorAll("[data-missing-bridge]")).toHaveLength(1);
  expect(broken!.querySelectorAll("[data-missing-bridge]")).toHaveLength(0);
  // Three single observations have no path length; each keeps a dot instead of vanishing.
  expect(broken!.querySelectorAll("circle")).toHaveLength(3);
});

it("renders a standalone legend with labels next to every swatch", async () => {
  await render(<ChartLegend items={[{ id: "a", label: "선수 A", color: "#2563eb", value: ".912" }, { id: "b", label: "선수 B", color: "#db2777" }]} />);
  expect([...host.querySelectorAll(".hjm-chart-legend__item")].map((item) => item.textContent)).toEqual(["선수 A.912", "선수 B"]);
  expect(host.querySelector("button")).toBeNull();
});

it("uses the dark dataviz palette under a dark provider", async () => {
  await act(async () => root.render(<HjmProvider theme="dark"><Sparkline values={[1, 2]} /></HjmProvider>));
  expect(host.querySelector(".hjm-chart__line")!.getAttribute("stroke")).toBe(datavizSeriesPalette.dark[0]);
});

it.each(["light", "dark"] as const)("keeps percentage labels on a readable plate over custom pie colors (%s)", async theme => {
  await act(async () => root.render(<HjmProvider theme={theme} reducedMotion><PieChart donut={false} showLegend={false}
    data={[{ id: "bright", label: "밝음", value: 1, color: "#ffffff" }]} accessibilityLabel="비율" formatValue={String} /></HjmProvider>));
  const label = host.querySelector<SVGTextElement>(".hjm-chart__slice-label")!;
  const plate = label.previousElementSibling as SVGRectElement;
  const toHex = (color: string) => "#" + color.match(/\d+/g)!.slice(0, 3).map(n => Number(n).toString(16).padStart(2, "0")).join("");
  expect(contrastRatio(toHex(getComputedStyle(label).fill), toHex(getComputedStyle(plate).fill))).toBeGreaterThanOrEqual(4.5);
  const ink = label.getBBox(), background = plate.getBBox();
  expect(ink.width).toBeLessThanOrEqual(background.width);
  expect(ink.height).toBeLessThanOrEqual(background.height);
});


it.each([false, true])("keeps both extrema clear of the persistent cursor bubble (invert=%s)", async invert => {
  await render(<LineChart categories={["3월", "4월", "10월"]}
    series={[{ id: "avg", label: "타율", values: [.2, .195, .283] }]}
    width={320} height={168} domain={[.195, .283]} invert={invert} showFocusLabel
    extremes={{ high: "최고", low: "최저" }} accessibilityLabel="타율" formatValue={format} missingLabel="—" />);
  const bubble = host.querySelector(".hjm-chart__bubble")!.getBoundingClientRect();
  const plot = slider().getBoundingClientRect();
  const labels = host.querySelectorAll(".hjm-chart__extreme");
  expect(labels).toHaveLength(2);
  for (const label of labels) {
    const bounds = label.getBoundingClientRect();
    expect(bounds.top).toBeGreaterThan(bubble.bottom);
    expect(bounds.bottom).toBeLessThanOrEqual(plot.bottom);
  }
});

it("keeps a primary-series summary and comparison values above the plot while moving extrema below", async () => {
  await render(<LineChart categories={months} series={[{ id: "old", label: "2025", values: [9, 8, 7, 6] }, ...ops]}
    summary={{ seriesId: "ops", label: "월별 OPS" }} extremes={{ high: "최고", low: "최저" }} showFocusLabel
    accessibilityLabel="비교" formatValue={format} missingLabel="기록 없음" />);
  const summary = host.querySelector('.hjm-chart__summary')!;
  expect(summary.textContent).toContain('월별 OPS · 6월');
  expect(summary.querySelector('.hjm-chart__summary-value')!.textContent).toBe('1.000');
  expect(host.querySelectorAll('.hjm-chart__area')).toHaveLength(0);
  expect(host.querySelector('.hjm-chart__bubble')).toBeNull();
  expect(host.querySelector('.hjm-chart__extreme')).toBeNull();
  expect(host.querySelector('.hjm-chart__summary-extremes')!.textContent).toContain('OPS · 최고 6월 1.000');
  expect(host.querySelector('.hjm-chart__summary-extremes')!.textContent).not.toContain('9.000');
  expect(summary.compareDocumentPosition(slider()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await press('ArrowLeft');
  expect(summary.querySelector('.hjm-chart__summary-value')!.textContent).toBe('0.900');
  expect(summary.textContent).toContain('2025');
  expect(summary.textContent).toContain('7.000');
  const rect = slider().getBoundingClientRect();
  await act(async () => { slider().dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: rect.left + 38, clientY: rect.top + 40, bubbles: true })); });
  expect(host.querySelector('.hjm-chart__bubble')).toBeNull();
  await act(async () => { slider().dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, button: 0, bubbles: true })); });
  expect(summary.querySelector('.hjm-chart__summary-value')!.textContent).toBe('0.800');
});

it("shows missing primary values as missing and keeps a summary for bars", async () => {
  await render(<BarChart categories={months} series={[...ops, { id: 'other', label: '다른 시즌', values: [1, 2, 3, 4] }]} summary={{ seriesId: 'ops' }} focusIndex={1}
    accessibilityLabel="막대 비교" formatValue={format} missingLabel="기록 없음" />);
  expect(host.querySelector('.hjm-chart__summary-value')!.textContent).toBe('기록 없음');
  expect(host.querySelector('.hjm-chart__summary')!.textContent).toContain('2.000');
  expect(host.querySelectorAll('.hjm-chart__label').length).toBeGreaterThan(0);
});

it.each(["light", "dark"] as const)("keeps fixed summaries and external extrema separated at mobile and desktop widths (%s)", async theme => {
  for (const width of [320, 960]) for (const colors of [["#be123c", "#546174"], ["#0369a1", "#7c3aed"]]) {
    await act(async () => { host.style.width = `${width}px`; root.render(<HjmProvider theme={theme} reducedMotion><div style={{ padding: 16, background: "var(--hjm-color-bg)" }}>
      <LineChart categories={months} series={[{ ...ops[0]!, color: colors[0]! }, { id: "past", label: "지난 시즌", values: [.7, .8, .75, .9], color: colors[1]! }]}
        summary={{ label: "월별 OPS", seriesId: "ops" }} extremes={{ high: "최고", low: "최저" }} accessibilityLabel="기록 비교" formatValue={format} missingLabel="기록 없음" />
    </div></HjmProvider>); });
    const chart = host.querySelector<HTMLElement>('.hjm-chart')!;
    expect(chart.scrollWidth).toBeLessThanOrEqual(chart.clientWidth);
    expect(host.querySelector('.hjm-chart__summary')!.getBoundingClientRect().bottom).toBeLessThanOrEqual(slider().getBoundingClientRect().top);
    expect(host.querySelector('.hjm-chart__summary-extremes')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(slider().getBoundingClientRect().bottom);
    const evidenceDir = (import.meta as ImportMeta & { env: { VITE_CHART_SUMMARY_EVIDENCE_DIR?: string } }).env.VITE_CHART_SUMMARY_EVIDENCE_DIR;
    if (evidenceDir && colors[0] === '#be123c') await page.screenshot({ path: `${evidenceDir}/${theme}-${width}.png` });
  }
});

it("tone=\"brand\" paints a single series in the provider's brand ink and keeps several series on the palette", async () => {
  // 2026-12-13 Utilverse QA: a one-series record chart drew the palette blue on a green product.
  const branded = (node: React.ReactNode) => act(async () => root.render(
    <HjmProvider reducedMotion systemTheme="light" brandPalette={{ light: { contentBrand: "#00754a" } }}>{node}</HjmProvider>,
  ));
  const lineStrokes = () => [...host.querySelectorAll<SVGPathElement>(".hjm-chart__line")].map(path => getComputedStyle(path).stroke);
  await branded(<LineChart tone="brand" categories={months} series={ops} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" />);
  expect(new Set(lineStrokes())).toEqual(new Set(["rgb(0, 117, 74)"]));
  await branded(<LineChart categories={months} series={ops} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" />);
  expect(new Set(lineStrokes())).toEqual(new Set(["rgb(3, 105, 161)"]));
  await branded(<LineChart tone="brand" categories={months} series={[...ops, { id: "avg", label: "평균", values: [0.7, 0.75, 0.72, 0.8] }]} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" />);
  expect(new Set(lineStrokes())).toEqual(new Set(["rgb(3, 105, 161)", "rgb(219, 39, 119)"]));
  await branded(<Sparkline tone="brand" values={[1, 3, 2]} />);
  expect(new Set(lineStrokes())).toEqual(new Set(["rgb(0, 117, 74)"]));
  await branded(<BarChart tone="brand" categories={months} series={ops} accessibilityLabel="월별 OPS" formatValue={format} missingLabel="기록 없음" />);
  const barFills = [...host.querySelectorAll<SVGPathElement>("svg path")].map(path => getComputedStyle(path).fill).filter(fill => fill.startsWith("rgb"));
  expect(barFills.length).toBeGreaterThan(0);
  expect(new Set(barFills)).toEqual(new Set(["rgb(0, 117, 74)"]));
});

// 2026-12-24: a long axis name ran 12px out of the chart on a 320px screen.
it("keeps long radar axis names inside the width the chart is given, whole where they fit", async () => {
  const axes = ["장타 생산력", "수비 범위와 송구", "선구안", "클러치 상황 집중력", "주루 판단력"];
  await render(<RadarChart categories={axes} series={[{ id: "a", label: "A", values: [84, 92, 78, 81, 70] }]} domain={[0, 100]} accessibilityLabel="능력치" formatValue={String} missingLabel="없음" />);
  const box = host.getBoundingClientRect();
  expect([...host.querySelectorAll(".hjm-chart__axis-name")].map((node) => node.textContent)).toEqual(axes);
  for (const label of host.querySelectorAll(".hjm-chart__radar text")) {
    const rect = label.getBoundingClientRect();
    expect(rect.left).toBeGreaterThanOrEqual(box.left - 0.5);
    expect(rect.right).toBeLessThanOrEqual(box.right + 0.5);
  }
  expect(host.querySelector(".hjm-chart--radar > .hjm-visually-hidden")!.textContent).toContain("클러치 상황 집중력 81");
});

it("asks its parent for the radar's size only, however wide it draws", async () => {
  await render(<div style={{ width: "max-content" }}><RadarChart categories={["장타 생산력", "수비 범위와 송구", "클러치 상황 집중력"]} series={[{ id: "a", label: "A", values: [84, 92, 81] }]} accessibilityLabel="능력치" formatValue={String} missingLabel="없음" /></div>);
  expect(host.querySelector(".hjm-chart--radar")!.getBoundingClientRect().width).toBe(240);
});

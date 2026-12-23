import { barBox, barCorners, isBarPath } from "./chart-bars.js";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { resolveDatavizSeriesColor } from "@hjmds/design-contracts/dataviz";
import { contrastRatio } from "@hjmds/design-contracts/palette-contrast";
import { expect, it, vi } from "vitest";
vi.mock("react-native-svg", async (importOriginal) => {
  const { View } = await import("react-native");
  return { ...(await importOriginal<Record<string, unknown>>()), default: View, Circle: View, Defs: View, G: View, Line: View, LinearGradient: View, Path: View, Rect: View, Stop: View, Text: View };
});
import { BarChart, LineChart, PieChart, RadarChart, Sparkline } from "../src/chart.js";
import { HjmNativeProvider } from "../src/provider.js";
import { chartRecipe, estimateChartLabelWidth } from "@hjmds/design-contracts/components/chart";
import { spacing } from "@hjmds/design-contracts/foundations";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export const chartNativeActionCases = [{ componentId: "chart" }] as const;

const categories = ["3월", "4월", "5월"];
const series = [{ id: "ops", label: "OPS", values: [0.8, null, 0.9] }];
const fmt = (v: number) => v.toFixed(3);

function render(node: React.ReactNode) {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>); });
  return tree;
}
const adjustable = (tree: ReactTestRenderer) => tree.root.find(n => n.props.accessibilityRole === "adjustable" && typeof n.props.onLayout === "function");
const layout = (tree: ReactTestRenderer, width = 300) => act(() => adjustable(tree).props.onLayout({ nativeEvent: { layout: { width, height: 180 } } }));

it("LineChart exposes a text alternative, steps over gaps and scrubs", () => {
  const changes: [number | null, boolean][] = [];
  vi.useFakeTimers();
  const tree = render(<LineChart categories={categories} series={series} accessibilityLabel="월별 OPS" formatValue={fmt} missingLabel="기록 없음" onFocusChange={(i, d) => changes.push([i, d.scrubbing])} />);
  try {
    layout(tree);
    const chart = adjustable(tree);
    expect(chart.props.accessibilityHint).toBe("OPS: 3월 0.800, 4월 기록 없음, 5월 0.900");
    expect(chart.props.accessibilityValue.text).toBe("5월 0.900");
    act(() => chart.props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    expect(adjustable(tree).props.accessibilityValue.text).toBe("3월 0.800");
    act(() => adjustable(tree).props.onResponderGrant({ nativeEvent: { locationX: 290, locationY: 50 } }));
    act(() => { vi.advanceTimersByTime(200); });
    expect(changes.at(-1)).toEqual([2, true]);
    act(() => adjustable(tree).props.onResponderRelease({ nativeEvent: {} }));
    expect(changes.at(-1)).toEqual([null, false]);
  } finally { act(() => tree.unmount()); vi.useRealTimers(); }
});

// 2026-12-22 Yajalal team rank recording: flicking the page past a bar chart selected the bar under the finger.
it.each([LineChart, BarChart])("a page scroll that starts on the chart leaves its selection alone (%s)", Chart => {
  const changes: [number | null, boolean][] = [];
  vi.useFakeTimers();
  const tree = render(<Chart categories={categories} series={[{ id: "hr", label: "홈런", values: [3, 4, 5] }]} accessibilityLabel="월별 홈런" formatValue={v => String(v)} missingLabel="—" defaultFocusIndex={1} onFocusChange={(i, d) => changes.push([i, d.scrubbing])} />);
  const touch = (name: string, x: number, dy = 0) => act(() => { adjustable(tree).props[name]({ nativeEvent: { locationX: x, locationY: 50 } }, { dx: 0, dy }); });
  try {
    layout(tree);
    const before = adjustable(tree).props.accessibilityValue.text;
    touch("onResponderGrant", 10); touch("onResponderMove", 10, -12); act(() => { vi.advanceTimersByTime(500); }); touch("onResponderTerminate", 10, -40);
    expect(changes).toEqual([]);
    // Held long enough to scrub, then scrolled away: back to where it started.
    touch("onResponderGrant", 10); act(() => { vi.advanceTimersByTime(200); });
    expect(changes).toEqual([[0, true]]);
    touch("onResponderTerminate", 10, -40);
    expect(changes.at(-1)).toEqual([1, false]);
    expect(adjustable(tree).props.accessibilityValue.text).toBe(before);
  } finally { act(() => tree.unmount()); vi.useRealTimers(); }
});

it("BarChart draws one bar per observed value and keeps a tapped focus", () => {
  const tree = render(<BarChart categories={categories} series={[{ id: "hr", label: "홈런", values: [3, null, 5] }]} accessibilityLabel="월별 홈런" formatValue={v => String(v)} missingLabel="—" />);
  try {
    layout(tree);
    expect(tree.root.findAll(n => typeof n.type === "string" && isBarPath(n.props))).toHaveLength(2);
    act(() => adjustable(tree).props.onResponderGrant({ nativeEvent: { locationX: 10, locationY: 50 } }));
    act(() => adjustable(tree).props.onResponderRelease({ nativeEvent: {} }));
    expect(adjustable(tree).props.accessibilityValue.text).toBe("3월 3");
  } finally { act(() => tree.unmount()); }
});

// 2026-12-08 iPhone report ("최근 7일" spend): "4,000원" was cut to "000원" by the fixed 36px gutter, and an all-zero
// week read −1원…1원 in 0.5원 steps.
it("BarChart value labels fit their gutter and stay whole and non-negative", () => {
  const week = ["월", "화", "수", "목", "금", "토", "일"];
  const won = (value: number) => `${new Intl.NumberFormat("ko-KR").format(value)}원`;
  const valueLabels = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string" && n.props.textAnchor === "end")
    .map(n => ({ text: String(n.props.children), x: n.props.x as number, fontSize: n.props.fontSize as number }));
  for (const [values, expected] of [[[0, 0, 0, 0, 0, 0, 0], ["0원", "1원"]], [[0, 0, 0, 4000, 0, 0, 0], ["0원", "1,000원", "2,000원", "3,000원", "4,000원"]]] as const) {
    const tree = render(<BarChart categories={week} series={[{ id: "spend", label: "지출", values }]} showAxis accessibilityLabel="최근 7일" formatValue={won} missingLabel="—" />);
    try {
      layout(tree, 343);
      const labels = valueLabels(tree);
      expect(labels.map(label => label.text)).toEqual(expected);
      for (const label of labels) expect(label.x - estimateChartLabelWidth(label.text, label.fontSize)).toBeGreaterThanOrEqual(chartRecipe.insets.axis.left);
    } finally { act(() => tree.unmount()); }
  }
});

it("PieChart reports shares and toggles selection from the legend", () => {
  const selected: (string | null)[] = [];
  const tree = render(<PieChart data={[{ id: "a", label: "직구", value: 3 }, { id: "b", label: "변화구", value: 1 }]} accessibilityLabel="구종" formatValue={v => `${v}개`} onSelect={id => selected.push(id)} />);
  try {
    expect(tree.root.find(n => n.props.accessibilityRole === "image").props.accessibilityLabel).toBe("구종. 직구 3개 (75%), 변화구 1개 (25%)");
    act(() => tree.root.find(n => n.props.accessibilityLabel === "직구 3개 · 75%" && n.props.onPress).props.onPress());
    expect(selected).toEqual(["a"]);
  } finally { act(() => tree.unmount()); }
});

it("RadarChart needs three axes and Sparkline is decorative without a label", () => {
  expect(() => render(<RadarChart categories={["a", "b"]} series={[{ id: "p", label: "P", values: [1, 2] }]} accessibilityLabel="r" formatValue={String} missingLabel="—" />)).toThrow(RangeError);
  const tree = render(<Sparkline values={[1, 2, null, 3]} />);
  try { expect(tree.root.find(n => n.props.accessibilityElementsHidden === true)).toBeTruthy(); } finally { act(() => tree.unmount()); }
});

it.each([false, true])("LineChart separates nearby extreme labels in a fixed domain (invert=%s)", invert => {
  const tree = render(<LineChart categories={["첫날", "다음날"]} series={[{ id: "rank", label: "순위", values: invert ? [1, 1.1] : [9.9, 10] }]}
    domain={[1, 10]} invert={invert} extremes={{ high: "max", low: "min" }} accessibilityLabel="순위" formatValue={String} missingLabel="—" />);
  try {
    layout(tree);
    const labelY = (prefix: string) => tree.root.find(n => typeof n.type === "string" && typeof n.props.children === "string" && n.props.children.startsWith(prefix)).props.y as number;
    const upper = labelY(invert ? "min " : "max "), lower = labelY(invert ? "max " : "min ");
    expect(lower - upper).toBeGreaterThanOrEqual(26);
  } finally { act(() => tree.unmount()); }
});

it.each(["none", "dotted", "bridge"] as const)("marks missing periods with disconnected dotted vertical drops (%s)", missingConnection => {
  const tree = render(<LineChart categories={["앞", "2022", "2023", "2024", "2025", "뒤"]}
    series={[{ id: "record", label: "기록", values: [null, 2, null, null, 4, null] }]} missingConnection={missingConnection}
    accessibilityLabel="시즌 기록" formatValue={String} missingLabel="기록 없음" />);
  try {
    layout(tree);
    const bridges = tree.root.findAll(n => typeof n.type === "string" && Array.isArray(n.props.strokeDasharray) && n.props.strokeDasharray.join(",") === "1,5");
    expect(bridges).toHaveLength(missingConnection === "dotted" ? 2 : missingConnection === "bridge" ? 1 : 0);
    if (missingConnection === "dotted") {
      const floor = chartRecipe.heights.regular - chartRecipe.insets.plot.bottom;
      const { left, right } = chartRecipe.insets.plot;
      bridges.forEach((line, index) => {
        expect(line.props.x1).toBe(line.props.x2);
        expect(line.props.y2).toBe(floor);
        expect(line.props.x1).toBeCloseTo(left + (300 - left - right) * (index === 0 ? 1 : 4) / 5);
      });
    }
    expect(adjustable(tree).props.accessibilityHint).toContain("2023 기록 없음, 2024 기록 없음");
    if (missingConnection === "bridge") {
      expect(bridges[0]!.props.x2).toBeGreaterThan(bridges[0]!.props.x1);
      expect(bridges[0]!.props.y2).toBeLessThan(bridges[0]!.props.y1);
    }
    // Missing seasons remain absent from focus navigation even when dotted drops are visible.
    act(() => adjustable(tree).props.onAccessibilityAction({ nativeEvent: { actionName: "decrement" } }));
    expect(adjustable(tree).props.accessibilityValue.text).toBe("2022 2");
  } finally { act(() => tree.unmount()); }
});

it.each(["light", "dark"] as const)("keeps pie labels legible over custom series and inherits the product font (%s)", theme => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider theme={theme} fonts="pretendard"><PieChart donut={false} showLegend={false}
    data={[{ id: "a", label: "A", value: 1, color: "#ffffff" }]} accessibilityLabel="비율" formatValue={String} /></HjmNativeProvider>); });
  try {
    const label = tree.root.find(n => typeof n.type === "string" && n.props.children === "100%");
    expect(label.props.fontFamily).toContain("Pretendard");
    const plate = tree.root.find(n => typeof n.type === "string" && n.props.rx !== undefined && n.props.fill && n.props.width);
    expect(contrastRatio(label.props.fill, plate.props.fill)).toBeGreaterThanOrEqual(4.5);
  } finally { act(() => tree.unmount()); }
});

it.each([
  { values: [null, null, null, null, .35, .326, .363], edges: [4] },
  { values: [.35, .326, .363, null, null, null, null], edges: [2] },
  { values: [null, 2, 3, null, 4, 5, null], edges: [1, 2, 4, 5] },
  { values: [null, null, 3, null], edges: [2] },
  { values: [null, null, null], edges: [] },
  { values: [1, 2, 3], edges: [] },
])("marks all missing boundaries at observed points ($values)", ({ values, edges }) => {
  const tree = render(<LineChart categories={values.map((_, i) => String(i))}
    series={[{ id: "record", label: "기록", values }]} missingConnection="dotted"
    accessibilityLabel="시즌 기록" formatValue={String} missingLabel="기록 없음" />);
  try {
    layout(tree);
    const lines = tree.root.findAll(n => typeof n.type === "string" && Array.isArray(n.props.strokeDasharray) && n.props.strokeDasharray.join(",") === "1,5");
    expect(lines).toHaveLength(edges.length);
    const { left, right } = chartRecipe.insets.plot;
    lines.forEach((line, i) => {
      expect(line.props.x1).toBe(line.props.x2);
      expect(line.props.x1).toBeCloseTo(left + (300 - left - right) * edges[i]! / (values.length - 1));
      expect(line.props.y2).toBe(chartRecipe.heights.regular - chartRecipe.insets.plot.bottom);
    });
  } finally { act(() => tree.unmount()); }
});

it.each([LineChart, BarChart])("keeps the selected tooltip after tap release when requested (%s)", Chart => {
  const tree = render(<Chart categories={categories} series={series} accessibilityLabel="기록" formatValue={fmt} missingLabel="—" showFocusLabel holdOnRelease />);
  try {
    layout(tree);
    act(() => adjustable(tree).props.onResponderGrant({ nativeEvent: { locationX: 10, locationY: 50 } }));
    act(() => adjustable(tree).props.onResponderRelease({ nativeEvent: {} }));
    expect(adjustable(tree).props.accessibilityValue.text).toBe("3월 0.800");
    expect(tree.root.findAll(n => n.props.pointerEvents === "none" && n.props.style?.position === "absolute").some(n => n.findAll(child => typeof child.props.children === "string" && child.props.children.includes("3월")).length > 0)).toBe(true);
  } finally { act(() => tree.unmount()); }
});


it.each([false, true])("keeps both extreme labels below the persistent bubble and inside the chart (invert=%s)", invert => {
  const tree = render(<LineChart categories={["3월", "4월", "10월"]}
    series={[{ id: "avg", label: "타율", values: [.2, .195, .283] }]}
    height={168} domain={[.195, .283]} invert={invert} showFocusLabel
    extremes={{ high: "최고", low: "최저" }} accessibilityLabel="타율" formatValue={fmt} missingLabel="—" />);
  try {
    layout(tree);
    for (const prefix of ["최고 ", "최저 "]) {
      const label = tree.root.find(n => typeof n.type === "string" && typeof n.props.children === "string" && n.props.children.startsWith(prefix));
      // A 12pt SVG label needs its whole glyph above the baseline clear of the 28pt bubble.
      expect(label.props.y - 12).toBeGreaterThanOrEqual(28);
      expect(label.props.y).toBeLessThanOrEqual(166);
    }
  } finally { act(() => tree.unmount()); }
});

it("keeps the selected primary series and extrema outside Native plots and holds the released month", () => {
  const tree = render(<LineChart categories={categories} series={[{ id: 'past', label: '2025', values: [9, 8, 7] }, ...series]}
    summary={{ seriesId: 'ops', label: '월별 OPS' }} extremes={{ high: '최고', low: '최저' }} showFocusLabel
    accessibilityLabel="시즌 비교" formatValue={fmt} missingLabel="기록 없음" />);
  const text = () => tree.root.findAll(n => typeof n.type === 'string' && typeof n.props.children === 'string').map(n => n.props.children).join(' ');
  try {
    layout(tree);
    expect(text()).toContain('월별 OPS · 5월');
    expect(text()).toContain('OPS · 최고 5월 0.900');
    expect(text()).not.toContain('최고 3월 9.000');
    expect(tree.root.findAll(n => typeof n.type === 'string' && n.props.stopOpacity !== undefined)).toHaveLength(4);
    expect(tree.root.findAll(n => typeof n.type === 'string' && n.props.fill?.startsWith?.('url('))).toHaveLength(0);
    act(() => adjustable(tree).props.onResponderGrant({ nativeEvent: { locationX: 38, locationY: 50 } }));
    act(() => adjustable(tree).props.onResponderRelease({ nativeEvent: {} }));
    expect(adjustable(tree).props.accessibilityValue.text).toContain('3월');
    expect(text()).toContain('월별 OPS · 3월');
    expect(tree.root.findAll(n => typeof n.type === 'string' && n.props.y !== undefined && typeof n.props.children === 'string' && n.props.children.includes('최고'))).toHaveLength(0);
  } finally { act(() => tree.unmount()); }
});

it("shows a missing primary value and present comparison value in the Native bar summary", () => {
  const tree = render(<BarChart categories={categories} series={[...series, { id: 'other', label: '다른 시즌', values: [1, 2, 3] }]}
    summary={{ seriesId: 'ops' }} focusIndex={1} accessibilityLabel="비교" formatValue={fmt} missingLabel="기록 없음" />);
  try {
    layout(tree);
    const texts = tree.root.findAll(n => typeof n.type === 'string' && typeof n.props.children === 'string').map(n => n.props.children);
    expect(texts).toContain('기록 없음');
    expect(texts).toContain('2.000');
  } finally { act(() => tree.unmount()); }
});

it("names multi-series Native charts by default and bridges Native sparkline gaps", () => {
  const two = [{ id: "a", label: "단타", values: [3, 4, 5] }, { id: "b", label: "홈런", values: [1, 2, 3] }];
  const texts = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string").map(n => n.props.children).filter(child => typeof child === "string");
  const stacked = render(<BarChart categories={categories} series={two} layout="stacked" accessibilityLabel="안타" formatValue={String} missingLabel="—" />);
  const hidden = render(<BarChart categories={categories} series={two} layout="stacked" showLegend={false} accessibilityLabel="안타" formatValue={String} missingLabel="—" />);
  const spark = render(<Sparkline values={[1, null, 2, 3]} />);
  try {
    expect(texts(stacked)).toEqual(expect.arrayContaining(["단타", "홈런"]));
    expect(texts(hidden)).not.toContain("단타");
    // One interior gap: one dashed bridge using the missing-line dash, and the isolated first point keeps a dot.
    const dashed = spark.root.findAll(n => typeof n.type === "string" && Array.isArray(n.props.strokeDasharray));
    expect(dashed).toHaveLength(1);
    expect(spark.root.findAll(n => typeof n.type === "string" && n.props.r === chartRecipe.sparkline.strokeWidth)).toHaveLength(1);
  } finally { act(() => { stacked.unmount(); hidden.unmount(); spark.unmount(); }); }
});

it("labels Native stacked bar totals like Web", () => {
  const tree = render(<BarChart categories={categories} series={[{ id: "a", label: "A", values: [3, 4, null] }, { id: "b", label: "B", values: [1, null, null] }]}
    layout="stacked" orientation="horizontal" showValues showLegend={false} accessibilityLabel="합" formatValue={v => `${v}개`} missingLabel="—" />);
  try {
    layout(tree);
    const labels = tree.root.findAll(n => typeof n.type === "string" && typeof n.props.children === "string" && n.props.children.endsWith("개")).map(n => n.props.children);
    expect(labels).toEqual(expect.arrayContaining(["4개", "4개"]));
    expect(labels.filter(text => text === "4개")).toHaveLength(2);
  } finally { act(() => tree.unmount()); }
});

it("keeps the longest horizontal bar's value label inside the chart", () => {
  // 2026-12-14 Utilverse QA: "1시간 30분" past the longest bar was cut to "1시간 30" by a fixed 48px right inset.
  const duration = (minutes: number) => minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${minutes}분`;
  const tree = render(<BarChart categories={["수학", "영어"]} series={[{ id: "m", label: "분", values: [90, 45] }]} orientation="horizontal" showValues
    accessibilityLabel="과목별" formatValue={duration} missingLabel="—" />);
  try {
    layout(tree, 320);
    const label = tree.root.find(n => typeof n.type === "string" && n.props.children === "1시간 30분");
    expect(label.props.x + estimateChartLabelWidth("1시간 30분", label.props.fontSize)).toBeLessThanOrEqual(320);
  } finally { act(() => tree.unmount()); }
});

it("sizes horizontal category labels to the widest name and shortens one past the cap", () => {
  // 2026-12-16 Utilverse QA: a fixed 72px left room left a gap beside "수학" and cut longer names.
  const name = "아주 긴 과목 이름이 들어간 분류";
  const tree = render(<BarChart categories={["수학", name]} series={[{ id: "m", label: "분", values: [90, 45] }]} orientation="horizontal"
    accessibilityLabel="과목별" formatValue={v => `${v}분`} missingLabel="—" />);
  try {
    layout(tree, 320);
    const math = tree.root.find(n => typeof n.type === "string" && n.props.children === "수학");
    // The short name ends categoryGap before the plot, and the plot starts right after the widest drawn label.
    expect(math.props.x - estimateChartLabelWidth("수학", math.props.fontSize)).toBeGreaterThanOrEqual(0);
    const cut = tree.root.find(n => typeof n.type === "string" && typeof n.props.children === "string" && n.props.children.endsWith("\u2026"));
    expect(name.startsWith(cut.props.children.slice(0, -1))).toBe(true);
    expect(cut.props.x - estimateChartLabelWidth(cut.props.children, cut.props.fontSize)).toBeGreaterThanOrEqual(0);
    expect(cut.props.x + chartRecipe.bar.categoryGap).toBeLessThanOrEqual(spacing.xs + Math.floor(320 * chartRecipe.bar.categoryMaxRatio));
    // The full name stays in the accessible description.
    expect(JSON.stringify(tree.toJSON())).toContain(name);
  } finally { act(() => tree.unmount()); }
});

// 2026-12-19 Utilverse trend screen: 26 and 28 daily bars at about 300pt drew 9–10 category labels into each other,
// because vertical bars thinned by a fixed one-in-n/12 rule instead of the width the labels need.
it.each([26, 28])("labels only the %s vertical bar categories the width fits, grouped and stacked", count => {
  const days = Array.from({ length: count }, (_, i) => `12/${i + 1}`);
  const values = days.map((_, i) => (i % 5) + 1);
  const categoryLabels = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string" && n.props.textAnchor === "middle" && n.props.y === chartRecipe.heights.regular - 4)
    .map(n => ({ text: String(n.props.children), x: n.props.x as number, fontSize: n.props.fontSize as number }));
  for (const props of [{ series: [{ id: "n", label: "횟수", values }] }, { layout: "stacked" as const, showLegend: false, series: [{ id: "a", label: "A", values }, { id: "b", label: "B", values }] }]) {
    const tree = render(<BarChart categories={days} showAxis accessibilityLabel="일별" formatValue={String} missingLabel="—" {...props} />);
    try {
      layout(tree, 300);
      const labels = categoryLabels(tree);
      expect(labels[0]!.text).toBe("12/1");
      expect(labels.at(-1)!.text).toBe(`12/${count}`);
      expect(labels.length).toBeLessThan(9);
      const box = (label: typeof labels[number]) => [label.x - estimateChartLabelWidth(label.text, label.fontSize) / 2, label.x + estimateChartLabelWidth(label.text, label.fontSize) / 2] as const;
      // Each label stands centred on its own bar: a pulled-in "12/19" stood over the 12/18 bar (QA round 30).
      const centers = [...new Map(tree.root.findAll(n => typeof n.type === "string" && isBarPath(n.props))
        .map(n => barBox(n.props.d as string)).map(box => [box.x, box.x + box.width / 2])).values()].sort((a, b) => a - b);
      expect(centers).toHaveLength(count);
      expect(labels.at(-1)!.x).toBeCloseTo(centers.at(-1)!, 6);
      expect(labels[0]!.x).toBeCloseTo(centers[0]!, 6);
      // Both end labels stay inside the chart (the last one was cut at the right edge), and no two drawn labels touch.
      expect(box(labels[0]!)[0]).toBeGreaterThanOrEqual(0);
      expect(box(labels.at(-1)!)[1]).toBeLessThanOrEqual(300);
      for (let i = 1; i < labels.length; i += 1) expect(box(labels[i]!)[0] - box(labels[i - 1]!)[1]).toBeGreaterThanOrEqual(spacing.xxs - 0.01);
    } finally { act(() => tree.unmount()); }
  }
  // Horizontal bars keep one row, and one label, per category.
  const horizontal = render(<BarChart categories={days} orientation="horizontal" series={[{ id: "n", label: "횟수", values }]} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
  try {
    layout(horizontal, 300);
    expect(horizontal.root.findAll(n => typeof n.type === "string" && n.props.textAnchor === "end" && days.includes(n.props.children))).toHaveLength(count);
  } finally { act(() => horizontal.unmount()); }
});

it("BarChart cursorLabel words the bubble over the pressed bar, as LineChart's does", () => {
  const days = ["12/1", "12/2", "12/3"];
  const bubbleTexts = (tree: ReactTestRenderer) => [...new Set(tree.root.findAll(n => n.props.pointerEvents === "none" && n.props.style?.position === "absolute")
    .flatMap(n => n.findAll(child => typeof child.type === "string" && typeof child.props.children === "string").map(child => child.props.children as string)))];
  const indices: number[] = [];
  const tree = render(<BarChart categories={days} series={[{ id: "n", label: "횟수", values: [1, 2, 3] }]} showFocusLabel holdOnRelease
    cursorLabel={index => { indices.push(index); return `12월 ${index + 1}일 · ${index + 1}회`; }} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
  const plain = render(<BarChart categories={days} series={[{ id: "n", label: "횟수", values: [1, 2, 3] }]} showFocusLabel holdOnRelease accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
  try {
    for (const chart of [tree, plain]) {
      layout(chart, 300);
      act(() => adjustable(chart).props.onResponderGrant({ nativeEvent: { locationX: 10, locationY: 50 } }));
      act(() => adjustable(chart).props.onResponderRelease({ nativeEvent: {} }));
    }
    expect(bubbleTexts(tree)).toEqual(["12월 1일 · 1회"]);
    expect(indices).toContain(0);
    expect(bubbleTexts(plain)).toEqual(["12/1 1"]);
  } finally { act(() => { tree.unmount(); plain.unmount(); }); }
});

// 2026-12-19 Utilverse trend screen (QA round 30): the bubble sat in a fixed 88pt box over the plot, so a date with a
// metric name ended in "…" and the bubble covered the top grid line and the tallest bar.
it("BarChart's bubble takes its text's width in a row reserved above the bars", () => {
  const days = ["12/1", "12/2", "12/3"];
  const text = "12월 3일 · 처음 써 본 사람 54";
  const tree = render(<BarChart categories={days} series={[{ id: "n", label: "횟수", values: [1, 2, 3] }]} showFocusLabel focusIndex={2}
    cursorLabel={() => text} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
  try {
    layout(tree, 300);
    // `direction` marks the PhysicalLayer the bubble stands on.
    const bubbles = () => tree.root.findAll(n => typeof n.type === "string" && n.props.pointerEvents === "none" && n.props.style?.position === "absolute" && n.props.style.direction === undefined);
    // Before its width is known only the unseen copy is laid out, at the left edge with the whole width free.
    expect(bubbles()).toHaveLength(1);
    expect(bubbles()[0]!.props.style).toMatchObject({ left: 0, opacity: 0, maxWidth: 300 });
    act(() => bubbles()[0]!.props.onLayout({ nativeEvent: { layout: { width: 180.4, height: 24 } } }));
    const shown = bubbles().find(n => n.props.style.opacity === undefined)!;
    // As wide as its text, and kept inside the chart over the last bar.
    expect(shown.props.style).toMatchObject({ width: 181, left: 300 - 181 });
    expect(shown.findAll(n => n.props.children === text).length).toBeGreaterThan(0);
    const tops = tree.root.findAll(n => typeof n.type === "string" && isBarPath(n.props)).map(n => barBox(n.props.d as string).y);
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(spacing.xxxl);
  } finally { act(() => tree.unmount()); }
});

// 2026-12-19 Utilverse trend screen: a 1px floor drew every zero as a coloured line — along the baseline of an empty day
// and on top of a stack under its zero series.
it("BarChart paints no length for zero values, stacked or grouped", () => {
  const days = ["12/13", "12/14", "12/15"];
  const series3 = [{ id: "a", label: "A", values: [2, 0, 0] }, { id: "b", label: "B", values: [0, 0, 1] }];
  for (const layoutName of ["stacked", "grouped"] as const) {
    const tree = render(<BarChart categories={days} series={series3} layout={layoutName} showLegend={false} accessibilityLabel="일별" formatValue={String} missingLabel="—" />);
    try {
      layout(tree, 300);
      const bars = tree.root.findAll(n => typeof n.type === "string" && isBarPath(n.props));
      // Every observed value keeps its bar (focus, motion), but only the two non-zero ones have length.
      expect(bars).toHaveLength(6);
      expect(bars.filter(bar => barBox(bar.props.d as string).height > 0)).toHaveLength(2);
      // The empty day is still a focusable category.
      act(() => adjustable(tree).props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
      act(() => adjustable(tree).props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
      expect(adjustable(tree).props.accessibilityValue.text).toBe("12/14 0, 0");
    } finally { act(() => tree.unmount()); }
  }
});

// 2026-12-19 Utilverse trend screen: a bar picked in 7일 came back in 4주 after 13주 and 26주, which had no such day,
// because the selection stayed stored while its label was missing.
it.each([LineChart, BarChart])("follows an uncontrolled selection's label through data changes and ends it when the label is gone (%s)", Chart => {
  const changes: (number | null)[] = [];
  const week = ["12/13", "12/14", "12/15", "12/16"];
  const chart = (labels: readonly string[], values: readonly number[]) => <HjmNativeProvider><Chart categories={labels} series={[{ id: "n", label: "열기", values }]} showFocusLabel holdOnRelease
    accessibilityLabel="추세" formatValue={String} missingLabel="—" onFocusChange={index => changes.push(index)} /></HjmNativeProvider>;
  const tree = render(<Chart categories={week} series={[{ id: "n", label: "열기", values: [1, 2, 3, 4] }]} showFocusLabel holdOnRelease
    accessibilityLabel="추세" formatValue={String} missingLabel="—" onFocusChange={index => changes.push(index)} />);
  const value = () => adjustable(tree).props.accessibilityValue.text;
  // Without a selection LineChart shows its latest observation and BarChart none.
  const unselected = (latest: string) => Chart === LineChart ? latest : "";
  try {
    layout(tree, 300);
    // Step to the second day: LineChart starts on its latest point, BarChart on none.
    for (let step = 0; step < 2; step += 1) act(() => adjustable(tree).props.onAccessibilityAction({ nativeEvent: { actionName: Chart === LineChart ? "decrement" : "increment" } }));
    expect(value()).toBe("12/14 2");
    // Re-ordered and extended data: the selection follows its category, not its old position.
    act(() => tree.update(chart(["12/12", ...week].reverse(), [4, 3, 2, 1, 0])));
    expect(value()).toBe("12/14 2");
    // A period without that day ends the selection and reports it.
    changes.length = 0;
    act(() => tree.update(chart(["11/22", "11/29", "12/6"], [10, 20, 30])));
    expect(value()).toBe(unselected("12/6 30"));
    expect(changes).toEqual([null]);
    // A later period with the day again does not bring it back.
    act(() => tree.update(chart(week, [1, 2, 3, 4])));
    expect(value()).toBe(unselected("12/16 4"));
    expect(changes).toEqual([null]);
  } finally { act(() => tree.unmount()); }
});

it("tone=\"brand\" draws a single series in the brand ink and leaves several series on the palette", () => {
  // 2026-12-13 Utilverse QA: a one-series record chart drew the palette blue on a green product.
  const brandPalette = { light: { contentBrand: "#00754a" } };
  const renderBranded = (node: React.ReactNode) => {
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<HjmNativeProvider theme="light" brandPalette={brandPalette}>{node}</HjmNativeProvider>); });
    return tree;
  };
  const [first, second] = [0, 1].map(index => resolveDatavizSeriesColor("light", index)) as [string, string];
  const strokes = (tree: ReactTestRenderer) => new Set(tree.root.findAll(n => typeof n.type === "string" && typeof n.props.stroke === "string" && n.props.strokeWidth === chartRecipe.line.strokeWidth).map(n => n.props.stroke as string));
  const fills = (tree: ReactTestRenderer) => new Set(tree.root.findAll(n => typeof n.type === "string" && typeof n.props.fill === "string" && n.props.fill.startsWith("#")).map(n => n.props.fill as string));
  const one = renderBranded(<LineChart tone="brand" categories={categories} series={series} accessibilityLabel="월별" formatValue={fmt} missingLabel="없음" />);
  const plain = renderBranded(<LineChart categories={categories} series={series} accessibilityLabel="월별" formatValue={fmt} missingLabel="없음" />);
  const two = renderBranded(<LineChart tone="brand" categories={categories} series={[...series, { id: "avg", label: "평균", values: [0.7, 0.75, 0.72] }]} accessibilityLabel="월별" formatValue={fmt} missingLabel="없음" />);
  const own = renderBranded(<LineChart tone="brand" categories={categories} series={[{ ...series[0]!, color: "#123456" }]} accessibilityLabel="월별" formatValue={fmt} missingLabel="없음" />);
  const bars = renderBranded(<BarChart tone="brand" categories={categories} series={series} accessibilityLabel="월별" formatValue={fmt} missingLabel="없음" />);
  const spark = renderBranded(<Sparkline tone="brand" values={[1, 3, 2]} />);
  const sparkPlain = renderBranded(<Sparkline values={[1, 3, 2]} />);
  try {
    for (const tree of [one, plain, two, own, bars]) layout(tree);
    expect([...strokes(one)]).toEqual(["#00754a"]);
    expect([...strokes(plain)]).toEqual([first]);
    expect([...strokes(two)].sort()).toEqual([first, second].sort());
    expect([...strokes(own)]).toEqual(["#123456"]);
    expect(fills(bars).has("#00754a")).toBe(true);
    const sparkStroke = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string" && n.props.strokeWidth === chartRecipe.sparkline.strokeWidth && n.props.stroke !== undefined).map(n => n.props.stroke);
    expect(new Set(sparkStroke(spark))).toEqual(new Set(["#00754a"]));
    expect(new Set(sparkStroke(sparkPlain))).toEqual(new Set([first]));
  } finally { for (const tree of [one, plain, two, own, bars, spark, sparkPlain]) act(() => tree.unmount()); }
});

// 2026-12-23: every segment had four round corners, so a stack read as loose blocks, and a horizontal bar's value was
// crossed by the grid line behind it.
it("BarChart rounds only the outer end of a stack and draws no grid line under horizontal values", () => {
  const two = [{ id: "a", label: "A", values: [2, 3] }, { id: "b", label: "B", values: [1, 2] }];
  const draw = (props: object) => render(<BarChart categories={["1", "2"]} series={two} showLegend={false} accessibilityLabel="기록" formatValue={String} missingLabel="—" {...props} />);
  const corners = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string" && isBarPath(n.props)).map(n => barCorners(n.props.d as string));
  const gridLines = (tree: ReactTestRenderer) => tree.root.findAll(n => typeof n.type === "string" && n.props.x1 !== undefined).length;
  const stacked = draw({ layout: "stacked" }), grouped = draw({}), values = draw({ orientation: "horizontal", showValues: true }), plain = draw({ orientation: "horizontal" });
  try {
    for (const tree of [stacked, grouped, values, plain]) layout(tree);
    expect(corners(stacked)).toEqual([0, 0, 2, 2]);
    expect(corners(grouped)).toEqual([4, 4, 4, 4]);
    expect(gridLines(values)).toBe(0);
    expect(gridLines(plain)).toBeGreaterThan(0);
  } finally { for (const tree of [stacked, grouped, values, plain]) act(() => tree.unmount()); }
});

// 2026-12-24: values wider than their bars lay on the taller bar beside them.
it("BarChart draws grouped vertical values only when all of them stay clear of the other bars", () => {
  const two = [{ id: "a", label: "A", values: [60, 70] }, { id: "b", label: "B", values: [76, 65] }];
  const tree = render(<BarChart categories={["1", "2"]} series={two} showLegend={false} showValues accessibilityLabel="점수" formatValue={v => `${v}점`} missingLabel="—" />);
  const values = () => tree.root.findAll(n => typeof n.type === "string" && typeof n.props.children === "string" && n.props.children.endsWith("점")).length;
  try {
    layout(tree, 320);
    expect(values()).toBeGreaterThan(0);
    layout(tree, 100);
    expect(values()).toBe(0);
    expect(adjustable(tree).props.accessibilityHint).toContain("60점");
  } finally { act(() => tree.unmount()); }
});

import { useState, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Animated, FlatList, StyleSheet, Text, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { journeyProgressRecipe } from "@hjmds/design-contracts/components/journey-progress";
import { listMotionRecipe } from "@hjmds/design-contracts/components/list-motion";
import { proportionBarRecipe } from "@hjmds/design-contracts/components/proportion-bar";
import { refreshingContentRecipe } from "@hjmds/design-contracts/components/refreshing-content";
import { CompletionScreen } from "../src/completion-screen.js";
import { List } from "../src/data-display.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { ListMotion, ListMotionRow } from "../src/list-motion.js";
import { Sheet } from "../src/overlays.js";
import { ProportionBar } from "../src/proportion-bar.js";
import { HjmNativeProvider } from "../src/provider.js";
import { RefreshingContent } from "../src/refreshing-content.js";
import { ScreenLayout } from "../src/screens.js";
import { SheetSteps } from "../src/sheet-steps.js";
import { AnimatedStatistic } from "../src/statistic-motion.js";
import { VirtualList } from "../src/virtual-list.js";
import { ContentBelowReporterContext } from "../src/internal/scroll-edge-fade.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });
type Options = Readonly<{ reducedMotion?: boolean; theme?: "light" | "dark"; mock?: (element: { type: unknown; props: unknown }) => unknown }>;
const wrap = (children: ReactNode, { reducedMotion = false, theme = "light" }: Options = {}) => <HjmNativeProvider reducedMotion={reducedMotion} theme={theme}>{children}</HjmNativeProvider>;
function render(children: ReactNode, options: Options = {}) {
  act(() => { tree = create(wrap(children, options), options.mock ? { createNodeMock: options.mock as never } : undefined); });
  return tree!.root;
}
const flat = (props: Record<string, unknown>) => (StyleSheet.flatten(props.style as never) ?? {}) as Record<string, unknown>;
const hosts = (root: ReactTestInstance, match: (props: Record<string, unknown>) => boolean) => root.findAll((node) => typeof node.type === "string" && match(node.props));
const byId = (root: ReactTestInstance, testID: string) => hosts(root, (props) => props.testID === testID);
const styleOf = (node: ReactTestInstance) => flat(node.props);
const texts = (root: ReactTestInstance) => root.findAll((node) => String(node.type) === "Text").map((node) => node.children.filter((child) => typeof child === "string").join(""));

const legs = [{ id: "walk", label: "걷기", value: 5, color: "#ffffff" }, { id: "ride", label: "버스와 지하철로 이동하는 긴 구간", value: 15, valueLabel: "15분" }, { id: "wait", label: "대기", value: 0 }];
it("names the whole split once and leaves a zero part off the bar", () => {
  const root = render(<ProportionBar label="이동 구간" segments={legs} emptyLabel="구간 없음" size="large" renderContent={() => <Text>glyph</Text>} />);
  const image = hosts(root, (props) => props.accessibilityRole === "image")[0]!;
  expect(image.props.accessibilityLabel).toBe("이동 구간: 걷기 25%, 버스와 지하철로 이동하는 긴 구간 15분, 대기 0%");
  const segments = hosts(root, (props) => flat(props).minWidth === proportionBarRecipe.minSegmentWidth);
  expect(segments.map((node) => styleOf(node).flexGrow)).toEqual([25, 75]);
  // The glyph waits for a segment that can hold it.
  expect(texts(root)).not.toContain("glyph");
  act(() => segments[1]!.props.onLayout({ nativeEvent: { layout: { width: proportionBarRecipe.content.minSegmentWidth } } }));
  act(() => segments[0]!.props.onLayout({ nativeEvent: { layout: { width: proportionBarRecipe.content.minSegmentWidth - 1 } } }));
  expect(texts(root).filter((text) => text === "glyph")).toHaveLength(1);
});
it("draws an empty split as an outline with its reason, in the dark theme too", () => {
  for (const theme of ["light", "dark"] as const) {
    const root = render(<ProportionBar label="이동" segments={[]} emptyLabel="구간 없음" />, { theme });
    expect(texts(root)).toContain("구간 없음");
    const track = hosts(root, (props) => flat(props).overflow === "hidden")[0]!;
    expect(styleOf(track).borderWidth).toBe(1);
    expect(styleOf(track).backgroundColor).toBeUndefined();
    act(() => tree!.unmount());
  }
  tree = undefined;
});

const journey = (props: Partial<Parameters<typeof JourneyProgress>[0]> = {}) => <JourneyProgress label="서울에서 부산까지" progress={0.5} certainty="confirmed" marker={<Text>plane</Text>} {...props} />;
const rail = (root: ReactTestInstance) => hosts(root, (props) => props.accessibilityRole === "progressbar")[0]!;
const layOut = (root: ReactTestInstance, width: number) => act(() => rail(root).props.onLayout({ nativeEvent: { layout: { width } } }));
it("says an observed position in percent and an estimate only in words", () => {
  const root = render(journey());
  expect(rail(root).props.accessibilityValue).toEqual({ min: 0, max: 100, now: 50, text: "50%" });
  act(() => tree!.update(wrap(journey({ progress: 1, certainty: "estimated", valueText: "도착 예정 시각 지남", valueLabel: "약 100%" }))));
  layOut(root, 332);
  expect(rail(root).props.accessibilityValue).toEqual({ text: "도착 예정 시각 지남" });
  const destination = styleOf(byId(root, "hjm-journey-destination")[0]!);
  expect(destination.backgroundColor).not.toBe(destination.borderColor);
});
it("moves the marker between the two extreme centres and jumps under reduced motion", () => {
  const timing = vi.spyOn(Animated, "timing");
  const root = render(journey());
  layOut(root, 332);
  const transform = styleOf(byId(root, "hjm-journey-marker")[0]!).transform as { translateX: { configuration: { outputRange: number[] } } }[];
  expect(transform[0]!.translateX.configuration.outputRange).toEqual([0, 332 - journeyProgressRecipe.marker.regular]);
  expect(timing).not.toHaveBeenCalled();
  act(() => tree!.update(wrap(journey({ progress: 0.7 }))));
  expect(timing).toHaveBeenCalledTimes(1);
  act(() => tree!.update(wrap(journey({ progress: 0.9 }), { reducedMotion: true })));
  expect(timing).toHaveBeenCalledTimes(1);
});
it.each([["ltr", 1], ["rtl", -1]] as const)("opens the road where the marker stands (%s)", (direction, sign) => {
  const box = journeyProgressRecipe.marker.regular, width = 332;
  act(() => { tree = create(<HjmNativeProvider direction={direction}>{journey({ certainty: "estimated", valueText: "약 절반", waypoints: [{ id: "w", progress: 0.3 }] })}</HjmNativeProvider>); });
  layOut(tree!.root, width);
  const range = (node: ReactTestInstance) => (styleOf(node).transform as { translateX: { configuration: { outputRange: number[] } } }[])[0]!.translateX.configuration.outputRange;
  const at = (output: number[], progress: number) => sign * (output[0]! + (output[1]! - output[0]!) * progress);
  for (const progress of [0, 0.25, 1]) {
    const marker = at(range(byId(tree!.root, "hjm-journey-marker")[0]!), progress);
    // Windows are as wide as the rail: the first ends on the marker's box, the second starts there.
    expect(at(range(byId(tree!.root, "hjm-journey-travelled-side")[0]!), progress) + width).toBeCloseTo(marker);
    expect(at(range(byId(tree!.root, "hjm-journey-ahead-side")[0]!), progress)).toBeCloseTo(marker + box);
  }
  for (const part of ["travelled", "ahead"]) {
    const window = byId(tree!.root, `hjm-journey-${part}-side`)[0]!;
    expect(styleOf(window)).toMatchObject({ overflow: "hidden" });
    expect(styleOf(window).backgroundColor).toBeUndefined();
    // The road inside does not move with its window.
    const inner = window.findAll((node) => typeof node.type === "string" && node !== window && styleOf(node).transform !== undefined)[0]!;
    expect(range(inner).map((value, index) => value + range(window)[index]!)).toEqual([0, 0]);
  }
});
it("draws no travelled line for an unknown position", () => {
  const root = render(journey({ progress: null, certainty: "estimated", valueText: "위치를 확인하는 중" }));
  layOut(root, 332);
  expect(byId(root, "hjm-journey-travelled")).toHaveLength(0);
});

it("dims content only after the wait is worth showing, and announces it once", () => {
  vi.useFakeTimers();
  const timing = vi.spyOn(Animated, "timing");
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  const view = (refreshing: boolean) => <RefreshingContent refreshing={refreshing} refreshingLabel="새로 받는 중" asOf="오전 10:20 기준"><Text>경기</Text></RefreshingContent>;
  const root = render(view(true));
  act(() => { vi.advanceTimersByTime(refreshingContentRecipe.delay - 1); });
  act(() => tree!.update(wrap(view(false))));
  expect(timing).not.toHaveBeenCalled();
  act(() => tree!.update(wrap(view(true))));
  act(() => { vi.advanceTimersByTime(refreshingContentRecipe.delay); });
  expect(timing.mock.calls.at(-1)![1]).toMatchObject({ toValue: refreshingContentRecipe.opacity });
  expect(announce).toHaveBeenCalledTimes(1);
  act(() => tree!.update(wrap(view(false))));
  expect(timing.mock.calls.at(-1)![1]).toMatchObject({ toValue: 1 });
  expect(texts(root)).toEqual(expect.arrayContaining(["오전 10:20 기준", "경기"]));
});

const steps = [{ id: "method", title: "방법 고르기" }, { id: "review", title: "확인" }] as const;
it("shows one sheet step with a named way back", () => {
  const onPress = vi.fn();
  const view = (step: "method" | "review") => <SheetSteps steps={steps} step={step} {...(step === "review" ? { back: { label: "이전 단계", onPress } } : {})}><Text>{step}</Text></SheetSteps>;
  const root = render(view("method"));
  expect(hosts(root, (props) => props.accessibilityLabel === "이전 단계")).toHaveLength(0);
  act(() => tree!.update(wrap(view("review"))));
  expect(hosts(root, (props) => props.accessibilityRole === "header").some((node) => node.props.accessibilityLabel === "확인")).toBe(true);
  expect(texts(root)).toContain("review");
  expect(texts(root)).not.toContain("method");
  act(() => hosts(root, (props) => props.accessibilityLabel === "이전 단계" && typeof props.onPress === "function")[0]!.props.onPress());
  expect(onPress).toHaveBeenCalledOnce();
});

it("ends a flow with one outcome and hides the decoration from readers", () => {
  const root = render(<CompletionScreen screenTitle="편지 보내기" title="편지를 보냈어요" description="도착하면 알려 드려요" primaryAction={{ label: "확인", onPress: () => {} }} celebration={<Text>confetti</Text>} />);
  expect(texts(root)).toEqual(expect.arrayContaining(["편지를 보냈어요", "도착하면 알려 드려요", "확인"]));
  expect(byId(root, "hjm-completion-celebration")[0]!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
});

// Every measured box answers with its place in the current order: rows are 50 high. Row boxes are the only
// `collapsable={false}` hosts here and mount in the order of `mounted`.
let order: readonly string[] = [];
let mounted: string[] = [];
let count = 0;
const measured = ({ props }: { props: unknown }) => {
  const id = (props as { collapsable?: boolean }).collapsable === false ? mounted[count++] : undefined;
  return { getBoundingClientRect: () => id === undefined ? { x: 0, y: 0, width: 300, height: order.length * 50 } : { x: 0, y: order.indexOf(id) * 50, width: 300, height: 50 } };
};
let setRows: (rows: readonly string[]) => void = () => {};
function Names() {
  const [rows, set] = useState<readonly string[]>(["a", "b", "c"]);
  setRows = (next) => { order = next; set(next); };
  return <ListMotion ids={rows}><List label="이름">{rows.map((id) => <ListMotionRow key={id} id={id}><Text>{id}</Text></ListMotionRow>)}</List></ListMotion>;
}
const showNames = (options: Options = {}) => { order = ["a", "b", "c"]; mounted = ["a", "b", "c"]; count = 0; return render(<Names />, { ...options, mock: measured }); };
it("slides the rows that moved and keeps a leaving copy that cannot be pressed", () => {
  const timing = vi.spyOn(Animated, "timing").mockImplementation(() => ({ start: vi.fn(), stop: vi.fn(), reset: vi.fn() }) as never);
  const root = showNames();
  expect(timing).not.toHaveBeenCalled();
  act(() => setRows(["b", "c"]));
  const leaving = byId(root, "hjm-list-motion-leaving");
  expect(leaving).toHaveLength(1);
  expect(leaving[0]!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
  const moving = hosts(root, (props) => ((flat(props).transform as unknown[] | undefined)?.length ?? 0) > 0);
  expect(moving.map((node) => (styleOf(node).transform as { translateY: { configuration: { outputRange: number[] } } }[])[0]!.translateY.configuration.outputRange)).toEqual([[0, 50], [0, 50]]);
  expect(timing.mock.calls.filter(([, config]) => config.delay === listMotionRecipe.remove.closeDelay && config.useNativeDriver)).toHaveLength(2);
});
it("clears the copy when it has faded and shows changes at once under reduced motion", () => {
  const root = showNames();
  act(() => setRows(["a", "b"]));
  expect(byId(root, "hjm-list-motion-leaving")).toHaveLength(0);
  act(() => tree!.unmount());
  const timing = vi.spyOn(Animated, "timing");
  showNames({ reducedMotion: true });
  act(() => setRows(["c", "a", "b"]));
  expect(timing).not.toHaveBeenCalled();
});

it("moves only the digits that changed and speaks the final value", () => {
  vi.spyOn(Animated, "timing").mockImplementation(() => ({ start: vi.fn(), stop: vi.fn(), reset: vi.fn() }) as never);
  const view = (value: number, animated = true) => <AnimatedStatistic descriptor={{ id: "total", label: "합계", suffix: "원" }} value={value} locale="ko-KR" density="hero" animated={animated} />;
  const root = render(view(12800));
  expect(texts(root)).toContain("12,800");
  act(() => tree!.update(wrap(view(12900))));
  expect(byId(root, "hjm-digit-moving")).toHaveLength(1);
  expect(hosts(root, (props) => props.accessibilityLabel === "합계, 12,900원")).toHaveLength(1);
  act(() => tree!.update(wrap(view(12901, false))));
  expect(byId(root, "hjm-digits")).toHaveLength(0);
  expect(texts(root)).toContain("12,901");
});

const list = (props: Partial<Parameters<typeof VirtualList<string>>[0]> = {}) => <VirtualList items={["a"]} keyExtractor={(item) => item} rowHeight="singleLine" height={300} label="목록" renderItem={(item) => <Text>{item}</Text>} {...props} />;
it("gives a list its own pull to refresh, and none by default", () => {
  const onRefresh = vi.fn();
  render(<View>{list({ onRefresh, refreshing: true, refreshLabel: "새로고침" })}</View>);
  expect(tree!.root.findByType(FlatList).props.refreshControl.props).toMatchObject({ refreshing: true, onRefresh, accessibilityLabel: "새로고침" });
  act(() => tree!.unmount());
  render(list());
  expect(tree!.root.findByType(FlatList).props.refreshControl).toBeUndefined();
});
it("refuses a second owner of the downward pull", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const pulling = list({ onRefresh: () => {}, refreshLabel: "새로고침" });
  expect(() => render(list({ onRefresh: () => {} }))).toThrow("refreshLabel");
  expect(() => render(<Sheet open title="목록" closeLabel="닫기" onOpenChange={() => {}}>{pulling}</Sheet>)).toThrow("Sheet");
  expect(() => render(<ScreenLayout title="목록" scroll="screen">{pulling}</ScreenLayout>)).toThrow("scroll=\"content\"");
});
it("tells the screen footer when a filling list still has content below, and stays quiet for a fixed height", () => {
  const report = vi.fn();
  const screen = (child: ReactNode) => <ContentBelowReporterContext.Provider value={report}>{child}</ContentBelowReporterContext.Provider>;
  const { height: _height, ...filling } = list().props as Parameters<typeof VirtualList<string>>[0];
  render(screen(<VirtualList {...filling} />));
  const measured = tree!.root.findAll((node) => typeof node.props.onLayout === "function")[0]!;
  act(() => measured.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 300 } } }));
  const flatList = () => tree!.root.findByType(FlatList);
  act(() => flatList().props.onLayout?.({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 300 } } }));
  act(() => flatList().props.onContentSizeChange(300, 900));
  expect(report.mock.calls).toEqual([[true]]);
  act(() => flatList().props.onScroll({ nativeEvent: { contentOffset: { x: 0, y: 600 } } }));
  expect(report.mock.calls).toEqual([[true], [false]]);
  act(() => tree!.unmount());
  render(screen(list()));
  expect(flatList().props.onScroll).toBeUndefined();
});

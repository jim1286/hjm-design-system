import { useLayoutEffect, useState, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Animated, AppState, FlatList, StyleSheet, Text, View } from "react-native";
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
import { predictShifts } from "../src/internal/list-motion-shifts.js";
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
// Unairplane at 5% showed a 2px speck beside the plane (2026-12-25).
it("draws a side only once its road is long enough to read as one", () => {
  const box = journeyProgressRecipe.marker.regular, width = 332, track = width - box;
  act(() => { tree = create(<HjmNativeProvider>{journey()}</HjmNativeProvider>); });
  layOut(tree!.root, width);
  const least = (box / 2 + journeyProgressRecipe.leastRoad) / track;
  const shown = (part: string) => (styleOf(byId(tree!.root, `hjm-journey-${part}-side`)[0]!).opacity as unknown as { configuration: { inputRange: number[]; outputRange: number[] } }).configuration;
  expect(shown("travelled")).toMatchObject({ inputRange: [0, least, least, 1], outputRange: [0, 0, 1, 1] });
  expect(shown("ahead")).toMatchObject({ inputRange: [0, 1 - least, 1 - least, 1], outputRange: [1, 1, 0, 0] });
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

type Json = { type: string; props: Record<string, unknown>; children: (Json | string)[] | null };
type Bound = Readonly<{ __animatedValue: { current: number; setValue: (value: number) => void }; configuration: { outputRange: [number, number] } }>;
const now = ({ __animatedValue, configuration: { outputRange: [to, from] } }: Bound) => to + (from - to) * __animatedValue.current;
/** What an animated style value shows now: a value, an interpolation of one, or a product of such. */
const shown = (value: unknown): number => {
  if (value === undefined || typeof value === "number") return value ?? 1;
  const { current, __animatedValue: source, __animatedMultiply: factors, configuration } = value as { current: number; __animatedValue?: { current: number }; __animatedMultiply?: unknown[]; configuration: { inputRange: number[]; outputRange: number[] } };
  if (factors) return factors.reduce<number>((all, factor) => all * shown(factor), 1);
  if (!source) return current;
  const { inputRange: input, outputRange: output } = configuration, at = input.findIndex((stop) => stop >= source.current);
  if (at <= 0) return output[at === 0 ? 0 : output.length - 1]!;
  return output[at - 1]! + (output[at]! - output[at - 1]!) * (source.current - input[at - 1]!) / (input[at]! - input[at - 1]!);
};
const every = (node: Json | string | null, match: (node: Json) => boolean): Json[] => node === null || typeof node === "string" ? [] : [...(match(node) ? [node] : []), ...(node.children ?? []).flatMap((child) => every(child, match))];
const wordOf = (node: Json) => every(node, (item) => item.type === "Text")[0]!.children![0] as string;
const rowHeights: Record<string, number> = { a: 50, b: 50, c: 50, d: 70 };
/** Lays the rendered rows out in a column with a 1-high line between them, as Fabric would for the commit being shown. */
const layout = () => {
  let y = 0;
  const boxes = every(tree!.toJSON() as unknown as Json, (node) => node.props.collapsable === false).map((node, index) => {
    const id = wordOf(node), height = (flat(node.props).height as number | undefined) ?? rowHeights[id]!;
    if (index > 0) y += 1;
    y += height;
    return { id, y: y - height, height };
  });
  return { boxes, height: y };
};
const wordIn = (element: unknown): string | undefined => {
  const { type, props } = element as { type?: unknown; props?: { children?: unknown } };
  return type === Text ? props!.children as string : type === Name ? (props as { id: string }).id : props?.children && !Array.isArray(props.children) ? wordIn(props.children) : undefined;
};
const measured = ({ type, props }: { type: unknown; props: unknown }) => {
  const id = wordIn({ type, props }), box = (props as { collapsable?: boolean }).collapsable === false;
  return { getBoundingClientRect: () => {
    if (id === undefined) return { x: 0, y: 0, width: 300, height: layout().height };
    const { y, height } = layout().boxes.find((item) => item.id === id)!;
    return { x: 0, y, width: 300, height: box ? height : rowHeights[id]! };
  } };
};
/** The picture of one commit: where each row is drawn, and what holds the height. */
const picture = () => {
  const root = tree!.toJSON() as unknown as Json, { boxes } = layout();
  return {
    rows: Object.fromEntries(every(root, (node) => node.props.collapsable === false).map((node, index) => {
      const body = node.children![0] as Json, style = flat(body.props), box = boxes[index]!;
      return [box.id, { y: box.y + (style.transform as { translateY: Bound }[]).reduce((sum, part) => sum + now(part.translateY), 0), height: box.height, opacity: shown(style.opacity), position: style.position }];
    })),
    holds: every(root, (node) => node.props.testID === "hjm-list-motion-hold").map((node) => now(flat(node.props).height as Bound)),
    leaving: every(root, (node) => node.props.testID === "hjm-list-motion-leaving").map(wordOf),
    copies: every(root, (node) => node.props.testID === "hjm-list-motion-leaving").map((node) => {
      const style = flat(node.props);
      return { y: (style.top as number) + ((style.transform ?? []) as { translateY: Bound }[]).reduce((sum, part) => sum + now(part.translateY), 0), opacity: shown(style.opacity) * shown(flat((node.children![0] as Json).props).opacity) };
    }),
    frame: every(root, (node) => (flat(node.props).minHeight as Bound | undefined)?.__animatedValue !== undefined).map((node) => flat(node.props).minHeight as Bound)[0],
  };
};
let commits: ReturnType<typeof picture>[] = [];
/** Its effect runs before ListMotion's own, so it sees each commit before anything can correct it. */
const Commits = () => { useLayoutEffect(() => { commits.push(picture()); }); return null; };
let setRows: (rows: readonly string[]) => void = () => {};
let mounts: string[] = [];
const Name = ({ id }: { id: string }) => { useLayoutEffect(() => { mounts.push(id); }, []); return <Text>{id}</Text>; };
function Names({ start = ["a", "b", "c"], reduced = false }: { start?: readonly string[]; reduced?: boolean }) {
  const [rows, set] = useState(start);
  setRows = (next) => { commits = []; set(next); };
  return <HjmNativeProvider reducedMotion={reduced}><ListMotion ids={rows}><List label="이름">{rows.map((id) => <ListMotionRow key={id} id={id}><Text>{id}</Text></ListMotionRow>)}</List><Commits key={rows.join()} /></ListMotion></HjmNativeProvider>;
}
const showNames = (props: Parameters<typeof Names>[0] = {}) => render(<Names {...props} />, { mock: measured });
/** Timings that never finish by themselves, as during a motion. */
const unfinished = () => vi.spyOn(Animated, "timing").mockImplementation(() => ({ start: vi.fn(), stop: vi.fn(), reset: vi.fn() }) as never);
const closing = (timing: ReturnType<typeof unfinished>) => timing.mock.calls.filter(([, config]) => config.toValue === 0 && !config.useNativeDriver).map(([value]) => value as Animated.Value);
it("slides the rows that moved and keeps a leaving copy that cannot be pressed", () => {
  const timing = unfinished();
  const root = showNames();
  expect(timing).not.toHaveBeenCalled();
  act(() => setRows(["b", "c"]));
  const leaving = byId(root, "hjm-list-motion-leaving");
  expect(leaving).toHaveLength(1);
  expect(leaving[0]!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true });
  // One progress moves the rows and the height; only the new copy may use the native driver.
  expect(timing.mock.calls.map(([, { delay = 0, useNativeDriver }]) => ({ delay, useNativeDriver }))).toEqual([{ delay: listMotionRecipe.remove.closeDelay, useNativeDriver: false }, { delay: 0, useNativeDriver: true }]);
});
it("draws the old picture in the very commit that removes or reorders a row", () => {
  unfinished();
  showNames();
  act(() => setRows(["b", "c"]));
  expect(commits[0]).toMatchObject({ rows: { b: { y: 51 }, c: { y: 102 } }, holds: [51], leaving: ["a"], frame: undefined });
  expect(picture()).toEqual(commits[0]);
  act(() => tree!.unmount());
  showNames({ start: ["a", "d", "c"] });
  act(() => setRows(["d", "c", "a"]));
  expect(commits[0]!.rows).toMatchObject({ a: { y: 0 }, d: { y: 51 }, c: { y: 122 } });
  expect(commits[0]!.holds).toEqual([]);
});
it("lets a new row push nothing until the rows under it are drawn where they were", () => {
  const timing = unfinished();
  showNames();
  act(() => setRows(["a", "d", "b", "c"]));
  expect(commits[0]!.rows).toMatchObject({ a: { y: 0 }, d: { height: 0, opacity: 0, position: "absolute" }, b: { y: 51 }, c: { y: 102 } });
  expect(picture().rows).toMatchObject({ a: { y: 0 }, d: { y: 51 + listMotionRecipe.insert.distance, height: 70, opacity: 0, position: undefined }, b: { y: 51 }, c: { y: 102 } });
  // A view the native driver has moved ignores later commits on iOS.
  expect(timing.mock.calls.every(([, config]) => config.useNativeDriver === false)).toBe(true);
});
it("goes on from the picture on screen when a second row leaves on the way", () => {
  const timing = unfinished();
  showNames({ start: ["a", "b", "c", "d"] });
  act(() => setRows(["b", "c", "d"]));
  act(() => closing(timing)[0]!.setValue(0.5));
  const { rows: seen } = picture();
  act(() => setRows(["c", "d"]));
  expect(commits[0]!.rows.c!.y).toBeCloseTo(seen.c!.y);
  expect(commits[0]!.rows.d!.y).toBeCloseTo(seen.d!.y);
  expect(commits[0]!.holds).toEqual([25.5, 51]);
  expect(commits[0]!.leaving).toEqual(["b"]);
  // The row that leaves goes from there as well, not from its place in the layout.
  expect(seen.b!.y).toBeCloseTo(25.5);
  expect(commits[0]!.copies[0]!.y).toBeCloseTo(seen.b!.y);
  // The row that holds the height leaves too: the next one takes the parts over.
  act(() => setRows(["c"]));
  expect(commits[0]!.holds).toEqual([25.5, 51, 71]);
});
it("fades a row that was still coming in from what it showed, and brings it back as a new one", () => {
  const timing = unfinished();
  showNames({ start: ["a", "b"] });
  act(() => setRows(["a", "d", "b"]));
  const [progress, fade] = timing.mock.calls.map(([value]) => value as Animated.Value);
  act(() => { progress!.setValue(0.5); fade!.setValue(0.4); });
  const { rows: seen } = picture();
  const halted = vi.spyOn(fade!, "stopAnimation");
  act(() => setRows(["a", "b"]));
  expect(commits[0]!.copies).toEqual([{ y: seen.d!.y, opacity: 0.4 }]);
  expect(commits[0]!.rows.b!.y).toBeCloseTo(seen.b!.y);
  expect(halted).toHaveBeenCalled();
  const { rows: before } = picture();
  act(() => setRows(["a", "d", "b"]));
  expect(picture().rows.d).toMatchObject({ y: 51 + listMotionRecipe.insert.distance, opacity: 0 });
  expect(picture().rows.b!.y).toBeCloseTo(before.b!.y);
});
/** The List's items: what each draws after its row, and whether it is drawn over the others. */
const listItems = () => every(tree!.toJSON() as unknown as Json, (node) => node.props.accessibilityRole === "list")[0]!.children!.map((item) => {
  const node = item as Json, line = node.children![1] as Json | undefined, style = line && flat(line.props);
  return { id: wordOf(node), node, raised: flat(node.props).zIndex, line: style ? { by: (style.transform as { translateY: Bound }[]).reduce((sum, part) => sum + now(part.translateY), 0), ink: shown(style.opacity) } : null };
});
it("draws the moved row whole and over the ones it passes, which fade and come back", () => {
  const timing = unfinished();
  const root = showNames({ start: ["a", "b", "c", "d"] });
  act(() => setRows(["a", "c", "b", "d"]));
  const [progress] = closing(timing);
  const inks = () => { const { rows } = picture(); return ["a", "b", "c", "d"].map((id) => rows[id]!.opacity); };
  expect(listItems().map(({ id, raised }) => [id, raised])).toEqual([["a", 0], ["c", 1], ["b", 0], ["d", 0]]);
  expect(inks()).toEqual([1, 1, 1, 1]);
  act(() => progress!.setValue(0.5));
  expect(inks()).toEqual([1, listMotionRecipe.passed.opacity, 1, 1]);
  // Passed again on the way: it goes on from the ink it had, and fades out from there when it is the one that leaves.
  act(() => setRows(["a", "c", "d", "b"]));
  expect(inks()[1]).toBeCloseTo(listMotionRecipe.passed.opacity);
  act(() => setRows(["a", "c", "d"]));
  expect(commits[0]!.copies[0]!.opacity).toBeCloseTo(listMotionRecipe.passed.opacity);
  act(() => tree!.unmount());
  // Two neighbours that swapped: the one under the finger was moved.
  const again = showNames();
  act(() => hosts(again, (props) => typeof props.onTouchStart === "function")[0]!.props.onTouchStart());
  act(() => setRows(["b", "a", "c"]));
  expect(listItems().map(({ id, raised }) => [id, raised])).toEqual([["b", 0], ["a", 1], ["c", 0]]);
  expect(root).toBeDefined();
});
it("keeps every line where it was in the first commit and hides the ones that rows pass", () => {
  const timing = unfinished();
  const lines = () => listItems().map(({ line }) => line && [line.by, line.ink]);
  showNames({ start: ["a", "b", "c", "d"] });
  expect(lines()).toEqual([[0, 1], [0, 1], [0, 1], null]);
  act(() => setRows(["a", "c", "b", "d"]));
  expect(lines()).toEqual([[0, 1], [0, 1], [0, 1], null]);
  act(() => closing(timing)[0]!.setValue(0.5));
  expect(lines()).toEqual([[0, 1], [0, 0], [0, 1], null]);
  // The hidden line belongs to its place in the list, whichever row stands above it now.
  act(() => setRows(["c", "a", "b", "d"]));
  expect(lines()).toEqual([[0, 1], [0, 0], [0, 1], null]);
  act(() => tree!.unmount());
  // A removal carries the lines of the rows that close the gap; the one above the removed row stays.
  showNames({ start: ["a", "b", "c", "d"] });
  act(() => setRows(["a", "c", "d"]));
  expect(lines()).toEqual([[0, 1], [51, 1], null]);
  act(() => tree!.unmount());
  // The line under a new row goes with the row it parts from, and shows once they are apart.
  showNames();
  act(() => setRows(["a", "d", "b", "c"]));
  expect(lines()).toEqual([[0, 1], [-71, 0], [-71, 1], null]);
});
it("lets a press through to the row that is seen there", () => {
  unfinished();
  const root = showNames();
  act(() => setRows(["a", "c"]));
  // The places of other rows, the held height and the wide reach of a moving row take no press of their own.
  for (const { node } of listItems()) {
    const outer = node.children![0] as Json, host = outer.children![0] as Json, body = host.children![0] as Json;
    expect([node, outer, host, body].map(({ props }) => props.pointerEvents)).toEqual(["box-none", "box-none", "box-none", "box-none"]);
    expect((body.props.hitSlop as { top: number }).top).toBeGreaterThan(51);
  }
  expect(byId(root, "hjm-list-motion-hold")[0]!.props.pointerEvents).toBe("none");
});
it("holds an emptied list from the height it still shows", () => {
  unfinished();
  showNames({ start: ["a"] });
  act(() => setRows([]));
  expect(now(commits[0]!.frame!)).toBe(50);
  expect(commits[0]!.leaving).toEqual(["a"]);
});
it("leaves nothing behind when the motion ends, is cut off or never starts", () => {
  const settled = { holds: [], leaving: [], frame: undefined };
  showNames();
  act(() => setRows(["a", "b"]));
  act(() => setRows(["a", "d", "b"]));
  expect(picture()).toMatchObject({ ...settled, rows: { a: { y: 0 }, d: { y: 51, opacity: 1, position: undefined }, b: { y: 122 } } });
  act(() => setRows([]));
  expect(picture()).toMatchObject(settled);
  act(() => tree!.unmount());

  const timing = unfinished();
  // Several rows at once are a load: a motion still running does not carry over into it.
  showNames();
  act(() => setRows(["b", "c"]));
  act(() => setRows(["a", "d", "b", "c"]));
  expect(picture()).toMatchObject({ ...settled, rows: { b: { y: 122 } } });
  act(() => tree!.unmount());
  timing.mockClear();
  const still = (props: Parameters<typeof Names>[0] = {}, mock: Options["mock"] = measured) => {
    render(<Names {...props} />, { mock });
    act(() => setRows(["d", "a", "b", "c"]));
    expect(picture()).toMatchObject({ ...settled, rows: { d: { y: 0, height: 70, opacity: 1 }, a: { y: 71 } } });
    act(() => setRows(["d", "a", "b"]));
    expect(picture()).toMatchObject(settled);
    act(() => tree!.unmount());
  };
  still({ reduced: true });
  still({}, () => ({}));
  const active = AppState.currentState;
  Object.assign(AppState, { currentState: "background" });
  try { still(); } finally { Object.assign(AppState, { currentState: active }); }
  expect(timing).not.toHaveBeenCalled();
});
it("does not shift a row that returns after React Native ended its motion", () => {
  const ends: ((result: { finished: boolean }) => void)[] = [];
  vi.spyOn(Animated, "timing").mockImplementation((_value, { toValue }) => ({ start: (end?: (result: { finished: boolean }) => void) => { if (toValue === 0 && end) ends.push(end); }, stop: vi.fn(), reset: vi.fn() }) as never);
  showNames();
  act(() => setRows(["a", "b", "c", "d"]));
  act(() => setRows(["a", "b", "c"]));
  // The last view on the entering row's progress is gone, so the driver stops it unfinished.
  act(() => ends[0]!({ finished: false }));
  act(() => ends[1]!({ finished: true }));
  act(() => setRows(["a", "b", "c", "d"]));
  expect(picture().rows.d!.y).toBe(153 + listMotionRecipe.insert.distance);
});
it("keeps every row mounted while the height moves from one last row to the next", () => {
  unfinished();
  mounts = [];
  const view = (rows: readonly string[]) => <ListMotion ids={rows}>{rows.map((id) => <ListMotionRow key={id} id={id}><Name id={id} /></ListMotionRow>)}</ListMotion>;
  render(view(["a", "b", "c"]), { mock: measured });
  for (const rows of [["b", "c"], ["b"]]) act(() => tree!.update(wrap(view(rows))));
  expect(picture().holds).toEqual([51, 51]);
  // a and c mount again as leaving copies; b, which takes the height over from c, does not.
  expect(mounts).toEqual(["a", "b", "c", "a", "c"]);
});
it("predicts where the rows go from their old places", () => {
  const places = new Map([["a", { y: 8, height: 40 }], ["b", { y: 50, height: 60 }], ["c", { y: 112, height: 80 }]]);
  const from = (kind: "remove" | "insert", index: number, next: string[]) => predictShifts({ kind, id: "x", index }, ["a", "b", "c"], next, places)!;
  expect(from("remove", 0, ["b", "c"])).toEqual({ shifts: new Map([["b", 42], ["c", 42]]), hold: 42 });
  expect(from("remove", 1, ["a", "c"])).toEqual({ shifts: new Map([["c", 62]]), hold: 62 });
  // The line above the last row goes with it.
  expect(from("remove", 2, ["a", "b"])).toEqual({ shifts: new Map(), hold: 82 });
  expect(from("insert", 1, ["a", "x", "b", "c"])).toEqual({ shifts: new Map([["b", -2], ["c", -2]]), hold: 0 });
  expect(predictShifts({ kind: "move" }, ["a", "b", "c"], ["c", "a", "b"], places)!.shifts).toEqual(new Map([["a", -82], ["b", -82], ["c", 104]]));
  expect(predictShifts({ kind: "remove", id: "a", index: 0 }, ["a", "b"], ["b"], new Map())).toBeNull();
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

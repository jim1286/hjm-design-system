import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, Text as NativeText, View } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("react-native-svg", async (importOriginal) => {
  const { View } = await import("react-native");
  return { ...(await importOriginal<Record<string, unknown>>()), default: View, Circle: View, ClipPath: View, Defs: View, G: View, Line: View, LinearGradient: View, Path: View, Rect: View, Stop: View, Text: View };
});
import { chartRecipe } from "@hjmds/design-contracts/components/chart";
import { compositeColor, THEMES } from "@hjmds/design-contracts/colors";
import { layout, spacing, stroke } from "@hjmds/design-contracts/foundations";
import { Calendar } from "../src/calendar.js";
import { BarChart, LineChart, PieChart } from "../src/chart.js";
import { Card, List, ListRow } from "../src/data-display.js";
import { Surface } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ChatMessage, MediaAlbumPageStatus } from "../src/screens.js";
import { SelectionMark } from "../src/internal/selection-mark.js";
import { CommentThreadRow, type CommentThreadItem } from "../src/screen-flows.js";
import { isBarPath } from "./chart-bars.js";
import { pressableStyle } from "./pressable-surface.js";

// Defects picked from the 2026-12-23 iOS captures.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const show = (node: React.ReactNode, theme: "light" | "dark" = "light") => { act(() => tree?.unmount()); act(() => { tree = create(<HjmNativeProvider theme={theme} reducedMotion>{node}</HjmNativeProvider>); }); };
const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const pressable = (label: string) => tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === label)!;

describe("Calendar day circle", () => {
  const cells = Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` }));
  const calendar = (size: "compact" | "medium" | "large", content = false) => <Calendar size={size} isMarked={() => true} composeAccessibleName={({ date }) => date}
    descriptor={{ grid: { cells, weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"], todayDate: "2026-10-01" }, monthLabel: "10월", defaultSelectedDate: "2026-10-02" }}
    {...(content ? { renderCellContent: () => <View /> } : {})} />;
  it.each([["compact", 28, 8], ["medium", 40, 2], ["large", 44, 0]] as const)("%s draws a %i circle in the middle of the 44 target", (size, diameter, top) => {
    show(calendar(size));
    const day = pressable("2026-10-02");
    expect(flat(day.props.style)).toMatchObject({ minHeight: 44, minWidth: 44, paddingTop: top });
    const circle = day.findAllByType(View).find(node => flat(node.props.style).borderRadius === diameter / 2)!;
    expect(flat(circle.props.style)).toMatchObject({ width: diameter, minHeight: diameter });
    const dot = flat(day.findAllByProps({ testID: "hjm-calendar-marker" })[0]!.props.style);
    // The dot stays inside the target, so it can never reach the next row's circle.
    expect(top + dot.top + 1 + dot.height).toBeLessThanOrEqual(44);
    // It is wholly inside the circle or wholly under it, never on the rim.
    expect(dot.top + 1 + dot.height < diameter || dot.top + 1 > diameter).toBe(true);
  });
  it("starts the circle at the top when content follows it", () => {
    show(calendar("medium", true));
    expect(flat(pressable("2026-10-02").props.style).paddingTop).toBe(0);
  });
});

describe("List in a card", () => {
  const row = (title: string) => <ListRow key={title} title={title} onPress={() => {}} />;
  const margins = (title: string) => { const { marginTop, marginBottom, minHeight } = pressableStyle(pressable(title)); return { marginTop, marginBottom, minHeight }; };
  const list = <List label="산책">{["가", "나", "다"].map(row)}</List>;
  const height = layout.rowHeight.singleLine;
  it("overlaps the outer rows' own padding with the card's and keeps their height", () => {
    show(<Card>{list}</Card>);
    expect(margins("가")).toEqual({ marginTop: -spacing.sm, marginBottom: undefined, minHeight: height });
    expect(margins("나")).toEqual({ marginTop: undefined, marginBottom: undefined, minHeight: height });
    expect(margins("다")).toEqual({ marginTop: undefined, marginBottom: -spacing.sm, minHeight: height });
    show(<Card title="이번 주">{list}</Card>);
    expect(margins("가").marginTop).toBeUndefined();
    expect(margins("다").marginBottom).toBe(-spacing.sm);
    show(<Surface padding="md">{list}</Surface>);
    expect(margins("다").marginBottom).toBe(-spacing.sm);
  });
  it("leaves rows alone where something else stands between them and the card's edge", () => {
    show(<Card><View><List label="안쪽">{[row("안")]}</List></View><List label="끝">{[row("끝")]}</List></Card>);
    expect(margins("안")).toEqual({ marginTop: undefined, marginBottom: undefined, minHeight: height });
    expect(margins("끝")).toEqual({ marginTop: undefined, marginBottom: -spacing.sm, minHeight: height });
    show(<Card padding="none">{list}</Card>);
    expect(margins("다").marginBottom).toBeUndefined();
    show(list);
    expect(margins("다").marginBottom).toBeUndefined();
  });
  it("draws the same line around a filled list and an outlined card", () => {
    // The default Card casts a shadow (2026-12-31); the filled list keeps the line of the outlined tone.
    const frame = (node: ReactTestInstance) => { const { borderWidth, borderColor } = flat(node.props.style); return { borderWidth, borderColor }; };
    show(<>{list}<Card testID="card" tone="default"><View /></Card></>);
    const card = tree!.root.findAllByType(View).find(node => node.props.testID === "card")!;
    expect(frame(tree!.root.findAllByType(View).find(node => node.props.accessibilityRole === "list")!)).toEqual(frame(card));
  });
});

describe("BarChart bars out of focus", () => {
  const bars = () => tree!.root.findAll(node => typeof node.type === "string" && isBarPath(node.props));
  const chart = (props: object = {}) => <BarChart categories={["1", "2"]} series={[{ id: "a", label: "A", values: [1, 2], color: "#0369a1" }]} defaultFocusIndex={1} accessibilityLabel="기록" formatValue={String} missingLabel="—" {...props} />;
  const layoutChart = () => act(() => tree!.root.find(node => node.props.accessibilityRole === "adjustable" && node.props.onLayout).props.onLayout({ nativeEvent: { layout: { width: 320 } } }));
  it.each(["light", "dark"] as const)("are opaque in %s, whatever they stand on", theme => {
    for (const [node, ground] of [[chart(), THEMES[theme].bg], [chart({ orientation: "horizontal" }), THEMES[theme].bg], [chart({ layout: "stacked" }), THEMES[theme].bg], [<Card key="card">{chart()}</Card>, THEMES[theme].surface]] as const) {
      show(node, theme); layoutChart();
      expect(bars().map(bar => [bar.props.fill, bar.props.opacity])).toEqual([[compositeColor("#0369a1", chartRecipe.bar.restOpacity, ground), 1], ["#0369a1", 1]]);
    }
  });
  it("keeps a colour that cannot be mixed translucent", () => {
    show(chart({ series: [{ id: "a", label: "A", values: [1, 2], color: "tomato" }] })); layoutChart();
    expect(bars()[0]!.props).toMatchObject({ fill: "tomato", opacity: chartRecipe.bar.restOpacity });
  });
});

it("CommentThreadRow ends on the heart whatever else the row offers", () => {
  const item: CommentThreadItem = { id: "a", parentId: null, author: "서연", body: "좋아요", timeLabel: "방금", likeCountLabel: "3", likeIcon: <View />, likeLabel: "좋아요 누르기" };
  const report = <Pressable accessibilityLabel="신고" />;
  const ends = (props: Partial<CommentThreadItem>, menu = false) => {
    show(<CommentThreadRow item={{ ...item, ...props }} onLike={() => {}} onReply={() => {}} replyLabel="답글" {...(menu ? { commentMenu: { label: () => "더 보기", dismissLabel: "닫기", items: () => [{ id: "hide", label: "숨기기" }], onAction: () => {} } } : {})} />);
    const labels = tree!.root.findAllByType(Pressable).map(node => node.props.accessibilityLabel).filter(label => label !== "답글");
    const count = tree!.root.findAllByType(NativeText).find(node => node.props.children === "3")!;
    let column = count.parent!; while (flat(column.props.style).minWidth === undefined) column = column.parent!;
    const { alignSelf, marginEnd } = flat(column.props.style);
    return { last: labels.at(-1), alignSelf, marginEnd };
  };
  const plain = ends({});
  expect(plain).toMatchObject({ last: "좋아요 누르기", alignSelf: "flex-end" });
  expect(ends({ actions: report })).toEqual(plain);
  expect(ends({ actions: report }, true)).toEqual(plain);
});

describe("chat", () => {
  const styles = () => tree!.root.findAllByType(View).map(node => flat(node.props.style));
  const album = (page: React.ReactNode) => ({ count: 3, renderPage: () => page, pageLabel: String, previousLabel: "이전", nextLabel: "다음" });
  it("outlines the place of a failed photo and centres the time on the page controls", () => {
    show(<ChatMessage direction="incoming" author="서연" timestamp="지금" mediaAlbum={album(<MediaAlbumPageStatus kind="error" label="실패" />)}>{null}</ChatMessage>);
    const frame = () => styles().find(style => style.aspectRatio === 1 && style.overflow === "hidden")!;
    expect(frame()).toMatchObject({ borderWidth: stroke.subtle, borderColor: THEMES.light.border, borderRadius: 14 });
    expect(styles().some(style => style.minHeight === 36 && style.justifyContent === "center" && style.width === undefined)).toBe(true);
    show(<ChatMessage direction="incoming" author="서연" timestamp="지금" mediaAlbum={album(<View />)}>{null}</ChatMessage>);
    expect(frame().borderWidth).toBeUndefined();
  });
});

it("LineChart keeps the ring of an edge point inside the drawing", () => {
  show(<LineChart categories={["1", "2"]} series={[{ id: "a", label: "A", values: [1, 2] }]} defaultFocusIndex={1} accessibilityLabel="기록" formatValue={String} missingLabel="—" />);
  act(() => tree!.root.find(node => node.props.accessibilityRole === "adjustable" && node.props.onLayout).props.onLayout({ nativeEvent: { layout: { width: 320 } } }));
  const ring = tree!.root.findAll(node => node.props.r === chartRecipe.line.focusHaloRadius)[0]!;
  expect(ring.props.cx + ring.props.r).toBeLessThanOrEqual(320);
});

it("PieChart exclusion draws the shared checkbox mark on the legend's edge", () => {
  show(<PieChart data={[{ id: "a", label: "직구", value: 1 }]} accessibilityLabel="구종" formatValue={String} exclusion={{ excludedIds: [], onExcludedIdsChange: () => {}, label: item => item.label }} />);
  const box = tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityRole === "checkbox")!;
  const { minWidth, minHeight, marginHorizontal } = flat(box.props.style);
  expect([minWidth, minHeight, (minWidth - 20) / 2 + marginHorizontal]).toEqual([44, 44, 0]);
  expect(box.findByType(SelectionMark).props).toMatchObject({ checked: true, size: "small" });
});

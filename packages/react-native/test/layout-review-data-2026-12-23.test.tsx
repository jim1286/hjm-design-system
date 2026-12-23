import type { ReactElement } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet, Text as HostText, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { Button } from "../src/actions.js";
import { Calendar } from "../src/calendar.js";
import { CellGrid } from "../src/cell-grid.js";
import { ChartLegend } from "../src/chart.js";
import { CollectionRail } from "../src/collection-rail.js";
import { IconButton } from "../src/actions.js";
import { ChatRoomMembers } from "../src/communication.js";
import { Accordion, Card, DescriptionList, ListRow, StatisticGroup } from "../src/data-display.js";
import { LoadMore } from "../src/navigation.js";
import { Grid, Surface, Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ProfileSummary } from "../src/screen-flows.js";
import { ComparisonTable } from "../src/table-family.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; });

/** The host answers `measure` in the layout effect, as Fabric does; no test here sends `onLayout`. */
function show(ui: ReactElement, frame = { x: 0, y: 0, width: 329, height: 0 }) {
  act(() => { renderer = create(<HjmNativeProvider reducedMotion>{ui}</HjmNativeProvider>, {
    createNodeMock: () => ({ scrollTo: () => {}, measure: (answer: (...frame: number[]) => void) => answer(frame.x, frame.y, frame.width, frame.height) }),
  }); });
}
const styleOf = (node: ReactTestInstance) => StyleSheet.flatten(node.props.style) as Record<string, unknown>;
const hosts = (test: (style: Record<string, unknown>, node: ReactTestInstance) => boolean) =>
  renderer!.root.findAll(node => typeof node.type === "string" && node.props.style != null && test(styleOf(node), node));

it("A-04: a Card reserves its commands before the first paint", () => {
  show(<Card title="아주 긴 여정 이름" headerActions={<Button size="small">편집</Button>} />, { x: 0, y: 0, width: 72, height: 36 });
  expect(hosts(style => typeof style.marginEnd === "number" && style.marginEnd > 72 && style.minHeight === 36)).toHaveLength(1);
});

it("A-05: grid cells are sized from the container before the first paint", () => {
  const widths = () => hosts(style => typeof style.width === "number" && style.width > 100 && style.width < 165).length;
  show(<StatisticGroup label="기록" descriptor={{ columns: 2, items: [{ id: "a", label: "경기", value: "10" }, { id: "b", label: "승", value: "6" }] }} />);
  expect(widths()).toBe(2);
  act(() => renderer!.unmount());
  show(<DescriptionList label="정보" descriptor={{ columns: 2, items: [{ id: "a", label: "장소", value: "공원" }, { id: "b", label: "날짜", value: "토요일" }] }} />, { x: 0, y: 0, width: 340, height: 0 });
  expect(hosts(style => typeof style.width === "number" && style.width >= 160 && style.width <= 170)).toHaveLength(2);
});

it("E-GRID-01: Grid cells take the container's width before the first paint, and only a settled layout is reported", () => {
  const reported: number[] = [];
  const grid = (props: Readonly<{ availableWidth?: number }> = {}) => <Grid testID="grid" columns={{ compact: 1 }} {...props}
    onLayoutResolved={layout => { reported.push(layout.columnWidth); }}><Text>칸</Text></Grid>;
  const root = () => hosts((_, node) => node.props.testID === "grid")[0]!;
  const cell = () => styleOf(root().findAll(node => typeof node.type === "string" && node.props.style != null && typeof styleOf(node).width === "number")[0]!).width;
  const layOut = (width: number) => act(() => root().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 40 } } }));
  show(grid());
  expect(cell()).toBe(329);
  // The pre-paint reading can still change (an unfinished ancestor, a transform), so onLayout confirms it first.
  expect(reported).toEqual([]);
  layOut(329);
  expect(reported).toEqual([329]);
  // A later parent width comes from onLayout too.
  layOut(500);
  expect(cell()).toBe(500);
  expect(reported).toEqual([329, 500]);
  act(() => renderer!.unmount());

  // A hidden parent answers 0: nothing is reported until onLayout brings the real width.
  reported.length = 0;
  show(grid(), { x: 0, y: 0, width: 0, height: 0 });
  expect(reported).toEqual([]);
  layOut(329);
  expect(cell()).toBe(329);
  expect(reported).toEqual([329]);
  act(() => renderer!.unmount());

  // An explicit width wins over the measured one.
  reported.length = 0;
  show(grid({ availableWidth: 200 }));
  expect(cell()).toBe(200);
  expect(reported).toEqual([200]);
  // Removing it needs no new onLayout: the width sent meanwhile was kept.
  layOut(400);
  expect(reported).toEqual([200]);
  act(() => renderer!.update(<HjmNativeProvider reducedMotion>{grid()}</HjmNativeProvider>));
  expect(cell()).toBe(400);
  expect(reported).toEqual([200, 400]);
});

type JsonNode = Readonly<{ props: Record<string, unknown>; children: readonly (JsonNode | string)[] | null }>;

/** Shows `ui` in a 370 container whose hosts answer `measure` with the nearest committed cell width above them. */
function showNested(ui: ReactElement) {
  const widthOf = (id: unknown): number => {
    let found = 370;
    const walk = (node: JsonNode | string | readonly (JsonNode | string)[] | null, room: number): void => {
      if (node === null || typeof node === "string") return;
      if (Array.isArray(node)) { for (const child of node) walk(child, room); return; }
      const { props, children } = node as JsonNode;
      if (id !== undefined && props.testID === id) found = room;
      const own = (StyleSheet.flatten(props.style as never) as { width?: unknown } | undefined)?.width;
      walk(children, typeof own === "number" ? own : room);
    };
    walk(renderer!.toJSON() as never, 370);
    return found;
  };
  // Mounted empty first, so the committed tree can be read while the content's layout effects run.
  act(() => { renderer = create(<HjmNativeProvider reducedMotion>{null}</HjmNativeProvider>, {
    createNodeMock: ({ props }) => ({ measure: (answer: (...frame: number[]) => void) => answer(0, 0, widthOf((props as { testID?: string }).testID), 0) }),
  }); });
  act(() => renderer!.update(<HjmNativeProvider reducedMotion>{ui}</HjmNativeProvider>));
}
const cellWidths = (testID: string) => {
  const root = hosts((_, node) => node.props.testID === testID)[0]!;
  return root.findAll(node => typeof node.type === "string" && node.props.style != null && typeof styleOf(node).width === "number").map(node => styleOf(node).width as number);
};

it("E-GRID-01: a Grid inside Grid cells fits them before the first paint, at any depth", () => {
  const one = { compact: 1 };
  showNested(<Grid testID="outer" columns={one}><Grid testID="middle" columns={one}><Grid testID="inner" columns={one}><Text>칸</Text></Grid></Grid></Grid>);
  expect(cellWidths("outer")).toEqual([370, 370, 370]);
});

it("E-GRID-01: a StatisticGroup inside a Grid cell fits it before the first paint", () => {
  showNested(<Grid testID="outer" columns={{ compact: 1 }}>
    <StatisticGroup testID="stats" label="기록" descriptor={{ columns: 2, items: [{ id: "a", label: "경기", value: "10" }, { id: "b", label: "승", value: "6" }] }} />
  </Grid>);
  const [first, second] = cellWidths("stats");
  expect(first).toBeGreaterThan(170);
  expect(first).toBeLessThan(185);
  expect(second).toBe(first);
});

it("E-CARD-01: Card actions start on the body's line at every padding", () => {
  const insets = (padding: "none" | "sm" | "md" | "lg") => {
    show(<Card padding={padding} title="기록" actions={<Text>행동</Text>} />);
    const { paddingHorizontal, paddingBottom } = styleOf(hosts(style => style.flexWrap === "wrap" && style.paddingBottom !== undefined)[0]!);
    act(() => renderer!.unmount());
    return [paddingHorizontal, paddingBottom];
  };
  expect(insets("sm")).toEqual([12, 12]);
  expect(insets("md")).toEqual([16, 16]);
  expect(insets("lg")).toEqual([20, 20]);
  // A flush body: the buttons still keep off the card edge.
  expect(insets("none")).toEqual([16, 16]);
});

it("A-13: CellGrid draws in the first commit; only a slot with height is bounded by it", () => {
  const cells = Array.from({ length: 9 }, (_, index) => ({ id: `c${index}`, accessibilityLabel: `${index + 1}번 칸`, text: String(index) }));
  const cell = () => styleOf(hosts((_, node) => node.props.accessibilityLabel === "1번 칸")[0]!);
  show(<CellGrid label="판" columns={3} cells={cells} onCellPress={() => {}} />);
  const free = cell().height as number;
  act(() => renderer!.unmount());
  show(<CellGrid label="판" columns={3} cells={cells} onCellPress={() => {}} layoutStyle={{ flex: 1 }} />, { x: 0, y: 0, width: 329, height: 150 });
  expect(free).toBeGreaterThan(90);
  expect(cell().height as number).toBeLessThan(50);
});

it("A-03: profile numbers centre their lines, and a pressable cell has no button padding", () => {
  show(<ProfileSummary name="서연" avatar={null} stats={[{ id: "a", value: "12", label: "팔로워", onPress: () => {} }, { id: "b", value: "3", label: "게시글" }]} />);
  const cell = hosts((_, node) => node.props.accessibilityLabel === "12 팔로워")[0]!;
  expect(styleOf(cell)).toMatchObject({ minHeight: 44, width: "100%" });
  expect(Object.keys(styleOf(cell)).filter(key => key.startsWith("padding"))).toEqual([]);
  for (const copy of ["팔로워", "게시글", "12", "3"]) {
    const text = renderer!.root.findAllByType(HostText).find(node => node.props.children === copy)!;
    expect(styleOf(text).textAlign).toBe("center");
  }
});

it("A-06·A-10·A-12·A-14: heights and insets come from the same recipe on every state", () => {
  show(<LoadMore descriptor={{ state: { status: "loading", requestKey: "2" }, labels: { loadMore: "더 보기", loading: "불러오는 중", retry: "다시", complete: "끝" } }} onLoadMore={async () => undefined} />);
  expect(hosts(style => style.minHeight === 44 && style.flexDirection === "row")).toHaveLength(1);
  act(() => renderer!.unmount());

  show(<Accordion label="안내" items={[{ value: "a", title: "질문", content: <Text>답</Text> }]} defaultExpandedValues={["a"]} />);
  expect(hosts(style => style.paddingHorizontal === 8 && style.paddingBottom === 16)).toHaveLength(1);
  act(() => renderer!.unmount());

  show(<Calendar fold={{ expanded: false, onExpandedChange: () => {}, label: "달력 펼치기" }} composeAccessibleName={({ date }) => date}
    descriptor={{ grid: { cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-09-0${index + 1}` })), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"], todayDate: "2026-09-01" }, monthLabel: "2026년 9월", onSelectionChange: () => {} }} />);
  expect(styleOf(hosts((_, node) => node.props.accessibilityLabel === "달력 펼치기")[0]!)).toMatchObject({ minWidth: 44, minHeight: 44 });
  act(() => renderer!.unmount());

  const items = [{ id: "a", label: "출루율", color: "#123456" }];
  show(<><ChartLegend layout="inline" items={items} onSelect={() => {}} /><ChartLegend layout="inline" items={items} /></>);
  expect(hosts(style => style.minHeight === 44)).toHaveLength(1);
});

it("A-15: long side names share the row instead of overrunning it", () => {
  show(<ComparisonTable accessibilityLabel="비교" sides={[{ name: "아주 긴 첫째 이름", color: "#111111" }, { name: "아주 긴 둘째 이름", color: "#222222" }]} rows={[{ id: "a", label: "타율", values: [1, 2] }]} />);
  const names = renderer!.root.findAllByType(HostText).filter(node => /이름$/.test(String(node.props.children)));
  expect(names).toHaveLength(2);
  for (const name of names) expect(styleOf(name).flexShrink).toBe(1);
});

it("A-17: a member without commands has no trailing slot", () => {
  const members = [{ id: "me", name: "나" }, { id: "b", name: "서연" }];
  show(<ChatRoomMembers members={members} title="참여자" emptyLabel="없음" renderActions={member => member.id === "b" ? <Text>관리</Text> : null} />);
  expect(renderer!.root.findAllByType(ListRow).map(row => "trailingAction" in row.props)).toEqual([false, true]);
});

it("ends a member's menu glyph on the row edge, unless the product's own action follows it", () => {
  const actions = { label: () => "관리 메뉴", dismissLabel: "닫기", items: () => [{ label: "내보내기", title: "내보내기", description: "내보낼까요?", confirmLabel: "내보내기", cancelLabel: "취소", errorLabel: "실패", onConfirm: () => {} }] };
  const edge = () => renderer!.root.findAllByType(IconButton).find(node => node.props.label === "관리 메뉴")!.props.edge;
  show(<ChatRoomMembers members={[{ id: "b", name: "서연" }]} title="참여자" emptyLabel="없음" memberActions={actions} />);
  expect(edge()).toBe("end");
  act(() => renderer!.unmount());
  show(<ChatRoomMembers members={[{ id: "b", name: "서연" }]} title="참여자" emptyLabel="없음" memberActions={actions} renderActions={() => <Text>관리</Text>} />);
  expect(edge()).toBeUndefined();
});

it("E-YJ-01: a Card or Surface grows into the rail item its row stretched; nested ones and other content do not", () => {
  const rail = (content: ReactElement) => <CollectionRail label="기록" items={[{ id: "a", label: "하나" }]} labels={{ previous: "이전", next: "다음", navigation: "이동" }} showNavigation={false} renderItem={() => content} />;
  const grows = (id: string) => styleOf(hosts((_, node) => node.props.testID === id)[0]!).flexGrow;
  show(<>{rail(<Card testID="card" title="기록"><Surface testID="nested" /></Card>)}<Card testID="outside" title="밖" /></>);
  expect([grows("card"), grows("nested"), grows("outside")]).toEqual([1, undefined, undefined]);
  act(() => renderer!.unmount());
  show(rail(<Surface testID="surface" />));
  expect(grows("surface")).toBe(1);
  act(() => renderer!.unmount());
  show(rail(<Card title="열기" accessibilityLabel="기록 열기" onActivate={() => {}} />));
  expect(styleOf(hosts((_, node) => node.props.accessibilityLabel === "기록 열기")[0]!).flexGrow).toBe(1);
  act(() => renderer!.unmount());
  show(rail(<View testID="plain" style={{}} />));
  expect(grows("plain")).toBeUndefined();
});

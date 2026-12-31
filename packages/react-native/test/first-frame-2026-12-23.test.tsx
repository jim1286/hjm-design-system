import type { ReactElement } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet, Text as HostText } from "react-native";
import { afterEach, expect, it } from "vitest";
import { Agreement } from "../src/agreement.js";
import { DataTable } from "../src/data-table.js";
import { ImageChoiceGroup } from "../src/image-choice.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { Masonry } from "../src/masonry.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ComparisonTable } from "../src/table-family.js";
import { VirtualList } from "../src/virtual-list.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; });

type Frame = Readonly<{ width: number; height: number }>;
/** Hosts answer in the layout effect, as Fabric does, and nothing sends `onLayout`: what is drawn is the first frame. */
function show(ui: ReactElement, frameOf: (props: Record<string, unknown>) => Frame = () => ({ width: 329, height: 400 })) {
  act(() => { renderer = create(<HjmNativeProvider reducedMotion>{ui}</HjmNativeProvider>, {
    createNodeMock: ({ props }) => {
      const read = (answer: (...frame: number[]) => void) => { const { width, height } = frameOf(props as Record<string, unknown>); answer(0, 0, width, height); };
      return { scrollTo: () => {}, measure: read, measureLayout: (_relative: unknown, answer: (...frame: number[]) => void) => read(answer) };
    },
  }); });
}
const hidden = () => ({ width: 0, height: 0 });
const styleOf = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;
const hosts = (test: (node: ReactTestInstance) => boolean) => renderer!.root.findAll(node => typeof node.type === "string" && test(node));
const texts = (value: string) => renderer!.root.findAll(node => node.type === Text && node.props.children === value).length;
const layOut = (node: ReactTestInstance, width: number, height = 400) => act(() => node.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }));

it("ImageChoiceGroup draws its tiles on the first frame, and after a hidden start on the first real layout", () => {
  const items = Array.from({ length: 16 }, (_, index) => ({ id: `${index}`, label: `식물 ${index}`, image: <Text>그림</Text> }));
  const group = <ImageChoiceGroup label="식물" selectionMode="single" value="0" onValueChange={() => undefined} items={items} />;
  show(group);
  expect(texts("그림")).toBe(16);
  act(() => renderer!.unmount());
  show(group, hidden);
  expect(texts("그림")).toBe(0);
  const root = () => hosts(node => node.props.accessibilityLabel === "식물" && typeof node.props.onLayout === "function")[0]!;
  layOut(root(), 0);
  expect(texts("그림")).toBe(0);
  layOut(root(), 329);
  expect(texts("그림")).toBe(16);
});

it("Masonry and JourneyProgress are drawn on the first frame", () => {
  show(<Masonry label="카드" items={["a", "b"]} keyExtractor={item => item} renderItem={() => <Text>카드</Text>} getItemHeight={() => 80} />);
  expect(texts("카드")).toBe(2);
  act(() => renderer!.unmount());
  show(<JourneyProgress label="여정" progress={0.5} certainty="confirmed" marker={<Text>비행기</Text>} />);
  expect(texts("비행기")).toBe(1);
});

it("a filling VirtualList draws rows on the first frame, and a hidden slot is not an unbounded one", () => {
  const list = <VirtualList label="목록" items={["a", "b"]} keyExtractor={item => item} rowHeight={48} renderItem={() => <Text>줄</Text>} />;
  show(list);
  expect(hosts(node => node.props.accessibilityLabel === "목록").length).toBeGreaterThan(0);
  act(() => renderer!.unmount());
  show(list, hidden);
  const slot = () => hosts(node => typeof node.props.onLayout === "function")[0]!;
  layOut(slot(), 0, 0);
  expect(hosts(node => node.props.accessibilityLabel === "목록")).toHaveLength(0);
  layOut(slot(), 329, 400);
  expect(hosts(node => node.props.accessibilityLabel === "목록").length).toBeGreaterThan(0);
});

it("ComparisonTable sizes its bars without measuring", () => {
  show(<ComparisonTable accessibilityLabel="비교" sides={[{ name: "가", color: "#111111" }, { name: "나", color: "#222222" }]} rows={[{ id: "a", label: "안타", values: [3, 1] }]} />, hidden);
  expect(hosts(node => styleOf(node).width === "75%")).toHaveLength(1);
  expect(hosts(node => styleOf(node).width === "25%")).toHaveLength(1);
});

it("DataTable sizes a column from its text on the first frame, and reads only texts that changed", () => {
  let reads = 0;
  const table = (value: string) => <HjmNativeProvider reducedMotion><DataTable columns={[{ id: "name", header: "이름", pinned: "start" }, { id: "memo", header: "메모" }]} rows={[{ id: "r" }]}
    labels={{ table: "표", sortColumn: header => `${header} 정렬` }} renderCell={(_, column) => column === "memo" ? value : "가"} /></HjmNativeProvider>;
  show(<HostText>빈 화면</HostText>, props => {
    // Wider than the table, so the column's width is its text's and not a share of the room left.
    if (props.children === "긴 메모" || props.children === "더 긴 메모") { reads += 1; return { width: 400, height: 16 }; }
    return props.accessibilityLabel === "표" ? { width: 329, height: 400 } : { width: 20, height: 16 };
  });
  act(() => renderer!.update(table("긴 메모")));
  expect(hosts(node => typeof styleOf(node).width === "number" && (styleOf(node).width as number) >= 400).length).toBeGreaterThan(0);
  const settled = reads;
  act(() => renderer!.update(table("긴 메모")));
  expect(reads).toBe(settled);
  act(() => renderer!.update(table("더 긴 메모")));
  expect(reads).toBeGreaterThan(settled);
});

it("Agreement stands a link that does not fit under its label on the first frame", () => {
  const descriptor = { accessibilityLabel: "약관 동의", allLabel: "전체 동의", items: [{ id: "terms", label: "서비스 이용약관", required: true, detail: { label: "자세히 보기" } }] } as const;
  const stacked = () => hosts(node => styleOf(node).flexDirection === "column" && typeof node.props.onLayout === "function").length;
  const widths = (label: number) => (props: Record<string, unknown>) => props.onTextLayout ? { width: label, height: 20 } : props.accessibilityRole === "button" ? { width: 90, height: 44 } : { width: 329, height: 44 };
  show(<Agreement descriptor={descriptor} requiredLabel="(필수)" optionalLabel="(선택)" onDetail={() => undefined} />, widths(280));
  expect(stacked()).toBe(1);
  act(() => renderer!.unmount());
  show(<Agreement descriptor={descriptor} requiredLabel="(필수)" optionalLabel="(선택)" onDetail={() => undefined} />, widths(80));
  expect(stacked()).toBe(0);
});

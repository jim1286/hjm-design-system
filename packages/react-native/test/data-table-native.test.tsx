import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { expect, it } from "vitest";
import { sortDataTableRows, toDataTableSortValue, type DataTableSortState } from "@hjmds/design-contracts/components/data-table";
import { DataTable } from "../src/data-table.js";
import { Text } from "../src/primitives.js";
import { LucideGlyph } from "../src/internal/lucide-glyph.js";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import { HjmNativeProvider } from "../src/provider.js";
import { THEMES } from "@hjmds/design-contracts/colors";
import { Pressable, View } from "react-native";
import { useState } from "react";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export const dataTableNativeActionCases = [{ componentId: "data-table" }] as const;

const data: Record<string, Record<string, string>> = { a: { name: "구자욱", avg: ".361" }, b: { name: "레이예스", avg: ".351" }, c: { name: "신인", avg: "—" } };
const columns = [{ id: "name", header: "선수", pinned: "start" as const }, { id: "avg", header: "타율", align: "end" as const, sortable: true, sortDescFirst: true }];

it("starts descending for sortDescFirst, pins the name column and pages rows by product order", () => {
  const sorts: DataTableSortState<string>[] = [], pressed: string[] = [];
  let tree!: ReactTestRenderer;
  const rows = sortDataTableRows(["c", "b", "a"].map(id => ({ id })), { columnId: "avg", direction: "descending" }, (row, column) => toDataTableSortValue(data[row.id]![column]));
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={columns} rows={rows} labels={{ table: "타율 순위", sortColumn: (header, s) => `${header} ${s?.direction ?? "정렬 안 됨"}` }}
    renderCell={(row, column) => data[row]![column]!} onSortChange={s => sorts.push(s)} onRowPress={id => pressed.push(id)} summaryRow={column => column === "name" ? "평균" : ".356"} /></HjmNativeProvider>); });
  try {
    act(() => tree.root.find(n => n.props.accessibilityLabel === "타율 정렬 안 됨").props.onPress());
    expect(sorts).toEqual([{ columnId: "avg", direction: "descending" }]);
    const rowButtons = tree.root.findAll(n => typeof n.type === "string" && n.props.accessibilityRole === "button" && n.props.accessible === true && typeof n.props.accessibilityLabel === "string" && n.props.accessibilityLabel.startsWith("선수"));
    expect(rowButtons.map(n => n.props.accessibilityLabel)).toEqual(["선수 구자욱, 타율 .361", "선수 레이예스, 타율 .351", "선수 신인, 타율 —"]);
    act(() => rowButtons[1]!.props.onPress());
    expect(pressed).toEqual(["b"]);
    expect(tree.root.findAll(n => n.props.children === "평균").length).toBeGreaterThan(0);
  } finally { act(() => tree.unmount()); }
});

it("fits full sortable headers and innings values in both header and body columns", () => {
  let tree!: ReactTestRenderer;
  function Table() {
    const [sort, setSort] = useState<DataTableSortState<string>>(null);
    return <DataTable
    columns={[{ id: "season", header: "시즌", width: 80, pinned: "start" }, { id: "ip", header: "이닝", width: 54 }, { id: "era", header: "평균자책점", width: 54, sortable: true }]}
    rows={[{ id: "total" }]} labels={{ table: "투수 통산", sortColumn: header => `${header} 정렬` }}
    renderCell={(_, column) => ({ season: "통산", ip: "150 ⅓", era: "4.54" })[column]}
    sortState={sort} onSortChange={setSort} />;
  }
  act(() => { tree = create(<HjmNativeProvider><Table /></HjmNativeProvider>); });
  try {
    const measurement = (text: string, width: number) => act(() => tree.root.findAll(n => typeof n.props.onLayout === "function" && n.props.children === text)[0]!.props.onLayout({ nativeEvent: { layout: { width } } }));
    act(() => tree.root.findAllByType(View).find(n => n.props.accessibilityLabel === "투수 통산")!.props.onLayout({ nativeEvent: { layout: { width: 240 } } }));
    // The header text alone; a sortable header adds the Lucide sort arrow and its gap (4 + 14).
    measurement("평균자책점", 78);
    measurement("150 ⅓", 64);
    const header = tree.root.find(n => typeof n.type === "string" && n.props.accessibilityLabel === "평균자책점 정렬");
    expect(header.props.style.width).toBe(112);
    const cell = tree.root.findAll(n => typeof n.type === "string" && n.props.children === "150 ⅓" && n.props.onLayout === undefined)[0]!;
    let cellBox = cell.parent;
    while (cellBox && typeof cellBox.props.style?.width !== "number") cellBox = cellBox.parent;
    expect(cellBox!.props.style.width).toBe(80);
    expect(cellBox!.props.style.flexShrink).toBe(0);
    // Sorting can add an arrow without changing the space reserved for the header.
    act(() => header.props.onPress());
    expect(header.props.style.width).toBe(112);
    expect(header.findAllByType(LucideGlyph).map(n => n.props.icon)).toEqual([ArrowUp]);
  } finally { act(() => tree.unmount()); }
});


it.each([true, false])("names rich-cell rows once and preserves activation, pinned=%s", pinned => {
  let tree!: ReactTestRenderer;
  const pressed: string[] = [];
  const richColumns = columns.map(column => { const { pinned: _pinned, ...unpinned } = column; return pinned ? column : unpinned; });
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={richColumns} rows={[{ id: "a" }]}
    labels={{ table: "선수 기록", sortColumn: header => header }}
    renderCell={(row, column) => column === "name" ? <View accessibilityLabel={data[row]!.name} /> : data[row]![column]!}
    getCellText={(row, column) => column === "name" ? data[row]!.name : undefined}
    onRowPress={id => pressed.push(id)} /></HjmNativeProvider>); });
  try {
    const named = tree.root.findAll(node => typeof node.type === "string" && node.props.accessible === true
      && node.props.accessibilityLabel === "선수 구자욱, 타율 .361");
    expect(named).toHaveLength(1);
    act(() => named[0]!.props.onPress());
    expect(pressed).toEqual(["a"]);
    const scrollingTargets = tree.root.findAll(node => typeof node.type === "string" && node.props.accessible === false && typeof node.props.onPress === "function");
    expect(scrollingTargets).toHaveLength(pinned ? 1 : 0);
    if (pinned) {
      const scrolling = scrollingTargets[0]!;
      expect(scrolling.props.accessibilityRole).toBeUndefined();
      expect(scrolling.props["aria-hidden"]).toBe(true);
      expect(scrolling.props.accessibilityElementsHidden).toBe(true);
      expect(scrolling.props.importantForAccessibility).toBe("no-hide-descendants");
      expect(scrolling.props.tabIndex).toBe(-1);
      expect(named[0]!.props.tabIndex).toBe(0);
      // Pointer activation on the visible stats still opens the same row.
      act(() => scrolling.props.onPress());
      expect(pressed).toEqual(["a", "a"]);
    }
  } finally { act(() => tree.unmount()); }
});

// 2026-12-24: with the header in the body's own scroll, every row button came before the sort buttons.
it.each([undefined, 200])("reads every header before the first row and each row and the summary once (maxBodyHeight=%s)", maxBodyHeight => {
  const rowNames = ["선수 구자욱, 타율 .361", "선수 레이예스, 타율 .351"], table = (press: boolean) => <HjmNativeProvider><DataTable columns={columns} rows={["a", "b"].map(id => ({ id }))}
    labels={{ table: "타율", sortColumn: header => `${header} 정렬` }} onSortChange={() => {}} {...(press ? { onRowPress: () => {} } : {})} {...(maxBodyHeight ? { maxBodyHeight } : {})}
    renderCell={(row, column) => column === "avg" && row === "b" ? <Text tone="brand">{data[row]![column]}</Text> : data[row]![column]!} summaryRow={column => column === "name" ? "평균" : ".356"} /></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  act(() => { tree = create(table(true)); });
  try {
    for (const press of [true, false]) {
      act(() => tree.update(table(press)));
      const names = ["선수", "타율 정렬", ...rowNames, "선수 평균, 타율 .356"];
      expect(tree.root.findAll(n => typeof n.type === "string" && names.includes(n.props.accessibilityLabel)).map(n => n.props.accessibilityLabel)).toEqual(names);
      // The scrolling halves of two rows and the summary say nothing of their own.
      const hidden = tree.root.findAll(n => typeof n.type === "string" && n.props["aria-hidden"] === true && n.props.style?.borderTopWidth === 1);
      expect(hidden).toHaveLength(3);
    }
  } finally { act(() => tree.unmount()); }
});

// 2026-12-24: a group name longer than the pinned columns widened the absolute pinned rows over the first scrolling column.
it.each([undefined, 200])("keeps the pinned rows as wide as the pinned header under a long group name (maxBodyHeight=%s)", maxBodyHeight => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={[{ ...columns[0]!, width: 40 }, { id: "avg", header: "타율", width: 400 }]} rows={[{ id: "a" }]} rowGroups={[{ id: "bench", label: "교체 선수 명단", rows: ["a"] }]}
    labels={{ table: "타율", sortColumn: header => header }} renderCell={(row, column) => data[row]![column]!} {...(maxBodyHeight ? { maxBodyHeight } : {})} /></HjmNativeProvider>); });
  try {
    act(() => tree.root.findAllByType(View).find(n => n.props.accessibilityLabel === "타율")!.props.onLayout({ nativeEvent: { layout: { width: 320 } } }));
    const flat = (node: { props: Record<string, any> }) => Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean)) as Record<string, any>;
    const above = (node: ReactTestRenderer["root"]) => { const styles: Record<string, any>[] = []; for (let at = node.parent; at; at = at.parent) if (typeof at.type === "string") styles.push(flat(at)); return styles; };
    const header = tree.root.find(n => typeof n.type === "string" && n.props.accessibilityLabel === "선수" && n.props.accessibilityRole === "header");
    const label = tree.root.find(n => typeof n.type === "string" && n.props.children === "교체 선수 명단");
    // 40 of column and 1 of edge; the name has the table's width, out of the flow and out of the way of touches.
    expect(above(header).find(style => style.borderEndWidth === 1)!.width).toBe(41);
    expect(above(label).filter(style => style.position === "absolute").map(style => style.width)).toEqual([320, 41]);
    expect(tree.root.findAll(n => typeof n.type === "string" && n.props.pointerEvents === "none" && flat(n).width === 320)).toHaveLength(1);
  } finally { act(() => tree.unmount()); }
});

// 2026-12-24: `getCellText` for a button cell hid the whole scrolling half, button included.
it.each([["static", true], ["static", false], ["disabled", true]] as const)("keeps a button cell reachable beside silenced words (%s row, pinned=%s)", (kind, pinned) => {
  let tree!: ReactTestRenderer;
  const three = [{ id: "name", header: "선수", ...(pinned ? { pinned: "start" as const } : {}) }, { id: "avg", header: "타율" }, { id: "more", header: "관리" }];
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={three} rows={[{ id: "a", disabled: kind === "disabled" }]} labels={{ table: "타율", sortColumn: header => header }}
    {...(kind === "disabled" ? { onRowPress: () => {} } : {})} getCellText={(row, column) => column === "more" ? "상세" : data[row]![column]}
    renderCell={(row, column) => column === "more" ? <Pressable accessibilityRole="button" accessibilityLabel="상세 보기" /> : data[row]![column]!} /></HjmNativeProvider>); });
  try {
    // Host views alone: the component around a host has the same props and would count it as inside itself.
    const blocked = (node: ReactTestRenderer["root"]) => { for (let at = node.parent; at; at = at.parent) if (typeof at.type === "string" && (at.props["aria-hidden"] === true || at.props.accessible === true)) return true; return false; };
    expect(tree.root.findAllByType(Pressable).filter(n => n.props.accessibilityLabel === "상세 보기").map(blocked)).toEqual([false]);
    // The words are said once, by the row's name.
    expect(tree.root.findAll(n => typeof n.type === "string" && n.props.accessible === true && n.props.accessibilityLabel === "선수 구자욱, 타율 .361, 관리 상세")).toHaveLength(1);
    const words = tree.root.findAll(n => typeof n.type === "string" && n.props.children === ".361" && n.props.onLayout === undefined);
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) expect(blocked(word)).toBe(true);
  } finally { act(() => tree.unmount()); }
});

// 2026-12-24: 오늘야구 change and team cells were read again after, or before, the row's name that already said them.
it.each([[true, "좋아짐 .012", 0], [undefined, "좋아짐 .012", 1], [true, undefined, 1], [true, "", 1]] as const)("reads a drawn cell only in the row's name when its column says so (readAsText=%s, text=%s)", (readAsText, text, reachable) => {
  let tree!: ReactTestRenderer;
  const draw = (withButton: boolean) => <HjmNativeProvider><DataTable rows={[{ id: "a" }]} labels={{ table: "타율", sortColumn: header => header }}
    columns={[columns[0]!, { id: "change", header: "증감", ...(readAsText ? { readAsText } : {}) }, ...(withButton ? [{ id: "more", header: "관리" }] : [])]}
    getCellText={(row, column) => column === "change" ? text : column === "more" ? "상세" : data[row]![column]}
    renderCell={(row, column) => column === "change" ? <View accessible accessibilityLabel="증감 그림" /> : column === "more" ? <Pressable accessibilityRole="button" accessibilityLabel="구자욱 상세" /> : data[row]![column]!} /></HjmNativeProvider>;
  act(() => { tree = create(draw(false)); });
  try {
    const blocked = (node: ReactTestRenderer["root"]) => { for (let at = node.parent; at; at = at.parent) if (typeof at.type === "string" && (at.props["aria-hidden"] === true || at.props.accessible === true)) return true; return false; };
    const open = (label: string) => tree.root.findAll(n => typeof n.type === "string" && n.props.accessibilityLabel === label && !blocked(n)).length;
    expect(open("증감 그림")).toBe(reachable);
    if (text) expect(open(`선수 구자욱, 증감 ${text}`)).toBe(1);
    // A button beside it stays reachable, and the marked cell stays silent.
    act(() => tree.update(draw(true)));
    expect(open("증감 그림")).toBe(reachable);
    expect(open("구자욱 상세")).toBe(1);
  } finally { act(() => tree.unmount()); }
});

it("leaves a scrolling cell reachable when the row's name cannot say it", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={columns} rows={[{ id: "a" }]} labels={{ table: "타율", sortColumn: header => header }}
    renderCell={(row, column) => column === "avg" ? <View accessibilityLabel="타율 그림" /> : data[row]![column]!} /></HjmNativeProvider>); });
  try {
    const hidden = tree.root.findAll(n => typeof n.type === "string" && n.props["aria-hidden"] === true && n.props.style?.borderTopWidth === 1);
    expect(hidden).toHaveLength(0);
  } finally { act(() => tree.unmount()); }
});

it("hides a header visually but keeps it as the column's accessible name", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={[{ id: "name", header: "선수", headerVisibility: "hidden", pinned: "start" as const }, { id: "avg", header: "타율" }]} rows={[{ id: "a" }]}
    labels={{ table: "타율", sortColumn: header => header }} renderCell={(row, column) => data[row]![column]!} /></HjmNativeProvider>); });
  try {
    const header = tree.root.find(n => typeof n.type === "string" && n.props.accessibilityRole === "header" && n.props.accessibilityLabel === "선수");
    expect(header.findAll(n => n.props.children === "선수")).toHaveLength(0);
    expect(tree.root.findAll(n => typeof n.type === "string" && n.props.accessibilityRole === "header" && n.props.accessibilityLabel === "타율")).toHaveLength(1);
  } finally { act(() => tree.unmount()); }
});

it.each([[true, 160], [false, 54]])("stretches short tables only when fill is on (fill=%s)", (fill, expected) => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DataTable fill={fill}
    columns={[{ id: "g", header: "경기", width: 48, pinned: "start" }, { id: "sba", header: "도루 시도", width: 54 }, { id: "cs", header: "도루 실패", width: 54 }]}
    rows={[{ id: "r" }]} labels={{ table: "주루", sortColumn: header => header }} renderCell={(_, column) => ({ g: "127", sba: "7", cs: "4" })[column]} /></HjmNativeProvider>); });
  try {
    act(() => tree.root.findAllByType(View).find(n => n.props.accessibilityLabel === "주루")!.props.onLayout({ nativeEvent: { layout: { width: 368 } } }));
    const cell = tree.root.findAll(n => typeof n.type === "string" && n.props.children === "7" && n.props.onLayout === undefined)[0]!;
    let box = cell.parent;
    while (box && typeof box.props.style?.width !== "number") box = box.parent;
    // 368 − 48 pinned = 320 shared by two 54pt columns → 160 each when filling.
    expect(box!.props.style.width).toBe(expected);
  } finally { act(() => tree.unmount()); }
});

it("paints the selected row with the shared current fill and steps only its name cell to 600 (2026-12-08)", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DataTable columns={columns} rows={["a", "b"].map(id => ({ id }))} labels={{ table: "타율", sortColumn: header => header }}
    renderCell={(row, column) => data[row]![column]!} onRowPress={() => {}} selectedRowId="b" /></HjmNativeProvider>); });
  try {
    const text = (value: string) => tree.root.findAll(n => typeof n.type === "string" && n.props.children === value && n.props.style?.fontSize === 14)[0]!.props.style;
    // Name cell of the selected row: one weight step up in the selection ink; its other cells and other rows keep theirs.
    expect(text("레이예스")).toMatchObject({ fontWeight: "600", color: THEMES.light.text });
    expect(text("구자욱").fontWeight).not.toBe("600");
    expect(text(".351").fontWeight).not.toBe("600");
    const rowFill = (name: string) => tree.root.findAll(n => typeof n.type === "string" && n.props.accessibilityRole === "button" && typeof n.props.accessibilityLabel === "string" && n.props.accessibilityLabel.includes(name))[0]!.props.style.backgroundColor;
    expect(rowFill("레이예스")).toBe("#f0f1f3");
    expect(rowFill("구자욱")).toBe("transparent");
  } finally { act(() => tree.unmount()); }
});

it.each([
  ["gives back the default room so the last column fits", undefined, 24, 370],
  ["keeps the room and scrolls when the text itself does not fit", undefined, 90, 96 + 4 * (90 + 16)],
  ["leaves declared widths alone", 72, 24, 384],
])("a five-column table on a 370 card %s", (_name, declared, textWidth, expected) => {
  let tree!: ReactTestRenderer;
  const names = ["이름", "국어", "영어", "수학", "총점"];
  act(() => { tree = create(<HjmNativeProvider><DataTable labels={{ table: "성적표", sortColumn: header => header }} rows={[{ id: "a" }]} renderCell={(_row, column) => `${column}값`}
    columns={names.map((header, index) => ({ id: header, header, ...(index === 0 ? { pinned: "start" as const, ...(declared ? { width: 96 } : {}) } : declared ? { width: declared } : {}) }))} /></HjmNativeProvider>); });
  try {
    act(() => tree.root.findAllByType(View).find(n => n.props.accessibilityLabel === "성적표")!.props.onLayout({ nativeEvent: { layout: { width: 370 } } }));
    const measured = (text: string) => tree.root.findAll(n => typeof n.props.onLayout === "function" && n.props.children === text)[0]!;
    act(() => { for (const name of names) for (const text of [name, `${name}값`]) measured(text).props.onLayout({ nativeEvent: { layout: { width: name === "이름" ? 24 : textWidth } } }); });
    const widths = names.map(name => {
      let box = tree.root.findAll(n => typeof n.type === "string" && n.props.children === `${name}값` && n.props.onLayout === undefined)[0]!;
      while (typeof box.props.style?.width !== "number") box = box.parent!;
      return box.props.style.width as number;
    });
    expect(widths.reduce((sum, one) => sum + one, 0)).toBeCloseTo(expected, 3);
  } finally { act(() => tree.unmount()); }
});

it("measures a toned Text cell like the plain one, so a coloured number keeps the last column on the card", () => {
  let tree!: ReactTestRenderer;
  const names = ["이름", "1게임", "2게임", "3게임", "합계", "평균"];
  act(() => { tree = create(<HjmNativeProvider><DataTable labels={{ table: "점수표", sortColumn: header => header }} rows={[{ id: "a" }]}
    renderCell={(_row, column) => column === "1게임" ? <Text tone="brand">1게임값</Text> : `${column}값`}
    columns={names.map((header, index) => ({ id: header, header, ...(index === 0 ? { pinned: "start" as const } : {}) }))} /></HjmNativeProvider>); });
  try {
    act(() => tree.root.findAllByType(View).find(n => n.props.accessibilityLabel === "점수표")!.props.onLayout({ nativeEvent: { layout: { width: 370 } } }));
    const measured = (text: string) => tree.root.findAll(n => typeof n.props.onLayout === "function" && n.props.children === text)[0]!;
    const toned = tree.root.findAll(n => typeof n.props.onLayout === "function" && n.props.style?.flexShrink === 0 && n.findAllByType(Text).some(one => one.props.children === "1게임값"))[0]!;
    const report = (node: { props: Record<string, any> }) => node.props.onLayout({ nativeEvent: { layout: { width: 30 } } });
    act(() => { for (const name of names) for (const text of [name, name === "1게임" ? "" : `${name}값`]) report(measured(text)); report(toned); });
    const widths = names.map(name => {
      let box = tree.root.findAll(n => typeof n.type === "string" && n.props.children === name && n.props.onLayout === undefined)[0]!;
      while (typeof box.props.style?.width !== "number") box = box.parent!;
      return box.props.style.width as number;
    });
    expect(widths.reduce((sum, one) => sum + one, 0)).toBeCloseTo(370, 3);
  } finally { act(() => tree.unmount()); }
});

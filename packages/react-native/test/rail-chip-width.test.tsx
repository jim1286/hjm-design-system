import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { CheckboxGroup, Chip, RadioGroup, SegmentedControl } from "../src/inputs.js";
import { Sheet } from "../src/overlays.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
import { SearchScreen } from "../src/screen-flows.js";
import { ShortcutRail } from "../src/shortcut-rail.js";
import { createHostNodeMock } from "./host-node-mock.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const name = "아주 긴 별명".repeat(12);
const cap = chipRecipe.railMaxWidth;
const render = (ui: React.ReactNode) => act(() => { tree = create(<HjmNativeProvider>{ui}</HjmNativeProvider>, { createNodeMock: createHostNodeMock }); });
const styleOf = (node: { props: Record<string, any> }) => StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) as Record<string, unknown>;
const chip = () => tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === name)!;
const label = () => tree!.root.findAllByType(Text).find(node => node.props.children === name)!;
const search = (filters: React.ReactNode) => <SearchScreen title="검색" queryLabel="검색어" queryClearLabel="지우기" query="" onQueryChange={() => {}} onSearch={() => {}} filtersOverflow="scroll" filters={filters}>{null}</SearchScreen>;
const items = [{ id: "a", label: name }, { id: "b", label: "짧은 이름" }], options = items.map(item => ({ value: item.id, label: item.label }));

it.each([
  ["CheckboxGroup", <CheckboxGroup label="팀" presentation="chips" overflow="scroll" items={items} />],
  ["RadioGroup", <RadioGroup label="팀" presentation="chips" overflow="scroll" items={options} />],
  ["SegmentedControl", <SegmentedControl label="팀" presentation="pills" overflow="scroll" items={options} />],
  ["a filter Chip", search(<Chip label={name} onPress={() => {}} />)],
  ["filter pills", search(<SegmentedControl label="팀" presentation="pills" items={options} />)],
] as const)("ends a long name inside one chip on a sideways row: %s", (_, ui) => {
  render(ui);
  expect(styleOf(chip()).maxWidth).toBe(cap);
  expect(label().props.numberOfLines).toBe(1);
});

it.each([
  ["CheckboxGroup", <CheckboxGroup label="팀" presentation="chips" items={items} />],
  ["SegmentedControl", <SegmentedControl label="팀" presentation="pills" items={options} />],
  ["Chip", <Chip label={name} onPress={() => {}} />],
  ["a Chip in a sheet opened from the filter row", search(<Sheet closeLabel="닫기" open onOpenChange={() => {}} title="필터"><Chip label={name} onPress={() => {}} /></Sheet>)],
] as const)("keeps wrapping a long name where the row does not scroll: %s", (_, ui) => {
  render(ui);
  expect(styleOf(chip()).maxWidth).not.toBe(cap);
  expect(label().props.numberOfLines).toBeUndefined();
});

it("stops a shortcut at the cap or a narrower rail, and keeps its icon, its × and its whole name", () => {
  render(<ShortcutRail label="저장한 장소" items={items} onAction={() => {}} onRemove={() => {}} removeLabel={item => `${item.label} 지우기`} renderLeading={() => <View testID="glyph" />} />);
  const rail = tree!.root.findByType(ScrollView);
  const row = () => styleOf(tree!.root.findAllByType(View).find(node => node.props.onLayout && node.props.onFocus)!);
  const viewport = (width: number) => act(() => rail.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 44 } } }));
  const content = (width: number) => act(() => rail.props.onContentSizeChange(width, 44));
  expect(row().maxWidth).toBe(cap);
  expect(chip().props.accessibilityLabel).toBe(name);
  expect(styleOf(chip())).toMatchObject({ flexShrink: 1 });
  expect(label().props.numberOfLines).toBe(1);
  expect(styleOf(tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === `${name} 지우기`)!).flexShrink).toBeUndefined();
  viewport(343); content(900);
  expect(row().maxWidth).toBe(cap);
  viewport(180);
  expect(row().maxWidth).toBe(180);
  // A rail as wide as its own items says nothing about the room there is.
  viewport(60); content(60); viewport(61);
  expect(row().maxWidth).toBe(cap);
});

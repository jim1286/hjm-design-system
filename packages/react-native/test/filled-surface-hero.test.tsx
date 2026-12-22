// Surface tone "filled", List appearance "filled" and Statistic density "hero" (2026-12-07 user approval, Utilverse
// mini-app UI: white cards on a grey canvas and one large result number).
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Text, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { heroNumeric, radius, spacing, typography } from "@hjmds/design-contracts/foundations";
import { Card, List, ListRow, Statistic, StatisticGroup } from "../src/data-display.js";
import { Surface } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const flat = (value: unknown): Record<string, unknown> =>
  Array.isArray(value) ? Object.assign({}, ...value.map(flat)) : value && typeof value === "object" ? value as Record<string, unknown> : {};
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });

it("paints a filled Surface with the surface role, the card radius and no border on a darker canvas", () => {
  act(() => { tree = create(<HjmNativeProvider theme="dark"><Surface tone="filled" testID="card"><Text>본문</Text></Surface><Surface testID="plain" /></HjmNativeProvider>); });
  const card = flat(tree!.root.findByProps({ testID: "card" }).findByType(View).props.style);
  expect(card).toMatchObject({ backgroundColor: THEMES.dark.surface, borderColor: "transparent", borderRadius: radius.lg, overflow: "hidden" });
  // The other tones keep their canvas fill and lg corner.
  const plain = flat(tree!.root.findByProps({ testID: "plain" }).findByType(View).props.style);
  expect(plain).toMatchObject({ backgroundColor: THEMES.dark.bg, borderRadius: radius.lg });
});

// 2026-12-09 (Utilverse white canvas): where the canvas is the card's own colour (the default light theme, bg and surface
// both white) the filled card draws its border hairline, so it never vanishes; a filled Card follows the same Surface rule.
it("draws the filled Surface and Card border only on a canvas of their own colour", () => {
  expect(THEMES.light.bg).toBe(THEMES.light.surface);
  act(() => { tree = create(<HjmNativeProvider theme="light"><Surface tone="filled" testID="card" /><Card tone="filled" title="묶음" testID="filledCard" /></HjmNativeProvider>); });
  expect(flat(tree!.root.findByProps({ testID: "card" }).findByType(View).props.style)).toMatchObject({ backgroundColor: THEMES.light.surface, borderColor: THEMES.light.border });
  expect(flat(tree!.root.findByProps({ testID: "filledCard" }).findByType(View).props.style)).toMatchObject({ borderColor: THEMES.light.border });
  act(() => tree?.unmount());
  act(() => { tree = create(<HjmNativeProvider theme="light"><Surface tone="filled" bordered={false} testID="optOut" /></HjmNativeProvider>); });
  expect(flat(tree!.root.findByProps({ testID: "optOut" }).findByType(View).props.style)).toMatchObject({ borderColor: "transparent" });
});

it("lets an explicit radius and bordered override the filled tone", () => {
  act(() => { tree = create(<HjmNativeProvider theme="dark"><Surface tone="filled" radius="md" bordered testID="card" /></HjmNativeProvider>); });
  const card = flat(tree!.root.findByProps({ testID: "card" }).findByType(View).props.style);
  expect(card).toMatchObject({ borderRadius: radius.md, borderColor: THEMES.dark.border });
});

it("keeps a filled Card borderless at the card corner while other Card tones keep their border", () => {
  act(() => { tree = create(<HjmNativeProvider theme="dark"><Card tone="filled" title="묶음" testID="filled" /><Card title="기본" testID="raised" /></HjmNativeProvider>); });
  const style = (id: string) => flat(tree!.root.findByProps({ testID: id }).findByType(View).props.style);
  expect(style("filled")).toMatchObject({ backgroundColor: THEMES.dark.surface, borderColor: "transparent", borderRadius: radius.lg });
  expect(style("raised")).toMatchObject({ borderColor: THEMES.dark.border, borderRadius: radius.lg });
});

it("paints a filled List on the surface card", () => {
  act(() => { tree = create(<HjmNativeProvider theme="dark"><List label="목록" appearance="filled"><ListRow title="하나" /></List></HjmNativeProvider>); });
  const list = tree!.root.find(node => node.type === View && node.props.accessibilityRole === "list");
  // Row text sits md 16 inside the card, as a filled Surface's padding="md" content does.
  expect(flat(list.props.style)).toMatchObject({ backgroundColor: THEMES.dark.surface, borderRadius: radius.lg, overflow: "hidden", paddingHorizontal: spacing.md, paddingVertical: spacing.xs });
});

it("draws one hero result number at heroNumeric with tabular figures and a heading unit", () => {
  act(() => { tree = create(<HjmNativeProvider><Statistic density="hero" descriptor={{ id: "share", label: "한 사람당", value: "12,500", suffix: "원" }} /></HjmNativeProvider>); });
  const value = tree!.root.findAllByType(Text).find(node => node.props.children === "12,500")!;
  expect(flat(value.props.style)).toMatchObject({ fontSize: heroNumeric.fontSize, lineHeight: heroNumeric.lineHeight });
  expect(flat(value.props.style).fontVariant).toEqual(["tabular-nums"]);
  const unit = tree!.root.findAllByType(Text).find(node => node.props.children === "원")!;
  expect(flat(unit.props.style)).toMatchObject({ fontSize: typography.heading.fontSize });
  expect(tree!.root.find(node => node.props.accessible === true).props.accessibilityLabel).toBe("한 사람당, 12,500원");
});

it("rejects the hero density in a StatisticGroup", () => {
  expect(() => act(() => { tree = create(<HjmNativeProvider><StatisticGroup label="합계" availableWidth={300}
    // @ts-expect-error a group of values cannot use the single-result hero density
    density="hero" descriptor={{ items: [{ id: "a", label: "A", value: "1" }] }} /></HjmNativeProvider>); })).toThrow(/hero density/);
});

import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { toggleGroupRecipe } from "@hjmds/design-contracts/components/toggle-group";
import { control, glyph } from "@hjmds/design-contracts/foundations";
import { ChoiceRow } from "../src/choice-row.js";
import { ListRow } from "../src/data-display.js";
import { ChevronGlyph } from "../src/internal/lucide-glyph.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { Rating } from "../src/rating.js";
import { ToggleGroup } from "../src/toggle-group.js";
import { pressableStyle } from "./pressable-surface.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const render = (child: React.ReactNode) => { act(() => { tree = create(<HjmNativeProvider theme="light"><Palette />{child}</HjmNativeProvider>); }); return tree!.root; };
/** The palette the provider resolves references with. */
let palette!: ReturnType<typeof useHjmNativeTheme>["palette"];
const Palette = () => { palette = useHjmNativeTheme().palette; return null; };
const score = (value: number | null) => `${value ?? 0}`;

it("draws input stars bare, on 44 radio targets that start under the label", () => {
  const root = render(<Rating label="Score" value={3} getValueLabel={score} onValueChange={() => undefined} />);
  const stars = root.findAllByType(Pressable);
  expect(stars).toHaveLength(5);
  for (const star of stars) {
    const style = pressableStyle(star);
    expect(style.borderWidth).toBeUndefined();
    expect(style).toMatchObject({ minWidth: control.minTouchTarget, minHeight: control.minTouchTarget });
  }
  expect(stars.map((star) => star.props.accessibilityState.checked)).toEqual([false, false, true, false, false]);
  const group = root.find((node) => node.type === View && node.props.accessibilityRole === "radiogroup");
  expect(group.props.style).toMatchObject({ gap: 0, marginStart: -(control.minTouchTarget - glyph.lg) / 2 });
});

it.each(["small", "medium"] as const)("centres the read-only %s score on its stars", (size) => {
  const root = render(<Rating label="Average" value={3.5} getValueLabel={score} readOnly size={size} />);
  expect(StyleSheet.flatten(root.find((node) => node.type === View && node.props.accessibilityRole === "image").props.style).alignItems).toBe("center");
});

it("marks a ChoiceRow as opening choices with Select's down arrow, unless the product fills the end", () => {
  const row = (props: object) => <ChoiceRow title="Theme" items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} value="a" onValueChange={() => undefined} closeLabel="Close" {...props} />;
  const arrows = (root: ReturnType<typeof render>) => root.findAllByType(ListRow)[0]!.findAllByType(ChevronGlyph).map((node) => [node.props.direction, node.props.size]);
  expect(arrows(render(row({})))).toEqual([["down", glyph.sm]]);
  expect(arrows(render(row({ trailing: <View /> })))).toEqual([]);
  expect(arrows(render(row({ trailing: null })))).toEqual([]);
});

it("tells pressed toggles from idle ones as Chip does", () => {
  const root = render(<ToggleGroup descriptor={{ accessibilityLabel: "Format", items: [{ id: "b", label: "Bold" }, { id: "i", label: "Italic" }] }} defaultPressedIds={new Set(["b"])} />);
  const [on, off] = root.findAllByType(Pressable);
  const ink = (reference: Parameters<typeof resolveColorReference>[0]) => resolveColorReference(reference, palette);
  expect(pressableStyle(on!).borderColor).toBe(ink(chipRecipe.states.selected.border));
  expect(pressableStyle(off!).borderColor).toBe(ink(chipRecipe.states.idle.border));
  expect(pressableStyle(on!).borderColor).not.toBe(pressableStyle(off!).borderColor);
  const weight = (label: string) => StyleSheet.flatten(root.findAllByType(Text).find((node) => node.props.children === label)!.props.style).fontWeight;
  expect([weight("Bold"), weight("Italic")]).toEqual([chipRecipe.label.selectedFontWeight, chipRecipe.label.fontWeight]);
  expect([toggleGroupRecipe.pressed.fontWeight, toggleGroupRecipe.idle.fontWeight]).toEqual([chipRecipe.label.selectedFontWeight, chipRecipe.label.fontWeight]);
});

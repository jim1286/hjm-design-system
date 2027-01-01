import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View, TextInput } from "react-native";
import { expect, it } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { Button } from "../src/actions.js";
import { Card } from "../src/data-display.js";
import { Tabs, BottomNavigation } from "../src/navigation.js";
import { ReactionPicker } from "../src/reaction-picker.js";
import { ToggleGroup } from "../src/toggle-group.js";
import { Combobox } from "../src/forms.js";
import Check from "lucide-react-native/icons/check";
import { pressableStyle } from "./pressable-surface.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const destinations = { accessibilityLabel: "Capsule", selectedKey: "home", items: [
  { id: "home", label: "Home", icon: { name: "home" } }, { id: "search", label: "Search", icon: { name: "search" } },
] } as const;

it.each(["light", "dark"] as const)("resolves the neutral role in tabs, navigation, reactions and toggles in %s", theme => {
  let tree!: ReactTestRenderer;
  const render = (surfaceSelected?: string) => <HjmNativeProvider theme={theme} reducedMotion {...(surfaceSelected ? { brandPalette: { [theme]: { surfaceSelected } } } : {})}>
    <Button selected tone="ghost" accessibilityLabel="Toggle">Toggle</Button>
    <Button accessibilityLabel="Save">Save</Button>
    <Card selected title="Card" testID="card" />
    <Tabs label="Filled" indicator="filled" items={[{ id: "a", label: "One" }, { id: "b", label: "Two" }]} defaultValue="a" />
    <Tabs label="Solid" indicator="solid" items={[{ id: "a", label: "One" }, { id: "b", label: "Two" }]} defaultValue="a" />
    <BottomNavigation configuration={{ presentation: "capsule" }} descriptor={destinations} onActivate={() => {}} renderIcon={() => null} />
    <ReactionPicker label="Wrap" options={[{ id: "like", label: "Like wrap", emoji: "👍" }]} value="like" onValueChange={() => {}} />
    <ReactionPicker label="Strip" layout="strip" options={[{ id: "like", label: "Like strip", emoji: "👍" }]} value="like" onValueChange={() => {}} />
    <ToggleGroup descriptor={{ accessibilityLabel: "Format", items: [{ id: "bold", label: "Bold" }] }} pressedIds={new Set(["bold"])} />
  </HjmNativeProvider>;
  const style = (node: ReturnType<typeof tree.root.findByType>) => pressableStyle(node);
  try {
    for (const override of [undefined, theme === "light" ? "#f8f8fa" : "#24282f"]) {
      act(() => { if (tree) tree.update(render(override)); else tree = create(render(override)); });
      const expected = override ?? (theme === "light" ? "#f0f1f3" : "#30343b");
      const controls = tree.root.findAllByType(Pressable);
      for (const label of ["Home", "Like wrap", "Like strip"]) {
        const control = controls.find(node => node.props.accessibilityLabel === label)!;
        expect(control, label).toBeDefined();
        expect(style(control).backgroundColor, label).toBe(expected);
      }
      // A selected action toggle is not a selection surface (2026-10-28 user decision, theme-palette.md, button.md):
      // the ghost Button keeps its clear fill under any surfaceSelected override and reports the selected state.
      const toggle = controls.find(node => node.props.accessibilityLabel === "Toggle")!;
      expect(style(toggle).backgroundColor).toBe("transparent");
      expect(toggle.props.accessibilityState?.selected).toBe(true);
      // A chosen card is marked by its brand line; the neutral selection fill does not reach it (2026-12-24).
      expect(tree.root.findAllByType(View).filter(node => node.props.testID === "card").map(style).some(value => value.backgroundColor === expected)).toBe(false);
      const tab = controls.find(node => node.props.accessibilityRole === "tab" && node.props.accessibilityState?.selected)!;
      expect(style(tab).backgroundColor).toBe(expected);
      const primary = controls.find(node => node.props.accessibilityLabel === "Save")!;
      expect(style(primary).backgroundColor).not.toBe(expected);
      // A pressed toggle is the solid brand plate, as a chosen Chip is (2027-01-01).
      expect(style(tree.root.findByType(ToggleGroup).findByType(Pressable)).backgroundColor).toBe(style(primary).backgroundColor);
      const solid = tree.root.findAllByType(Tabs)[1]!.findAllByType(Pressable).find(node => node.props.accessibilityState?.selected)!;
      expect(style(solid).backgroundColor).toBe(style(primary).backgroundColor);
    }
  } finally { act(() => tree?.unmount()); }
});

it("does not paint an uncommitted native combobox candidate as a selection", () => {
  let tree!: ReactTestRenderer;
  try {
    act(() => { tree = create(<HjmNativeProvider><Combobox label="City" defaultOpen defaultSelectedKey="seoul" defaultInputValue=""
      items={[{ id: "seoul", label: "Seoul", textValue: "Seoul" }, { id: "busan", label: "Busan", textValue: "Busan" }]}
      emptyMessage="Empty" loadingMessage="Loading" clearLabel="Clear" dismissLabel="Close" /></HjmNativeProvider>); });
    const input = tree.root.findAllByType(TextInput)[0]!;
    act(() => input.props.onKeyPress({ nativeEvent: { key: "ArrowDown" } }));
    act(() => input.props.onKeyPress({ nativeEvent: { key: "ArrowDown" } }));
    const choices = tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "radio");
    const choice = (label: string) => choices.find(item => item.props.accessibilityLabel === label)!;
    const paint = (label: string) => StyleSheet.flatten(choice(label).props.style({ pressed: false })).backgroundColor;
    const checks = (label: string) => choice(label).findAll(node => node.type === Check).length;
    // The committed value is the shared chosen check only (selectionTreatmentContract.chosen, 2026-12-08): no fill.
    expect(paint("Seoul")).toBe("transparent");
    expect(checks("Seoul")).toBe(1);
    // The keyboard candidate is the `active` canvas fill and carries no check.
    expect(paint("Busan")).toBe("#ffffff");
    expect(checks("Busan")).toBe(0);
    expect(choice("Busan").props.accessibilityState.checked).toBe(false);
  } finally { act(() => tree?.unmount()); }
});

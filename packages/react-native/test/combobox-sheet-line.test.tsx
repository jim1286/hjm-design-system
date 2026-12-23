import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, TextInput } from "react-native";
import { afterEach, expect, it } from "vitest";
import { comboboxRecipe } from "@hjmds/design-contracts/recipes";
import { Combobox } from "../src/forms.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const flat = (node: ReactTestInstance) => StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) ?? {};

it.each(["medium", "large"] as const)("starts %s options and section labels on the line of the sheet field's text", (size) => {
  act(() => { tree = create(<HjmNativeProvider reducedMotion><Combobox size={size} label="City" defaultOpen
    sections={[{ id: "kr", label: "Korea", items: [{ id: "seoul", label: "Seoul", textValue: "Seoul" }, { id: "busan", label: "Busan", textValue: "Busan" }] }]}
    clearLabel="Clear" dismissLabel="Close" emptyMessage="None" loadingMessage="Loading" /></HjmNativeProvider>); });
  const root = tree!.root;
  let frame = root.findAllByType(TextInput).find((node) => node.props.accessibilityRole === "search")!.parent!;
  while (flat(frame).borderWidth === undefined) frame = frame.parent!;
  const { borderWidth, paddingHorizontal, marginBottom } = flat(frame) as { borderWidth: number; paddingHorizontal: number; marginBottom?: number };
  expect(paddingHorizontal).toBe(comboboxRecipe.sizes[size].paddingHorizontal);
  expect(marginBottom).toBeUndefined();
  const options = root.findAllByType(Pressable).filter((node) => node.props.accessibilityRole === "radio");
  expect(options).toHaveLength(2);
  for (const option of options) expect(flat(option).paddingHorizontal).toBe(paddingHorizontal + borderWidth);
  expect(flat(root.findAllByType(Text).find((node) => node.props.children === "Korea")!).paddingHorizontal).toBe(paddingHorizontal + borderWidth);
});

import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Platform, Pressable, StyleSheet, Text as NativeText, TextInput } from "react-native";
import type { ReactElement } from "react";
import { afterEach, expect, it } from "vitest";
import { glyph } from "@hjmds/design-contracts/foundations";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { Agreement } from "../src/agreement.js";
import { CheckboxGroup, RadioGroup } from "../src/inputs.js";
import { TagsInput } from "../src/tags-input.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
const hostOS = Platform.OS;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; Platform.OS = hostOS; });
const render = (node: ReactElement) => { act(() => { tree = create(<HjmNativeProvider theme="light">{node}</HjmNativeProvider>); }); return tree!.root; };
const styleOf = (node: ReactTestInstance) => StyleSheet.flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style) as Record<string, unknown>;

it("moves every full-text link together, and only when one does not fit", () => {
  const root = render(<Agreement requiredLabel="(필수)" optionalLabel="(선택)" descriptor={{ accessibilityLabel: "약관", allLabel: "전체 동의", items: [
    { id: "terms", label: "이용약관", required: true, detail: { label: "이용약관 읽기" } },
    { id: "privacy", label: "개인정보", required: true, detail: { label: "개인정보 처리방침 읽기" } },
  ] }} />);
  const links = () => root.findAll((node) => String(node.type) === "Pressable" && node.props.accessibilityRole === "button");
  const labels = () => root.findAllByType(NativeText).filter((node) => node.props.onTextLayout);
  const rows = () => root.findAll((node) => typeof node.type === "string" && node.props.onLayout && node.props.accessibilityRole === undefined);
  // The captured row: 338 wide, mark 24 + gap 12, label 137, link 125.
  const layout = (label: number, lines = 1) => act(() => {
    rows().forEach((row) => row.props.onLayout({ nativeEvent: { layout: { width: 338 } } }));
    links().forEach((link, index) => link.props.onLayout({ nativeEvent: { layout: { width: index === 0 ? 80 : 125 } } }));
    labels().forEach((text, index) => text.props.onTextLayout({ nativeEvent: { lines: Array.from({ length: index === 1 ? lines : 1 }, () => ({ width: index === 1 ? label : 100 })) } }));
  });
  layout(137);
  expect(links().map((link) => styleOf(link).marginStart)).toEqual([undefined, undefined]);
  layout(200);
  // 36 to the label's text, less the link's own 8.
  expect(links().map((link) => [styleOf(link).alignSelf, styleOf(link).marginStart])).toEqual([["flex-start", 28], ["flex-start", 28]]);
  layout(137);
  expect(styleOf(links()[1]!).marginStart).toBeUndefined();
  layout(90, 2);
  expect(styleOf(links()[0]!).marginStart).toBe(28);
});

it("leaves the line height of the tag editor to iOS, as the other one-line fields", () => {
  Platform.OS = "ios";
  const root = render(<TagsInput label="태그" defaultTags={["산책"]} composeRemoveLabel={(tag) => `${tag} 지우기`} />);
  expect(styleOf(root.findByType(TextInput)).fontSize).toBe(14);
  expect(styleOf(root.findByType(TextInput)).lineHeight).toBeUndefined();
});

it("marks a chosen chip of a group with Chip's check", () => {
  const marks = (root: ReactTestInstance) => root.findAllByType(Pressable).map((chip) => chip.findAll((node) => node.props.size === glyph[chipRecipe.selectionIndicator.glyph] && node.props.color !== undefined).length > 0);
  const items = [{ id: "lg", label: "LG" }, { id: "kt", label: "KT" }];
  expect(marks(render(<CheckboxGroup accessibilityLabel="팀" presentation="chips" overflow="scroll" items={items} defaultValue={new Set(["lg"])} />))).toEqual([true, false]);
  act(() => tree!.unmount());
  expect(marks(render(<RadioGroup accessibilityLabel="팀" presentation="chips" items={items.map(({ id, label }) => ({ value: id, label }))} defaultValue="kt" />))).toEqual([false, true]);
});

// Second review round of the redesign on real screens (2026-12-23), the Native half.
import type { ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { ScrollView, StyleSheet, View } from "react-native";
import { expect, it } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { ColorSwatchPicker } from "../src/color-picker.js";
import { CodeBlock } from "../src/code-block.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { Link } from "../src/actions.js";
import { QRCode } from "../src/qr-code.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const mount = (ui: ReactNode) => { let tree!: ReactTestRenderer; act(() => { tree = create(<HjmNativeProvider>{ui}</HjmNativeProvider>); }); return tree; };
const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, unknown>;

it("shows whole swatches in a toolbar row and rests on them", () => {
  const colors = ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666", "#777777", "#888888"];
  const tree = mount(<ColorSwatchPicker label="Pen" labelVisibility="hidden" layout="scroll" colors={colors} value={null} onValueChange={() => {}} />);
  act(() => tree.root.findByType(ScrollView).props.onLayout({ nativeEvent: { layout: { width: 274 } } }));
  const pitch = tree.root.findByType(ScrollView).props.snapToInterval as number;
  expect(pitch * 6).toBeCloseTo(274);
  act(() => tree.unmount());
});

it("outlines code on the canvas instead of filling it grey", () => {
  const tree = mount(<CodeBlock label="Code" code="const a = 1;" />);
  expect(flat(tree.root.findAllByType(View)[0]!.props.style)).toMatchObject({ backgroundColor: THEMES.light.bg, borderColor: THEMES.light.border, borderWidth: 1 });
  act(() => tree.unmount());
});

it("centres the QR alternative even when the control start-aligns itself", () => {
  const tree = mount(<QRCode value="https://example.com" label="QR" fallback={<Link descriptor={{ label: "Open", destination: { kind: "external", href: "https://example.com" } }} onNavigate={() => {}} />} />);
  let slot = tree.root.findByType(Link).parent!;
  while (slot.type !== View) slot = slot.parent!;
  expect(flat(slot.props.style)).toEqual({ maxWidth: "100%" });
  let column = slot.parent!;
  while (column.type !== View) column = column.parent!;
  expect(flat(column.props.style).alignItems).toBe("center");
  act(() => tree.unmount());
});

it("lets touches beside a journey through its travelling windows", () => {
  const tree = mount(<JourneyProgress label="Way" progress={0.4} certainty="confirmed" marker={null} />);
  act(() => tree.root.find(node => node.type === View && node.props.accessibilityRole === "progressbar").props.onLayout({ nativeEvent: { layout: { width: 300 } } }));
  for (const part of ["travelled", "ahead"]) expect(tree.root.findAll(node => node.props.testID === `hjm-journey-${part}-side`)[0]!.props.pointerEvents).toBe("none");
  act(() => tree.unmount());
});

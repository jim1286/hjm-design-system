import type { ComponentProps } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, StyleSheet, Text, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { sheetDragRecipe } from "@hjmds/design-contracts/components/sheet";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-12-23 iOS capture: the scrim showed as two triangles beside the keyboard's rounded top corners.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; keyboard.__emit("keyboardDidHide"); });
const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const show = (props: Partial<Pick<ComponentProps<typeof Sheet>, "placement" | "busy" | "dismissPolicy">> = {}) => act(() => { tree = create(<HjmNativeProvider reducedMotion>
  <Sheet open title="도시" closeLabel="닫기" onOpenChange={() => {}} {...props}><Text>본문</Text></Sheet></HjmNativeProvider>); });
const panel = () => flat(tree!.root.findAllByType(Animated.View).find(node => node.props.role === "dialog")!.props.style);
const underlay = () => { const node = tree!.root.findAllByType(View).find(view => view.props.testID === "hjm-sheet-underlay"); return node && flat([node.props.style, { pointerEvents: node.props.pointerEvents }]); };
const lift = () => flat(tree!.root.findAllByType(Animated.View).find(node => flat(node.props.style).justifyContent !== undefined && flat(node.props.style).paddingBottom !== undefined)!.props.style).paddingBottom;

it.each([{}, { dismissPolicy: { dismissible: false } }, { busy: true }])("carries the sheet's face down behind the keyboard (%j)", props => {
  show(props);
  const rest = panel(), before = underlay()?.height;
  act(() => keyboard.__emit("keyboardDidShow", 260));
  expect(lift()).toBe(260);
  expect(underlay()).toMatchObject({ position: "absolute", top: "100%", height: 260 + sheetDragRecipe.overdrag.max, backgroundColor: panel().backgroundColor, pointerEvents: "none" });
  // Only the face goes on: the panel's own bottom padding does not take the keyboard's height.
  expect(panel().paddingBottom).toBeLessThanOrEqual(rest.paddingBottom);
  act(() => keyboard.__emit("keyboardDidHide"));
  expect(lift()).toBe(0);
  expect(underlay()?.height).toBe(before);
  expect(panel().paddingBottom).toBe(rest.paddingBottom);
});

it("squares a side panel's lower end only while the keyboard covers it", () => {
  show({ placement: "end" });
  const radius = panel().borderBottomLeftRadius;
  expect(radius).toBeGreaterThan(0);
  expect(underlay()).toBeUndefined();
  act(() => keyboard.__emit("keyboardDidShow", 260));
  expect(panel()).toMatchObject({ borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 });
  expect(underlay()).toMatchObject({ height: 260, backgroundColor: panel().backgroundColor });
  act(() => keyboard.__emit("keyboardDidHide"));
  expect(panel().borderBottomLeftRadius).toBe(radius);
});

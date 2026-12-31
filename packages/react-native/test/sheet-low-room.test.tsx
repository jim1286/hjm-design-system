import type { ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, TextInput, View } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { BottomCTA, Button } from "../src/actions.js";
import { Sheet, type SheetProps } from "../src/overlays.js";
import { Stack, Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-12-24 iPhone on its side: the keyboard left the sheet 178pt, header and footer took them, and the field being
// written in had no height. The heights measured here are what Yoga makes of them.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
const HANDLE = 24, TITLED = 52, ONE = 56, TWO = 108;
let tree: ReactTestRenderer | undefined;
const saveOrCancel = [<Button key="cancel">취소</Button>, <Button key="save">저장</Button>];
const sheet = (footer: ReactNode, props: Partial<Pick<SheetProps, "open" | "size">> = {}) => <HjmNativeProvider reducedMotion>
  <Sheet open title="적기" closeLabel="닫기" size="large" scrollable footer={footer} {...props}><TextInput /></Sheet>
</HjmNativeProvider>;
const footer = () => tree!.root.findAllByType(View).find(node => node.props.testID === "hjm-sheet-footer")!;
const within = (node: ReactTestInstance | null, type: unknown): boolean => node !== null && (node.type === type || within(node.parent, type));
const scrolls = () => within(footer(), Animated.ScrollView);
/** The header ends `head` down the panel, and the footer is `foot` tall, wherever it stands. */
const show = (ui: ReactNode, head: number, foot: number) => act(() => {
  tree = create(ui as never, { createNodeMock: element => {
    const { testID, onMoveShouldSetResponder, onMoveShouldSetResponderCapture } = element.props as Record<string, unknown>;
    const top = sheetRecipe.handle.contentGap;
    const place = testID === "hjm-sheet-footer" ? [200, foot] : onMoveShouldSetResponder && !onMoveShouldSetResponderCapture ? [top, head - top] : null;
    return place ? { measureLayout: (_in: unknown, done: (x: number, y: number, width: number, height: number) => void) => done(0, place[0]!, 834, place[1]!) } : {};
  } });
});
const raise = (height = 224) => act(() => keyboard.__emit("keyboardDidShow", height));
const lower = () => act(() => keyboard.__emit("keyboardDidHide"));
beforeEach(() => { setWindow({ width: 874, height: 402, scale: 3, fontScale: 1 }); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; keyboard.__emit("keyboardDidHide"); setWindow({ width: 800, height: 600, scale: 2, fontScale: 1 }); });

it("scrolls the actions with the body only while they would leave no control of it whole", () => {
  show(sheet(saveOrCancel), HANDLE, TWO);
  expect(scrolls()).toBe(false);
  raise();
  expect(scrolls()).toBe(true);
  lower();
  expect(scrolls()).toBe(false);
});
it("keeps the actions pinned in a sheet that is short without a keyboard", () => {
  show(sheet(saveOrCancel, { size: "small" }), TITLED, TWO);
  expect(scrolls()).toBe(false);
  raise();
  expect(scrolls()).toBe(true);
});
it("does the same in a window that has shrunk for the keyboard itself", () => {
  setWindow({ width: 874, height: 178, scale: 3, fontScale: 1 });
  show(sheet(saveOrCancel), HANDLE, TWO);
  expect(scrolls()).toBe(false);
  act(() => (keyboard.__emit as (event: string, height: number, at: object) => void)("keyboardDidShow", 224, { screenX: 0, screenY: 178, width: 874, height: 224 }));
  expect(scrolls()).toBe(true);
});
it("takes actions that come while the keyboard is up into the body in that commit", () => {
  show(sheet(undefined), HANDLE, TWO);
  raise();
  act(() => tree!.update(sheet(saveOrCancel)));
  // No onLayout has been told: drawn pinned until it came, they pressed the field out of view.
  expect(scrolls()).toBe(true);
});
it("keeps one action pinned beside a field that still shows, and lets it go under a title", () => {
  show(sheet(<Button>저장</Button>), HANDLE, ONE);
  raise();
  expect(scrolls()).toBe(false);
  act(() => tree!.unmount());
  lower();
  show(sheet(<BottomCTA primaryAction={{ label: "저장", onPress() {} }} />), TITLED, ONE);
  raise();
  expect(scrolls()).toBe(true);
});
it("leaves a footer in place that may hold a field or something of its own", () => {
  const Own = () => <Button>저장</Button>;
  for (const own of [<TextInput key="a" />, <Own key="b" />, <Stack key="c"><Own /></Stack>,
    <Button key="d"><Own /></Button>, <Button key="e" trailing={<Own />}>다시</Button>, <Text key="f"><Own /></Text>,
    <BottomCTA key="g" primaryAction={{ label: "저장", onPress() {}, leading: <Own /> }} />,
    <BottomCTA key="h" primaryAction={{ label: "저장", onPress() {} }} secondaryAction={{ label: "취소", onPress() {}, loadingLabel: <Own /> }} />]) {
    show(sheet(<>{saveOrCancel}{own}</>), HANDLE, TWO + ONE);
    raise();
    expect(scrolls()).toBe(false);
    act(() => tree!.unmount());
    lower();
  }
  show(sheet(<Stack><Text>모두에게 보여요</Text>{saveOrCancel}</Stack>), HANDLE, TWO + ONE);
  raise();
  expect(scrolls()).toBe(true);
});
it("does not move the actions of a sheet on its way out", () => {
  // Without a motion the sheet would be gone at once.
  const moving = (open: boolean) => <HjmNativeProvider reducedMotion={false}>{sheet(saveOrCancel, { open }).props.children}</HjmNativeProvider>;
  show(moving(true), HANDLE, TWO);
  raise();
  expect(scrolls()).toBe(true);
  const timing = vi.spyOn(Animated, "timing").mockImplementation((() => ({ start() {}, stop() {}, reset() {} })) as never);
  act(() => tree!.update(moving(false)));
  lower();
  expect(scrolls()).toBe(true);
  timing.mockRestore();
});

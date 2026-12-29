import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { MessageReactions } from "../src/internal/message-reactions.js";
import { __setWindowDimensions } from "./react-native.mock.js";
import { Text } from "../src/primitives.js";
import { holdMenuRecipe } from "@hjmds/design-contracts/screen-patterns";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("dismisses from the scrollable menu's empty area without choosing a reaction or action", () => {
  const change = vi.fn();
  const edit = vi.fn();
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><MessageReactions label="반응" closeLabel="닫기" options={[{ id: "heart", emoji: "❤️", label: "좋아요" }]} value={null} onValueChange={change} menuActions={[{ id: "edit", label: "수정", onPress: edit }]}><Text>메시지</Text></MessageReactions></HjmNativeProvider>); });
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 250 } }));
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
  const scroll = tree.root.findByType(ScrollView);
  const emptyArea = scroll.findAllByType(Pressable).find(node => node.props.accessible === false)!;
  act(() => emptyArea.props.onPress());
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  expect(change).not.toHaveBeenCalled();
  act(() => tree.root.findByType(Modal).props.onDismiss());
  expect(edit).not.toHaveBeenCalled();
  act(() => tree.unmount());
});

// 2026-12-18 Utilverse QA round 19: a DM's last bubble was lifted ~70pt over the bubble above it by a guessed reserve.
it("keeps the pressed bubble in place, its actions under it while they fit and over it near the bottom", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><MessageReactions label="반응" closeLabel="닫기" options={[]} value={null} onValueChange={() => undefined} menuTitle="오후 5:11" menuActions={[{ id: "delete", label: "지우기", onPress: () => undefined }]}><Text>메시지</Text></MessageReactions></HjmNativeProvider>); });
  const layoutOf = (pick: (style: Record<string, unknown>) => boolean) => tree.root.findByType(ScrollView).findAll(node => typeof node.props.onLayout === "function" && pick(node.props.style ?? {}))[0]!;
  const openAt = (pageY: number) => {
    act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY } }));
    act(() => {
      layoutOf(style => style.width === holdMenuRecipe.actionWidth).props.onLayout({ nativeEvent: { layout: { height: 110 } } });
      layoutOf(style => style.gap === holdMenuRecipe.gap).props.onLayout({ nativeEvent: { layout: { height: 170 } } });
    });
  };
  const top = () => tree.root.findByType(ScrollView).parent!.props.style.top as number;
  // The trigger draws the bubble first; inside the menu the actions come before the preview copy or after it.
  const menuFirst = () => {
    const json = JSON.stringify(tree.toJSON());
    return json.indexOf("지우기") < json.lastIndexOf("메시지");
  };
  openAt(100);
  expect(top()).toBe(100);
  expect(menuFirst()).toBe(false);
  // The window is 600 high: 500 + 170 does not fit, so the actions go over the bubble, which stays at 500.
  openAt(500);
  expect(top()).toBe(500 - 110 - holdMenuRecipe.gap);
  expect(menuFirst()).toBe(true);
  act(() => tree.unmount());
});

// 2026-12-29 Utilverse DM QA: a 1000-character message filled the window and its actions lay below the edge.
it("shows the beginning of a message taller than the window, so its actions stay on screen", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><MessageReactions label="반응" closeLabel="닫기" options={[]} value={null} onValueChange={() => undefined} menuActions={[{ id: "delete", label: "지우기", onPress: () => undefined }]}><Text>긴 메시지</Text></MessageReactions></HjmNativeProvider>); });
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 100 } }));
  const menu = tree.root.findByType(ScrollView).findAll(node => typeof node.props.onLayout === "function" && node.props.style?.width === holdMenuRecipe.actionWidth)[0]!;
  const preview = () => tree.root.findAllByType(View).find(node => node.props.testID === "hjm-hold-menu-preview")!;
  act(() => {
    menu.props.onLayout({ nativeEvent: { layout: { height: 110 } } });
    preview().props.onLayout({ nativeEvent: { layout: { height: 1400 } } });
  });
  const clip = preview().parent!.parent!.props.style as { maxHeight: number; overflow?: string };
  // The mock window is 600 high.
  expect(clip.maxHeight).toBeLessThanOrEqual(600 - 110 - holdMenuRecipe.gap);
  expect(clip.overflow).toBe("hidden");
  act(() => tree.unmount());
});

// 2026-12-23 Utilverse DM: the preview lay at the menu's own edge, over the avatar column, with the original beside it.
it("draws the preview over the pressed bubble and lines the actions up with it", () => {
  // The mock window is 800 wide.
  const windowWidth = 800;
  const place = (frame: { x: number; y: number; width: number }, props: { align?: "start" | "end"; previewSurface?: boolean } = {}, direction: "ltr" | "rtl" = "ltr") => {
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<HjmNativeProvider direction={direction}><MessageReactions label="반응" closeLabel="닫기" options={[]} value={null} onValueChange={() => undefined} menuTitle="오후 6:05" {...props}><Text>메시지</Text></MessageReactions></HjmNativeProvider>,
      { createNodeMock: () => ({ measureInWindow: (read: (...box: number[]) => void) => read(frame.x, frame.y, frame.width, 32) }) }); });
    act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 0 } }));
    const scroll = tree.root.findByType(ScrollView);
    const styles = scroll.findAllByType(View).map(node => StyleSheet.flatten(node.props.style) ?? {});
    const preview = styles.find(style => typeof style.minWidth === "number" && style.minWidth >= frame.width)!;
    const menu = styles.find(style => style.width === holdMenuRecipe.actionWidth)!;
    const top = scroll.parent!.props.style.top as number;
    act(() => tree.unmount());
    return { top, preview: [preview.marginStart, preview.minWidth], menu: menu.marginStart };
  };
  // A later bubble of a run, past the avatar column.
  expect(place({ x: 50, y: 200, width: 190 })).toEqual({ top: 200, preview: [50, 190], menu: 50 });
  const own = { x: windowWidth - 60, y: 200, width: 50 };
  expect(place(own, { align: "end" })).toEqual({ top: 200, preview: [own.x, 50], menu: windowWidth - 10 - holdMenuRecipe.actionWidth });
  // RTL mirrors the measured box: the same distance from the reading start.
  expect(place({ x: windowWidth - 50 - 190, y: 200, width: 190 }, {}, "rtl")).toEqual({ top: 200, preview: [50, 190], menu: 50 });
  // A comment's surface goes around the text, which stays in place.
  expect(place({ x: 60, y: 200, width: 280 }, { previewSurface: true })).toEqual({ top: 188, preview: [48, 304], menu: 48 });
});

it("goes back to the message's own side when the window changes width while open, in every orientation of the app", () => {
  const render = () => <HjmNativeProvider><MessageReactions label="반응" closeLabel="닫기" options={[]} value={null} onValueChange={() => undefined} menuTitle="오후 6:05" align="end"><Text>메시지</Text></MessageReactions></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  act(() => { tree = create(render(), { createNodeMock: () => ({ measureInWindow: (read: (...box: number[]) => void) => read(740, 200, 50, 32) }) }); });
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 0 } }));
  expect(tree.root.findByType(Modal).props.supportedOrientations).toEqual(["portrait", "portrait-upside-down", "landscape"]);
  const styles = () => tree.root.findByType(ScrollView).findAllByType(View).map(node => StyleSheet.flatten(node.props.style) ?? {});
  expect(styles().some(style => style.marginStart === 740)).toBe(true);
  try {
    __setWindowDimensions({ width: 390, height: 800, scale: 2, fontScale: 1 });
    act(() => tree.update(render()));
    expect(styles().some(style => style.marginStart === 740)).toBe(false);
    // The preview and the actions, together.
    expect(styles().filter(style => style.alignSelf === "flex-end" && style.marginEnd === holdMenuRecipe.inset)).toHaveLength(2);
  } finally {
    __setWindowDimensions({ width: 800, height: 600, scale: 2, fontScale: 1 });
    act(() => tree.unmount());
  }
});

it("stays on screen when the window gets shorter under a menu opened near the bottom", () => {
  const render = () => <HjmNativeProvider><MessageReactions label="반응" closeLabel="닫기" options={[]} value={null} onValueChange={() => undefined} menuTitle="오후 6:05"><Text>메시지</Text></MessageReactions></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  __setWindowDimensions({ width: 390, height: 844, scale: 3, fontScale: 1 });
  try {
    act(() => { tree = create(render(), { createNodeMock: () => ({ measureInWindow: (read: (...box: number[]) => void) => read(50, 600, 190, 40) }) }); });
    act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 0 } }));
    const layoutOf = (pick: (style: Record<string, unknown>) => boolean) => tree.root.findByType(ScrollView).findAll(node => typeof node.props.onLayout === "function" && pick(node.props.style ?? {}))[0]!;
    act(() => {
      layoutOf(style => style.width === holdMenuRecipe.actionWidth).props.onLayout({ nativeEvent: { layout: { height: 206 } } });
      layoutOf(style => style.gap === holdMenuRecipe.gap).props.onLayout({ nativeEvent: { layout: { height: 254 } } });
    });
    const top = () => tree.root.findByType(ScrollView).parent!.props.style.top as number;
    expect(top()).toBe(600 - 206 - holdMenuRecipe.gap);
    // Turned to landscape, then a split view that keeps the width.
    for (const size of [{ width: 844, height: 390 }, { width: 390, height: 400 }]) {
      __setWindowDimensions({ ...size, scale: 3, fontScale: 1 });
      act(() => tree.update(render()));
      expect(top()).toBeGreaterThan(0);
      expect(top() + 254).toBeLessThan(size.height);
    }
  } finally {
    __setWindowDimensions({ width: 800, height: 600, scale: 2, fontScale: 1 });
    act(() => tree?.unmount());
  }
});

it("keeps the strip and the actions out of a landscape camera, on the reading side", () => {
  for (const [direction, start, end] of [["ltr", 59, 20], ["rtl", 20, 59]] as const) {
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<HjmNativeProvider direction={direction} safeAreaInsets={{ left: 59, right: 20 }}><MessageReactions label="반응" closeLabel="닫기" options={[{ id: "heart", emoji: "❤️", label: "좋아요" }]} value={null} onValueChange={() => undefined} menuTitle="오후 6:05"><Text>메시지</Text></MessageReactions></HjmNativeProvider>,
      { createNodeMock: () => ({ measureInWindow: (read: (...box: number[]) => void) => read(direction === "rtl" ? 800 - 12 - 100 : 12, 200, 100, 32) }) }); });
    act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 0 } }));
    const styles = tree.root.findByType(ScrollView).findAllByType(View).map(node => StyleSheet.flatten(node.props.style) ?? {});
    expect(styles.find(style => style.minHeight === holdMenuRecipe.stripHeight)).toMatchObject({ marginStart: holdMenuRecipe.inset + start, marginEnd: holdMenuRecipe.inset + end });
    expect(styles.find(style => style.width === holdMenuRecipe.actionWidth)).toMatchObject({ marginStart: holdMenuRecipe.inset + start });
    act(() => tree.unmount());
  }
});

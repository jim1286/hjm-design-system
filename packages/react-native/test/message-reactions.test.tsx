import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Modal, Pressable, ScrollView } from "react-native";
import { expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { MessageReactions } from "../src/internal/message-reactions.js";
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

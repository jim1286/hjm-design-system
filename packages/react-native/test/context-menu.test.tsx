import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Modal, Platform, Pressable, Text } from "react-native";
import { expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { ContextMenu } from "../src/context-menu.js";

// 2026-10-16: canonical long-press menu for conversation rows and comments.
it("adds long-press and an accessibility action to the host and runs the item after dismissal", () => {
  const open = vi.fn(), action = vi.fn();
  const previousOS = Platform.OS; Platform.OS = "ios";
  let tree: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ContextMenu accessibilityLabel="대화 메뉴" onAction={action}
    items={[{ id: "mute", label: "알림 해제" }, { id: "delete", label: "삭제", tone: "danger" }]}>
    <Pressable accessibilityRole="link" accessibilityLabel="서연" onPress={open}><Text>서연</Text></Pressable>
  </ContextMenu></HjmNativeProvider>); });
  const host = tree!.root.findAll(node => node.props.accessibilityLabel === "서연" && typeof node.props.onLongPress === "function")[0]!;
  act(() => host.props.onPress());
  expect(open).toHaveBeenCalledOnce();
  expect(host.props.accessibilityActions).toEqual([{ name: "contextMenu", label: "대화 메뉴" }]);
  act(() => host.props.onLongPress({ nativeEvent: { pageY: 300 } }));
  expect(tree!.root.findByType(Modal).props.visible).toBe(true);
  act(() => tree!.root.findAll(node => node.props.accessibilityLabel === "삭제" && typeof node.props.onPress === "function")[0]!.props.onPress());
  expect(action).not.toHaveBeenCalled();
  act(() => tree!.root.findByType(Modal).props.onDismiss());
  expect(action).toHaveBeenCalledExactlyOnceWith("delete");
  act(() => host.props.onAccessibilityAction({ nativeEvent: { actionName: "contextMenu" } }));
  expect(tree!.root.findByType(Modal).props.visible).toBe(true);
  Platform.OS = previousOS;
  act(() => tree!.unmount());
});

// 2026-12-08 Utilverse HOME_FOLDERS_DESIGN H1: a product gesture host opens the menu on release through `open`.
it("leaves long press to the host when controlled and opens through open/onOpenChange", () => {
  const change = vi.fn(), action = vi.fn();
  const previousOS = Platform.OS; Platform.OS = "ios";
  const render = (open: boolean) => <HjmNativeProvider><ContextMenu accessibilityLabel="계산기 메뉴" onAction={action} open={open} anchorY={240} onOpenChange={change}
    items={[{ id: "edit", label: "홈 편집" }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="계산기"><Text>계산기</Text></Pressable>
  </ContextMenu></HjmNativeProvider>;
  let tree: ReactTestRenderer;
  act(() => { tree = create(render(false)); });
  const host = () => tree!.root.findAll(node => node.props.accessibilityLabel === "계산기" && Array.isArray(node.props.accessibilityActions))[0]!;
  expect(host().props.onLongPress).toBeUndefined();
  expect(tree!.root.findByType(Modal).props.visible).toBe(false);
  act(() => host().props.onAccessibilityAction({ nativeEvent: { actionName: "contextMenu" } }));
  expect(change).toHaveBeenLastCalledWith(true);
  expect(tree!.root.findByType(Modal).props.visible).toBe(false);
  act(() => tree!.update(render(true)));
  expect(tree!.root.findByType(Modal).props.visible).toBe(true);
  act(() => tree!.root.findAll(node => node.props.accessibilityLabel === "홈 편집" && typeof node.props.onPress === "function")[0]!.props.onPress());
  expect(change).toHaveBeenLastCalledWith(false);
  act(() => tree!.update(render(false)));
  act(() => tree!.root.findByType(Modal).props.onDismiss());
  expect(action).toHaveBeenCalledExactlyOnceWith("edit");
  Platform.OS = previousOS;
  act(() => tree!.unmount());
});

// 2026-12-18 Utilverse QA round 15: the hold menu names what it is about, above the items and outside them.
it("draws the title as a header above the items that runs nothing", () => {
  const action = vi.fn();
  let tree: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ContextMenu accessibilityLabel="계산기 메뉴" title="계산기" onAction={action} open anchorY={240}
    items={[{ id: "remove", label: "홈에서 빼기", tone: "danger" }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="계산기 타일"><Text>계산기</Text></Pressable>
  </ContextMenu></HjmNativeProvider>); });
  const modal = tree!.root.findByType(Modal);
  const header = modal.findAll(node => node.props.accessibilityRole === "header");
  expect(header.length).toBeGreaterThan(0);
  expect(header.some(node => typeof node.props.onPress === "function")).toBe(false);
  expect([...new Set(modal.findAll(node => node.props.accessibilityRole === "menuitem").map(node => node.props.accessibilityLabel))]).toEqual(["홈에서 빼기"]);
  expect(JSON.stringify(header[0]!.props.children)).toContain("계산기");
  act(() => tree!.unmount());
});

it("opens beside a landscape camera, not under it, on the reading side", () => {
  for (const [direction, inset] of [["ltr", 59], ["rtl", 20]] as const) {
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<HjmNativeProvider direction={direction} safeAreaInsets={{ left: 59, right: 20 }}><ContextMenu accessibilityLabel="메뉴" onAction={() => undefined} open items={[{ id: "a", label: "가" }]}><Pressable><Text>타일</Text></Pressable></ContextMenu></HjmNativeProvider>); });
    const menu = tree.root.findByType(Modal).findAll(node => node.props.accessibilityViewIsModal === true)[0]!;
    expect(menu.props.style.start).toBe(16 + inset);
    act(() => tree.unmount());
  }
});

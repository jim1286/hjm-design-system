import { useState } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Modal, Pressable, Text as NativeText, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { __setWindowDimensions } from "./react-native.mock.js";
import { ListRow } from "../src/data-display.js";
import { ContextMenu } from "../src/context-menu.js";
import { Button } from "../src/actions.js";
import { FilterSheet } from "../src/screen-flows.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

// 2026-12-09 Utilverse MINIAPP_LIST_BROWSING_DESIGN: ListRow line limits (§2-6), the ListRow long-press menu (H1) and
// the standalone FilterSheet (H2).

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const render = (node: React.ReactNode) => { act(() => { tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>); }); return tree!; };
const hostText = (value: string) => tree!.root.findAll(node => node.type === NativeText && [node.props.children].flat().includes(value));

it("cuts the title and the description at the given lines and keeps the badge beside the title", () => {
  render(<ListRow title="아주 긴 미니앱 이름" description="두 줄을 넘는 아주 긴 소개" titleLines={1} descriptionLines={1}
    titleMetadata={<Text>나만 보기</Text>} onPress={() => {}} />);
  expect(hostText("아주 긴 미니앱 이름")[0]!.props.numberOfLines).toBe(1);
  expect(hostText("두 줄을 넘는 아주 긴 소개")[0]!.props.numberOfLines).toBe(1);
  const titleRow = tree!.root.findAll(node => node.type === View && [node.props.style].flat().some((s: { flexWrap?: string } | undefined) => s?.flexWrap === "nowrap"));
  expect(titleRow.length).toBeGreaterThan(0);
  // The spoken name is the whole text, not the cut one.
  expect(tree!.root.findByType(Pressable).props.accessibilityLabel).toBe("아주 긴 미니앱 이름, 두 줄을 넘는 아주 긴 소개");
});

it("wraps freely without line limits, as before", () => {
  render(<ListRow title="이름" description="소개" onPress={() => {}} />);
  expect(hostText("이름")[0]!.props.numberOfLines).toBeUndefined();
  expect(hostText("소개")[0]!.props.numberOfLines).toBeUndefined();
});

it("opens a ContextMenu from the row's long press and keeps the row's own accessibility action", () => {
  const play = vi.fn();
  const onAction = vi.fn();
  render(
    <ContextMenu items={[{ id: "share", label: "공유하기" }]} onAction={onAction} accessibilityLabel="메뉴 열기">
      <ListRow title="팁 계산기" onPress={() => {}}
        accessibilityActions={[{ name: "play", label: "해보기" }]}
        onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === "play") play(); }} />
    </ContextMenu>,
  );
  const row = tree!.root.findByType(Pressable);
  expect(row.props.accessibilityActions).toEqual([{ name: "play", label: "해보기" }, { name: "contextMenu", label: "메뉴 열기" }]);
  act(() => row.props.onAccessibilityAction({ nativeEvent: { actionName: "play" } }));
  expect(play).toHaveBeenCalledOnce();
  expect(tree!.root.findByType(Modal).props.visible).toBe(false);
  act(() => row.props.onLongPress({ nativeEvent: { pageY: 200 } }));
  expect(tree!.root.findByType(Modal).props.visible).toBe(true);
});

type Draft = Readonly<{ remix: boolean }>;
function Host({ apply }: Readonly<{ apply(next: Draft): void }>) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<Draft>({ remix: false });
  return <>
    <Button onPress={() => setOpen(true)}>필터</Button>
    <FilterSheet open={open} onOpenChange={setOpen} title="필터" value={value}
      onApply={(next) => { apply(next); setValue(next); }}
      count={(draft) => (draft.remix ? 2 : 5)} reset={() => ({ remix: false })} isDefault={(draft) => !draft.remix}
      renderContent={(draft, setDraft) => <Button onPress={() => setDraft({ remix: !draft.remix })}>리믹스한 미니앱</Button>}
      labels={{ close: "닫기", reset: "조건 지우기", apply: (n) => `미니앱 ${n ?? 0}개 보기` }} />
  </>;
}
const buttons = () => tree!.root.findAllByType(Button);
const press = (label: string) => act(() => buttons().find(node => node.props.children === label)!.props.onPress());

it("applies a FilterSheet draft only from its primary action and drops it on close", () => {
  const apply = vi.fn();
  __setWindowDimensions({ width: 390, height: 844, scale: 3, fontScale: 1 });
  render(<Host apply={apply} />);
  press("필터");
  press("리믹스한 미니앱");
  expect(buttons().map(node => node.props.children)).toContain("미니앱 2개 보기");
  // Closing without the primary action keeps the applied value as it was.
  act(() => tree!.root.findAllByType(FilterSheet)[0]!.props.onOpenChange(false));
  expect(apply).not.toHaveBeenCalled();
  // Sheet reopens only after the native Modal reports its dismissal; the mock never fires it on its own.
  for (const modal of tree!.root.findAll(node => typeof node.type !== "string" && typeof node.props.onDismiss === "function")) act(() => modal.props.onDismiss());
  press("필터");
  expect(buttons().map(node => node.props.children)).toContain("미니앱 5개 보기");
  // As tall as its conditions, with the two actions in one row of equal cells.
  expect(tree!.root.findByType(Sheet).props.size).toBe("auto");
  const [reset, submit] = ["조건 지우기", "미니앱 5개 보기"].map(label => buttons().find(node => node.props.children === label)!);
  expect(reset!.props.fullWidth && submit!.props.fullWidth).toBe(true);
  expect([reset!, submit!].map(node => (node.parent!.type as unknown) === View ? node.parent!.props.style : node.parent!.parent!.props.style)).toEqual([{ flex: 1 }, { flex: 1 }]);
  press("리믹스한 미니앱");
  press("미니앱 2개 보기");
  expect(apply).toHaveBeenCalledExactlyOnceWith({ remix: true });
  __setWindowDimensions({ width: 800, height: 600, scale: 2, fontScale: 1 });
});

it("draws every text slot one step larger with textSize large and keeps the recipe sizes by default (2026-12-18)", async () => {
  const { listRowRecipe } = await import("@hjmds/design-contracts/recipes");
  const variantOf = (value: string) => tree!.root.findAll(node => node.type === Text && [node.props.children].flat().includes(value))[0]!.props.variant;
  render(<ListRow title="이름" description="소개" trailingText="3개" textSize="large" />);
  expect([variantOf("이름"), variantOf("소개"), variantOf("3개")]).toEqual([listRowRecipe.textSizes.large.title, listRowRecipe.textSizes.large.description, listRowRecipe.textSizes.large.trailing]);
  render(<ListRow title="이름" description="소개" trailingText="3개" />);
  expect([variantOf("이름"), variantOf("소개"), variantOf("3개")]).toEqual(["bodyLarge", "body", "body"]);
  render(<ListRow title="이름" description="소개" trailingText="3개" textSize={{ description: "large" }} />);
  expect([variantOf("이름"), variantOf("소개"), variantOf("3개")]).toEqual(["bodyLarge", "bodyLarge", "body"]);
});

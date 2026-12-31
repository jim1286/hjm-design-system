// Contained-overlay step 1 (docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md): with no region every swapped overlay
// must still present through the same window-level Modal, with the props it had before.
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Modal, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { AlertDialog, Dialog, Sheet } from "../src/overlays.js";
import { Menu } from "../src/navigation.js";
import { OverlayPresenter } from "../src/internal/overlay-containment.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; });

it("renders the same Modal with its props when no region is present", () => {
  const onShow = vi.fn(), onDismiss = vi.fn(), onRequestClose = vi.fn();
  act(() => {
    renderer = create(<OverlayPresenter visible transparent statusBarTranslucent animationType="none"
      supportedOrientations={["portrait"]} onShow={onShow} onDismiss={onDismiss} onRequestClose={onRequestClose}>
      <View testID="content" />
    </OverlayPresenter>);
  });
  const modal = renderer!.root.findByType(Modal);
  expect(modal.props).toMatchObject({ visible: true, transparent: true, statusBarTranslucent: true, animationType: "none",
    supportedOrientations: ["portrait"], onRequestClose });
  // Wrapped, to count the window as standing first; the owner still hears it with its event.
  const shown = { nativeEvent: null };
  act(() => modal.props.onShow(shown));
  expect(onShow).toHaveBeenCalledExactlyOnceWith(shown);
  // Wrapped, to be reported once on both platforms (useOverlayWindow); one that comes while it is up is passed on.
  act(() => modal.props.onDismiss());
  expect(onDismiss).toHaveBeenCalledOnce();
  expect(modal.findByProps({ testID: "content" })).toBeDefined();
});

it("keeps Dialog, AlertDialog, Sheet and Menu on window-level Modals outside a region", () => {
  act(() => {
    renderer = create(<HjmNativeProvider reducedMotion>
      <Dialog open title="제목" closeLabel="닫기"><Text>본문</Text></Dialog>
      <AlertDialog open request={{ mode: "confirm", title: "삭제할까요", description: "되돌릴 수 없어요", confirmLabel: "삭제", cancelLabel: "취소" }} />
      <Sheet open title="시트" closeLabel="닫기"><Text>시트 본문</Text></Sheet>
      <Menu open triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "a", label: "가" }]} />
    </HjmNativeProvider>);
  });
  const modals = renderer!.root.findAllByType(Modal);
  expect(modals).toHaveLength(4);
  // Without it an iPhone Modal is portrait only and turns a landscape screen.
  for (const modal of modals) expect(modal.props.supportedOrientations).toContain("landscape");
  for (const modal of modals.slice(0, 3)) {
    expect(modal.props).toMatchObject({ transparent: true, statusBarTranslucent: true, animationType: "none", visible: true });
  }
  expect(modals[3]!.props).toMatchObject({ transparent: true, animationType: "none", visible: true });
});

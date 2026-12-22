import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Platform, View } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import { Button } from "../src/actions.js";
import { Notice } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ListDetailScreen } from "../src/screen-flows.js";
import { CompositionLayout, ScreenLayout } from "../src/screens.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const originalOS = Platform.OS;
let tree: ReactTestRenderer | undefined;
beforeEach(() => { Platform.OS = "ios"; });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; Platform.OS = originalOS; vi.restoreAllMocks(); });
const show = (child: ReactNode) => act(() => {
  const view = <HjmNativeProvider>{child}</HjmNativeProvider>;
  if (tree) tree.update(view); else tree = create(view);
});
const hosts = {
  ScreenLayout: (state: ScreenContentState, notice?: ReactNode) => <ScreenLayout title="기록" state={state} notice={notice} stateAction={<Button onPress={() => {}}>다시 시도</Button>}>본문</ScreenLayout>,
  CompositionLayout: (state: ScreenContentState, notice?: ReactNode) => <CompositionLayout state={state} notice={notice} stateAction={<Button onPress={() => {}}>다시 시도</Button>}>본문</CompositionLayout>,
};

it.each(["ScreenLayout", "CompositionLayout"] as const)("tells iOS each %s result once and leaves loading to its busy region", name => {
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  const host = hosts[name];
  show(host({ kind: "loading", title: "불러오는 중" }));
  expect(announce).not.toHaveBeenCalled();
  show(host({ kind: "error", title: "불러오지 못했어요", description: "연결을 확인해 주세요" }));
  show(host({ kind: "error", title: "불러오지 못했어요", description: "연결을 확인해 주세요" }));
  expect(announce.mock.calls).toEqual([["불러오지 못했어요. 연결을 확인해 주세요", { queue: false }]]);
  expect(tree!.root.findAllByType(View).filter(node => node.props.accessibilityLiveRegion === "assertive")).toHaveLength(1);
  show(host({ kind: "empty", title: "아직 기록이 없어요" }));
  expect(announce).toHaveBeenLastCalledWith("아직 기록이 없어요", { queue: true });
  show(host({ kind: "ready" }));
  expect(announce).toHaveBeenCalledTimes(2);
});

it.each(["ScreenLayout", "CompositionLayout"] as const)("keeps a Notice beside the %s state to its own copy", name => {
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  show(hosts[name]({ kind: "empty", title: "결과가 없어요" }, <Notice announcement="polite" title="오프라인이에요" />));
  expect(announce.mock.calls.map(([text]) => text).sort()).toEqual(["결과가 없어요", "오프라인이에요"].sort());
});

it("reads one failure when a list and the detail over it fail with the same copy", () => {
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  const failed = { kind: "error", title: "불러오지 못했어요" } as const;
  const screen = (open: boolean) => <ListDetailScreen title="목록" state={failed} list={null} back={{ label: "뒤로", onAction: () => {} }}
    {...(open ? { detail: { title: "상세", state: failed, content: null } } : {})} />;
  show(screen(true));
  expect(announce).toHaveBeenCalledTimes(1);
  show(screen(false));
  expect(announce).toHaveBeenCalledTimes(2);
  show(screen(true)); show(screen(false));
  expect(announce).toHaveBeenCalledTimes(3);
});

it("leaves Android to the live region", () => {
  Platform.OS = "android";
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  show(hosts.CompositionLayout({ kind: "error", title: "불러오지 못했어요" }));
  expect(announce).not.toHaveBeenCalled();
});

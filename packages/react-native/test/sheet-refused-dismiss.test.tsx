import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";

// A controlled Sheet whose owner refuses a drag-to-close (an unsaved-input question, sheet.md "저장하지 않은 입력")
// must spring back to its resting place instead of staying where the finger released it (2026-12-07 Utilverse).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => tree?.unmount());
  tree = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function dragPastThreshold(onOpenChange: (open: boolean) => void) {
  act(() => {
    tree = create(
      <HjmNativeProvider reducedMotion>
        <Sheet open title="Edit" closeLabel="Close" onOpenChange={onOpenChange}><View /></Sheet>
      </HjmNativeProvider>,
    );
  });
  const dialog = tree!.root.findAllByType(Animated.View).find((node) => node.props.role === "dialog")!;
  const zone = tree!.root.findAllByType(View).find((node) => typeof node.props.onMoveShouldSetResponder === "function")!;
  act(() => dialog.props.onLayout({ nativeEvent: { layout: { height: 600 } } }));
  expect(zone.props.onMoveShouldSetResponder({}, { dy: 200, dx: 0 })).toBe(true);
  act(() => { zone.props.onResponderGrant(); zone.props.onResponderRelease({}, { dy: 0, vy: 0 }); });
}

it("springs a refused drag-to-close back once the owner keeps the sheet open", () => {
  vi.useFakeTimers();
  const back = vi.spyOn(Animated.Value.prototype, "setValue");
  const refuse = vi.fn();
  dragPastThreshold(refuse);
  expect(refuse).toHaveBeenCalledWith(false, { reason: "swipe" });
  back.mockClear(); // still asking: the owner has until the next task to close it
  act(() => { vi.runOnlyPendingTimers(); });
  // Reduced motion returns at once; the sheet is back at its place either way.
  expect(back).toHaveBeenCalledWith(0);
});

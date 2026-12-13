// Presenting an overlay takes focus from a text input under it (2026-12-13): iOS restored a field's first responder
// and keyboard when a Modal closed (a DatePicker opened from a focused field brought the keyboard back), and inside a
// region nothing resigned it. OverlayPresenter owns this for Sheet, Dialog, AlertDialog, Menu and ImageViewer.
import { createElement, Fragment, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Keyboard } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { Sheet } from "../src/overlays.js";
import { OverlayRegion } from "../src/overlay-region.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

vi.mock("react-native-teleport", () => ({
  PortalProvider: ({ children }: { children: ReactNode }) => createElement(Fragment, null, children),
  PortalHost: (props: Readonly<Record<string, unknown>>) => createElement("PortalHost", props),
  Portal: ({ children }: { children?: ReactNode }) => createElement("Portal", null, children),
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; vi.restoreAllMocks(); });

const sheet = (open: boolean) => <Sheet open={open} title="Sheet" closeLabel="Close"><Text>Body</Text></Sheet>;
const render = (node: ReactNode) => act(() => {
  if (renderer) renderer.update(<HjmNativeProvider reducedMotion>{node}</HjmNativeProvider>);
  else renderer = create(<HjmNativeProvider reducedMotion>{node}</HjmNativeProvider>,
    { createNodeMock: () => ({ measureInWindow: (callback: (...frame: number[]) => void) => callback(0, 0, 800, 600) }) });
});

it.each([
  ["a window-level Modal", (node: ReactNode) => node],
  ["a region's contained layer", (node: ReactNode) => <OverlayRegion safeAreaInsets={{ top: 0, right: 0, bottom: 0, left: 0 }}>{node}</OverlayRegion>],
] as const)("blurs the focused input once when an overlay presents through %s", (_site, wrap) => {
  const dismiss = vi.spyOn(Keyboard, "dismiss");
  render(wrap(sheet(false)));
  expect(dismiss).not.toHaveBeenCalled();
  render(wrap(sheet(true)));
  expect(dismiss).toHaveBeenCalledTimes(1);
  render(wrap(sheet(true)));
  expect(dismiss).toHaveBeenCalledTimes(1);
});

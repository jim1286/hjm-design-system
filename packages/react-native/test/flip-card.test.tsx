// FlipCard (beta, 2026-12-08): controlled face, the hidden face out of touch and reading, reduced motion without a
// turn, and the non-pressable form. Node renderer: the turn itself (native driver, perspective, Android drawing) is
// device-only; here the styles carry the interpolation the native driver would run.
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { resolveFlipCardFaceFrame } from "@hjmds/design-contracts/components/flip-card";
import { FlipCard, type FlipCardProps } from "../src/flip-card.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Text } from "../src/primitives.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });

const base: FlipCardProps = {
  face: "front", onFaceChange: () => undefined, label: "Card 3 of 20", faceLabels: { front: "Question", back: "Answer" },
  flipHint: "Shows the other side", front: <Text>Capital of France?</Text>, back: <Text>Paris</Text>,
};
const element = (props: Partial<FlipCardProps>, reducedMotion = false) =>
  <HjmNativeProvider reducedMotion={reducedMotion} theme="light"><FlipCard {...base} {...props} /></HjmNativeProvider>;
function render(props: Partial<FlipCardProps> = {}, reducedMotion = false) {
  act(() => { tree = create(element(props, reducedMotion)); });
  return tree!;
}
const animatedView: string = "AnimatedView";
const faces = (root: ReactTestRenderer) => root.root.findAll((node) => node.type === animatedView && node.props.importantForAccessibility !== undefined);
const flat = (node: ReactTestInstance) => (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

it("asks for the other face when pressed and announces the face as its value", () => {
  const change = vi.fn();
  const root = render({ onFaceChange: change });
  const button = root.root.findByType(Pressable);
  expect(button.props).toMatchObject({ accessibilityRole: "button", accessibilityLabel: "Card 3 of 20", accessibilityHint: "Shows the other side", accessibilityValue: { text: "Question" } });
  act(() => button.props.onPress());
  expect(change).toHaveBeenCalledWith("back");
  act(() => root.update(element({ face: "back", onFaceChange: change })));
  expect(root.root.findByType(Pressable).props.accessibilityValue).toEqual({ text: "Answer" });
  act(() => root.root.findByType(Pressable).props.onPress());
  expect(change).toHaveBeenLastCalledWith("front");
});

it("keeps both faces mounted but takes the hidden one out of touch and reading", () => {
  const root = render({ face: "back" });
  const [front, back] = faces(root);
  expect(front!.props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
  expect(back!.props).toMatchObject({ pointerEvents: "auto", accessibilityElementsHidden: false, importantForAccessibility: "auto" });
  expect(root.root.findAllByType(Text).map((node) => node.props.children)).toEqual(["Capital of France?", "Paris"]);
});

it("turns with perspective, and only swaps opacity under reduced motion", () => {
  const turning = render();
  const transform = flat(faces(turning)[0]!).transform as Record<string, unknown>[];
  expect(transform[0]).toEqual({ perspective: 1000 });
  expect(Object.keys(transform[1]!)).toEqual(["rotateY"]);
  expect(Object.keys((flat(faces(render({ axis: "vertical" }))[1]!).transform as Record<string, unknown>[])[1]!)).toEqual(["rotateX"]);
  const reduced = render({}, true);
  for (const face of faces(reduced)) expect(flat(face).transform).toBeUndefined();
});

it("maps one angle to both faces without relying on back-face culling", () => {
  expect(resolveFlipCardFaceFrame(0, "front")).toEqual({ rotate: 0, opacity: 1 });
  expect(resolveFlipCardFaceFrame(0, "back")).toEqual({ rotate: 180, opacity: 0 });
  expect(resolveFlipCardFaceFrame(120, "front").opacity).toBe(0);
  expect(resolveFlipCardFaceFrame(180, "back")).toEqual({ rotate: 360, opacity: 1 });
});

it("announces the new face on iOS only when it changes", () => {
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibility");
  const os = Platform.OS;
  (Platform as { OS: string }).OS = "ios";
  try {
    const root = render();
    expect(announce).not.toHaveBeenCalled();
    act(() => root.update(element({ face: "back" })));
    expect(announce).toHaveBeenCalledWith("Answer");
  } finally { (Platform as { OS: string }).OS = os; }
});

it("is a plain group when the faces hold their own controls", () => {
  const root = render({ pressToFlip: false, flipHint: undefined as never });
  expect(root.root.findAllByType(Pressable)).toHaveLength(0);
  const group = root.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "Card 3 of 20")[0]!;
  expect(group.props.accessibilityRole).toBeUndefined();
});

it("ignores presses when disabled or inactive", () => {
  for (const props of [{ disabled: true }, { active: false }]) {
    const root = render(props);
    const button = root.root.findByType(Pressable);
    expect(button.props.disabled).toBe(true);
    expect(button.props.accessibilityState).toEqual({ disabled: true });
  }
});

it("sizes by the taller face or a fixed ratio, and validates its inputs", () => {
  const tallest = render();
  const row = tallest.root.findByType(Pressable);
  expect(flat(row)).toMatchObject({ flexDirection: "row", direction: "ltr" });
  expect(flat(faces(tallest)[1]!)).toMatchObject({ width: "100%", marginLeft: "-100%" });
  const ratio = render({ sizing: "ratio", aspectRatio: "landscape" });
  expect(flat(ratio.root.findByType(Pressable))).toMatchObject({ aspectRatio: 4 / 3 });
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => render({ sizing: "ratio" })).toThrow(/aspectRatio/);
  expect(() => render({ flipHint: undefined as never })).toThrow(/flipHint/);
  expect(() => render({ faceLabels: { front: "", back: "Answer" } })).toThrow(TypeError);
  spy.mockRestore();
});

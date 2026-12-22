import { act, create } from "react-test-renderer";
import { StyleSheet, View } from "react-native";
import { expect, it, vi } from "vitest";
vi.mock("react-native-svg", async (importOriginal) => {
  const { View } = await import("react-native");
  return { ...(await importOriginal<Record<string, unknown>>()), default: View, Path: View, Rect: View, G: View, Line: View, Circle: View, Text: View };
});
import { ProportionBar } from "../src/proportion-bar.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// 2026-12-23: a white part had an outline in the bar and an invisible swatch in the legend.
it("ProportionBar outlined draws the same line around its legend swatches", () => {
  const swatches = (outlined: boolean) => {
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<HjmNativeProvider theme="light"><ProportionBar label="승률" emptyLabel="없음" outlined={outlined} segments={[{ id: "a", label: "홈", value: 6, color: "#FFFFFF" }, { id: "b", label: "원정", value: 4, color: "#112233" }]} /></HjmNativeProvider>); });
    const found = tree.root.findAllByType(View).map(node => StyleSheet.flatten(node.props.style) as Record<string, unknown>).filter(style => style?.width === style?.height && typeof style?.width === "number" && style?.backgroundColor !== undefined);
    act(() => tree.unmount());
    return found;
  };
  expect(swatches(false).map(style => style.borderWidth)).toEqual([undefined, undefined]);
  for (const style of swatches(true)) { expect(style.borderWidth).toBe(1); expect(style.borderColor).not.toBe(style.backgroundColor); }
  expect(swatches(true)).toHaveLength(2);
});

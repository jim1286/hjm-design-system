import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet } from "react-native";
import { afterEach, expect, it } from "vitest";
import { rangeBarRecipe } from "@hjmds/design-contracts/components/range-bar";
import { HjmNativeProvider } from "../src/provider.js";
import { RangeBar, type RangeBarProps } from "../src/range-bar.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
function render(props: Partial<RangeBarProps> = {}, direction: "ltr" | "rtl" = "ltr") {
  act(() => { tree = create(<HjmNativeProvider theme="light" direction={direction}><RangeBar label="월요일, 최저 2도, 최고 6도" domain={{ min: 0, max: 8 }} low={2} high={6} {...props} /></HjmNativeProvider>); });
  const host = (match: (props: Record<string, unknown>) => boolean) => tree!.root.findAll((node) => typeof node.type === "string" && match(node.props));
  const style = (node: { props: Record<string, unknown> } | undefined) => (StyleSheet.flatten(node?.props.style as never) ?? {}) as Record<string, unknown>;
  return { root: host(({ accessibilityRole }) => accessibilityRole === "image")[0]!, part: (id: string) => host(({ testID }) => testID === `hjm-range-bar-${id}`)[0], style };
}

it("is one image named by the product's text", () => {
  const { root } = render();
  expect(root.props.accessible).toBe(true);
  expect(root.props.accessibilityLabel).toBe("월요일, 최저 2도, 최고 6도");
});
it("places by logical edges, so the scale turns round with the direction", () => {
  for (const direction of ["ltr", "rtl"] as const) {
    const { root, part, style } = render({ marker: 4 }, direction);
    expect(style(root).direction).toBe(direction);
    expect(style(part("span"))).toMatchObject({ start: "25%", end: "25%" });
    expect(style(part("fill"))).toMatchObject({ start: -rangeBarRecipe.cap, end: -rangeBarRecipe.cap });
    expect(style(part("marker"))).toMatchObject({ start: "50%" });
  }
});
it("keeps the height without a marker and draws the scale as a hairline", () => {
  const { root, part, style } = render();
  expect(part("marker")).toBeUndefined();
  expect(style(root).height).toBe(rangeBarRecipe.marker.size);
  expect(style(root).backgroundColor).toBeUndefined();
  expect(style(part("line")).height).toBe(rangeBarRecipe.line.width);
});

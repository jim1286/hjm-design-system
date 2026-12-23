import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { StyleSheet, View } from "react-native";
import { afterEach, expect, it } from "vitest";
import { listRecipe, sheetRecipe } from "@hjmds/design-contracts/recipes";
import { stroke } from "@hjmds/design-contracts/foundations";
import { List, ListRow } from "../src/data-display.js";
import { Sheet } from "../src/overlays.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";

// 2026-12-07 Utilverse sheets ("하단 시트 좀 어색한데"): the action-sheet composition is a small visible title and the
// options in a filled List that steps up from an elevated sheet's own colour.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => { act(() => { renderer?.unmount(); }); renderer = undefined; });

let colors: ReturnType<typeof useHjmNativeTheme>["colors"] | undefined;
function Probe() { colors = useHjmNativeTheme().colors; return null; }
function render(sheet: Readonly<{ titleVisibility?: "hidden" | "visible"; surface?: "canvas" | "elevated" }>, theme: "light" | "dark" = "light") {
  act(() => {
    renderer = create(<HjmNativeProvider theme={theme} reducedMotion><Probe />
      <Sheet open title="프로필 사진" closeLabel="닫기" {...sheet}>
        <List label="사진" appearance="filled"><ListRow title="새 사진 고르기" onPress={() => {}} /></List>
      </Sheet>
    </HjmNativeProvider>);
  });
  return renderer!;
}
const card = (tree: ReactTestRenderer) =>
  StyleSheet.flatten(tree.root.findAll((node) => node.type === View && node.props.accessibilityRole === "list")[0]!.props.style);
/** The HJM Text and the off-layout View that carry the header role (not the host text the HJM Text renders). */
const headers = (tree: ReactTestRenderer) => tree.root.findAll((node) => (node.type === Text || node.type === View) && node.props.accessibilityRole === "header");

it("keeps the title as the accessible name only by default", () => {
  const tree = render({});
  expect(headers(tree).map((node) => [node.type === Text, node.props.accessibilityLabel ?? node.props.children])).toEqual([[false, "프로필 사진"]]);
});

it("draws the title as one small start-aligned header line when asked", () => {
  const tree = render({ titleVisibility: "visible" });
  const visible = headers(tree);
  expect(visible.map((node) => [node.type === Text, node.props.children])).toEqual([[true, "프로필 사진"]]);
  expect(visible[0]!.props).toMatchObject({ variant: sheetRecipe.visibleTitle.textVariant, emphasis: sheetRecipe.visibleTitle.emphasis });
});

// 2026-12-08 no grey fill (Utilverse FLOW_QA_UX_IMPROVEMENTS C13 H1): the card on an elevated sheet keeps `surface`
// and is set off by a hairline border instead of the earlier `surfaceAlt` step. 2026-12-09: the same hairline wherever the
// ground is the card's own colour (the default light canvas is white like `surface`), and none where the ground differs.
it("draws a filled List's hairline exactly where its ground is the card's own colour", () => {
  const hairline = (theme: ReturnType<typeof useHjmNativeTheme>["colors"]) => ({
    borderColor: theme[listRecipe.appearances.filled.edge], borderWidth: stroke.subtle,
  });
  expect(card(render({ surface: "elevated" }))).toMatchObject({
    backgroundColor: colors![listRecipe.appearances.filled.raisedBackground],
    ...hairline(colors!),
  });
  expect(listRecipe.appearances.filled.raisedBackground).toBe("surface");
  act(() => { renderer?.unmount(); });
  // Default light: `bg` and `surface` are both white, so the canvas card needs its edge too.
  expect(colors!.bg).toBe(colors!.surface);
  expect(card(render({}))).toMatchObject({ backgroundColor: colors![listRecipe.appearances.filled.background], ...hairline(colors!) });
  act(() => { renderer?.unmount(); });
  // Default dark: the `surface` card already stands off the darker canvas, so no line is added.
  const dark = card(render({}, "dark"));
  expect(colors!.bg).not.toBe(colors!.surface);
  expect(dark.backgroundColor).toBe(colors![listRecipe.appearances.filled.background]);
  expect(dark.borderWidth).toBeUndefined();
});

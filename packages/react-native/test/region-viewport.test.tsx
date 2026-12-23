// Layout that read the window inside an OverlayRegion (2026-12-08): a Utilverse mini-app body is narrower/shorter than
// the window (here 300×450 under a 50pt host bar in the 800×600 mock window), and Grid/DescriptionList/StatisticGroup
// breakpoints, the FloatingActionButton's label cap and ToastRegion's sizes must follow the region, not the window.
// Outside a region nothing changes. The region frame comes from the node mock; no device layout is involved.
import { createElement, Fragment, type ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import type { ResolvedGridLayout } from "@hjmds/design-contracts/grid";
import { floatingActionButtonRecipe } from "@hjmds/design-contracts/components/floating-action-button";
import { toastRecipe } from "@hjmds/design-contracts/recipes";
import { DescriptionList, StatisticGroup } from "../src/data-display.js";
import { ToastRegion } from "../src/feedback.js";
import { FloatingActionButton } from "../src/floating-action-button.js";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { RecipeButton } from "../src/internal/recipe-button.js";
import { OverlayRegion } from "../src/overlay-region.js";
import { Grid, Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

vi.mock("react-native-teleport", () => ({
  PortalProvider: ({ children }: { children: ReactNode }) => createElement(Fragment, null, children),
  PortalHost: (props: Readonly<Record<string, unknown>>) => createElement("PortalHost", props),
  Portal: ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children),
}));

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let renderer: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

const region = { y: 50, width: 300, height: 450 };
const nodeMock = () => ({
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
    callback(0, region.y, region.width, region.height),
});

/** Renders `node` in the window, or in a measured region narrower and shorter than the window. */
function render(node: ReactNode, inRegion: boolean) {
  const body = inRegion
    ? <OverlayRegion safeAreaInsets={{ top: 0, right: 0, bottom: 0, left: 0 }}>{node}</OverlayRegion>
    : node;
  act(() => {
    renderer = create(<HjmNativeProvider reducedMotion theme="light">{body}</HjmNativeProvider>, { createNodeMock: nodeMock });
  });
  if (inRegion) {
    const root = renderer!.root.findAll((item) => item.type === View
      && (StyleSheet.flatten(item.props.style) as { overflow?: string } | undefined)?.overflow === "hidden")[0]!;
    act(() => root.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: region.width, height: region.height } } }));
  }
  return renderer!;
}
const flat = (node: ReactTestInstance) => StyleSheet.flatten(node.props.style) as Record<string, unknown>;
const widthOf = (label: string) =>
  flat(renderer!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === label)[0]!).width;

it("resolves Grid's breakpoint class from the region, and from the window outside one", () => {
  const layouts: ResolvedGridLayout[] = [];
  // Grid reports a layout once its width is known; the host answers with the width its parent gives it.
  const layOut = (width: number) => {
    const host = renderer!.root.findAll((node) => node.type === View && node.props.testID === "grid" && node.props.onLayout)[0]!;
    act(() => host.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 40 } } }));
  };
  const grid = (
    <Grid testID="grid" columns={{ compact: 1, medium: 3 }} onLayoutResolved={(layout) => { layouts.push(layout); }}>
      <Text>a</Text><Text>b</Text><Text>c</Text>
    </Grid>
  );
  render(grid, false);
  layOut(800);
  expect(layouts.at(-1)).toMatchObject({ windowClass: "medium", columns: 3 });
  act(() => renderer!.unmount());
  renderer = undefined;
  render(grid, true);
  layOut(region.width);
  expect(layouts.at(-1)).toMatchObject({ windowClass: "compact", columns: 1 });
});

it("sizes DescriptionList and StatisticGroup to the region before they measure themselves", () => {
  const description = (availableWidth?: number) => (
    <DescriptionList
      label="상세"
      {...(availableWidth === undefined ? {} : { availableWidth })}
      descriptor={{ columns: 2, items: [{ id: "a", label: "이름", value: "지민" }, { id: "b", label: "상태", value: "사용 중" }] }}
    />
  );
  const statistics = (availableWidth?: number) => (
    <StatisticGroup
      label="통계"
      {...(availableWidth === undefined ? {} : { availableWidth })}
      descriptor={{ columns: 4, items: ["a", "b", "c", "d"].map((id) => ({ id, label: id, value: "1" })) }}
    />
  );
  const measure = (node: ReactNode, inRegion: boolean, labels: readonly string[]) => {
    render(node, inRegion);
    const widths = labels.map(widthOf);
    act(() => renderer!.unmount());
    renderer = undefined;
    return widths;
  };
  const descriptionLabels = ["이름, 지민", "상태, 사용 중"];
  // Same as a list given the region's width explicitly, and different from the window-wide default.
  expect(measure(description(), true, descriptionLabels)).toEqual(measure(description(region.width), false, descriptionLabels));
  expect(measure(description(), false, descriptionLabels)).toEqual(measure(description(800), false, descriptionLabels));
  expect(measure(description(), true, descriptionLabels)).not.toEqual(measure(description(), false, descriptionLabels));

  const groupWidth = (inRegion: boolean, availableWidth?: number) => {
    render(statistics(availableWidth), inRegion);
    // Each cell receives its width as layoutStyle, with the group's label as its context.
    const widths = renderer!.root.findAll((node) => node.props.contextLabel === "통계" && typeof node.props.layoutStyle?.width === "number")
      .map((item) => item.props.layoutStyle.width as number);
    expect(widths).toHaveLength(4);
    act(() => renderer!.unmount());
    renderer = undefined;
    return widths;
  };
  expect(groupWidth(true)).toEqual(groupWidth(false, region.width));
  expect(groupWidth(false)).toEqual(groupWidth(false, 800));
  expect(groupWidth(true)).not.toEqual(groupWidth(false));
});

it("caps the FloatingActionButton label to the region's width", () => {
  const fab = (
    <FloatingActionButton descriptor={{ label: "새 기록", icon: { name: "add" } }} renderIcon={() => <View />}
      onContentClearanceChange={() => {}} />
  );
  render(fab, false);
  expect(flat(renderer!.root.findByType(RecipeButton)).maxWidth).toBe(800 - floatingActionButtonRecipe.margin * 2);
  act(() => renderer!.unmount());
  renderer = undefined;
  render(fab, true);
  expect(flat(renderer!.root.findByType(RecipeButton)).maxWidth).toBe(region.width - floatingActionButtonRecipe.margin * 2);
});

it("sizes ToastRegion's cards to the region and measures their room from the region's bottom", () => {
  const inset = toastRecipe.viewport.inset;
  const toasts = <ToastRegion placement="bottom" defaultToasts={[{ id: "saved", description: "저장했어요", closeLabel: "닫기" }]} />;
  const card = () => renderer!.root.findAll((node) => typeof node.props.availableHeight === "number" && typeof node.props.width === "number")[0]!;
  render(toasts, false);
  expect(card().props).toMatchObject({ width: 800 - inset * 2, availableHeight: 600 - inset * 2 });
  act(() => renderer!.unmount());
  renderer = undefined;

  render(toasts, true);
  // Before the toast viewport measures itself: the region's width, and the region's height between the insets.
  expect(card().props).toMatchObject({ width: region.width - inset * 2, availableHeight: region.height - inset * 2 });
  // Once measured, its window-space origin (here the region's top, from the node mock) is compared with the region's
  // window-space bottom (50 + 450), not the window's (600).
  const viewport = renderer!.root.findAll((node) => node.type === View && typeof node.props.onLayout === "function"
    && node.props.pointerEvents === "box-none")[0]!;
  act(() => viewport.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 280, height: 0 } } }));
  expect(card().props).toMatchObject({ width: 280, availableHeight: region.y + region.height - region.y - inset });
});

it("stacks Dialog and AlertDialog buttons by the region's width, and by the window's outside one", () => {
  // The mock window (800) is wide enough for side-by-side buttons; the region (300) is below both thresholds.
  const dialog = (
    <Dialog open title="저장할까요" closeLabel="닫기" primaryAction={{ label: "저장", onPress: () => {} }} secondaryAction={{ label: "취소", onPress: () => {} }}>
      <Text>본문</Text>
    </Dialog>
  );
  const dialogStacked = () => renderer!.root.findAll((node) => typeof node.props.stacked === "boolean" && typeof node.props.onAction === "function")[0]!.props.stacked;
  const dialogActionLabels = () => renderer!.root.findAllByType(Pressable)
    .map((node) => node.props.accessibilityLabel)
    .filter((label): label is string => label === "저장" || label === "취소");
  render(dialog, false);
  expect(dialogStacked()).toBe(false);
  expect(dialogActionLabels()).toEqual(["취소", "저장"]);
  act(() => renderer!.unmount());
  renderer = undefined;
  render(dialog, true);
  expect(dialogStacked()).toBe(true);
  expect(dialogActionLabels()).toEqual(["저장", "취소"]);
  act(() => renderer!.unmount());
  renderer = undefined;

  const alert = <AlertDialog open request={{ mode: "confirm", title: "삭제할까요", description: "되돌릴 수 없어요", confirmLabel: "삭제", cancelLabel: "취소" }} />;
  const alertDirection = () => flat(renderer!.root.findAll((node) => node.type === View
    && node.findAllByType(Pressable).length === 2 && flat(node).flexDirection !== undefined).at(-1)!).flexDirection;
  render(alert, false);
  expect(alertDirection()).toBe("row");
  act(() => renderer!.unmount());
  renderer = undefined;
  render(alert, true);
  expect(alertDirection()).toBe("column");
});

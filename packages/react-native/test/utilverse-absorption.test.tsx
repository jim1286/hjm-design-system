// 2026-12-07 Utilverse product patterns absorbed into HJM: each block asserts the public prop's contract-derived output.
import { Activity, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, Text as NativeText, View } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  counterBadgeRecipe,
  dialogRecipe,
  identityLinkRecipe,
  itemSummaryRecipe,
  listRowRecipe,
  quickActionsRecipe,
  resolveIconButtonDotOffset,
  statisticRecipe,
  toastRecipe,
} from "@hjmds/design-contracts/recipes";
import { stroke } from "@hjmds/design-contracts/foundations";
import { screenHeaderHeight, screenHeaderRecipe } from "@hjmds/design-contracts/screen-patterns";
import { Link } from "../src/actions.js";
import { CounterBadge, List, ListRow, StatisticGroup } from "../src/data-display.js";
import { ToastRegion } from "../src/feedback.js";
import { IdentityLink } from "../src/identity-link.js";
import { TextField } from "../src/inputs.js";
import { PhotoSourceSheet } from "../src/internal/photo-source-sheet.js";
import { ItemSummary } from "../src/item-summary.js";
import { NotificationBell } from "../src/notification-bell.js";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { QuickActions } from "../src/quick-actions.js";
import { EntryFocusBoundary, ScreenLayout } from "../src/screens.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
let colors: ReturnType<typeof useHjmNativeTheme>["colors"] | undefined;
function Probe() { colors = useHjmNativeTheme().colors; return null; }
const focused: string[] = [];
beforeEach(() => { focused.length = 0; });
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; vi.useRealTimers(); });
function render(node: ReactNode) {
  // Unmount the previous tree first: an open overlay left mounted keeps owning entry focus for later screens.
  if (tree) { const previous = tree; tree = undefined; act(() => previous.unmount()); }
  act(() => {
    tree = create(<HjmNativeProvider reducedMotion><Probe />{node}</HjmNativeProvider>, {
      createNodeMock: (element) => element.type === "TextInput"
        ? { focus: () => focused.push(String((element.props as { accessibilityLabel?: string }).accessibilityLabel)), isFocused: () => false }
        : {},
    });
  });
  return tree!;
}
const flat = (style: unknown) => (StyleSheet.flatten((typeof style === "function" ? style({ pressed: false }) : style) as never) ?? {}) as Record<string, unknown>;
const byLabel = (label: string) => tree!.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.type !== "string");

it("ToastRegion topOffset moves a top region below a fixed header without faking the safe area", () => {
  expect(screenHeaderHeight).toBe(screenHeaderRecipe.minHeight + screenHeaderRecipe.paddingVertical * 2);
  render(<ToastRegion placement="top" safeAreaInsets={{ top: 20 }} topOffset={screenHeaderHeight} accessibilityLabel="알림" defaultToasts={[{ id: "a", description: "저장했어요", closeLabel: "닫기" }]} />);
  const viewport = tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "알림")[0]!;
  expect(flat(viewport.props.style).top).toBe(toastRecipe.viewport.inset + 20 + screenHeaderHeight);
  expect(() => render(<ToastRegion topOffset={-1} />)).toThrow(RangeError);
});

it("a top ToastRegion starts its toasts under the header of the ScreenLayout inside it, not one under a bottom region", () => {
  const toast = [{ id: "a", description: "나만 보기로 바꿨어요", closeLabel: "닫기" }];
  // Window positions: the region at the window top, the screen under a 20pt status bar.
  const mount = (node: ReactNode) => {
    if (tree) { const previous = tree; tree = undefined; act(() => previous.unmount()); }
    act(() => {
      tree = create(<HjmNativeProvider reducedMotion>{node}</HjmNativeProvider>, {
        createNodeMock: (element) => ({
          measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
            callback(0, (element.props as { testID?: string }).testID === "screen" ? 20 : 0, 390, 800),
        }),
      });
    });
  };
  const viewportTop = () => flat(tree!.root.findAll((node) => node.type === View && node.props.accessibilityLabel === "알림")[0]!.props.style).top;
  const layoutAll = (bodyY: number) => {
    // Every measured view lays out: the region, the screen root and the body, which begins where header and notice end.
    for (const node of tree!.root.findAll((candidate) => typeof candidate.type === "string" && typeof candidate.props.onLayout === "function")) {
      act(() => node.props.onLayout({ nativeEvent: { layout: { x: 0, y: bodyY, width: 390, height: 600 } } }));
    }
  };
  const screen = (header: boolean, mode: "visible" | "hidden" = "visible") => (
    <ToastRegion placement="top" safeAreaInsets={{ top: 20 }} accessibilityLabel="알림" defaultToasts={toast}>
      <Activity mode={mode}><ScreenLayout testID="screen" title="미니앱 정보" titleVisibility={header ? "visible" : "hidden"}><NativeText>본문</NativeText></ScreenLayout></Activity>
    </ToastRegion>
  );
  mount(screen(true));
  // Before anything is measured the region keeps the safe area.
  expect(viewportTop()).toBe(toastRecipe.viewport.inset + 20);
  // The header ends 64pt into the screen, which starts at window y 20: toasts start at 84.
  layoutAll(64);
  expect(viewportTop()).toBe(toastRecipe.viewport.inset + 84);
  // A hidden Activity takes the edge back. Shown again its layout is the same, so no onLayout says it a second time.
  for (const [mode, edge] of [["hidden", 20], ["visible", 84]] as const) {
    act(() => tree!.update(<HjmNativeProvider reducedMotion>{screen(true, mode)}</HjmNativeProvider>));
    expect(viewportTop()).toBe(toastRecipe.viewport.inset + edge);
  }
  // No header (the body starts at the screen top): back on the safe area.
  layoutAll(0);
  expect(viewportTop()).toBe(toastRecipe.viewport.inset + 20);
  // The screen leaves: its header no longer counts.
  layoutAll(64);
  act(() => tree!.update(<HjmNativeProvider reducedMotion><ToastRegion placement="top" safeAreaInsets={{ top: 20 }} accessibilityLabel="알림" defaultToasts={toast} /></HjmNativeProvider>));
  expect(viewportTop()).toBe(toastRecipe.viewport.inset + 20);

  // A bottom region keeps its screens to itself (overlays set the same null reporter): its header moves nothing.
  mount(
    <ToastRegion placement="top" safeAreaInsets={{ top: 20 }} accessibilityLabel="알림" defaultToasts={toast}>
      <ToastRegion placement="bottom"><ScreenLayout testID="screen" title="실행"><NativeText>본문</NativeText></ScreenLayout></ToastRegion>
    </ToastRegion>,
  );
  layoutAll(64);
  expect(viewportTop()).toBe(toastRecipe.viewport.inset + 20);
});

it("PhotoSourceSheet runs onRemove after the sheet closes and requires the remove label", () => {
  const labels = { title: "프로필 사진", library: "새 사진 고르기", camera: "사진 찍기", cancel: "닫기", remove: "사진 지우기" };
  const onRemove = vi.fn(), onSelect = vi.fn(), onOpenChange = vi.fn();
  render(<PhotoSourceSheet open labels={labels} appearance="filled" surface="elevated" cameraAvailable={false} onOpenChange={onOpenChange} onSelect={onSelect} onRemove={onRemove} />);
  const remove = tree!.root.findAll((node) => node.type === ListRow && node.props.title === "사진 지우기")[0]!;
  expect(remove.props).toMatchObject({ tone: "danger", leadingIcon: { presentation: "glyph" } });
  // The destructive row stands in its own filled card.
  expect(tree!.root.findAll((node) => node.props.appearance === "filled" && node.props.label === "사진 지우기").length).toBeGreaterThan(0);
  act(() => { remove.props.onPress(); });
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(onRemove).not.toHaveBeenCalled();
  const sheet = tree!.root.findAll((node) => typeof node.props.onDismissComplete === "function")[0]!;
  act(() => { sheet.props.onDismissComplete({ reason: "programmatic" }); });
  expect(onRemove).toHaveBeenCalledOnce();
  expect(onSelect).not.toHaveBeenCalled();
  const { remove: _unused, ...withoutRemove } = labels;
  expect(() => render(<PhotoSourceSheet open labels={withoutRemove} onOpenChange={() => {}} onSelect={() => {}} onRemove={() => {}} />)).toThrow(TypeError);
});

it("CounterBadge dot draws a named dot of dotSize and NotificationBell places it on the glyph corner", () => {
  render(<CounterBadge count={3} dot accessibilityLabel="새 알림" variant="floating" />);
  const dot = tree!.root.findAll((node) => node.props.testID === "hjm-counter-badge-dot")[0]!;
  expect(flat(dot.props.style)).toMatchObject({ width: counterBadgeRecipe.dotSize, height: counterBadgeRecipe.dotSize });
  expect(dot.props.accessibilityLabel).toBe("새 알림");
  expect(() => render(<CounterBadge count={3} dot />)).toThrow(TypeError);
  render(<CounterBadge count={0} dot accessibilityLabel="새 알림" />);
  expect(tree!.root.findAll((node) => node.props.testID === "hjm-counter-badge-dot")).toHaveLength(0);

  render(<NotificationBell label="알림, 읽지 않음" count={5} indicator="dot" icon={<NativeText>bell</NativeText>} onPress={() => {}} />);
  const placed = tree!.root.findAll((node) => node.props.testID === "hjm-counter-badge-dot")[0]!;
  expect(placed.findAll((node) => node.type === NativeText)).toHaveLength(0);
  const anchor = tree!.root.findAll((node) => node.type === View && flat(node.props.style).position === "absolute" && node.findAll((child) => child.props.testID === "hjm-counter-badge-dot").length > 0)[0]!;
  const expected = resolveIconButtonDotOffset("small");
  expect(flat(anchor.props.style)).toMatchObject({ top: expected.blockStart, end: expected.inlineEnd });
  expect(tree!.root.findAll((node) => node.type === NativeText && node.props.children === "5")).toHaveLength(0);
});

it("Link takes the neutral tone and the small label size", () => {
  render(<Link descriptor={{ label: "원본 보기", destination: { kind: "internal", href: "/x" } }} onNavigate={() => {}} tone="neutral" size="small" />);
  const label = tree!.root.findAll((node) => node.props.variant === "label" && node.props.children === "원본 보기")[0]!;
  expect(flat(label.props.style).color).toBe(colors!.textBody);
});

it("IdentityLink is one profile button with a decorative avatar at the recipe size and the suffix outside it", () => {
  const onPress = vi.fn(), sizes: number[] = [];
  render(<IdentityLink name="지민" suffix="2일 전" action={{ label: "지민 프로필 보기", onPress }} renderAvatar={({ size }) => { sizes.push(size); return <View />; }} />);
  expect(sizes.at(-1)).toBe(identityLinkRecipe.avatarSize);
  const target = tree!.root.findAll((node) => node.type === Pressable && node.props.accessibilityLabel === "지민 프로필 보기")[0]!;
  expect(target.props).toMatchObject({ accessibilityRole: "button", hitSlop: { top: identityLinkRecipe.hitSlopBlock, bottom: identityLinkRecipe.hitSlopBlock } });
  expect(target.findAll((node) => node.type === NativeText && node.props.children === "· 2일 전")).toHaveLength(0);
  expect(tree!.root.findAll((node) => node.type === NativeText && node.props.children === "· 2일 전")).toHaveLength(1);
  act(() => { target.props.onPress({ stopPropagation() {} }); });
  expect(onPress).toHaveBeenCalledOnce();
  expect(() => render(<IdentityLink name=" " action={{ label: "x", onPress }} renderAvatar={() => null} />)).toThrow(TypeError);
});

it("StatisticGroup inline is one wrapping line; an action makes every item 44 tall", () => {
  const items = [{ id: "users", label: "써본 사람", value: "7" }, { id: "followers", label: "팔로워", value: "5" }];
  const open = vi.fn();
  render(<StatisticGroup label="프로필" arrangement="inline" descriptor={{ items }}
    getItemAction={(item) => item.id === "followers" ? { onPress: open, accessibilityLabel: "팔로워 5명 보기" } : undefined} />);
  const list = tree!.root.findAll((node) => node.type === View && node.props.accessibilityRole === "list")[0]!;
  expect(flat(list.props.style)).toMatchObject({ flexDirection: "row", flexWrap: "wrap", columnGap: statisticRecipe.group.inline.columnGap });
  const button = byLabel("팔로워 5명 보기").find((node) => node.type === Pressable)!;
  expect(flat(button.props.style).minHeight).toBe(44);
  const plain = tree!.root.findAll((node) => node.type === View && node.props.accessible === true && node.props.accessibilityLabel === "써본 사람, 7")[0]!;
  expect(flat(plain.props.style).minHeight).toBe(44);
  act(() => { button.props.onPress(); });
  expect(open).toHaveBeenCalledOnce();
  expect(() => render(<StatisticGroup label="x" descriptor={{ items }} getItemAction={() => undefined} />)).toThrow(TypeError);
});

it("QuickActions draws 2-4 equal tiles with busy and selected state", () => {
  const like = vi.fn(), sizes: number[] = [];
  render(<QuickActions label="미니앱 동작" actions={[
    { id: "like", label: "좋아요", accessibilityLabel: "좋아요 취소", selected: true, onPress: like, renderIcon: ({ size }) => { sizes.push(size); return <View />; } },
    { id: "home", label: "홈에 추가", loading: true, onPress: () => {}, renderIcon: () => <View /> },
  ]} />);
  expect(sizes.at(-1)).toBe(quickActionsRecipe.icon.size);
  const tile = byLabel("좋아요 취소").find((node) => node.type === Pressable)!;
  expect(tile.props.accessibilityState).toMatchObject({ selected: true, busy: false });
  expect(flat(tile.props.style)).toMatchObject({ minHeight: quickActionsRecipe.tile.minHeight, backgroundColor: colors!.surface });
  expect(byLabel("홈에 추가").find((node) => node.type === Pressable)!.props).toMatchObject({ disabled: true, accessibilityState: { busy: true } });
  expect(() => render(<QuickActions label="x" actions={[{ id: "a", label: "a", onPress() {}, renderIcon: () => null }]} />)).toThrow(RangeError);
});

it("QuickActions tiles and a filled List keep the sheet's surface and draw a hairline border on an elevated overlay", () => {
  // 2026-12-08 no grey fill (FLOW_QA_UX_IMPROVEMENTS C13 H1): on a raised overlay the card is set off by a line.
  render(<Dialog closeLabel="닫기" defaultOpen title="t" surface="elevated">
    <QuickActions label="더보기" actions={[
      { id: "home", label: "홈에서 빼기", onPress() {}, renderIcon: () => <View /> },
      { id: "share", label: "공유하기", onPress() {}, renderIcon: () => <View /> },
    ]} />
    <List label="목록" appearance="filled"><ListRow title="신고하기" /></List>
  </Dialog>);
  const tile = byLabel("공유하기").find((node) => node.type === Pressable)!;
  expect(flat(tile.props.style)).toMatchObject({ backgroundColor: colors!.surface, borderColor: colors!.border, borderWidth: stroke.subtle });
  const list = tree!.root.findAll((node) => node.props.accessibilityRole === "list" && node.props.accessibilityLabel === "목록" && typeof node.type !== "string")[0]!;
  expect(flat(list.props.style)).toMatchObject({ backgroundColor: colors!.surface, borderColor: colors!.border, borderWidth: stroke.subtle });
});

it("ItemSummary makes the title the page header and the origin a link", () => {
  const openOrigin = vi.fn(), artwork: number[] = [];
  render(<ItemSummary title="물 마시기" description="하루 물 기록" renderArtwork={({ size }) => { artwork.push(size); return <View />; }}
    origin={{ label: "지민의 물 기록에서 리믹스", onPress: openOrigin, renderIcon: () => <View /> }} />);
  expect(artwork.at(-1)).toBe(itemSummaryRecipe.artworkSize);
  const title = tree!.root.findAll((node) => node.props.accessibilityRole === "header" && node.props.children === "물 마시기")[0]!;
  expect(title.props).toMatchObject({ variant: "title", numberOfLines: 2 });
  const origin = byLabel("지민의 물 기록에서 리믹스").find((node) => node.type === Pressable)!;
  expect(origin.props.accessibilityRole).toBe("link");
  act(() => { origin.props.onPress(); });
  expect(openOrigin).toHaveBeenCalledOnce();
});

it("ListRow leadingIcon draws a flat colour plate or a danger glyph and refuses leading together", () => {
  const glyphs: { color: string; size: number }[] = [];
  render(<ListRow title="알림" leadingIcon={{ color: "#3478F6", render: (props) => { glyphs.push(props); return <View />; } }} />);
  const plate = tree!.root.findAll((node) => node.props.testID === "hjm-list-row-leading-icon")[0]!;
  expect(flat(plate.props.style)).toMatchObject({ backgroundColor: "#3478F6", width: listRowRecipe.leadingIcon.plate.size });
  expect(glyphs.at(-1)).toMatchObject({ color: listRowRecipe.leadingIcon.plate.content, size: listRowRecipe.leadingIcon.plate.glyphSize });
  render(<ListRow title="신고하기" tone="danger" leadingIcon={{ presentation: "glyph", render: (props) => { glyphs.push(props); return <View />; } }} />);
  expect(glyphs.at(-1)).toMatchObject({ color: colors!.danger, size: listRowRecipe.leadingIcon.glyph.size });
  expect(() => render(<ListRow title="x" leading={<View />} leadingIcon={{ render: () => null }} />)).toThrow(TypeError);
});

it.each(["dialog", "alert"] as const)("%s surface=elevated paints the surface without an outline", (kind) => {
  const request = { mode: "confirm" as const, title: "공개할까요?", description: "모두가 볼 수 있어요", confirmLabel: "공개", cancelLabel: "닫기", fallbackErrorMessage: "실패", onConfirm: async () => {} };
  const node = (surface?: "elevated") => kind === "dialog"
    ? <Dialog open title="공개" closeLabel="닫기" {...(surface ? { surface } : {})}><NativeText>본문</NativeText></Dialog>
    : <AlertDialog open request={request} {...(surface ? { surface } : {})} />;
  // The card is the host view that carries the size recipe's maxWidth (Dialog draws it in an Animated.View).
  const card = () => tree!.root.findAll((n) => typeof n.type === "string" && flat(n.props.style).maxWidth !== undefined && flat(n.props.style).backgroundColor !== undefined)[0]!;
  render(node("elevated"));
  expect(flat(card().props.style)).toMatchObject({ backgroundColor: colors!.surface, borderWidth: 0 });
  act(() => tree!.unmount()); tree = undefined;
  render(node());
  expect(flat(card().props.style)).toMatchObject({ backgroundColor: colors!.bg, borderWidth: dialogRecipe.content.borderWidth });
});

it("EntryFocusBoundary keeps an embedded screen's field from taking entry focus", () => {
  vi.useFakeTimers();
  const render = (node: ReactNode) => act(() => {
    if (tree) { tree.unmount(); tree = undefined; }
    tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>, {
      createNodeMock: (element) => element.type === "TextInput"
        ? { focus: () => focused.push(String((element.props as { accessibilityLabel?: string }).accessibilityLabel)), isFocused: () => false }
        : {},
    });
  });
  render(<ScreenLayout title="초안"><EntryFocusBoundary><ScreenLayout title="미리보기"><TextField label="이름" /></ScreenLayout></EntryFocusBoundary></ScreenLayout>);
  act(() => { vi.runAllTimers(); });
  expect(focused).toEqual([]);
  render(<ScreenLayout title="초안"><TextField label="이름" /></ScreenLayout>);
  act(() => { vi.runAllTimers(); });
  expect(focused).toEqual(["이름"]);
});

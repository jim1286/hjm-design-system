import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Pressable, StyleSheet, Text as NativeText, View } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { overlayMotion } from "@hjmds/design-contracts/foundations";
import { commentThreadRecipe } from "@hjmds/design-contracts/screen-patterns";
import { bottomNavigationRecipe, sheetRecipe, skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { Button } from "../src/actions.js";
import { Avatar } from "../src/data-display.js";
import { BottomNavigation, Menu } from "../src/navigation.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { CommentThreadRow } from "../src/screen-flows.js";
import { CompositionLayout, ScreenLayout } from "../src/screens.js";
import { ShareSheet } from "../src/share-sheet.js";
import { Calendar } from "../src/calendar.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });
const show = (node: React.ReactNode, provider: Readonly<{ theme?: "light" | "dark"; reducedMotion?: boolean; safeAreaInsets?: Readonly<{ top?: number; right?: number; bottom?: number; left?: number }> }> = {}) => act(() => {
  const ui = <HjmNativeProvider reducedMotion={false} {...provider}>{node}</HjmNativeProvider>;
  if (tree) tree.update(ui); else tree = create(ui);
});
const flat = (style: unknown) => StyleSheet.flatten(style as never) as Record<string, any>;
const host = (testID: string) => tree!.root.findAll(node => typeof node.type === "string" && node.props.testID === testID);
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe.each([["ScreenLayout", ScreenLayout], ["CompositionLayout", CompositionLayout]] as const)("%s placeholder timing", (_name, Layout) => {
  const { delay, minimum } = skeletonRecipe.timing;
  const view = (kind: "loading" | "ready" | "error") => <Layout title="목록" state={kind === "ready" ? { kind } : { kind, title: kind === "error" ? "불러오지 못했어요" : "불러오는 중" }}
    loadingPlaceholder={<View testID="shape" />}><View testID="content" /></Layout>;
  const busy = () => tree!.root.findAll(node => typeof node.type === "string" && node.props.accessibilityRole === "progressbar")[0];
  it("never shows the placeholder when the content is quick, but announces it", () => {
    show(view("loading"));
    expect(flat(busy()!.props.style).opacity.current).toBe(0);
    expect(busy()!.props).toMatchObject({ accessibilityLabel: "불러오는 중", accessibilityState: { busy: true } });
    pass(delay - 1); show(view("ready"));
    expect(host("shape")).toHaveLength(0); expect(host("content")).toHaveLength(1);
  });
  it("keeps a shown placeholder for its minimum, then hands over to the content", () => {
    show(view("loading")); pass(delay);
    expect(flat(busy()!.props.style).opacity.current).toBe(1);
    pass(50); show(view("ready"));
    expect(host("shape")).toHaveLength(1); expect(host("content")).toHaveLength(0);
    pass(minimum - 51); expect(host("content")).toHaveLength(0);
    pass(1); expect(host("content")).toHaveLength(1); expect(host("shape")).toHaveLength(0);
  });
  it("does not hold an error back, and mounts the content once through the crossfade", () => {
    show(view("loading")); pass(delay + 10); show(view("error"));
    expect(host("shape")).toHaveLength(0);
    show(view("loading")); pass(delay);
    act(() => busy()!.props.onLayout({ nativeEvent: { layout: { x: 16, y: 20, width: 300, height: 200 } } }));
    // Hold the crossfade open to see both layers.
    let finish: (() => void) | undefined;
    vi.spyOn(Animated, "timing").mockImplementation((() => ({ start: (done?: (result: { finished: boolean }) => void) => { finish = () => done?.({ finished: true }); }, stop: () => undefined })) as never);
    pass(minimum); show(view("ready"));
    const content = host("content")[0]!;
    expect(flat(host("hjm-placeholder-leaving")[0]!.props.style)).toMatchObject({ position: "absolute", left: 16, top: 20, width: 300, height: 200 });
    act(() => finish!());
    expect(host("hjm-placeholder-leaving")).toHaveLength(0); expect(host("content")[0]).toBe(content);
  });
});

describe("overlays opened and closed quickly", () => {
  const pending = () => {
    const running: Array<{ value: unknown; stopped: boolean; finish(): void }> = [];
    const start = (value: any, configuration: any) => {
      const entry = { value, stopped: false, finish() {} };
      return { start: (done?: (result: { finished: boolean }) => void) => { running.push(entry); entry.finish = () => { value.setValue(configuration.toValue); done?.({ finished: true }); }; }, stop: () => { entry.stopped = true; } };
    };
    vi.spyOn(Animated, "timing").mockImplementation(start as never);
    vi.spyOn(Animated, "spring").mockImplementation(start as never);
    return running;
  };
  it("Menu closes over its exit and a reopened one keeps its items", () => {
    const menu = (open: boolean) => <Menu open={open} triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "a", label: "편집" }]} />;
    const items = () => tree!.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === "menuitem");
    show(menu(true)); pass(500);
    const running = pending();
    show(menu(false));
    expect(items()).toHaveLength(1); // still leaving
    show(menu(true));
    const reopened = running.length;
    act(() => running.slice(0, 1).forEach(entry => { if (!entry.stopped) entry.finish(); }));
    expect(items()).toHaveLength(1);
    expect(reopened).toBeGreaterThan(1);
    show(menu(false)); act(() => running.slice(reopened).forEach(entry => entry.finish()));
    expect(items()).toHaveLength(0);
  });
  it("Sheet reopened during its exit stays open", () => {
    const sheet = (open: boolean) => <Sheet open={open} title="설정" closeLabel="닫기"><View testID="body" /></Sheet>;
    const modal = () => tree!.root.findAll(node => String(node.type) === "Modal")[0]!;
    show(sheet(true)); act(() => modal().props.onShow?.({}));
    const running = pending();
    show(sheet(false)); show(sheet(true));
    act(() => { for (const entry of [...running]) entry.finish(); }); pass(1000);
    act(() => { for (const entry of [...running]) entry.finish(); }); pass(1000);
    expect(host("body")).toHaveLength(1);
  });
  it("reduced motion only fades", () => {
    const timing = vi.spyOn(Animated, "timing"), spring = vi.spyOn(Animated, "spring");
    show(<Sheet open title="설정" closeLabel="닫기"><View /></Sheet>, { reducedMotion: true });
    act(() => tree!.root.findAll(node => String(node.type) === "Modal")[0]!.props.onShow?.({}));
    show(<Menu defaultOpen triggerLabel="메뉴" dismissLabel="닫기" items={[{ id: "a", label: "편집" }]} />, { reducedMotion: true });
    expect(spring).not.toHaveBeenCalled();
    for (const [, configuration] of timing.mock.calls) expect(configuration.duration).toBeLessThanOrEqual(overlayMotion.reduced.duration);
  });
});

describe("Sheet geometry", () => {
  const panel = () => flat(tree!.root.findAllByType(Animated.View).find(node => node.props.role === "dialog")!.props.style);
  it("is as tall as its content unless a least height is asked for", () => {
    show(<Sheet open title="설정" closeLabel="닫기"><View /></Sheet>);
    expect(panel().height).toBeUndefined(); expect(panel().minHeight).toBeUndefined();
    show(<Sheet open title="설정" closeLabel="닫기" minSize="medium"><View /></Sheet>);
    expect(panel().minHeight).toBeGreaterThan(0); expect(panel().minHeight).toBeLessThanOrEqual(panel().maxHeight);
    expect(sheetRecipe.minSizes.medium).toBeLessThan(sheetRecipe.minSizes.large);
  });
  it("resists an upward drag and lets the panel follow a downward one", () => {
    show(<Sheet open title="설정" closeLabel="닫기" onOpenChange={() => {}}><View /></Sheet>);
    const zone = tree!.root.findAllByType(View).find(view => typeof view.props.onMoveShouldSetResponder === "function")!;
    const dialog = () => tree!.root.findAllByType(Animated.View).find(node => node.props.role === "dialog")!;
    act(() => dialog().props.onLayout({ nativeEvent: { layout: { width: 390, height: 600 } } }));
    act(() => dialog().props.onTouchStartCapture());
    const set = vi.spyOn(Animated.Value.prototype, "setValue");
    act(() => zone.props.onResponderGrant?.());
    act(() => zone.props.onResponderMove({}, { dy: 80, dx: 0 }));
    expect(set).toHaveBeenLastCalledWith(80);
    act(() => zone.props.onResponderMove({}, { dy: -80, dx: 0 }));
    const up = set.mock.lastCall![0] as number;
    expect(up).toBeLessThanOrEqual(0); expect(up).toBeGreaterThan(-80);
  });
});

it("Calendar marks a recorded day inside its box, and the row does not grow", () => {
  const cells = Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` }));
  const calendar = (marked: boolean) => <Calendar descriptor={{ grid: { cells, weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"], todayDate: "2026-10-01" }, monthLabel: "10월", defaultSelectedDate: "2026-10-02" }}
    composeAccessibleName={({ date }) => date} {...(marked ? { isMarked: (date: string) => date === "2026-10-02" || date === "2026-10-03" } : {})} />;
  const day = (date: string) => tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === date)!;
  const box = (date: string) => { const { minHeight, height } = flat(typeof day(date).props.style === "function" ? day(date).props.style({ pressed: false }) : day(date).props.style); return { minHeight, height }; };
  show(calendar(false)); const plain = box("2026-10-03");
  show(calendar(true)); expect(box("2026-10-03")).toEqual(plain);
  const dots = host("hjm-calendar-marker").map(node => flat(node.props.style));
  expect(dots).toHaveLength(2);
  for (const dot of dots) expect(dot).toMatchObject({ position: "absolute", width: 4, height: 4 });
  // The chosen day's dot sits on the filled circle, so it takes the circle's ink.
  expect(dots[0]!.backgroundColor).not.toBe(dots[1]!.backgroundColor);
});

it("CommentThreadRow wraps string bodies and keeps the like count on one line", () => {
  show(<CommentThreadRow item={{ id: "a", parentId: null, author: "서연", body: "첫 댓글이에요", timeLabel: "방금", likeCountLabel: "1,234", likeIcon: <View />, likeLabel: "좋아요" }} onLike={() => {}} onReply={() => {}} replyLabel="답글" />);
  const texts = tree!.root.findAllByType(NativeText);
  expect(texts.some(node => node.props.children === "첫 댓글이에요")).toBe(true);
  const count = texts.find(node => node.props.children === "1,234")!;
  expect(count.props.numberOfLines).toBe(1);
  let column = count.parent; while (column && flat(column.props.style)?.minWidth === undefined) column = column.parent;
  expect(flat(column!.props.style).width).toBeUndefined();
  expect(flat(column!.props.style).minWidth).toBeLessThanOrEqual(commentThreadRecipe.likeColumnWidth);
  // A bare string under a View throws on a device ("Text strings must be rendered within a <Text>").
  const strings = tree!.root.findAll(node => typeof node.type === "string" && node.children.some(child => typeof child === "string"));
  expect(strings.map(node => node.type)).toEqual(strings.map(() => "Text"));
});

describe("ShareSheet", () => {
  const labels = { close: "닫기", copyLink: "링크 복사", systemShare: "다른 앱", linkCopied: "복사했어요", actionFailed: "실패했어요" };
  const recipients = { group: "보낼 사람", search: "이름 검색", clearSearch: "지우기", loading: "불러오는 중", loadFailed: "실패", retry: "다시", empty: "없음", noResults: "결과 없음", sent: "보냄", sendFailed: "보내지 못했어요", send: (count: number) => `${count}명에게 보내기` };
  const sheet = () => <ShareSheet open onOpenChange={() => {}} title="공유" labels={labels as never} link="https://example.com" copyLink={async () => {}} icons={{ copyLink: <View />, systemShare: <View /> }}
    recipients={{ items: [{ id: "a", label: "서연", image: <Avatar name="서연" size={32} decorative /> }, { id: "b", label: "민준", image: <Avatar name="민준" size={32} decorative /> }], labels: recipients as never, sentIds: ["b"], onSend: async () => ({ sentIds: [] }) as never }} />;
  it("draws people as unfilled circles with a check, actions in the body, and a full-width send button only for a choice", () => {
    show(sheet());
    act(() => tree!.root.findAll(node => typeof node.type === "string" && node.props.accessibilityLabel === "보낼 사람")[0]!.props.onLayout({ nativeEvent: { layout: { width: 358 } } }));
    const person = (name: string) => tree!.root.findAllByType(Pressable).find(node => node.props.accessibilityRole === "checkbox" && node.props.accessibilityLabel === name)!;
    expect(person("민준").props).toMatchObject({ disabled: true, accessibilityHint: "보냄", accessibilityState: { checked: true, disabled: true } });
    expect(host("hjm-share-recipient-check")).toHaveLength(1);
    expect(tree!.root.findByType(Sheet).props.footer).toBeUndefined();
    expect(tree!.root.findByType(Sheet).props.size).toBe("auto");
    act(() => person("서연").props.onPress({}));
    expect(person("서연").props.accessibilityState.checked).toBe(true);
    expect(tree!.root.findByType(Sheet).props.footer.type).toBe(Button);
    expect(tree!.root.findByType(Sheet).props.footer.props.children).toBe("1명에게 보내기");
    const frames = tree!.root.findAllByType(Avatar).map(node => flat(node.findAllByType(View)[0]!.props.style));
    for (const frame of frames) expect(frame).toMatchObject({ width: 56, height: 56 });
  });
  it("keeps the list's height while a search narrows it", () => {
    show(sheet());
    act(() => host("hjm-share-recipients")[0]!.props.onLayout({ nativeEvent: { layout: { height: 220 } } }));
    act(() => tree!.root.findAll(node => node.props.accessibilityLabel === "이름 검색" && typeof node.props.onChangeText === "function")[0]!.props.onChangeText("서"));
    expect(flat(host("hjm-share-recipients")[0]!.props.style).minHeight).toBe(220);
  });
});

it.each(["capsule", "tile"] as const)("BottomNavigation moves its %s mark between measured items", kind => {
  const bar = (selectedKey: string) => <BottomNavigation descriptor={{ accessibilityLabel: "탐색", selectedKey, items: [{ id: "a", label: "홈", icon: { name: "a" } }, { id: "b", label: "기록", icon: { name: "b" } }] }}
    configuration={kind === "tile" ? { presentation: "floating", selection: "tile" } : { presentation: "capsule" }} renderIcon={() => null} onActivate={() => {}} />;
  show(bar("a"));
  expect(host("hjm-bottom-navigation-mark")).toHaveLength(0);
  act(() => tree!.root.findAllByType(Pressable).forEach((node, index) => node.props.onLayout({ nativeEvent: { layout: { x: index * 100, y: 0, width: 100, height: 52 } } })));
  expect(host("hjm-bottom-navigation-mark")).toHaveLength(1);
  const springs = vi.spyOn(Animated, "spring");
  show(bar("b"));
  expect(springs.mock.calls.some(([value, configuration]) => value === flat(host("hjm-bottom-navigation-mark")[0]!.props.style).left && configuration.toValue === 100)).toBe(true);
  expect(bottomNavigationRecipe.presentations.capsule.borderWidth).toBe(0);
});

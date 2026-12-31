import type { ComponentProps, ReactElement, ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Keyboard, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { spacing } from "@hjmds/design-contracts/foundations";
import { AuthScreenLayout } from "../src/auth-screen.js";
import { KeyboardAvoiding, KeyboardAvoidanceContext } from "../src/keyboard.js";
import { resolveKeyboardInset } from "@hjmds/design-contracts/components/native-platform";
import { Dialog, Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ChatScreen, ScreenLayout } from "../src/screens.js";
import { driveAnimations } from "./driven-animations.js";

// 2026-12-23 iOS capture: sheets, dialogs and footers took their final place in one frame and the keyboard rose after them.
// Yoga does not run here, so each surface below says where its layout puts it for the padding the renderer committed;
// what is seen is that place plus the transforms.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const WINDOW = 874, KEYBOARD = 336;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number, frame?: object, motion?: { duration?: number; easing?: string }): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
const defaults = { width: 800, height: 600, scale: 2, fontScale: 1 };
type Frame = Readonly<{ y: number; height: number }>;
let tree: ReactTestRenderer | undefined;
let focused: unknown = null;
let motion: ReturnType<typeof driveAnimations>;

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  setWindow({ ...defaults, width: 390, height: WINDOW });
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
  motion = driveAnimations();
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined; focused = null;
  keyboard.__emit("keyboardDidHide");
  delete (TextInput as unknown as { State?: unknown }).State;
  (Platform as { OS: string }).OS = "android";
  setWindow(defaults);
  vi.restoreAllMocks();
});

const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const hosts = (match: (props: Record<string, any>) => boolean) => tree ? tree.root.findAll(node => typeof node.type === "string" && match(node.props)) : [];
const byId = (id: string) => hosts(props => props.testID === id)[0]!;
/** Every translateY on the way up to the root: what the reader sees is the layout's place plus this. */
function shift(node: ReactTestInstance | null): number {
  let sum = 0;
  for (let at = node; at; at = at.parent) if (typeof at.type === "string") for (const step of flat(at.props.style).transform ?? []) {
    if (typeof step.translateY === "number") sum += step.translateY;
    else if (typeof step.translateY?.current === "number") sum += step.translateY.current;
  }
  return sum;
}
/** Views the two offsets hold away from what is seen. Empty there, they would take the touches meant for what lies under them. */
const displaced = () => hosts(() => true).filter(node => Math.abs(shift(node)) > 0.5).map(node => node.props.pointerEvents);
const mount = (ui: ReactElement, place: (props: Record<string, any>, type: unknown) => Frame | null, extra: (props: Record<string, any>, type: unknown) => object = () => ({}), reducedMotion = false) => {
  act(() => { tree = create(<HjmNativeProvider reducedMotion={reducedMotion}>{ui}</HjmNativeProvider>, {
    createNodeMock: element => {
      const props = element.props as Record<string, any>;
      return { ...extra(props, element.type), measureLayout: (_within: unknown, read: (x: number, y: number, width: number, height: number) => void) => {
        const frame = place(props, element.type);
        if (frame) read(0, frame.y, 390, frame.height);
      } };
    },
  }); });
};
const rise = (height = KEYBOARD, event?: { duration?: number; easing?: string }) => act(() => keyboard.__emit("keyboardWillChangeFrame", height, {}, event));
const fall = () => act(() => { keyboard.__emit("keyboardWillChangeFrame", 0, { screenY: WINDOW }); keyboard.__emit("keyboardWillHide"); });

describe("Sheet", () => {
  const insets = { top: 59, bottom: 34 };
  let content = 590;
  /** The panel's height as its style and `content` make it. The content is measured at the full bottom padding. */
  const height = () => {
    const style = flat(hosts(props => props.role === "dialog")[0]?.props.style);
    return Math.min(content - (insets.bottom - ((style.paddingBottom ?? 0) - sheetRecipe.content.paddingBottom)), style.maxHeight ?? Infinity);
  };
  const lift = () => flat(byId("hjm-sheet-viewport")?.props.style).paddingBottom ?? 0;
  const place = (props: Record<string, any>): Frame | null => props.role === "dialog" ? { y: WINDOW - lift() - height(), height: height() }
    : props.testID === "hjm-sheet-footer" ? { y: height() - (flat(hosts(p => p.role === "dialog")[0]?.props.style).paddingBottom ?? 0) - 60, height: 60 }
    : props.testID === "hjm-screen-footer" ? { y: height() - (flat(hosts(p => p.role === "dialog")[0]?.props.style).paddingBottom ?? 0) - 72, height: 72 } : null;
  const panel = () => hosts(props => props.role === "dialog")[0]!;
  // The panel's own transform is its entrance, which is over here.
  const top = () => place(panel().props)!.y + shift(panel().parent);
  const footer = () => top() + place({ testID: "hjm-sheet-footer" })!.y + shift(byId("hjm-sheet-footer")) - shift(panel().parent);
  const show = (props: Partial<ComponentProps<typeof Sheet>> = {}, reducedMotion = false) => {
    mount(<Sheet open title="Edit" closeLabel="Close" safeAreaInsets={insets} footer={<Text>Save</Text>} {...props as object}>{props.children ?? <Text>Body</Text>}</Sheet>, place, undefined, reducedMotion);
    motion.finish();
    act(() => panel().props.onLayout({ nativeEvent: { layout: { width: 390, height: height() } } }));
    motion.started.length = 0;
  };
  beforeEach(() => { content = 590; });

  it("moves with the keyboard and cuts its layout once it stands, with nothing left to move at the cut", () => {
    show();
    const before = { top: top(), footer: footer() };
    rise();
    // 590 has to become 479 (874 - 336 - 59): the top goes up by what the keyboard takes less what the panel gives up,
    // and the footer inside it by that, less the safe area it no longer pads.
    expect(lift()).toBe(0);
    expect({ top: top(), footer: footer() }).toEqual(before);
    expect(motion.started.map(({ kind, config }) => [kind, config.toValue])).toEqual([["timing", KEYBOARD], ["timing", -225], ["timing", -77]]);
    motion.finish();
    expect(lift()).toBe(KEYBOARD);
    expect({ top: top(), footer: footer() }).toEqual({ top: 59, footer: WINDOW - KEYBOARD - 60 - sheetRecipe.content.paddingBottom });
    expect(motion.started).toHaveLength(3);
    expect(new Set(displaced())).toEqual(new Set(["box-none"]));
  });

  it("keeps the height of a sheet whose content still fits", () => {
    content = 300;
    show();
    rise();
    motion.finish();
    expect(top()).toBe(WINDOW - KEYBOARD - (300 - insets.bottom));
    expect(motion.started).toHaveLength(2); // the footer has nothing to do inside the panel, which loses only the padding under it
  });

  it("covers the body the footer passes over, only on the way", () => {
    show();
    expect(byId("hjm-sheet-footer-cover")).toBeUndefined();
    rise();
    expect(flat(byId("hjm-sheet-footer-cover").props.style).backgroundColor).toBe(flat(panel().props.style).backgroundColor);
    motion.finish();
    expect(byId("hjm-sheet-footer-cover")).toBeUndefined();
  });

  it("turns back without ever cutting its layout when the keyboard leaves on its way up", () => {
    show();
    const before = top();
    rise();
    motion.advance(0.5);
    const between = top();
    fall();
    expect(top()).toBe(between);
    expect(lift()).toBe(0);
    motion.finish();
    expect(lift()).toBe(0);
    expect(top()).toBe(before);
  });

  it("starts its way down where it stood, though its content changed while the keyboard was up", () => {
    content = 300;
    show();
    rise(); motion.finish();
    content = 360;
    act(() => { panel().props.onLayout({ nativeEvent: { layout: { width: 390, height: height() } } }); byId("hjm-sheet-footer").parent!.parent!.parent!.props.onLayout(); });
    const stood = top(), footerStood = footer();
    expect(stood).toBe(WINDOW - KEYBOARD - (360 - insets.bottom));
    fall();
    expect(lift()).toBe(0);
    expect({ top: top(), footer: footer() }).toEqual({ top: stood, footer: footerStood });
    motion.finish();
    expect(top()).toBe(WINDOW - 360);
  });

  it("does not take the bottom padding off twice when a docked keyboard only grows", () => {
    content = 300;
    show();
    rise(200); motion.finish();
    const from = top();
    motion.started.length = 0;
    rise(260);
    expect(lift()).toBe(200);
    expect(top()).toBe(from);
    motion.finish();
    expect(lift()).toBe(260);
    expect(top()).toBe(from - 60);
  });

  it("counts what a scrolled body still hides, so a long sheet stays at its maximum", () => {
    show({ scrollable: true });
    const body = tree!.root.findAllByType(Animated.ScrollView)[0]!;
    act(() => { body.props.onLayout({ nativeEvent: { layout: { height: 400 } } }); body.props.onContentSizeChange(390, 2000); });
    motion.started.length = 0;
    // A keyboard's toolbar alone: 874 * 0.9 is still free above it, and the content fills the maximum either way.
    rise(50);
    expect(motion.started.map(({ config }) => config.toValue)).toContain(-(50 + (Math.min(WINDOW * sheetRecipe.content.maxHeightRatio, WINDOW - 50 - 59) - 590)));
  });

  it("moves the footer of a screen inside it from the start", () => {
    show({ footer: undefined, children: <ScreenLayout title="Step" scroll="content" footer={<Text>Next</Text>}><Text>Body</Text></ScreenLayout> });
    const seen = () => WINDOW - lift() - height() + place({ testID: "hjm-screen-footer" })!.y + shift(byId("hjm-screen-footer"));
    const before = seen();
    rise();
    expect(seen()).toBe(before);
    // Inside the panel by what its body loses: 111 of the height, less the 34 of bottom padding.
    expect(motion.started.map(({ config }) => config.toValue)).toContain(-77);
    motion.finish();
    expect(seen()).toBe(before - 225 - 77);
    expect(motion.started).toHaveLength(3);
  });

  it.each([
    ["screen", <ScreenLayout key="a" title="Comments" surface="transparent" scroll="content" footer={<Text>Write</Text>}><Text>Body</Text></ScreenLayout>, "hjm-screen-footer-cover"],
    ["question screen", <AuthScreenLayout key="b" arrangement="question" hero={<Text>Name?</Text>} main={<TextInput />} actions={<Text>Next</Text>} />, "hjm-auth-actions-cover"],
  ])("covers the body under the footer of a %s in it with its own colour, only on the way", (_name, children, cover) => {
    show({ surface: "elevated", footer: undefined, children });
    expect(byId(cover)).toBeUndefined();
    rise();
    expect(flat(byId(cover).props.style).backgroundColor).toBe(flat(panel().props.style).backgroundColor);
    motion.finish();
    expect(byId(cover)).toBeUndefined();
  });

  it("scrolls the focused field to its place above the keyboard as the keyboard starts", () => {
    const scrollTo = vi.fn();
    const input = { measureInWindow: (read: (...frame: number[]) => void) => read(0, 760, 300, 40) };
    const ui = <Sheet open title="Edit" closeLabel="Close" scrollable safeAreaInsets={insets} footer={<Text>Save</Text>}><TextInput /></Sheet>;
    mount(ui, place, (_props, type) => type === "AnimatedScrollView"
      ? { scrollTo, getInnerViewRef: () => null, measureInWindow: (read: (...frame: number[]) => void) => read(0, 330, 390, WINDOW - lift() - 60 - 46 - 330) } : {});
    motion.finish();
    act(() => panel().props.onLayout({ nativeEvent: { layout: { width: 390, height: height() } } }));
    focused = input;
    act(() => tree!.root.findAll(node => node.type === View && typeof node.props.onFocus === "function")[0]!.props.onFocus());
    scrollTo.mockClear();
    rise();
    // The body ends at 768 and is about to lose 77: 800 has to come above 768 - 77 - 16.
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ y: 125, animated: true });
    expect(tree!.root.findAllByType(Animated.ScrollView)[0]!.props.scrollToOverflowEnabled).toBe(true);
    motion.finish();
    expect(tree!.root.findAllByType(Animated.ScrollView)[0]!.props.scrollToOverflowEnabled).toBe(false);
  });

  it("stands at once under reduced motion, on a keyboard that was already up, and beside a floating one", () => {
    show({}, true);
    rise();
    motion.finish();
    expect(motion.started.every(({ config }) => config.duration === 0)).toBe(true);
    expect(lift()).toBe(KEYBOARD);
    act(() => tree!.unmount());
    vi.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
    motion.started.length = 0;
    mount(<Sheet open title="Edit" closeLabel="Close" safeAreaInsets={insets}><Text>Body</Text></Sheet>, place);
    expect(lift()).toBe(KEYBOARD);
    rise(260);
    act(() => keyboard.__emit("keyboardWillChangeFrame", 260, { width: 300, screenX: 40 }));
    expect(lift()).toBe(0);
  });

  it("does nothing more once it is gone", () => {
    show();
    rise();
    act(() => tree!.unmount()); tree = undefined;
    const error = vi.spyOn(console, "error");
    motion.finish();
    expect(error).not.toHaveBeenCalled();
  });
});

const FRAME = 1000 / 60;
const keyboardAt = (ms: number) => 1 - (1 + 0.023 * ms) * Math.exp(-0.023 * ms);
const form = <ScreenLayout title="Form" footer={<Text>Save</Text>}><Text>Body</Text></ScreenLayout>;
const showForm = () => {
  mount(form, () => null, () => ({ measureInWindow: (read: (...frame: number[]) => void) => read(0, 0, 390, WINDOW) }));
  motion.started.length = 0;
};
const progress = (at: number, x: number) => (motion.started[at]!.config.easing as (x: number) => number)(x);

it.each([
  [{ duration: 250, easing: "keyboard" }, 400 - FRAME, keyboardAt(FRAME)],
  [{ duration: 180, easing: "easeOut" }, 180 - FRAME, 1 - (1 - FRAME / 180) ** 2],
] as const)("takes its motion from the event (%j)", (event, duration, first) => {
  vi.spyOn(performance, "now").mockReturnValue(1000);
  showForm();
  rise(KEYBOARD, event);
  expect(motion.started.length).toBeGreaterThan(0);
  motion.started.forEach(({ kind, config }, at) => {
    expect([kind, config.useNativeDriver]).toEqual(["timing", true]);
    expect(config.duration).toBeCloseTo(duration, 6);
    expect(progress(at, 0)).toBeCloseTo(first, 6);
    expect(progress(at, 1)).toBe(1);
  });
});

it("applies a keyboard without motion at once", () => {
  showForm();
  rise(KEYBOARD, { duration: 0, easing: "keyboard" });
  expect(motion.started.length).toBeGreaterThan(0);
  expect(motion.started.every(({ kind, config }) => kind === "timing" && config.duration === 0)).toBe(true);
});

// 2026-12-23 iOS capture: a comment field left two frames after the keyboard and stood half under it on the way.
it("starts a rise in the keyboard's event, ahead of the render, which does not start it again", () => {
  showForm();
  let atEvent = 0;
  act(() => { keyboard.__emit("keyboardWillChangeFrame", KEYBOARD); atEvent = motion.started.length; });
  expect(atEvent).toBe(2);
  expect(motion.started).toHaveLength(atEvent);
});

it("joins the keyboard where it is when the motion can only start with the render", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  showForm();
  rise();
  motion.finish();
  motion.started.length = 0;
  act(() => { keyboard.__emit("keyboardWillHide"); now.mockReturnValue(1040); });
  expect(motion.started.length).toBeGreaterThan(0);
  motion.started.forEach((_, at) => expect(progress(at, 0)).toBeCloseTo(keyboardAt(40 + FRAME), 6));
});

it("takes the place the render knows when the window changes together with the keyboard", () => {
  // 2026-12-24 review: an iPad turned with its shortcut bar up. The event still sees the old height and ran ahead to 415.
  setWindow({ ...defaults, width: 820, height: 1180 });
  const layer = () => hosts(props => flat(props.style).flex === 1 && typeof props.onLayout === "function")[0]!;
  const size = (height: number) => layer().props.onLayout({ nativeEvent: { layout: { height } } });
  mount(<Dialog open title="Name" closeLabel="Close"><TextInput /></Dialog>, props => props.role === "dialog" ? { y: 100, height: 300 } : null);
  const padding = () => flat(byId("hjm-dialog-viewport").props.style).paddingBottom;
  act(() => size(1180));
  act(() => keyboard.__emit("keyboardWillChangeFrame", 55, { screenY: 1125 }));
  motion.finish();
  expect(padding()).toBe(55 + spacing.md);
  act(() => {
    keyboard.__emit("keyboardWillChangeFrame", 55, { screenY: 765, width: 1180 });
    setWindow({ ...defaults, width: 1180, height: 820 });
    size(820);
  });
  motion.finish();
  expect(padding()).toBe(55 + spacing.md);
});

it("takes a second event as another motion of the keyboard", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  showForm();
  rise();
  now.mockReturnValue(1100);
  motion.started.length = 0;
  rise(KEYBOARD + 40);
  expect(motion.started.length).toBeGreaterThan(0);
  motion.started.forEach((_, at) => expect(progress(at, 0)).toBeCloseTo(keyboardAt(FRAME), 6));
});

it("stays where it is when a keyboard comes and goes before a render", () => {
  showForm();
  act(() => { keyboard.__emit("keyboardWillChangeFrame", KEYBOARD); keyboard.__emit("keyboardWillHide"); });
  motion.finish();
  expect(shift(byId("hjm-screen-footer"))).toBe(0);
  expect(hosts(props => flat(props.style).paddingBottom === KEYBOARD)).toHaveLength(0);
});

it("follows shortly behind a keyboard that Android reports only once it stands", () => {
  (Platform as { OS: string }).OS = "android";
  mount(<ScreenLayout title="Form" footer={<Text>Save</Text>}><Text>Body</Text></ScreenLayout>, () => null, () => ({ measureInWindow: (read: (...frame: number[]) => void) => read(0, 0, 390, WINDOW) }));
  motion.started.length = 0;
  act(() => keyboard.__emit("keyboardDidShow", KEYBOARD));
  expect(motion.started.map(({ kind, config }) => [kind, config.duration])).toEqual([["timing", 200], ["timing", 200]]);
});

describe("screens", () => {
  const TOP = 74, SCREEN = WINDOW - TOP;
  let center = 100;
  const root = () => hosts(props => props.testID === "screen" || props.testID === "avoiding")[0];
  const pad = () => flat(root()?.props.style).paddingBottom ?? 0;
  const footerHeight = () => { const node = byId("hjm-screen-footer"); return node ? 56 + (flat(node.props.style).paddingBottom ?? 0) : 0; };
  const body = () => SCREEN - pad() - footerHeight();
  // Header 0, one screen column: body, footer.
  const place = (props: Record<string, any>, type?: unknown): Frame | null => props.testID === "hjm-screen-footer" ? { y: body(), height: footerHeight() }
    : props.testID === "hjm-screen-center" ? { y: 16 + Math.max(0, body() - 32 - center) / 2, height: center }
    : props.testID === "hjm-screen-following-body" || type === "ScrollView" ? { y: 0, height: body() } : props.collapsable === false ? { y: 0, height: body() } : null;
  const inWindow = (read: (...frame: number[]) => void) => read(0, TOP, 390, SCREEN);
  const at = (id: string, edge: "top" | "bottom" = "top") => { const frame = place({ testID: id })!; return frame.y + (edge === "bottom" ? frame.height : 0) + shift(byId(id)); };
  /** The moving half of a pair, inside the named one. */
  const moved = (id: string) => byId(id).findAll(node => (node.type as unknown) === "AnimatedView")[0]!;
  const following = () => body() + shift(moved("hjm-screen-following-body"));
  const show = (ui: ReactElement, extra: (props: Record<string, any>, type: unknown) => object = () => ({})) => {
    mount(ui, place, (props, type) => ({ measureInWindow: inWindow, getInnerViewRef: () => ({}), ...extra(props, type) }));
    motion.finish();
    motion.started.length = 0;
  };
  const steady = (read: () => number, run: () => void) => { const before = read(); run(); expect(read()).toBe(before); };
  beforeEach(() => { center = 100; });

  it("lifts the footer of a screen and leaves its body, read from the top, in place", () => {
    const configureNext = vi.spyOn(LayoutAnimation, "configureNext");
    show(<ScreenLayout testID="screen" title="Form" safeAreaBottom={34} footer={<Text>Save</Text>}><Text>Body</Text></ScreenLayout>);
    steady(() => at("hjm-screen-footer"), () => rise());
    expect(pad()).toBe(0);
    // 336 less the 18 its padding gives up (34 to 16).
    expect(motion.started.map(({ config }) => config.toValue)).toEqual([KEYBOARD, -(KEYBOARD - 18)]);
    expect(byId("hjm-screen-footer-cover")).toBeDefined();
    motion.finish();
    expect(pad()).toBe(KEYBOARD);
    expect(at("hjm-screen-footer", "bottom")).toBe(SCREEN - KEYBOARD);
    expect(byId("hjm-screen-footer-cover")).toBeUndefined();
    expect(new Set(displaced())).toEqual(new Set(["box-none"]));
    steady(() => at("hjm-screen-footer"), fall);
    expect(pad()).toBe(0);
    motion.finish();
    expect(at("hjm-screen-footer", "bottom")).toBe(SCREEN);
    expect(configureNext).not.toHaveBeenCalled();
  });

  it.each([
    ["alone", (chat: ReactNode) => chat, "screen"],
    ["in KeyboardAvoiding", (chat: ReactNode) => <KeyboardAvoiding style={{ flex: 1 }}>{chat}</KeyboardAvoiding>, undefined],
  ] as const)("lifts a conversation with its composer (%s)", (name, around, testID) => {
    show(<>{around(<ChatScreen {...(testID ? { testID } : {})} title="Room" composer={<Text>Write</Text>}><Text>Messages</Text></ChatScreen>)}</>);
    const footer = () => shift(byId("hjm-screen-footer"));
    rise();
    motion.advance(0.5);
    expect(footer()).toBe(-(name === "alone" ? KEYBOARD : resolveKeyboardInset(KEYBOARD)) / 2);
    expect(shift(moved("hjm-screen-following-body"))).toBe(footer());
    // What goes up past the body's edge is cut there, not drawn over the header.
    expect(flat(byId("hjm-screen-following-body").props.style).overflow).toBe("hidden");
    if (name !== "alone") return;
    motion.finish();
    expect(following()).toBe(at("hjm-screen-footer"));
    expect(following()).toBe(SCREEN - KEYBOARD - footerHeight());
    expect(motion.started).toHaveLength(3);
  });

  it.each([
    ["an empty conversation", <ChatScreen key="a" testID="screen" title="Room" state={{ kind: "empty", title: "Say hello" }} composer={<Text>Write</Text>} />],
    ["a centred screen", <ScreenLayout key="b" testID="screen" title="Code" contentAlignment="center" footer={<Text>Next</Text>}><Text>Code</Text></ScreenLayout>],
  ])("brings %s to its new centre, and cuts without a step", (_, ui) => {
    show(ui);
    rise();
    expect(motion.started.map(({ config }) => config.toValue)).toEqual(expect.arrayContaining([-KEYBOARD, -KEYBOARD / 2]));
    motion.finish();
    expect(place({ testID: "hjm-screen-center" })!.y + shift(moved("hjm-screen-center"))).toBe(16 + (body() - 32 - center) / 2);
    expect(motion.started).toHaveLength(3);
  });

  it("takes a centred block that no longer fits only as far as the top", () => {
    center = 500;
    show(<ScreenLayout testID="screen" title="Code" contentAlignment="center" footer={<Text>Next</Text>}><Text>Code</Text></ScreenLayout>);
    const free = body() - 32 - center;
    rise();
    expect(motion.started.map(({ config }) => config.toValue)).toContain(-free / 2);
  });

  it.each(["ios", "android"] as const)("shows a low field above the keyboard although the keyboard stands before the body is cut (%s)", os => {
    (Platform as { OS: string }).OS = os;
    const scrollTo = vi.fn();
    const input = { measureInWindow: (read: (...frame: number[]) => void) => read(0, 700, 300, 40) };
    show(<ScreenLayout testID="screen" title="Form" footer={<Text>Save</Text>}><TextInput /></ScreenLayout>, (_props, type) => type === "ScrollView"
      ? { scrollTo, measureInWindow: (read: (...frame: number[]) => void) => read(0, TOP, 390, body()) } : {});
    // The body ends at 802; the field's 740 has to come above 802 - 336 - 16.
    const reached = { y: 290, animated: true };
    if (os === "ios") {
      // The keyboard is announced before the focus event arrives.
      rise();
      expect(scrollTo).not.toHaveBeenCalled();
      focused = input;
      act(() => tree!.root.findAllByType(ScrollView)[0]!.props.onFocus({}));
      expect(scrollTo).toHaveBeenLastCalledWith(reached);
      scrollTo.mockClear();
    } else focused = input;
    act(() => keyboard.__emit("keyboardDidShow", KEYBOARD));
    expect(pad()).toBe(0);
    expect(scrollTo).toHaveBeenCalledWith(reached);
  });

  it("does not scroll the page for the field of a sheet over it", () => {
    const scrollTo = vi.fn();
    const input = { measureInWindow: (read: (...frame: number[]) => void) => read(0, 700, 300, 40) };
    show(<ScreenLayout testID="screen" title="Form" footer={<Text>Save</Text>}><Sheet open title="Note" closeLabel="Close"><TextInput /></Sheet></ScreenLayout>, (_props, type) => type === "ScrollView"
      ? { scrollTo, measureInWindow: (read: (...frame: number[]) => void) => read(0, TOP, 390, body()) } : { contains: () => false });
    focused = input;
    act(() => hosts(props => props.role === "dialog")[0]!.props.onFocus({}));
    rise();
    act(() => keyboard.__emit("keyboardDidShow", KEYBOARD));
    motion.finish();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("leaves a screen without a footer whole until the keyboard stands, and scrolls its low field along", () => {
    const scrollTo = vi.fn();
    const input = { measureInWindow: (read: (...frame: number[]) => void) => read(0, 700, 300, 40) };
    // Content taller than the body: how far it may stay scrolled at the cut is measured against its height.
    const inner = { measureInWindow: (read: (...frame: number[]) => void) => read(0, TOP, 390, 900) };
    show(<ScreenLayout testID="screen" title="Settings"><TextInput /></ScreenLayout>, (_props, type) => type === "ScrollView"
      ? { scrollTo, getInnerViewRef: () => inner, measureInWindow: (read: (...frame: number[]) => void) => read(0, TOP, 390, body()) } : {});
    rise();
    expect(pad()).toBe(0);
    focused = input;
    act(() => tree!.root.findAllByType(ScrollView)[0]!.props.onFocus({}));
    // The body ends at 874; the field's 740 has to come above 874 - 336 - 16.
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 218, animated: true });
    motion.finish();
    expect(pad()).toBe(KEYBOARD);
    fall();
    expect(pad()).toBe(0);
  });

  it("cuts a screen without a footer at once under reduced motion", () => {
    mount(<ScreenLayout testID="screen" title="Settings"><Text>Body</Text></ScreenLayout>, place, () => ({ measureInWindow: inWindow, getInnerViewRef: () => ({}) }), true);
    rise();
    expect(pad()).toBe(KEYBOARD);
  });

  it("lifts the actions of a question screen", () => {
    show(<AuthScreenLayout testID="screen" arrangement="question" hero={<Text>Your name?</Text>} main={<TextInput />} actions={<Text>Next</Text>} />);
    rise();
    expect(motion.started.map(({ config }) => config.toValue)).toEqual([KEYBOARD, -KEYBOARD]);
    expect(pad()).toBe(0);
    motion.finish();
    expect(pad()).toBe(KEYBOARD);
  });
});

// 2026-12-25 Diairy review login on Android: the fields and the button lay under the keyboard with nothing to scroll.
it.each([["android", false], ["android", true], ["ios", false]] as const)("makes room under a centred auth screen where the platform does not (%s, already avoided: %s)", (os, avoided) => {
  (Platform as { OS: string }).OS = os;
  type Read = (x: number, y: number, width: number, height: number) => void;
  const scrollTo = vi.fn(), window = { measureInWindow: (read: Read) => read(0, 0, 390, WINDOW) };
  focused = { measureInWindow: (read: Read) => read(0, 700, 300, 50) };
  const screen = <AuthScreenLayout testID="login" safeAreaBottom={48} hero={<Text>Hi</Text>} main={<TextInput />} />;
  mount(avoided ? <KeyboardAvoidanceContext.Provider value>{screen}</KeyboardAvoidanceContext.Provider> : screen, () => null,
    () => ({ ...window, scrollTo, getNativeScrollRef: () => window, getInnerViewRef: () => window }));
  const content = () => flat(byId("login").props.contentContainerStyle);
  act(() => byId("login").props.onLayout?.({ nativeEvent: { layout: { height: WINDOW } } }));
  const rest = content();
  act(() => { keyboard.__emit("keyboardWillChangeFrame", KEYBOARD, {}); keyboard.__emit("keyboardDidShow", KEYBOARD, {}); });
  if (os === "android" && !avoided) {
    // The block between the paddings keeps its height, so nothing in it moves but by the scroll.
    expect(content().minHeight - content().paddingBottom).toBe(WINDOW - rest.paddingBottom);
    expect(content().paddingBottom).toBe(rest.paddingTop + KEYBOARD);
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 750 + 16 - (WINDOW - KEYBOARD), animated: true });
  } else {
    expect(content()).toEqual({ ...rest, paddingBottom: rest.paddingTop });
    expect(scrollTo).not.toHaveBeenCalled();
  }
  act(() => { keyboard.__emit("keyboardWillHide"); keyboard.__emit("keyboardDidHide"); });
  expect(content()).toEqual(rest);
});

it("lifts a dialog's card by half of what the keyboard takes, and cuts without a step", () => {
  const card = 300;
  const padding = () => flat(byId("hjm-dialog-viewport")?.props.style);
  const place = (props: Record<string, any>): Frame | null => {
    if (props.role !== "dialog") return null;
    const { paddingTop = 0, paddingBottom = 0 } = padding();
    return { y: paddingTop + Math.max(0, WINDOW - paddingTop - paddingBottom - card) / 2, height: card };
  };
  mount(<Dialog open title="Name" closeLabel="Close"><TextInput /></Dialog>, place);
  motion.finish();
  const layer = hosts(props => flat(props.style).flex === 1 && typeof props.onLayout === "function")[0]!;
  act(() => layer.props.onLayout({ nativeEvent: { layout: { height: WINDOW } } }));
  const top = () => place({ role: "dialog" })!.y + shift(byId("hjm-dialog-viewport"));
  const before = top(), rest = padding().paddingBottom;
  motion.started.length = 0;
  rise();
  expect(padding().paddingBottom).toBe(rest);
  expect(top()).toBe(before);
  motion.finish();
  expect(padding().paddingBottom).toBe(KEYBOARD + spacing.md);
  expect(top()).toBe(before - (KEYBOARD + spacing.md - rest) / 2);
  expect(motion.started).toHaveLength(2);
});

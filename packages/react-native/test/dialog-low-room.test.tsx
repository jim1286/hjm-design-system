import { useEffect, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput } from "react-native";
import * as native from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { spacing } from "@hjmds/design-contracts/foundations";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";
import { setInputVisibilityFrame } from "../src/internal/field-visibility.js";
import { driveAnimations } from "./driven-animations.js";
import { nativeScroller } from "./native-scroller.js";

// 2026-12-24 iPhone on its side: the keyboard left the card 146pt, the title and the actions took them all, and the field
// being written in had no height. Yoga does not run here: `heights` is what it makes of the frame's styles (checked against
// React Native's own Yoga for a 900 and a 72 tall body).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const WINDOW = 402, KEYBOARD = 224, PADDING = 24, GAP = 16, TITLE = 32, ACTIONS = 44, LABEL = 28, FIELD = 72;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number, frame?: object): void };
const setWindow = (native as unknown as { __setWindowDimensions(next: object): void }).__setWindowDimensions;
let tree: ReactTestRenderer | undefined, focused: unknown = null, bodyHeight = 72, hasBody = true, title = TITLE, actions = ACTIONS, windowHeight = WINDOW;
// Where the native scroller stands, and where the layout tree (what a measure reads) and JavaScript have it: those hear of
// a scroll only after it has run, which is after the commit that asked for it.
let offset = 0, reported = 0, asked: number[] = [];
let motion: ReturnType<typeof driveAnimations>;
const scrollTo = vi.fn((to: { y: number; animated?: boolean }) => { asked.push(to.y); });

const flat = (style: unknown) => (StyleSheet.flatten(style as never) ?? {}) as Record<string, any>;
const host = (id: string) => tree!.root.findAll(node => typeof node.type === "string" && node.props.testID === id)[0]!;
const scroller = () => tree!.root.findAllByType(ScrollView).find(node => node.props.testID === "hjm-dialog-scroll")!;
/** The title and the actions scroll with the body. */
const whole = () => flat(host("hjm-dialog-frame").props.style).padding === 0;
const heights = () => {
  const { paddingTop = 0, paddingBottom = 0 } = flat(host("hjm-dialog-viewport").props.style);
  const room = windowHeight - paddingTop - paddingBottom;
  const lead = PADDING + (title ? title + (hasBody ? GAP : 0) : 0), fixed = lead + GAP + actions + PADDING;
  const card = Math.min(room, fixed + bodyHeight);
  return whole()
    ? { card, top: 0, shown: card, content: fixed + bodyHeight, lead }
    : { card, top: lead, shown: Math.max(0, card - fixed), content: bodyHeight, lead: 0 };
};
/** Where the body's first line stands from the card's top: as it is seen, or as a measure has it. */
const bodyTop = (at = offset) => heights().top + heights().lead - at;
const place = (read: () => readonly [y: number, height: number]) => ({
  measureLayout: (_in: unknown, done: (x: number, y: number, w: number, h: number) => void) => { if (tree) done(0, read()[0], 420, read()[1]); },
  measureInWindow: (done: (x: number, y: number, w: number, h: number) => void) => done(0, spacing.md + read()[0], 420, read()[1]),
});
const show = (ui: ReactElement) => {
  act(() => { tree = create(<HjmNativeProvider reducedMotion={false}>{ui}</HjmNativeProvider>, { createNodeMock: element => {
    const { testID, role } = element.props as Record<string, any>;
    if (role === "dialog" || role === "alertdialog" || testID === "hjm-dialog-frame") return place(() => [0, heights().card]);
    if (testID === "hjm-dialog-scroll") {
      const content = place(() => [heights().top - reported, heights().content]);
      return { ...place(() => [heights().top, heights().shown]), scrollTo, getInnerViewRef: () => content };
    }
    if (testID === "hjm-dialog-title") return place(() => [whole() ? PADDING - reported : PADDING, title]);
    if (testID === "hjm-dialog-actions") return place(() => [whole() ? heights().content - PADDING - actions - reported : heights().top + heights().shown + GAP, actions]);
    if (testID === "hjm-dialog-body") return place(() => [heights().lead, bodyHeight]);
    return {};
  } }); });
  motion.finish();
  act(() => scroller().props.onLayout({}));
  scrollTo.mockClear(); asked = [];
};
const stands = (y: number) => act(() => { offset = reported = y; scroller().props.onScroll({ nativeEvent: { contentOffset: { x: 0, y } } }); });
/** Scrolls by hand to `y`; without one the scrolls asked for so far run, within the content as iOS keeps them, and are reported. */
const scrolled = (y?: number) => {
  if (y !== undefined) { stands(y); return; }
  for (const to of asked.splice(0)) {
    const { content, shown } = heights();
    const next = scroller().props.scrollToOverflowEnabled ? to : Math.min(to, Math.max(0, content - shown));
    if (next !== offset) stands(next);
  }
};
/** A labelled field `at` this far down the body takes the focus. */
const focusField = (at = 0, height = FIELD) => {
  const input = place(() => [bodyTop(reported) + at + LABEL, height - LABEL]);
  setInputVisibilityFrame(input, { current: place(() => [bodyTop(reported) + at, height]) as never });
  focused = input;
  act(() => scroller().props.onFocus({}));
};
let mounts = 0;
function Field() { useEffect(() => { mounts += 1; }, []); return <TextInput />; }
const field = <Dialog open title="Name" closeLabel="Close" primaryAction={{ label: "Save", onPress() {} }} secondaryAction={{ label: "Cancel", onPress() {} }}><Field /></Dialog>;
const fall = () => act(() => { keyboard.__emit("keyboardWillHide"); });
const rise = (height = KEYBOARD) => act(() => keyboard.__emit("keyboardWillChangeFrame", height, { screenY: windowHeight - height }));

beforeEach(() => {
  (Platform as { OS: string }).OS = "ios";
  setWindow({ width: 874, height: WINDOW, scale: 3, fontScale: 1 });
  Object.assign(TextInput, { State: { currentlyFocusedInput: () => focused } });
  motion = driveAnimations();
  bodyHeight = 72; title = TITLE; actions = ACTIONS; hasBody = true; windowHeight = WINDOW; mounts = 0; offset = reported = 0; asked = [];
});
afterEach(() => {
  act(() => tree?.unmount()); tree = undefined; focused = null;
  keyboard.__emit("keyboardDidHide");
  delete (TextInput as unknown as { State?: unknown }).State;
  (Platform as { OS: string }).OS = "android";
  setWindow({ width: 800, height: 600, scale: 2, fontScale: 1 });
  vi.restoreAllMocks();
  scrollTo.mockImplementation(to => { asked.push(to.y); });
});

it("scrolls the whole card, actions included, when the keyboard leaves its body no height, and goes back", () => {
  show(field);
  expect(whole()).toBe(false);
  const card = heights().card;
  rise();
  // Decided in the commit in which the rise starts, while there is room for everything and the card looks the same.
  expect(whole()).toBe(true);
  expect(heights().card).toBe(card);
  motion.finish();
  expect(heights()).toMatchObject({ card: WINDOW - KEYBOARD - 2 * spacing.md, content: 228 });
  expect(whole()).toBe(true);
  expect(scroller().findAllByType(Pressable).filter(node => ["Save", "Cancel", "Close"].includes(node.props.accessibilityLabel))).toHaveLength(3);
  fall();
  motion.finish();
  expect(whole()).toBe(false);
  // The field was never mounted anew: it would have lost its focus.
  expect(mounts).toBe(1);
});

it("gives a labelled field one scroll, to where the whole card shows it, whichever of focus and keyboard comes first", () => {
  const there = { y: 56, animated: true };
  // Focused first, the field asked for the body's own 16, which nothing had to scroll for. Still on its way as far as the
  // screen knows, that one is ended before the next (`halt`): a line's step aside, seen by nobody.
  const ended = { y: StyleSheet.hairlineWidth, animated: false };
  for (const [steps, asks] of [[[() => rise(), () => focusField()], [there]], [[() => focusField(), () => rise()], [ended, there]]] as const) {
    offset = reported = 0;
    show(field);
    steps[0]!();
    scrollTo.mockClear();
    steps[1]!();
    // Field 72...144 of the content, 146 of the card left: 16 above it. The body alone would have gone to 98.
    expect(scrollTo.mock.calls.map(([to]) => to).filter(to => to.y !== 0)).toEqual(asks);
    scrolled();
    motion.finish();
    expect(offset).toBe(56);
    act(() => tree!.unmount()); tree = undefined; focused = null;
    keyboard.__emit("keyboardDidHide");
  }
});

// 2026-12-24 iOS capture: the title stayed while the field scrolled away under it, and the card stood empty until the first
// onLayout after the cut. None is sent here: both commits have to come to their answer by themselves.
it("shows the field from the start of the rise to the cut, before any onLayout", () => {
  show(field);
  focusField();
  rise();
  const seen = () => { const at = bodyTop(), { top, shown } = heights(); return at >= top && at + FIELD <= top + shown; };
  expect([whole(), seen()]).toEqual([true, true]);
  scrolled();
  expect(seen()).toBe(true);
  motion.finish();
  expect([whole(), heights().card, seen()]).toEqual([true, WINDOW - KEYBOARD - 2 * spacing.md, true]);
});

it("keeps what is read of a long body in place when the title and the actions join it and when they leave", () => {
  bodyHeight = 900;
  show(field);
  scrolled(300);
  const before = bodyTop();
  rise();
  scrolled();
  expect([whole(), bodyTop()]).toEqual([true, before]);
  motion.finish();
  expect(bodyTop()).toBe(before);
  fall();
  scrolled();
  motion.finish();
  expect([whole(), bodyTop()]).toEqual([false, before]);
});

it("moves a field just as far as the returning title would hide it", () => {
  bodyHeight = 900;
  show(field);
  scrolled(300);
  focusField(330);
  rise();
  scrolled();
  motion.finish();
  expect(offset).toBe(386);
  fall();
  scrolled();
  // 16 below the title.
  expect(offset).toBe(314);
});

it("keeps the field in view when a lower keyboard gives the title and the actions their places back", () => {
  bodyHeight = 700;
  show(field);
  focusField(bodyHeight - FIELD);
  scrolled();
  rise();
  scrolled();
  motion.finish();
  scrolled();
  expect([whole(), offset]).toEqual([true, 684]);
  // The shortcut bar of a hardware keyboard: the keyboard is still up.
  rise(55);
  scrolled();
  motion.finish();
  act(() => scroller().props.onLayout({}));
  scrolled();
  expect(whole()).toBe(false);
  // The end of the body, where the field stands: not the excess a second time.
  expect(offset).toBe(bodyHeight - heights().shown);
});

// 2026-12-24 review: judged by the offset last told of, the scroller counted as past the new end and went there: the field
// just brought out from under the title was behind it again.
it("keeps a field near the end below the title when a lower keyboard parts the card", () => {
  bodyHeight = 500;
  show(field);
  scrolled(300);
  focusField(330);
  rise();
  scrolled();
  motion.finish();
  expect([whole(), offset]).toEqual([true, 386]);
  rise(55);
  scrolled();
  motion.finish();
  expect([whole(), offset]).toEqual([false, 314]);
});

// 2026-12-24 review: a card that keeps its size jumped home in one frame when the keyboard turned back before it had cut it.
const asksSince = (steps: () => void) => { scrollTo.mockClear(); asked = []; steps(); return scrollTo.mock.calls.map(([to]) => to); };
const risen = (y: number) => { show(field); focusField(); rise(); scrolled(y); };

it("scrolls the card back when the keyboard turns back on its way up, and parts it once it has arrived", () => {
  risen(40);
  expect(asksSince(fall)).toEqual([{ y: 0, animated: true }]);
  expect([whole(), bodyTop()]).toEqual([true, PADDING + TITLE + GAP - 40]);
  act(() => scroller().props.onLayout({}));
  motion.finish();
  scrolled(20);
  expect([whole(), scrollTo.mock.calls.length]).toEqual([true, 1]);
  scrolled(0);
  expect([whole(), bodyTop(), mounts]).toEqual([false, PADDING + TITLE + GAP, 1]);
});

it("asks for the way back again when the scroll up ran on", () => {
  risen(40);
  fall();
  // Past the way back: an event from before it was asked for.
  expect(asksSince(() => scrolled(120))).toEqual([{ y: 0, animated: true }]);
  // On its way: nothing more to ask.
  expect(asksSince(() => { scrolled(12); scrolled(0.6); })).toEqual([]);
  expect(whole()).toBe(true);
  scrolled(0);
  expect(whole()).toBe(false);
});

it("asks for the way back again after a touch on iOS, which may have stopped it", () => {
  risen(40);
  fall();
  expect(asksSince(() => act(() => scroller().props.onTouchStart({})))).toEqual([{ y: 0, animated: true }]);
  scrolled(0);
  expect(whole()).toBe(false);
});

// 2026-12-24 review: on Android every end of a scroll asked for a new one, which ended the one before it.
type Scroll = ReturnType<typeof nativeScroller>;
const nativeCard = (os: "ios" | "android", { body = 900, scale = 1, before = () => {} }: { body?: number; scale?: number; before?: (scroll: Scroll, frames: (count: number, each?: () => void) => void) => void } = {}) => {
  (Platform as { OS: string }).OS = os;
  bodyHeight = body;
  show(field);
  const start = Math.min(300, heights().content - heights().shown);
  scrolled(start);
  focusField(Math.min(330, body - FIELD));
  const scroll = nativeScroller(os, () => scroller().props, heights, 1, { scale });
  scroll.y = start;
  scrollTo.mockImplementation(to => { asked.push(to.y); scroll.scrollTo(to); });
  const frames = (count: number, each: () => void = () => {}) => { for (let n = 0; n < count; n++) { each(); scroll.frame(); offset = reported = scroll.y; } };
  if (os === "android") act(() => keyboard.__emit("keyboardDidShow", KEYBOARD, { screenY: windowHeight - KEYBOARD }));
  else rise();
  frames(9);
  before(scroll, frames);
  scroll.asked.length = 0;
  if (os === "android") act(() => { keyboard.__emit("keyboardDidHide"); }); else fall();
  expect(whole()).toBe(true);
  return { scroll, frames };
};

it("comes to rest under taps on Android, and leaves them to the buttons", () => {
  const { scroll, frames } = nativeCard("android");
  // Asked to tell of the end of a scroll, React Native takes the taps on what is in the scroller while one runs.
  expect(scroller().props.onMomentumScrollEnd).toBeUndefined();
  frames(4); scroll.tap(); frames(6); scroll.tap(); frames(20);
  expect([whole(), Math.round(scroll.y)]).toEqual([false, 314]);
  const asks = scroll.asked.length;
  frames(60);
  expect(scroll.asked).toHaveLength(asks);
});

/** The most the body is seen to move in one frame from the one that parts the card on. iOS cuts an offset only in the next. */
const parting = (frames: (count: number, each?: () => void) => void) => {
  const seen: { whole: boolean; top: number }[] = [];
  frames(60, () => { seen.push({ whole: whole(), top: bodyTop() }); });
  const at = seen.findIndex(now => !now.whole);
  return at < 1 ? null : Math.max(...seen.slice(at).map((now, n) => Math.abs(now.top - seen[at + n - 1]!.top)));
};

// The body of 400 ends 186 down: parted without its offset given anew, iOS cut it to 30.
it.each([["ios", 900, 314], ["android", 900, 314], ["ios", 400, 186]] as const)("takes no drag on the way back on %s, and parts a card with a body of %d without a jump", (os, body, rest) => {
  const { scroll, frames } = nativeCard(os, { body });
  frames(3);
  expect(scroller().props.scrollEnabled).toBe(false);
  scroll.grab(); frames(5, () => scroll.drag(5)); scroll.letGo();
  expect(parting(frames)).toBeLessThan(2);
  expect([whole(), scroller().props.scrollEnabled, Math.round(scroll.y)]).toEqual([false, true, rest]);
});

// 2026-12-24 review: Android does not tell of the end of a drag that the system takes away, and the card waited for it.
it.each(["ios", "android"] as const)("comes back on %s from a drag that never ended, begun before the keyboard turned back", os => {
  for (const cancelled of ["before", "after"]) {
    const { scroll, frames } = nativeCard(os, { before: (scroll, frames) => {
      scroll.grab(); frames(3, () => scroll.drag(4));
      if (cancelled === "before") { scroll.cancel(); frames(2); }
    } });
    frames(3);
    scroll.cancel();
    expect(parting(frames)).toBeLessThan(2);
    expect([whole(), scroller().props.scrollEnabled]).toEqual([false, true]);
    act(() => tree!.unmount()); tree = undefined; focused = null; offset = reported = 0;
  }
});

// 2026-12-24 review: with short system animations the scroll up had ended against the content's end. The way back led to
// where the card stood already, where Android starts no scroll and tells of none, and the card waited for one.
it.each([[72, 0.5], [72, 0], [400, 0.5], [400, 0]])("parts on Android a card with a body of %d that stands at its end, with animations at %d", (body, scale) => {
  (Platform as { OS: string }).OS = "android";
  bodyHeight = body;
  show(field);
  const end = heights().content - heights().shown;
  scrolled(end);
  focusField(body - FIELD);
  const scroll = nativeScroller("android", () => scroller().props, heights, 1, { scale });
  scroll.y = end;
  scrollTo.mockImplementation(to => { scroll.scrollTo(to); });
  const frames = (count: number) => { for (let n = 0; n < count; n++) { scroll.frame(); offset = reported = scroll.y; } };
  act(() => keyboard.__emit("keyboardDidShow", KEYBOARD, { screenY: windowHeight - KEYBOARD }));
  frames(9);
  expect(whole()).toBe(true);
  act(() => { keyboard.__emit("keyboardDidHide"); });
  frames(30);
  expect([whole(), scroller().props.scrollEnabled, Math.round(scroll.y)]).toEqual([false, true, end]);
});

// 2026-12-24 review: the second keyboard finds the card standing where it would scroll to, less what the density rounds off.
// Android starts no scroll to the pixel it stands at, and the card waited for one with its scrolling off.
it("parts on Android when a second keyboard turns back from a card that already shows the field", () => {
  (Platform as { OS: string }).OS = "android";
  bodyHeight = 900;
  show(field);
  scrolled(250);
  focusField(330, 48);
  const scroll = nativeScroller("android", () => scroller().props, heights, 1, { density: 2.625 });
  scroll.y = 250;
  scrollTo.mockImplementation(to => { scroll.scrollTo(to); });
  const frames = (count: number) => { for (let n = 0; n < count; n++) { scroll.frame(); offset = reported = scroll.y; } };
  const up = () => act(() => keyboard.__emit("keyboardDidShow", 162, { screenY: windowHeight - 162 }));
  const down = () => act(() => { keyboard.__emit("keyboardDidHide"); });
  up(); motion.finish(); frames(30);
  // A tenth of a point short of the 306 asked for.
  expect([whole(), scroll.y < 306, Math.round(scroll.y)]).toEqual([true, true, 306]);
  down(); motion.finish(); frames(30);
  expect([whole(), Math.round(scroll.y)]).toEqual([false, 306]);
  up(); frames(2);
  expect(whole()).toBe(true);
  down(); motion.finish(); frames(30);
  expect([whole(), scroller().props.scrollEnabled, Math.round(scroll.y)]).toEqual([false, true, 306]);
});

// 2026-12-24 review: a step aside past the end was cut back to it, and the scroll up that was about to leave went on.
it("stops on iOS a scroll about to leave the end of a card whose title stays", () => {
  windowHeight = 874;
  setWindow({ width: 402, height: windowHeight, scale: 3, fontScale: 1 });
  bodyHeight = 900;
  show(field);
  const end = heights().content - heights().shown;
  scrolled(end);
  focusField(bodyHeight - FIELD);
  const scroll = nativeScroller("ios", () => scroller().props, heights);
  scroll.y = end;
  scrollTo.mockImplementation(to => { scroll.scrollTo(to); });
  rise(336);
  expect(scroll.asked.at(-1)).toBeGreaterThan(end);
  fall();
  for (let n = 0; n < 30; n++) { scroll.frame(); offset = reported = scroll.y; }
  expect([whole(), scroll.y]).toEqual([false, end]);
});

it("goes on up from where it is when the keyboard rises again on the way back", () => {
  risen(40);
  fall();
  scrolled(30);
  expect(asksSince(rise)).toEqual([{ y: 56, animated: true }]);
  scrolled();
  motion.finish();
  expect([whole(), offset]).toEqual([true, 56]);
});

it("parts the card at once when the keyboard turns back before anything has scrolled", () => {
  show(field);
  rise();
  expect(whole()).toBe(true);
  const asks = asksSince(fall);
  // Only the line aside and back that stops a scroll about to leave.
  expect(asks.every(({ y }) => y < 1)).toBe(true);
  expect(asks.at(-1)).toEqual({ y: 0, animated: false });
  expect(whole()).toBe(false);
});

it("brings the field out from under the returning title before a long body is parted from it", () => {
  bodyHeight = 900;
  show(field);
  scrolled(300);
  focusField(330);
  rise();
  scrolled(340);
  expect(asksSince(fall)).toEqual([{ y: 314, animated: true }]);
  expect(whole()).toBe(true);
  scrolled(314);
  // The same offset in both: nothing moves in the commit that parts them.
  expect([whole(), scrollTo.mock.calls.at(-1), scrollTo.mock.calls.every(([to]) => Math.abs(to.y - 314) < 1)]).toEqual([false, [{ y: 314, animated: false }], true]);
});

it("lets the title and the actions scroll where a card without a body is too low for them", () => {
  bodyHeight = 0; hasBody = false; title = 64; actions = 104; windowHeight = 178;
  setWindow({ width: 420, height: windowHeight, scale: 3, fontScale: 1 });
  show(<Dialog open title="Delete this album?" closeLabel="Close" primaryAction={{ label: "Delete", onPress() {} }} secondaryAction={{ label: "Cancel", onPress() {} }} />);
  expect(heights()).toMatchObject({ card: 146, content: 232 });
  expect(whole()).toBe(true);
  // Asked again in the other state it answers the same.
  act(() => scroller().props.onLayout({}));
  expect(whole()).toBe(true);
  // The window grew: nothing about the scroller tells of it before the title and the actions are back beside it.
  windowHeight = 402;
  act(() => host("hjm-dialog-frame").props.onLayout({}));
  expect(whole()).toBe(false);
});

it("keeps the title and the actions in place while the body has room to scroll in", () => {
  bodyHeight = 900;
  show(field);
  expect(whole()).toBe(false);
  expect(heights().shown).toBe(WINDOW - 2 * spacing.md - 2 * PADDING - TITLE - 2 * GAP - ACTIONS);
  rise(100);
  motion.finish();
  expect(heights().shown).toBeGreaterThanOrEqual(88);
  expect(whole()).toBe(false);
});

it("does the same for a question whose copy is long", () => {
  bodyHeight = 400; title = 0;
  show(<AlertDialog open request={{ mode: "confirm", title: "Leave?", description: "Long copy.", confirmLabel: "Leave", cancelLabel: "Stay" }} />);
  expect(whole()).toBe(false);
  rise();
  motion.finish();
  expect(whole()).toBe(true);
});

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { useEffect } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { swipeDeckBehavior, swipeDeckFlyTarget, swipeDeckRecipe } from "@hjmds/design-contracts/components/swipe-deck";
import { motion } from "@hjmds/design-contracts/foundations";
import Heart from "lucide-react-native/icons/heart";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import X from "lucide-react-native/icons/x";
import { semanticColors } from "@hjmds/design-contracts";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { SwipeDeck, type SwipeDeckProps } from "../src/swipe-deck.js";
import { ScreenBodyScrollContext, ScreenBodyViewportContext } from "../src/internal/screen-body-inset.js";

// Gesture Handler and Reanimated need the native runtime. The pan builder records its configuration and callbacks so
// a test can play a drag through them; animations land when `landTimings` runs their completion callbacks. This proves
// the deck's decisions, not native gesture dispatch or UI-thread execution (simulator checklist).
const state = vi.hoisted(() => ({
  pans: [] as { config: Record<string, unknown>; handlers: Record<string, (...args: unknown[]) => void> }[],
  timings: [] as ((finished: boolean) => void)[],
  // Every withTiming call: target value and duration, so a test can tell the swipe flight from the rest flight.
  timed: [] as { value: number; duration: number | undefined }[],
  // Springs and cancellations in the order they reached each shared value.
  motionLog: [] as { op: "spring" | "cancel"; port: unknown }[],
}));
vi.mock("react-native-gesture-handler", () => {
  const Pan = () => {
    const record = { config: {} as Record<string, unknown>, handlers: {} as Record<string, (...args: unknown[]) => void> };
    state.pans.push(record);
    const gesture: Record<string, (...args: unknown[]) => unknown> = {};
    for (const method of ["enabled", "maxPointers", "minDistance", "activeOffsetX", "activeOffsetY", "failOffsetY"]) {
      gesture[method] = (value: unknown) => { record.config[method] = value; return gesture; };
    }
    for (const method of ["onStart", "onUpdate", "onEnd"]) {
      gesture[method] = (handler: unknown) => { record.handlers[method] = handler as (...args: unknown[]) => void; return gesture; };
    }
    return gesture;
  };
  return { Gesture: { Pan }, GestureDetector: ({ children }: { children: React.ReactNode }) => children };
});
vi.mock("react-native-reanimated", async () => {
  const { useState } = await import("react");
  const { View } = await import("react-native");
  // An assigned spring lands at once, as timings do, but leaves its trace on the value it was given to.
  class Spring { constructor(readonly target: number) {} }
  // As valueSetter.ts: a timing to where the value already is ends at once, and does not wait for `landTimings`.
  class Timing { constructor(readonly target: number, readonly callback?: (finished: boolean) => void) {} }
  const makeMutable = (initial: number) => {
    let held = initial;
    const port = {
      get value() { return held; },
      set value(next: number | Spring | Timing) {
        if (next instanceof Timing) {
          if (held === next.target) next.callback?.(true);
          else if (next.callback) state.timings.push(next.callback);
          held = next.target;
        } else if (next instanceof Spring) { state.motionLog.push({ op: "spring", port }); held = next.target; } else held = next;
      },
    };
    return port;
  };
  return {
    default: { View },
    cancelAnimation: (port: unknown) => { state.motionLog.push({ op: "cancel", port }); },
    Easing: { bezier: () => (value: number) => value },
    makeMutable,
    useSharedValue(initial: number) {
      const [port] = useState(() => makeMutable(initial));
      return port;
    },
    useAnimatedStyle: (resolve: () => unknown) => resolve(),
    withSpring: (value: number) => new Spring(value),
    withTiming: (value: number, config: { duration?: number } | undefined, callback?: (finished: boolean) => void) => {
      state.timed.push({ value, duration: config?.duration });
      return new Timing(value, callback);
    },
  };
});
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Card = Readonly<{ id: string; title: string }>;
const cards: readonly Card[] = [{ id: "a", title: "Bakery" }, { id: "b", title: "Florist" }, { id: "c", title: "Cafe" }, { id: "d", title: "Books" }];
const icon = (name: string) => <View testID={`icon-${name}`} />;
let tree: ReactTestRenderer | undefined;
beforeEach(() => { state.pans.length = 0; state.timings.length = 0; state.timed.length = 0; state.motionLog.length = 0; });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.restoreAllMocks(); });

const base: SwipeDeckProps<Card> = {
  label: "Flyers",
  items: cards,
  keyExtractor: (card) => card.id,
  renderCard: (card) => <View testID={`card-${card.id}`} />,
  getCardLabel: (card) => card.title,
  actions: { left: { label: "Pass", icon: icon("pass") }, right: { label: "Save", icon: icon("save"), tone: "brand" } },
  onCommit: () => undefined,
  empty: <View testID="empty" />,
};
const element = (props: Partial<SwipeDeckProps<Card>>, reducedMotion = false) =>
  <HjmNativeProvider reducedMotion={reducedMotion} theme="light"><SwipeDeck {...base} {...props} /></HjmNativeProvider>;
function render(props: Partial<SwipeDeckProps<Card>> = {}, reducedMotion = false) {
  act(() => { tree = create(element(props, reducedMotion)); });
  const area = tree!.root.findAll((node) => node.type === View && typeof node.props.onLayout === "function")[0]!;
  act(() => area.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } }));
  return tree!;
}
const rerender = (props: Partial<SwipeDeckProps<Card>>, reducedMotion = false) => act(() => tree!.update(element(props, reducedMotion)));
const mounted = () => tree!.root.findAll((node) => typeof node.type === "string" && /^card-/u.test(String(node.props.testID))).map((node) => String(node.props.testID).slice(5));
const topCard = () => tree!.root.find((node) => typeof node.type === "string" && node.props.accessible === true && Array.isArray(node.props.accessibilityActions));
const button = (label: string) => tree!.root.find((node) => typeof node.type === "string" && node.props.accessibilityRole === "button" && node.props.accessibilityLabel === label);
// Every drawn card has a pan and only the top one's is on; with none on, the last one drawn.
const pan = () => state.pans.filter((record) => record.config.enabled === true).at(-1) ?? state.pans.at(-1)!;
const drag = (dx: number, dy = 0, velocity: Readonly<{ x: number; y: number }> = { x: 0, y: 0 }) => act(() => {
  const { handlers } = pan();
  handlers.onStart!();
  handlers.onUpdate!({ translationX: dx, translationY: dy });
  handlers.onEnd!({ velocityX: velocity.x, velocityY: velocity.y }, true);
});
const landTimings = () => act(() => { for (const finish of state.timings.splice(0)) finish(true); });
// The cards' own layers, back to front.
const layers = () => tree!.root.findAll((node: ReactTestInstance) => typeof node.type === "string"
  && Array.isArray(StyleSheet.flatten(node.props.style)?.transform)
  && node.findAll((child) => /^card-/u.test(String(child.props.testID))).length > 0);
const layer = (id: string) => layers().find((node) => node.findAll((child) => child.props.testID === `card-${id}`).length > 0)!;
/** What stands above the top card, or everything drawn once no card is on top. */
const leavingLayers = () => { const all = layers(); return all.slice(all.findIndex((node) => node.props.accessible === true) + 1); };
const placeOf = (id: string) => Object.assign({}, ...StyleSheet.flatten(layer(id).props.style)?.transform as object[]) as Record<string, unknown>;

it("draws the top card, the one behind and nothing else, with the top card as one named element", () => {
  render();
  expect(mounted()).toEqual(["b", "a"]);
  expect(topCard().props.accessibilityLabel).toBe("Bakery");
  expect(topCard().props.accessibilityActions).toEqual([{ name: "swipe-left", label: "Pass" }, { name: "swipe-right", label: "Save" }]);
});

it("commits once from a button, flies the card on its own layer and announces the next card", () => {
  const onCommit = vi.fn();
  const announce = vi.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions");
  render({ onCommit });
  act(() => button("Save").props.onPress());
  expect(onCommit).toHaveBeenCalledTimes(1);
  expect(onCommit).toHaveBeenCalledWith("a", "right", "button");
  // The product has not removed it yet: the deck already shows the next card on top and the leaving copy above.
  expect(topCard().props.accessibilityLabel).toBe("Florist");
  expect(leavingLayers()).toHaveLength(1);
  expect(mounted()).toHaveLength(3);
  expect(announce).toHaveBeenLastCalledWith("Florist", { queue: true });
  rerender({ onCommit, items: cards.slice(1) });
  landTimings();
  expect(leavingLayers()).toHaveLength(0);
  expect(mounted()).toEqual(["c", "b"]);
});

it("brings a refused card back to the top once its fly-away ends", () => {
  render();
  act(() => button("Pass").props.onPress());
  expect(topCard().props.accessibilityLabel).toBe("Florist");
  landTimings();
  expect(topCard().props.accessibilityLabel).toBe("Bakery");
  expect(leavingLayers()).toHaveLength(0);
});

it("commits from an accessibility action with its source", () => {
  const onCommit = vi.fn();
  render({ onCommit, actions: { ...base.actions, up: { label: "Message", icon: icon("chat") } } });
  act(() => topCard().props.onAccessibilityAction({ nativeEvent: { actionName: "swipe-up" } }));
  expect(onCommit).toHaveBeenCalledWith("a", "up", "accessibility-action");
});

it("commits a drag past 28% of the width or a quick flick, and springs back from a short slow one", () => {
  const onCommit = vi.fn(), onArmedChange = vi.fn();
  render({ onCommit, onArmedChange });
  expect(pan().config).toMatchObject({ enabled: true, activeOffsetX: [-12, 12], failOffsetY: [-12, 12] });
  drag(60);
  expect(onCommit).not.toHaveBeenCalled();
  expect(onArmedChange).not.toHaveBeenCalled();
  drag(-90);
  expect(onArmedChange.mock.calls[0]).toEqual(["left"]);
  expect(onCommit).toHaveBeenLastCalledWith("a", "left", "swipe");
  rerender({ onCommit, onArmedChange, items: cards.slice(1) });
  landTimings();
  drag(20, 0, { x: 800, y: 0 });
  expect(onCommit).toHaveBeenLastCalledWith("b", "right", "swipe");
});

it("marks the armed direction's button selected while the drag is past the commit distance", () => {
  render();
  act(() => {
    pan().handlers.onStart!();
    pan().handlers.onUpdate!({ translationX: 120, translationY: 0 });
  });
  expect(button("Save").props.accessibilityState).toMatchObject({ selected: true });
  expect(button("Pass").props.accessibilityState?.selected).not.toBe(true);
});

it("turns the drag off under reduced motion and keeps the buttons", () => {
  const onCommit = vi.fn();
  render({ onCommit }, true);
  expect(pan().config.enabled).toBe(false);
  act(() => button("Save").props.onPress());
  expect(onCommit).toHaveBeenCalledWith("a", "right", "button");
});

it("shows the empty state when no card is left and disables the direction buttons", () => {
  render({ items: [] });
  expect(tree!.root.findAll((node) => node.props.testID === "empty").length).toBeGreaterThan(0);
  expect(button("Save").props.accessibilityState).toMatchObject({ disabled: true });
  expect(layers()).toHaveLength(0);
  expect(state.pans).toHaveLength(0);
});

it("asks for undo as a handler, label and icon together", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => render({ onUndo: () => undefined })).toThrow(TypeError);
  const onUndo = vi.fn();
  render({ onUndo, undoLabel: "Undo", undoIcon: icon("undo"), canUndo: false });
  expect(button("Undo").props.accessibilityState).toMatchObject({ disabled: true });
});

it("draws undo as a labelled ghost Button with undoPresentation=\"text\" and refuses an icon there", () => {
  // 2026-12-13 Utilverse quiz: the lone undo glyph beside the large direction buttons was not read as "previous card".
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const onUndo = vi.fn();
  render({ onUndo, undoLabel: "되돌리기", undoPresentation: "text" });
  const undo = button("되돌리기");
  expect(JSON.stringify(tree!.toJSON())).toContain("되돌리기");
  act(() => undo.props.onPress());
  expect(onUndo).toHaveBeenCalledOnce();
  rerender({ onUndo, undoLabel: "되돌리기", undoPresentation: "text", canUndo: false });
  expect(button("되돌리기").props.accessibilityState).toMatchObject({ disabled: true });
  expect(() => render({ onUndo, undoLabel: "되돌리기", undoPresentation: "text", undoIcon: icon("undo") })).toThrow(/undoIcon/);
  // The default stays the icon-only button, with the label as its accessible name only.
  render({ onUndo, undoLabel: "Undo", undoIcon: icon("undo") });
  expect(button("Undo").findAll((node) => node.props.testID === "icon-undo")).not.toHaveLength(0);
});

it("draws a Lucide component in the ink of the button and of the hint pill, and leaves an element alone", () => {
  render({ onUndo: () => undefined, undoLabel: "Undo", undoIcon: RotateCcw,
    actions: { left: { label: "Pass", icon: X }, right: { label: "Save", icon: Heart, tone: "brand" } } });
  let palette!: ReturnType<typeof useHjmNativeTheme>["palette"];
  const Palette = () => { palette = useHjmNativeTheme().palette; return null; };
  let probe!: ReactTestRenderer;
  act(() => { probe = create(<HjmNativeProvider theme="light"><Palette /></HjmNativeProvider>); });
  act(() => probe.unmount());
  const inks = (type: typeof Heart) => tree!.root.findAllByType(type).map((node) => [node.props.color, node.props.size]);
  expect(button("Save").findByType(Heart).props.color).toBe(resolveColorReference(semanticColors.action.brand.content, palette));
  expect(button("Undo").findByType(RotateCcw).props.color).toBeTruthy();
  expect(inks(Heart)).toContainEqual([resolveColorReference(swipeDeckRecipe.actionTones.brand.hint.content, palette), swipeDeckRecipe.hint.iconSize]);
  rerender({ actions: { left: { label: "Pass", icon: X }, right: { label: "Save", icon: <Heart color="#123456" />, tone: "brand" } } });
  expect(button("Save").findByType(Heart).props).toEqual({ color: "#123456" });
});

it.each(["icon", "text"] as const)("keeps the direction buttons in the middle beside the %s undo", (undoPresentation) => {
  render({ onUndo: () => undefined, undoLabel: "Undo", undoPresentation, ...(undoPresentation === "icon" ? { undoIcon: RotateCcw } : {}) });
  const part = (id: string) => tree!.root.find((node) => node.type === View && node.props.testID === `hjm-swipe-deck-${id}`);
  act(() => part("undo").props.onLayout({ nativeEvent: { layout: { width: 72 } } }));
  const { gap } = swipeDeckRecipe.buttons;
  const { width, marginLeft, flexShrink } = part("balance").props.style;
  // Row gap + margin + width after the last button = undo + row gap before the first.
  expect(gap + marginLeft + width).toBe(72 + gap);
  expect(flexShrink).toBe(1);
  rerender({});
  expect(tree!.root.findAll((node) => node.props.testID === "hjm-swipe-deck-balance")).toHaveLength(0);
});

it("hands Gesture Handler UI-thread worklets for every pan callback", () => {
  // The mocks above cannot see this: the worklets Babel plugin workletizes gesture callbacks only in a chain that starts
  // at `Gesture.Pan()`. Until 2026-12-13 the callbacks hung off a reassigned variable, stayed plain functions, and the
  // drag ran on the JS thread. Run the real plugin over the source and require each callback to come out a worklet.
  const plugin = createRequire(import.meta.url).resolve("react-native-worklets/plugin");
  const fromPlugin = createRequire(plugin);
  // @babel/core is the plugin's own dependency, not this package's, so it is typed here by the one call the test makes.
  const babel = fromPlugin("@babel/core") as { transformSync(code: string, options: Record<string, unknown>): { code?: string | null } | null };
  const filename = new URL("../src/swipe-deck.tsx", import.meta.url).pathname;
  const code = babel.transformSync(readFileSync(filename, "utf8"), {
    filename, babelrc: false, configFile: false,
    presets: [[fromPlugin.resolve("@babel/preset-typescript"), { isTSX: true, allExtensions: true }]],
    plugins: [plugin],
  })!.code!;
  for (const callback of ["onStart", "onUpdate", "onEnd"]) {
    const at = code.indexOf(`.${callback}(`);
    expect(at, callback).toBeGreaterThan(-1);
    // A workletized callback is replaced by the plugin's worklet factory; a plain one stays an arrow function.
    expect(code.slice(at, at + 200), callback).toMatch(new RegExp(`^\\.${callback}\\(function \\w*Factory\\(`));
  }
});

// Design 2 §4 (2026-12-08): a rest commit (button, accessibility action) flies longer, promotes the card behind and
// carries the direction's pill; a swipe keeps its values.
const flightDurations = () => state.timed.filter((entry) => Math.abs(entry.value) >= 300).map((entry) => entry.duration);
const leavingHint = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "hjm-swipe-deck-leaving-hint");
const topScale = () => (StyleSheet.flatten(topCard().props.style)?.transform as Record<string, unknown>[]).find((entry) => "scale" in entry)?.scale;

it("flies a button commit over motion.slow and a swipe over motion.normal", () => {
  render();
  act(() => button("Save").props.onPress());
  expect(flightDurations()).toEqual([motion.slow]);
  expect(swipeDeckBehavior.flyFromRest.duration).toBe(motion.slow);
  landTimings();
  state.timed.length = 0;
  drag(-120);
  expect(flightDurations()).toEqual([motion.normal]);
});

it("flies an accessibility-action commit over motion.slow", () => {
  render();
  act(() => topCard().props.onAccessibilityAction({ nativeEvent: { actionName: "swipe-left" } }));
  expect(flightDurations()).toEqual([motion.slow]);
});

it("grows the new top card from nextScale after a button commit and starts it at 1 after a swipe", () => {
  render();
  expect(topScale()).toBe(1);
  act(() => button("Pass").props.onPress());
  // The mock lands timings at once, so the scale reads 1; the start and the target are the promote animation's.
  expect(state.timed).toContainEqual({ value: 1, duration: swipeDeckBehavior.promote.duration });
  landTimings();
  state.timed.length = 0;
  drag(120);
  expect(state.timed.some((entry) => entry.value === 1 && entry.duration === swipeDeckBehavior.promote.duration)).toBe(false);
  expect(topScale()).toBe(1);
});

it("carries the committed direction's pill on the leaving card, fading it in from rest", () => {
  render();
  act(() => button("Save").props.onPress());
  const pill = leavingHint();
  expect(pill).toHaveLength(1);
  expect(pill[0]!.findAll((node) => typeof node.type === "string" && node.props.children === "Save").length).toBeGreaterThan(0);
  expect(StyleSheet.flatten(pill[0]!.props.style)).toMatchObject({ top: swipeDeckRecipe.hint.inset, left: swipeDeckRecipe.hint.inset });
  expect(state.timed).toContainEqual({ value: 1, duration: swipeDeckBehavior.flyHintIn.duration });
});

it("keeps reduced motion as a fade in place, with no pill and no promote", () => {
  render({}, true);
  act(() => button("Save").props.onPress());
  expect(leavingHint()).toHaveLength(0);
  expect(state.timed.map((entry) => entry.duration)).toEqual([swipeDeckBehavior.reducedMotionDuration]);
});

// A native Image mounted anew reads its file again and stands blank meanwhile, so a card must stay the same mounted card
// from the back of the deck until it has left.
const lifecycle: string[] = [];
function Probe({ id }: { id: string }) {
  useEffect(() => { lifecycle.push(`+${id}`); return () => { lifecycle.push(`-${id}`); }; }, [id]);
  return <View testID={`card-${id}`} />;
}
const probed = { renderCard: (card: Card) => <Probe id={card.id} /> };
const renderProbed = (props: Partial<SwipeDeckProps<Card>> = {}, reducedMotion = false) => {
  lifecycle.length = 0;
  render({ ...probed, ...props }, reducedMotion);
};

it.each([["button", () => act(() => button("Pass").props.onPress())], ["swipe", () => drag(-120)]] as const)(
  "keeps the leaving card and the new top card mounted through a %s commit", (_source, commit) => {
    renderProbed();
    expect(lifecycle).toEqual(["+b", "+a"]);
    commit();
    expect(lifecycle).toEqual(["+b", "+a", "+c"]);
    rerender({ ...probed, items: cards.slice(1) });
    expect(lifecycle).toEqual(["+b", "+a", "+c"]);
    landTimings();
    expect(lifecycle).toEqual(["+b", "+a", "+c", "-a"]);
  });

it("brings a refused card back as the same mounted card", () => {
  renderProbed();
  act(() => button("Pass").props.onPress());
  landTimings();
  expect(topCard().props.accessibilityLabel).toBe("Bakery");
  expect(lifecycle).toEqual(["+b", "+a", "+c", "-c"]);
});

it("keeps a card undone in flight mounted", () => {
  renderProbed();
  act(() => button("Pass").props.onPress());
  rerender({ ...probed, items: cards.slice(1) });
  rerender({ ...probed, items: cards });
  landTimings();
  expect(topCard().props.accessibilityLabel).toBe("Bakery");
  expect(lifecycle.filter((entry) => entry.endsWith("a"))).toEqual(["+a"]);
});

it("commits card after card before the first one lands, with one card leaving at a time", () => {
  const onCommit = vi.fn();
  renderProbed({ onCommit });
  act(() => button("Save").props.onPress());
  rerender({ ...probed, onCommit, items: cards.slice(1) });
  act(() => button("Save").props.onPress());
  rerender({ ...probed, onCommit, items: cards.slice(2) });
  expect(onCommit.mock.calls.map(([key]) => key)).toEqual(["a", "b"]);
  expect(leavingLayers()).toHaveLength(1);
  expect(mounted()).toEqual(["d", "c", "b"]);
  expect(lifecycle.filter((entry) => /[bc]$/u.test(entry))).toEqual(["+b", "+c"]);
});

it("flies the last card over the empty state and leaves only that state", () => {
  renderProbed({ items: cards.slice(0, 1) });
  act(() => button("Save").props.onPress());
  rerender({ ...probed, items: [] });
  const empty = () => tree!.root.findAll((node) => typeof node.type === "string" && node.props.testID === "empty");
  expect(empty()).toHaveLength(1);
  expect(leavingLayers()).toHaveLength(1);
  expect(lifecycle).toEqual(["+a"]);
  landTimings();
  expect(empty()).toHaveLength(1);
  expect(layers()).toHaveLength(0);
});

it("does not commit a drag that was cancelled past the commit distance", () => {
  const onCommit = vi.fn(), onArmedChange = vi.fn();
  render({ onCommit, onArmedChange });
  act(() => {
    pan().handlers.onStart!();
    pan().handlers.onUpdate!({ translationX: -120, translationY: 0 });
    pan().handlers.onEnd!({ velocityX: -900, velocityY: 0 }, false);
  });
  expect(onCommit).not.toHaveBeenCalled();
  expect(onArmedChange.mock.calls).toEqual([["left"], [null]]);
  rerender({});
  expect(placeOf("a")).toMatchObject({ translateX: 0, translateY: 0 });
});

it("commits one card when a button takes it from under the finger", () => {
  const onCommit = vi.fn();
  render({ onCommit });
  const held = pan().handlers;
  act(() => { held.onStart!(); held.onUpdate!({ translationX: 120, translationY: 0 }); });
  act(() => button("Save").props.onPress());
  // The finger is still down on the leaving card and lets go past the commit distance.
  act(() => { held.onUpdate!({ translationX: -200, translationY: 0 }); held.onEnd!({ velocityX: 0, velocityY: 0 }, true); });
  rerender({ onCommit });
  expect(onCommit.mock.calls).toEqual([["a", "right", "button"]]);
  expect(placeOf("a").translateX).toBe(swipeDeckFlyTarget("right", 300, 400).x);
});

it.each([
  ["button", () => act(() => button("Message").props.onPress())],
  ["accessibility action", () => act(() => topCard().props.onAccessibilityAction({ nativeEvent: { actionName: "swipe-up" } }))],
  ["swipe", () => drag(0, -200)],
] as const)("keeps a card sent up by a %s until its flight has landed", (_source, commit) => {
  const props = { actions: { ...base.actions, up: { label: "Message", icon: icon("chat") } } };
  render(props);
  commit();
  rerender({ ...props, items: cards.slice(1) });
  expect(leavingLayers()).toHaveLength(1);
  expect(leavingHint()).toHaveLength(1);
  expect(placeOf("a").translateY).toBe(swipeDeckFlyTarget("up", 300, 400).y);
  landTimings();
  expect(leavingLayers()).toHaveLength(0);
});

it("commits a card once when it is flicked twice, or flicked and pressed, before React has drawn the first", () => {
  const onCommit = vi.fn();
  render({ onCommit });
  const { handlers } = pan(), press = button("Save").props.onPress;
  const flick = () => {
    handlers.onStart!();
    handlers.onUpdate!({ translationX: -120, translationY: 0 });
    handlers.onEnd!({ velocityX: 0, velocityY: 0 }, true);
  };
  act(() => { flick(); flick(); press(); });
  expect(onCommit.mock.calls).toEqual([["a", "left", "swipe"]]);
  expect(topCard().props.accessibilityLabel).toBe("Florist");
});

it("does not commit the next card for a release that arrives after its own card left the deck", () => {
  const onCommit = vi.fn();
  render({ onCommit });
  const held = pan().handlers;
  act(() => { held.onStart!(); held.onUpdate!({ translationX: 120, translationY: 0 }); });
  rerender({ onCommit, items: cards.slice(1) });
  act(() => held.onEnd!({ velocityX: 0, velocityY: 0 }, true));
  expect(onCommit).not.toHaveBeenCalled();
  expect(topCard().props.accessibilityLabel).toBe("Florist");
});

it("reads the new top card to assistive tech and hides the one that left the top", () => {
  render();
  act(() => button("Save").props.onPress());
  expect(layer("b").props).toMatchObject({
    accessible: true, accessibilityLabel: "Florist", accessibilityElementsHidden: false, importantForAccessibility: "auto", pointerEvents: "auto",
  });
  expect(layer("b").props.accessibilityActions).toHaveLength(2);
  for (const id of ["a", "c"]) {
    expect(layer(id).props).toMatchObject({
      accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", accessibilityActions: [],
    });
    expect(layer(id).props.accessibilityLabel).toBeUndefined();
    expect(layer(id).props.onAccessibilityAction).toBeUndefined();
  }
});

it.each([["several cards", cards], ["one card", cards.slice(0, 1)]] as const)("springs a refused card back without stopping that spring, with %s", (_name, items) => {
  render({ items });
  act(() => button("Pass").props.onPress());
  state.motionLog.length = 0;
  landTimings();
  const sprung = state.motionLog.filter((entry) => entry.op === "spring").map((entry) => entry.port);
  expect(sprung).toHaveLength(2);
  for (const port of sprung) expect(state.motionLog.filter((entry) => entry.port === port).at(-1)!.op).toBe("spring");
  rerender({ items });
  expect(placeOf("a")).toEqual({ translateX: 0, translateY: 0, rotate: "0deg", scale: 1 });
  expect(StyleSheet.flatten(layer("a").props.style)?.opacity).toBe(1);
});

it("centres the top card when another card is put in front of it mid-drag", () => {
  const behindItems = cards.slice(1);
  renderProbed({ items: behindItems });
  act(() => { pan().handlers.onStart!(); pan().handlers.onUpdate!({ translationX: 60, translationY: 0 }); });
  rerender({ ...probed, items: behindItems });
  expect(placeOf("b").translateX).toBe(60);
  rerender({ ...probed, items: cards });
  rerender({ ...probed, items: cards });
  expect(placeOf("b")).toEqual({ translateX: 0, translateY: 0, rotate: "0deg", scale: swipeDeckBehavior.nextScale });
  // Back on top without a commit: its own scale is 1 again.
  rerender({ ...probed, items: behindItems });
  expect(placeOf("b").scale).toBe(1);
  expect(lifecycle.filter((entry) => entry.endsWith("b"))).toEqual(["+b"]);
});

// 2026-12-17 Utilverse draft preview: in a body about 430pt tall a square card as wide as the body pushed the button row
// under the tab bar. Yoga's flex shrink (bounded columns) is not run here; the screen-body room is.
const cardArea = () => tree!.root.findAll((node) => node.type === View && typeof node.props.onLayout === "function"
  && StyleSheet.flatten(node.props.style)?.aspectRatio !== undefined)[0]!;
function renderInScreenBody(deckTop: number, visibleBottom = 430) {
  const content = {};
  act(() => {
    tree = create(
      <ScreenBodyScrollContext.Provider value="screen">
        <ScreenBodyViewportContext.Provider value={{ visibleBottom, content: () => content as never }}>
          {element({ cardAspectRatio: "square" })}
        </ScreenBodyViewportContext.Provider>
      </ScreenBodyScrollContext.Provider>,
      // Host views place themselves in the body's scroll content at `deckTop` (the deck root is the one that asks).
      { createNodeMock: () => ({ measureLayout: (relative: unknown, done: (x: number, y: number) => void) => { if (relative === content) done(0, deckTop); } }) },
    );
  });
  const row = tree!.root.findAll((node) => node.type === View && typeof node.props.onLayout === "function"
    && StyleSheet.flatten(node.props.style)?.flexDirection === "row")[0]!;
  act(() => cardArea().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 360 } } }));
  // The card is not drawn until the deck knows its room.
  expect(mounted()).toEqual([]);
  act(() => row.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 56 } } }));
}

it("shrinks the card area at its ratio so the deck ends inside a screen body's viewport", () => {
  renderInScreenBody(100);
  expect(StyleSheet.flatten(cardArea().props.style)).toMatchObject({
    aspectRatio: 1, flexShrink: 1, alignSelf: "center", maxHeight: 430 - 100 - swipeDeckRecipe.gap - 56,
  });
  expect(mounted()).toEqual(["b", "a"]);
});

it("keeps the card at its minimum height when the deck starts too low to end in the viewport", () => {
  renderInScreenBody(400);
  expect(StyleSheet.flatten(cardArea().props.style)?.maxHeight).toBe(swipeDeckRecipe.card.minHeight);
});

it("sizes the card area by its width and ratio alone outside a screen-scrolled body", () => {
  render();
  const style = StyleSheet.flatten(cardArea().props.style);
  expect(style).toMatchObject({ width: "100%", aspectRatio: 3 / 4, flexShrink: 1 });
  expect(style?.maxHeight).toBeUndefined();
});

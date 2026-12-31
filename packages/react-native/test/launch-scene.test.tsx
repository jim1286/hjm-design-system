import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { LaunchClock } from "../src/launch-scene.js";

// Reanimated needs the native runtime. Reactions are re-run by `frame`, so this proves when the scene starts and
// leaves, not how frames are drawn (device check).
const state = vi.hoisted(() => ({ reactions: new Map<object, () => void>(), landings: [] as (() => void)[], reduced: false }));
vi.mock("react-native-reanimated", async () => {
  const { useRef, useState } = await import("react");
  const { View } = await import("react-native");
  return {
    default: { View },
    Easing: { linear: (v: number) => v, in: (f: unknown) => f, quad: (v: number) => v * v },
    useReducedMotion: () => state.reduced,
    useSharedValue: (initial: unknown) => useState(() => ({ value: initial }))[0],
    useAnimatedStyle: (style: () => object) => style(),
    useAnimatedReaction(read: () => boolean, react: (now: boolean, was: boolean | null) => void) {
      const was = useRef<boolean | null>(null);
      state.reactions.set(was, () => { const now = read(); const before = was.current; was.current = now; react(now, before); });
    },
    // The clock stays where the test puts it; only the way out has a completion to land.
    withTiming: (to: number, _config: object, landed?: () => void) => { if (landed) { state.landings.push(landed); return to; } return 0; },
  };
});

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
let clock: LaunchClock | undefined;
beforeEach(() => { vi.resetModules(); vi.useFakeTimers(); state.reactions.clear(); state.landings.length = 0; clock = undefined; });
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; vi.useRealTimers(); });

async function mount(reduced = false) {
  // A fresh module each time: the scene plays once per process.
  const { LaunchScene } = await import("../src/launch-scene.js");
  state.reduced = reduced;
  const onStart = vi.fn(), onDone = vi.fn();
  const view = (ready: boolean) => <LaunchScene ready={ready} ground="#ffffff" onStart={onStart} onDone={onDone}>{given => { clock = given; return null; }}</LaunchScene>;
  act(() => { tree = create(view(false)); });
  return { onStart, onDone, render: (ready: boolean) => act(() => tree!.update(view(ready))), again: () => { act(() => tree!.unmount()); clock = undefined; act(() => { tree = create(view(true)); }); } };
}
const frame = (t: number) => act(() => { clock!.t.value = t; state.reactions.forEach(run => run()); });
const land = () => act(() => { state.landings.splice(0).forEach(done => done()); });

it("keeps the system splash until the first picture is decoded, and gives up waiting after the limit", async () => {
  const first = await mount();
  expect(first.onStart).not.toHaveBeenCalled();
  act(() => clock!.pictureReady());
  act(() => clock!.pictureReady());
  expect(first.onStart).toHaveBeenCalledOnce();
  act(() => tree!.unmount()); vi.resetModules();
  const second = await mount();
  act(() => { vi.advanceTimersByTime(1000); });
  expect(second.onStart).toHaveBeenCalledOnce();
});
it("leaves once the scene is told and the app is ready, then plays no more in this process", async () => {
  const scene = await mount();
  act(() => clock!.pictureReady());
  frame(1400); expect(state.landings).toHaveLength(0);
  scene.render(true); frame(1300); expect(state.landings).toHaveLength(0);
  frame(1350); expect(state.landings).toHaveLength(1);
  land(); expect(scene.onDone).toHaveBeenCalledOnce();
  scene.again();
  expect(clock).toBeUndefined();
  expect(scene.onStart).toHaveBeenCalledTimes(2);
  expect(scene.onDone).toHaveBeenCalledTimes(2);
});
it("a touch cuts the scene short only when the app is ready; the cap leaves regardless", async () => {
  const scene = await mount();
  act(() => clock!.pictureReady());
  act(() => { tree!.root.findAll(node => typeof node.props.onResponderGrant === "function")[0]!.props.onResponderGrant(); });
  frame(200); expect(state.landings).toHaveLength(0);
  scene.render(true); frame(250); expect(state.landings).toHaveLength(1);
  act(() => tree!.unmount()); vi.resetModules(); state.reactions.clear(); state.landings.length = 0;
  await mount(); act(() => clock!.pictureReady());
  frame(4000); expect(state.landings).toHaveLength(1);
});
it("reduced motion shows the still picture until the app is ready", async () => {
  const scene = await mount(true);
  act(() => clock!.pictureReady());
  expect(scene.onDone).not.toHaveBeenCalled();
  scene.render(true);
  expect(clock!.t.value).toBe(0);
  expect(scene.onDone).toHaveBeenCalledOnce();
});
it("gives the status bar back once the ground is half gone, before the scene is over", async () => {
  const scene = await mount();
  act(() => clock!.pictureReady());
  // From the module the scene itself has: `vi.resetModules` gave it one of its own.
  const { StatusBar } = await import("react-native");
  const leaving = (leave: number) => act(() => { clock!.leave.value = leave; state.reactions.forEach(run => run()); });
  leaving(0.5); expect(tree!.root.findAllByType(StatusBar)).toHaveLength(1);
  leaving(0.6); expect(tree!.root.findAllByType(StatusBar)).toHaveLength(0);
  expect(scene.onDone).not.toHaveBeenCalled();
});

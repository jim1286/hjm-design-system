import { act } from "react-test-renderer";

type Props = Readonly<Record<string, ((event: object) => void) | undefined>> & Readonly<{ scrollEnabled?: boolean; scrollToOverflowEnabled?: boolean }>;
/** Where the scroller's own edge stands, how tall it is, and its content. */
type Geometry = Readonly<{ top: number; shown: number; content: number }>;
const duration = 250, perFrame = 1000 / 60;

/**
 * A native scroller by the frame, in the order of React Native 0.88 (ReactScrollView.kt, ReactScrollViewHelper.kt,
 * RCTScrollViewComponentView.mm). What a mock that scrolls at once cannot show: events reach JavaScript `late` frames
 * after. `density` is what Android rounds to, `scale` its animator duration scale (0: animations are off).
 * - Android starts no scroll to the pixel it stands at, and reports none. It runs a command before the mount it was given
 *   with, reports a scroll that another one replaces as ended (to a scroller that listened when it began), leaves a scroll
 *   running under a tap or a scroll without animation, and cancels it for a drag. It tells of a drag's end only when the finger lifts from a scroller that is enabled, never of
 *   one the system takes away.
 * - iOS runs it after that mount, and ignores a scroll to where it stands, even when another one is about to leave there
 *   (content that fits still lets one go 0.01 down).
 *   It ends the drag of a scroller that is disabled. Content that shrinks, before its scroller does, and a scroller
 *   that grows cut the offset down unless a finger moves it; a scroll that runs goes on from there for as far as it had
 *   left (all checked against a real UIScrollView).
 */
export function nativeScroller(os: "ios" | "android", props: () => Props, geometry: () => Geometry, late = 1, { density = 3, scale = 1 }: Readonly<{ density?: number; scale?: number }> = {}) {
  let running: { from: number; to: number; at: number; tells: boolean } | null = null;
  let commands: (() => void)[] = [], tells = false, dragging = false, missed = 0, now = 0, enabled = true;
  let mounted: Geometry = { top: 0, shown: 0, content: Infinity };
  const events: { due: number; name: string; y: number }[] = [];
  const endOf = ({ content, shown }: Geometry) => Math.max(0, content - shown);
  const clamp = (y: number, end = endOf(mounted)) => Math.max(0, Math.min(y, end));
  const pixel = (y: number) => Math.round(y * (os === "android" ? density : 3)) / (os === "android" ? density : 3);
  const move = (y: number) => { const was = scroller.y; scroller.y = pixel(y); return scroller.y !== was || os === "ios"; };
  const emit = (name: string) => { events.push({ due: now + late, name, y: scroller.y }); };
  const finish = () => { const { tells: heard } = running!; running = null; if (os === "android") emit("onScroll"); if (os === "ios" || heard) emit("onMomentumScrollEnd"); };
  const stop = () => {
    if (!running) return;
    if (os === "android") finish();
    else running = null;
  };
  const begin = (to: number) => {
    if (os === "android" && pixel(to) === scroller.y) return;
    stop(); running = { from: scroller.y, to: os === "android" ? pixel(to) : to, at: 0, tells };
    if (os === "android" && scale === 0) { if (move(clamp(to))) emit("onScroll"); finish(); }
  };
  const release = (by = 0) => { dragging = false; emit("onScrollEndDrag"); const to = clamp(scroller.y + by); if (by !== 0 || (os === "ios" && scroller.y !== to)) begin(to); };
  const mount = (next = geometry(), given = props()) => {
    const was = mounted;
    mounted = next;
    enabled = given.scrollEnabled !== false;
    tells = given.onMomentumScrollEnd !== undefined;
    if (os === "ios") {
      if (dragging && !enabled) release();
      const smaller = next.content < was.content, taller = next.shown > was.shown;
      for (const end of [...(smaller ? [Math.max(0, next.content - was.shown)] : []), ...(taller ? [endOf(next)] : [])]) {
        const cut = scroller.y - clamp(scroller.y, end);
        if (dragging || cut === 0) { if (running && running.from <= end) running.to = Math.min(running.to, end); continue; }
        // A scroll on its way goes on from there, for as far as it had left.
        if (running) running = { ...running, from: running.from - cut, to: running.to - cut };
        move(scroller.y - cut); emit("onScroll");
      }
    } else {
      // The finger is read against the scroller's own edge.
      if (dragging) missed += next.top - was.top;
      if (scroller.y > endOf(next)) { move(endOf(next)); emit("onScroll"); }
    }
  };
  const scroller = {
    y: 0,
    asked: [] as number[],
    scrollTo({ y, animated }: { y: number; animated?: boolean }) {
      if (animated) scroller.asked.push(y);
      const around = geometry(), given = props();
      const to = os === "ios" && !given.scrollToOverflowEnabled ? clamp(y, Math.max(0.01, endOf(around))) : y;
      commands.push(() => {
        if (os === "ios") mount(around, given);
        if (os === "ios" && to === scroller.y) return;
        if (animated) begin(to);
        else { if (os === "ios") stop(); if (move(os === "android" ? clamp(to) : to)) emit("onScroll"); }
      });
    },
    tap() { emit("onTouchStart"); emit("onTouchEnd"); },
    /** The finger takes hold and scrolls; the content follows it exactly. */
    grab() {
      emit("onTouchStart");
      if (!enabled) return;
      dragging = true; missed = 0; emit("onScrollBeginDrag"); stop();
    },
    drag(by: number) {
      if (!dragging) return;
      // What an Android finger travels over a disabled scroller comes at once when that is enabled again.
      if (!enabled) { missed += by; return; }
      const to = scroller.y + by + missed;
      missed = 0; if (move(os === "android" ? clamp(to) : to)) emit("onScroll");
    },
    /** `by`: how much further its momentum takes the content. */
    letGo(by = 0) { if (!dragging) return; if (enabled) release(by); else dragging = false; },
    /** The system takes the touch away. */
    cancel() { if (!dragging) return; if (os === "ios") release(); else dragging = false; },
    frame() {
      now += 1;
      for (const run of commands.splice(0)) run();
      mount();
      if (running) {
        running.at = Math.min(1, running.at + perFrame / (duration * (os === "android" ? scale : 1)));
        const next = running.from + (running.to - running.from) * (1 - Math.cos(Math.PI * running.at)) / 2;
        // Android's animator counts whole pixels, and stays at each until the next is reached.
        const step = Math.trunc((next - running.from) * density + Math.sign(running.to - running.from) * 1e-6) / density;
        if (move(os === "android" ? clamp(running.from + step) : next)) emit("onScroll");
        if (running.at === 1) finish();
      }
      for (const event of events.filter(({ due }) => due <= now)) {
        events.splice(events.indexOf(event), 1);
        act(() => props()[event.name]?.({ nativeEvent: { contentOffset: { x: 0, y: event.y }, velocity: { x: 0, y: 0 } } }));
      }
    },
  };
  return scroller;
}

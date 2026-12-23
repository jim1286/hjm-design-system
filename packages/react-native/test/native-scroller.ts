import { act } from "react-test-renderer";

type Props = Readonly<Record<string, ((event: object) => void) | undefined>>;
const duration = 250, perFrame = 1000 / 60;

/**
 * A native scroller by the frame, in the order of React Native 0.88 (ReactScrollView.kt, ReactScrollViewHelper.kt,
 * RCTScrollViewComponentView.mm). What a mock that scrolls at once cannot show: events reach JavaScript `late` frames
 * after. Android runs a command before the mount it was given with, reports a scroll that another one replaces as ended (to
 * a scroller that listened when it began), leaves a scroll running under a tap and cancels it for a drag. iOS runs it after
 * that mount, and ignores a scroll to where it stands, even when another one is about to leave there.
 */
export function nativeScroller(os: "ios" | "android", props: () => Props, end: () => number, late = 1) {
  let running: { from: number; to: number; at: number; tells: boolean } | null = null;
  let commands: (() => void)[] = [], tells = false, held = false, now = 0, mountedEnd = Infinity;
  const events: { due: number; name: string; y: number }[] = [];
  const scroller = {
    y: 0,
    asked: [] as number[],
    scrollTo({ y, animated }: { y: number; animated?: boolean }) {
      if (animated) scroller.asked.push(y);
      const to = os === "ios" && !props().scrollToOverflowEnabled ? clamp(y) : y;
      commands.push(() => {
        if (os === "ios" && to === scroller.y) return;
        if (animated) begin(to);
        else { stop(); move(os === "android" ? Math.max(0, Math.min(to, mountedEnd)) : to); emit("onScroll"); }
      });
    },
    tap() { emit("onTouchEnd"); },
    /** The finger takes hold and scrolls; the content follows it exactly. */
    grab() { held = true; emit("onScrollBeginDrag"); stop(); },
    drag(by: number) { move(os === "android" ? clamp(scroller.y + by) : scroller.y + by); emit("onScroll"); },
    letGo() { held = false; emit("onScrollEndDrag"); if (os === "ios" && scroller.y !== clamp(scroller.y)) begin(clamp(scroller.y)); },
    frame() {
      now += 1;
      for (const run of commands.splice(0)) run();
      mountedEnd = end();
      // Android keeps the offset within what was mounted.
      if (os === "android" && scroller.y > mountedEnd) { move(mountedEnd); emit("onScroll"); }
      tells = props().onMomentumScrollEnd !== undefined;
      if (running && !held) {
        running.at = Math.min(1, running.at + perFrame / duration);
        const eased = (1 - Math.cos(Math.PI * running.at)) / 2;
        const next = running.from + (running.to - running.from) * eased;
        move(os === "android" ? clamp(next) : next);
        emit("onScroll");
        if (running.at === 1) finish();
      }
      for (const event of events.filter(({ due }) => due <= now)) {
        events.splice(events.indexOf(event), 1);
        act(() => props()[event.name]?.({ nativeEvent: { contentOffset: { x: 0, y: event.y }, velocity: { x: 0, y: 0 } } }));
      }
    },
  };
  const clamp = (y: number) => Math.max(0, Math.min(y, end()));
  const move = (y: number) => { scroller.y = Math.round(y * 3) / 3; };
  const emit = (name: string) => { events.push({ due: now + late, name, y: scroller.y }); };
  const finish = () => { const { tells: heard } = running!; running = null; if (os === "android") emit("onScroll"); if (os === "ios" || heard) emit("onMomentumScrollEnd"); };
  const stop = () => {
    if (!running) return;
    if (os === "android") finish();
    else running = null;
  };
  const begin = (to: number) => { stop(); running = { from: scroller.y, to, at: 0, tells }; };
  return scroller;
}

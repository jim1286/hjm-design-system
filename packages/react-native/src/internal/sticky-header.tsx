import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Animated, type ScrollView, type View, type ViewProps } from "react-native";
import { isWebRenderer } from "./web-a11y.js";

/*
 * A header that stays under the screen's bar while its tall content scrolls with the screen (2027-01-01 Yajalal: the
 * column names of a long record table were gone after one swipe). React Native pins only direct children of a
 * ScrollView, and a table stands deep inside the body, so the screen lends its offset instead. The offset is attached to
 * the native scroll event, as React Native's own sticky headers are: followed from JS, the header would shake.
 */

type Member = { measure(): void; range: Readonly<{ start: number; end: number }> | null; onStuck(stuck: boolean): void; onSettled(y: number): void };

export type ScreenScrollStage = Readonly<{
  offset: Animated.Value;
  /** What an overlay header covers at the top of the scroller. */
  inset(): number;
  content(): ComponentRef<typeof View> | null;
  join(member: Member): () => void;
  /** From the scroller: its offset, and every moment its content may have moved. */
  onOffset(y: number): void;
  remeasure(): void;
}>;

/** The nearest screen-scrolled ScreenLayout body; null in a body that scrolls itself and inside overlays. */
export const ScreenScrollStageContext = createContext<ScreenScrollStage | null>(null);

const SETTLE_MS = 64;

/** Attaches a value to one axis of a scroller's native scroll event; in a browser the caller sets it from its handler. */
export function attachScrollValue(scroller: ComponentRef<typeof ScrollView> | null, axis: "x" | "y", value: Animated.Value): (() => void) | null {
  const host = isWebRenderer ? null : scroller?.getNativeScrollRef?.();
  if (!host) return null;
  const attached = Animated.attachNativeEvent(host, "onScroll", [{ nativeEvent: { contentOffset: { [axis]: value } } }], null);
  return () => attached.detach();
}

/** `onCovered` tells whether a pinned header stands where the bar's fade would draw over it. */
export function useScreenScrollStage(scroller: RefObject<ComponentRef<typeof ScrollView> | null>, topInset: number): Readonly<{ stage: ScreenScrollStage; covered: boolean }> {
  const [covered, setCovered] = useState(false);
  const inset = useRef(topInset);
  inset.current = topInset;
  const [stage] = useState<ScreenScrollStage>(() => {
    const members = new Set<Member>(), offset = new Animated.Value(0);
    let current = 0, host: ComponentRef<typeof ScrollView> | null = null, detach: (() => void) | null = null;
    let settling: ReturnType<typeof setTimeout> | undefined;
    const answer = () => {
      let any = false;
      for (const member of members) {
        const stuck = member.range !== null && current > member.range.start && current < member.range.end;
        member.onStuck(stuck);
        any ||= stuck;
      }
      setCovered(any);
    };
    const leave = () => { detach?.(); detach = null; host = null; };
    return {
      offset,
      inset: () => inset.current,
      content: () => scroller.current?.getInnerViewRef?.() ?? null,
      join(member) {
        members.add(member);
        // Attached only while something is pinned by it, so every other screen scrolls as before.
        if (host !== scroller.current) {
          leave();
          host = scroller.current;
          offset.setValue(current);
          detach = attachScrollValue(host, "y", offset);
        }
        member.measure();
        answer();
        return () => {
          members.delete(member);
          answer();
          if (members.size === 0) { clearTimeout(settling); leave(); }
        };
      },
      onOffset(y) {
        current = y;
        if (members.size === 0) return;
        if (isWebRenderer) offset.setValue(y);
        answer();
        clearTimeout(settling);
        settling = setTimeout(() => { for (const member of members) member.onSettled(current); }, SETTLE_MS);
      },
      remeasure() {
        if (members.size === 0) return;
        for (const member of members) member.measure();
        answer();
      },
    };
  });
  return { stage, covered };
}

type PassThrough = Readonly<{ passthroughAnimatedPropExplicitValues?: ViewProps | null }>;
const PinnedView = Animated.View as unknown as React.ComponentType<React.ComponentProps<typeof Animated.View> & PassThrough>;

/**
 * A second drawing of a header, shown only while the one in `frame` has left the top. Reading order keeps the original;
 * this one is for the eyes and the finger. Render it last inside `frame`.
 */
export function StickyHeader({ frame, height, keep, arrive = 0, children }: Readonly<{
  frame: RefObject<ComponentRef<typeof View> | null>;
  height: number;
  /** Content that stays visible under the header before the end of the frame pushes it away. */
  keep: number;
  /** Distance over which it fades in; 0 when it replaces a header that stands in exactly the same place. */
  arrive?: number;
  children: ReactNode;
}>) {
  const stage = useContext(ScreenScrollStageContext);
  const [place, setPlace] = useState<Readonly<{ start: number; travel: number }> | null>(null);
  const [stuck, setStuck] = useState(false), [settled, setSettled] = useState(0);
  const needs = useRef({ height, keep });
  needs.current = { height, keep };
  const [member] = useState<Member>(() => ({ measure: () => {}, range: null, onStuck: setStuck, onSettled: setSettled }));
  member.measure = () => {
    const content = stage?.content();
    if (!stage || !content) return;
    frame.current?.measureLayout?.(content, (x, y, width, tall) => {
      const start = y - stage.inset(), travel = tall - needs.current.height - needs.current.keep;
      // A frame beside the page is a copy drawn for an image; a short one leaves with its header.
      const pins = x + width > 0 && width > 0 && travel > needs.current.keep * 2;
      member.range = pins ? { start, end: start + travel + needs.current.height } : null;
      setPlace(held => pins ? held && Math.abs(held.start - start) < 0.5 && Math.abs(held.travel - travel) < 0.5 ? held : { start, travel } : null);
    });
  };
  useEffect(() => stage?.join(member), [member, stage]);
  // Rows arriving or leaving change the frame without an event of the screen's own.
  useEffect(() => { member.measure(); });
  if (!stage || !place) return null;
  const { start, travel } = place;
  const at = Math.min(travel, Math.max(0, settled - start));
  return <PinnedView pointerEvents={stuck ? "auto" : "none"} collapsable={false} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    // Touches on Android and press tracking read the last rendered place, not the native one (ScrollViewStickyHeader).
    passthroughAnimatedPropExplicitValues={stuck && !isWebRenderer ? { style: { transform: [{ translateY: at }] } } : null}
    style={{ position: "absolute", start: 0, end: 0, top: 0, height,
      opacity: stage.offset.interpolate({ inputRange: [start, start + Math.max(0.5, arrive)], outputRange: [0, 1], extrapolate: "clamp" }),
      transform: [{ translateY: stage.offset.interpolate({ inputRange: [start, start + travel], outputRange: [0, travel], extrapolate: "clamp" }) }] }}>
    {children}
  </PinnedView>;
}

import { useCallback, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { ScrollView, View } from "react-native";
import { control } from "@hjmds/design-contracts/foundations";
import { useFocusedInputReveal, useRevealWithGlide } from "./focused-input-reveal.js";
import { measurePlace, type KeyboardGlide } from "./keyboard-glide.js";

/** A shorter strip of the body than a labelled field is no use to scroll in. A body that is shorter itself asks for less. */
const leastBody = control.minTouchTarget * 2;

const bounded = {
  style: { flexGrow: 0, flexShrink: 1 },
  keyboardShouldPersistTaps: "handled",
  // The positioner owns safe-area and keyboard clearance.
  automaticallyAdjustContentInsets: false,
  automaticallyAdjustKeyboardInsets: false,
} as const;

/**
 * What a Dialog and an AlertDialog put on their card. BT-QA-027: a confirmation taller than the window put its title and
 * cancel off-screen, so the copy scrolls between a title and actions that stay. Only the copy could give way, though:
 * 2026-12-24, an iPhone on its side with the keyboard up leaves 146pt, title and actions took all of it, and the field
 * being written in had no height left. Where the body would keep less than `leastBody`, the whole card scrolls instead.
 * Both scrollers are always there and only take turns: moving the body from one to the other would mount its field anew,
 * which loses the focus and with it the keyboard. The card is as tall either way, so neither its keyboard motion nor its
 * entrance from a trigger notices.
 */
export function DialogFrame({ card, glide, goal, pendingCut, reducedMotion, padding, gap, title, titleGap = 0, body, bodyGap, actions, scrollEnabled = true }: Readonly<{
  card: RefObject<unknown>;
  glide: Pick<KeyboardGlide, "layout" | "rising">;
  /** The keyboard being met. */
  goal: number;
  /** Height the card is still going to lose to a rising keyboard. */
  pendingCut: () => number;
  reducedMotion: boolean;
  padding: number;
  gap: number;
  title?: ReactNode;
  titleGap?: number;
  /** Null for a card that is only a title and actions. */
  body: ReactNode;
  bodyGap: number;
  actions: ReactNode;
  scrollEnabled?: boolean;
}>) {
  const outer = useRef<ComponentRef<typeof ScrollView>>(null);
  const inner = useRef<ComponentRef<typeof ScrollView>>(null);
  const [whole, setWhole] = useState(false);
  const latestCut = useRef(pendingCut);
  latestCut.current = pendingCut;
  const judge = useCallback(() => {
    const height = (node: unknown) => measurePlace({ current: node }, card)?.height ?? null;
    const within = (scroller: ComponentRef<typeof ScrollView> | null) => height(scroller?.getInnerViewRef?.() ?? null);
    const room = height(outer.current), content = within(outer.current);
    const shown = inner.current ? height(inner.current) : 0, body = inner.current ? within(inner.current) : 0;
    if (room === null || content === null || shown === null || body === null) return;
    // Reads the same in either state, so the answer cannot undo itself.
    setWhole(content - shown + Math.min(body, leastBody) > room - latestCut.current() + 0.5);
  }, [card]);
  const { layout: { inset }, rising } = glide;
  // Before the paint of the commit that cut the card, and at the start of a rise: with room for everything the two states
  // look the same, and the scroll can go along with the keyboard.
  useLayoutEffect(judge, [goal, inset, judge, rising]);

  const outerReveal = useFocusedInputReveal(outer, { enabled: whole, mode: "focus", pendingCut });
  const innerReveal = useFocusedInputReveal(inner, { enabled: !whole, mode: "focus", pendingCut });
  const wasWhole = useRef(whole);
  useLayoutEffect(() => {
    if (wasWhole.current === whole) return;
    wasWhole.current = whole;
    // The one that no longer scrolls would keep its offset with nobody able to undo it.
    (whole ? inner : outer).current?.scrollTo?.({ y: 0, animated: !whole && !reducedMotion });
  }, [reducedMotion, whole]);
  useRevealWithGlide(outerReveal, glide, goal, String(whole));
  useRevealWithGlide(innerReveal, glide, goal, String(whole));

  return (
    <ScrollView
      {...bounded}
      ref={outer}
      testID="hjm-dialog-scroll"
      // Beside a body that scrolls, a tap on the title or between the actions is not one on a scroller and leaves the keyboard.
      keyboardShouldPersistTaps={whole ? "handled" : "always"}
      scrollEnabled={whole && scrollEnabled}
      scrollsToTop={whole}
      scrollToOverflowEnabled={rising}
      scrollEventThrottle={16}
      onScroll={outerReveal.onScroll}
      onFocus={() => { outerReveal.focusProps.onFocus(); innerReveal.focusProps.onFocus(); }}
      onLayout={() => { judge(); outerReveal.onLayoutChange(); }}
      onContentSizeChange={() => { judge(); outerReveal.onLayoutChange(); }}
      // Shrinking to the viewport is what leaves the scrolling to the body.
      contentContainerStyle={{ flexShrink: whole ? 0 : 1, minHeight: 0, padding, gap }}
    >
      <View style={{ flexShrink: whole ? 0 : 1, minHeight: 0, gap: titleGap }}>
        {title}
        {body === null ? null : (
          <ScrollView
            {...bounded}
            ref={inner}
            testID="hjm-dialog-body"
            scrollEnabled={!whole && scrollEnabled}
            scrollsToTop={!whole}
            scrollToOverflowEnabled={rising}
            scrollEventThrottle={16}
            onScroll={innerReveal.onScroll}
            onLayout={() => { judge(); innerReveal.onLayoutChange(); }}
            onContentSizeChange={() => { judge(); innerReveal.onLayoutChange(); }}
            contentContainerStyle={{ gap: bodyGap }}
          >{body}</ScrollView>
        )}
      </View>
      {actions}
    </ScrollView>
  );
}

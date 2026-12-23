import { useCallback, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { ScrollView, View } from "react-native";
import { control } from "@hjmds/design-contracts/foundations";
import { useFocusedInputReveal, useRevealWithGlide } from "./focused-input-reveal.js";
import { measurePlace, type KeyboardGlide } from "./keyboard-glide.js";

/** A shorter strip of the body than a labelled field is no use to scroll in. A body that is shorter itself asks for less. */
const leastBody = control.minTouchTarget * 2;

/** What the last measured keyboard step came to. The reveal acts on this and not on the step itself. */
type Turn = Readonly<{ whole: boolean; goal: number; inset: number; rising: boolean }>;

/**
 * What a Dialog and an AlertDialog put on their card. BT-QA-027: a confirmation taller than the window put its title and
 * cancel off-screen, so the copy scrolls between a title and actions that stay. Only the copy could give way, though:
 * 2026-12-24, an iPhone on its side with the keyboard up leaves 146pt, title and actions took all of it, and the field
 * being written in had no height left. Where the body would keep less than `leastBody`, title and actions go into the
 * scroller with it (`whole`).
 *
 * One scroller holds the body all along, and the title and the actions are what moves: a field mounted anew would lose the
 * focus and with it the keyboard, a button does not. Two scrollers taking turns came first. The one that was put out still
 * ran the scroll it had been given, which iOS does not take back before its first frame, and each turn had an offset to
 * hand over (2026-12-24 review). Here the title comes in above the body by as much as the scroller's top goes up, so one
 * and the same offset leaves the body where it is seen. The card is as tall either way, so neither its keyboard motion nor
 * its entrance from a trigger notices.
 */
export function DialogFrame({ card, glide, goal, pendingCut, padding, gap, title = null, titleGap = 0, body, bodyGap, actions, scrollEnabled = true }: Readonly<{
  card: RefObject<unknown>;
  glide: Pick<KeyboardGlide, "layout" | "rising">;
  /** The keyboard being met. */
  goal: number;
  /** Height the card is still going to lose to a rising keyboard. */
  pendingCut: () => number;
  padding: number;
  gap: number;
  title?: ReactNode;
  titleGap?: number;
  /** Null for a card that is only a title and actions. */
  body: ReactNode;
  bodyGap: number;
  /** Null for a card without any. */
  actions: ReactNode;
  scrollEnabled?: boolean;
}>) {
  const frame = useRef<ComponentRef<typeof View>>(null);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const bodyPlace = useRef<ComponentRef<typeof View>>(null);
  const { layout: { inset }, rising } = glide;
  const [turn, setTurn] = useState<Turn>({ whole: false, goal, inset, rising });
  const { whole } = turn;
  const latestCut = useRef(pendingCut);
  latestCut.current = pendingCut;

  /** Null where the host cannot answer. */
  const measure = useCallback(() => {
    const height = (node: unknown) => measurePlace({ current: node }, card)?.height ?? null;
    const room = height(frame.current), shown = height(scroller.current), natural = height(bodyPlace.current);
    const content = height(scroller.current?.getInnerViewRef?.() ?? null);
    return room === null || shown === null || natural === null || content === null ? null : { room, shown, natural, content };
  }, [card]);
  const judge = useCallback((): boolean | null => {
    const now = measure();
    if (now === null) return null;
    // Everything but the body stands beside the scroller or in it. Counting both reads the same in either state, so the
    // answer cannot undo itself.
    const others = now.room - now.shown + now.content - now.natural;
    return others + Math.min(now.natural, leastBody) > now.room - latestCut.current() + 0.5;
  }, [measure]);
  // Before the paint of the commit that cut the card, and at the start of a rise already: with room for everything the two
  // states look the same, and the scroll can go along with the keyboard.
  useLayoutEffect(() => {
    const next = judge();
    setTurn(now => ({ whole: next ?? now.whole, goal, inset, rising }));
  }, [goal, inset, judge, rising]);
  const onResize = () => {
    const next = judge();
    setTurn(now => next === null || next === now.whole ? now : { ...now, whole: next });
    reveal.onLayoutChange();
  };

  const reveal = useFocusedInputReveal(scroller, { mode: "focus", pendingCut });
  const { carryOver } = reveal;
  // How far down the content the body starts.
  const lead = useRef(0);
  const wasWhole = useRef(whole);
  useLayoutEffect(() => {
    if (wasWhole.current === whole) return;
    wasWhole.current = whole;
    const now = measure(), starts = measurePlace(bodyPlace, { current: scroller.current?.getInnerViewRef?.() ?? null });
    if (now === null || starts === null) return;
    carryOver(starts.y - lead.current, now.content - now.shown);
    lead.current = starts.y;
  }, [carryOver, measure, whole]);
  // Hears of a step only in the commit that knows whether the title and the actions scroll along.
  useRevealWithGlide(reveal, { layout: { inset: turn.inset }, rising: turn.rising }, turn.goal, String(whole));

  const beside = !whole;
  const hasBody = body !== null;
  return (
    <View ref={frame} testID="hjm-dialog-frame" collapsable={false} style={{ flexShrink: 1, minHeight: 0, padding: beside ? padding : 0 }}>
      {beside ? title : null}
      <ScrollView
        ref={scroller}
        testID="hjm-dialog-scroll"
        style={{ flexGrow: 0, flexShrink: 1, marginTop: beside && title !== null && hasBody ? titleGap : 0 }}
        contentContainerStyle={{ padding: beside ? 0 : padding }}
        scrollEnabled={scrollEnabled}
        keyboardShouldPersistTaps="handled"
        // The positioner owns safe-area and keyboard clearance.
        automaticallyAdjustContentInsets={false}
        automaticallyAdjustKeyboardInsets={false}
        // Only while the keyboard rises: the field's place in the cut card can lie past the end of the taller one.
        scrollToOverflowEnabled={rising}
        scrollEventThrottle={16}
        onScroll={reveal.onScroll}
        onFocus={reveal.focusProps.onFocus}
        onLayout={onResize}
        onContentSizeChange={onResize}
      >
        {beside ? null : title}
        <View ref={bodyPlace} testID="hjm-dialog-body" collapsable={false} style={{ gap: bodyGap, marginTop: !beside && title !== null && hasBody ? titleGap : 0 }}>{body}</View>
        {beside || actions === null ? null : <View style={{ marginTop: gap }}>{actions}</View>}
      </ScrollView>
      {beside && actions !== null ? <View style={{ marginTop: gap }}>{actions}</View> : null}
    </View>
  );
}

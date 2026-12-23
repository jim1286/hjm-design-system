import { useCallback, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Platform, ScrollView, View } from "react-native";
import { control } from "@hjmds/design-contracts/foundations";
import { useFocusedInputReveal, useRevealWithGlide } from "./focused-input-reveal.js";
import { measurePlace, type KeyboardGlide } from "./keyboard-glide.js";

/** A shorter strip of the body than a labelled field is no use to scroll in. A body that is shorter itself asks for less. */
const leastBody = control.minTouchTarget * 2;

/**
 * What the last measured keyboard step came to. The reveal acts on this and not on the step itself.
 *
 * `held`: `whole` is no longer needed, but the keyboard turned back before it cut the card, whose content may still be on
 * its way up with it. A card that keeps its size has to be seen scrolling back, title and actions included, before they
 * leave the scroller: parted at once, all of it jumped home in one frame (2026-12-24 review). That quarter of a
 * second takes no drag: Android does not tell of one the system takes away, so a card waiting for its end could wait for
 * ever, and one that parted under the finger would move its content by the title's height.
 */
type Turn = Readonly<{ whole: boolean; held: boolean; goal: number; inset: number; rising: boolean }>;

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
export function DialogFrame({ glide, goal, pendingCut, padding, gap, title = null, titleGap = 0, body, bodyGap, actions, scrollEnabled = true }: Readonly<{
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
  const titlePlace = useRef<ComponentRef<typeof View>>(null);
  const actionsPlace = useRef<ComponentRef<typeof View>>(null);
  const bodyPlace = useRef<ComponentRef<typeof View>>(null);
  const { layout: { inset }, rising } = glide;
  const [turn, setTurn] = useState<Turn>({ whole: false, held: false, goal, inset, rising });
  const { whole, held } = turn;
  // The gap below a title belongs to the body.
  const titleSpace = title !== null && body !== null ? titleGap : 0;
  const latestCut = useRef(pendingCut);
  latestCut.current = pendingCut;

  /** Null where the host cannot answer. */
  const measure = useCallback(() => {
    // Within the frame and not the card around it: an Animated.View hands its ref over anew on most renders, after the
    // layout effects of what it holds have run. In every commit that also rendered the dialog, the start of a rise and the
    // cut among them, the card read null there, and the answer waited for onLayout (2026-12-24 iOS capture: the field
    // scrolled away under a title that stayed, and the card was empty for a quarter of a second).
    const height = (node: unknown) => measurePlace({ current: node }, frame)?.height ?? null;
    const room = height(frame.current), shown = height(scroller.current), natural = height(bodyPlace.current);
    const content = height(scroller.current?.getInnerViewRef?.() ?? null);
    return room === null || shown === null || natural === null || content === null ? null : { room, shown, natural, content };
  }, []);
  const judge = useCallback((): boolean | null => {
    const now = measure();
    if (now === null) return null;
    // What stands around the body, by its own size: neither group shrinks, so it reads the same in either state and the
    // answer cannot undo itself. Taken as what the frame has left over, it was never more than the frame, and a card
    // without a body kept its last button below its edge (2026-12-24 review).
    const size = (group: RefObject<unknown>) => group.current === null ? 0 : measurePlace(group, frame)?.height ?? 0;
    const others = 2 * padding + size(titlePlace) + titleSpace + (actionsPlace.current === null ? 0 : gap + size(actionsPlace));
    return others + Math.min(now.natural, leastBody) > now.room - latestCut.current() + 0.5;
  }, [gap, measure, padding, titleSpace]);
  // Before the paint of the commit that cut the card, and at the start of a rise already: with room for everything the two
  // states look the same, and the scroll can go along with the keyboard.
  useLayoutEffect(() => {
    const next = judge();
    setTurn(now => {
      const needed = next ?? now.whole;
      const held = !needed && now.whole && now.inset === inset && (now.held || now.goal !== goal || now.rising !== rising);
      return { whole: needed || held, held, goal, inset, rising };
    });
  }, [goal, inset, judge, rising]);
  const onResize = () => {
    const next = judge();
    setTurn(now => next === null || next === (now.whole && !now.held) ? now : { ...now, whole: next, held: false });
    // On the way back only its end can have moved. The layout of the parted card looks for the field again.
    if (held) settle();
    else reveal.onLayoutChange();
  };

  const reveal = useFocusedInputReveal(scroller, { mode: "focus", pendingCut });
  const { carryOver, comeBack } = reveal;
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
  // A held card counts as parted already: the scroll that ends the hold has brought the field where it belongs.
  useRevealWithGlide(reveal, { layout: { inset: turn.inset }, rising: turn.rising }, turn.goal, String(whole && !held));
  /** Ends the hold where parting the card moves nothing. */
  const settle = useCallback(() => {
    if (comeBack(lead.current)) setTurn(now => now.held ? { ...now, whole: false, held: false } : now);
  }, [comeBack]);
  useLayoutEffect(() => { if (held) settle(); }, [held, settle, turn.goal, turn.rising]);

  const beside = !whole;
  const titleGroup = title === null ? null : <View ref={titlePlace} testID="hjm-dialog-title" collapsable={false}>{title}</View>;
  // Its own onLayout, and the frame's: around a scroller without a body neither change reaches the scroller.
  const actionsGroup = actions === null ? null : <View ref={actionsPlace} testID="hjm-dialog-actions" collapsable={false} onLayout={onResize} style={{ marginTop: gap }}>{actions}</View>;
  return (
    <View ref={frame} testID="hjm-dialog-frame" collapsable={false} onLayout={onResize} style={{ flexShrink: 1, minHeight: 0, padding: beside ? padding : 0 }}>
      {beside ? titleGroup : null}
      <ScrollView
        ref={scroller}
        testID="hjm-dialog-scroll"
        style={{ flexGrow: 0, flexShrink: 1, marginTop: beside ? titleSpace : 0 }}
        contentContainerStyle={{ padding: beside ? 0 : padding }}
        scrollEnabled={scrollEnabled && !held}
        keyboardShouldPersistTaps="handled"
        // The positioner owns safe-area and keyboard clearance.
        automaticallyAdjustContentInsets={false}
        automaticallyAdjustKeyboardInsets={false}
        // While the keyboard rises the field's place in the cut card can lie past the end of the taller one, and the way back
        // may have to start from there.
        scrollToOverflowEnabled={rising || held}
        scrollEventThrottle={16}
        // Where it stands is all that ends a hold. The end of a scroll is not listened for: Android also tells of the end
        // of one that was cancelled, and takes the buttons' taps for as long as it is asked to tell and a scroll runs.
        onScroll={event => { reveal.onScroll(event); if (held) settle(); }}
        // A drag from before the card was held ends a scroll of ours without a word: ask anew. So may a touch in UIKit; an
        // Android scroll runs on under one.
        onScrollBeginDrag={() => { reveal.interrupted(); if (held) settle(); }}
        onTouchStart={held && Platform.OS === "ios" ? () => { reveal.interrupted(); settle(); } : undefined}
        onFocus={reveal.focusProps.onFocus}
        onLayout={onResize}
        onContentSizeChange={onResize}
      >
        {beside ? null : titleGroup}
        <View ref={bodyPlace} testID="hjm-dialog-body" collapsable={false} style={{ gap: bodyGap, marginTop: beside ? 0 : titleSpace }}>{body}</View>
        {beside ? null : actionsGroup}
      </ScrollView>
      {beside ? actionsGroup : null}
    </View>
  );
}

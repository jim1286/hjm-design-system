import { useContext, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Animated, PanResponder, Pressable, View, type AccessibilityActionEvent, type ViewStyle } from "react-native";
import { motion } from "@hjmds/design-contracts/foundations";
import { chatMessageRecipe, resolveChatMediaColumns, resolveChatMediaStackCard, resolveChatMediaStackFrame, resolveChatMediaStackIndex, screenPatternRecipe, type ChatMediaLayout } from "@hjmds/design-contracts/screen-patterns";
import { useHjmNativeTheme } from "../provider.js";
import { HoldMenuPreviewContext } from "./message-reactions.js";

type ChatMediaItem = Readonly<{ id: string; label: string; preview: ReactNode; aspectRatio?: number; onPress?(): void }>;
/** What a photo does besides opening once the message hands its hold menu to its photos (`reactions.mediaHold`). */
type ChatMediaHold = Readonly<{ menuLabel: string; openMenu(): void; press(): void; tap(open: (() => void) | undefined): void; reply?: Readonly<{ label: string; onPress(): void }> }>;
/** Set while a finger is on the stack: whether a drag of `dx` is the stack's and not the message row's. */
export type ChatMediaDragOwner = (dx: number) => boolean;
type ChatMediaProps = Readonly<{ media: readonly ChatMediaItem[]; hold?: ChatMediaHold }>;
type ChatMediaStackProps = ChatMediaProps & Readonly<{ index: number; onIndexChange(index: number): void; dragOwner: RefObject<ChatMediaDragOwner | null> }>;

/** The photos of one message. `index` lives in the message, so the hold menu's preview shows the photo that was held. */
export function ChatMediaView({ layout, index, onIndexChange, dragOwner, ...props }: ChatMediaStackProps & Readonly<{ layout: ChatMediaLayout }>) {
  return layout === "stack" && props.media.length > 1
    ? <ChatMediaStack {...props} index={index} onIndexChange={onIndexChange} dragOwner={dragOwner} />
    : <ChatMediaGrid {...props} />;
}

/** The hold, the waiting tap and the actions a screen reader has instead of them. */
function holdProps(hold: ChatMediaHold) {
  return {
    delayLongPress: screenPatternRecipe.reactionHoldMs,
    onPressIn: hold.press,
    onLongPress: hold.openMenu,
    accessibilityActions: [{ name: "menu", label: hold.menuLabel }, ...(hold.reply ? [{ name: "reply", label: hold.reply.label }] : [])],
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === "menu") hold.openMenu();
      else if (event.nativeEvent.actionName === "reply") hold.reply?.onPress();
    },
  };
}

function ChatMediaGrid({ media, hold }: ChatMediaProps) {
  // The preview of a held photo is not pressable: a viewer would open under the menu.
  const still = useContext(HoldMenuPreviewContext) && hold !== undefined;
  const columns = resolveChatMediaColumns(media.length);
  const tile = media.length > 1 ? (chatMessageRecipe.mediaWidth - chatMessageRecipe.mediaGap * (columns - 1)) / columns : chatMessageRecipe.mediaWidth;
  return <View {...(still ? { pointerEvents: "none" as const } : {})} style={{ width: chatMessageRecipe.mediaWidth, flexDirection: "row", flexWrap: "wrap", gap: chatMessageRecipe.mediaGap, borderRadius: chatMessageRecipe.bubbleRadius, overflow: "hidden" }}>
    {media.map(item => {
      const size = { width: tile, aspectRatio: media.length > 1 ? 1 : item.aspectRatio ?? 1 };
      return item.onPress && !still
        ? <Pressable key={item.id} accessibilityRole="imagebutton" accessibilityLabel={item.label} {...(hold ? { ...holdProps(hold), onPress: () => hold.tap(item.onPress) } : { onPress: item.onPress })} style={size}>{item.preview}</Pressable>
        : <View key={item.id} accessible accessibilityRole="image" accessibilityLabel={item.label} style={size}>{item.preview}</View>;
    })}
  </View>;
}

function ChatMediaStack({ media, hold, index, onIndexChange, dragOwner }: ChatMediaStackProps) {
  const still = useContext(HoldMenuPreviewContext);
  const { colors, environment } = useHjmNativeTheme();
  const { reducedMotion } = environment;
  const count = media.length;
  const { maxBehind, startDistance, fadeFrom } = chatMessageRecipe.mediaStack;
  const { width, height, travel } = resolveChatMediaStackFrame(count, media.map(item => item.aspectRatio));
  const sign = environment.direction === "rtl" ? -1 : 1;
  /** The photo in front, with the fraction a drag has turned it. */
  const front = useRef(new Animated.Value(index)).current;
  const dragging = useRef(false);
  const settle = (to: number) => {
    front.stopAnimation();
    if (reducedMotion) front.setValue(to);
    else Animated.timing(front, { toValue: to, duration: motion.normal, useNativeDriver: true }).start();
  };
  const settled = useRef(index);
  useEffect(() => { if (settled.current !== index) { settled.current = index; settle(index); } }, [index]);
  useEffect(() => () => { front.stopAnimation(); dragOwner.current = null; }, [dragOwner, front]);
  const hasPhoto = (dx: number) => dx * sign < 0 ? index < count - 1 : index > 0;
  const pan = useMemo(() => {
    const end = (dx: number, vx: number) => {
      dragging.current = false;
      const next = resolveChatMediaStackIndex(index, count, { distance: -dx * sign, velocity: -vx * sign });
      if (next === index) settle(index); else onIndexChange(next);
    };
    return PanResponder.create({
      // Captured before the pressable card keeps the touch, as the message row does.
      onMoveShouldSetPanResponderCapture: (_, state) => Math.abs(state.dx) > startDistance && Math.abs(state.dx) > Math.abs(state.dy) * 2 && hasPhoto(state.dx),
      onPanResponderGrant: () => { dragging.current = true; front.stopAnimation(); },
      onPanResponderMove: (_, state) => front.setValue(Math.max(0, index - 1, Math.min(count - 1, index + 1, index - state.dx * sign / travel))),
      onPanResponderRelease: (_, state) => end(state.dx, state.vx),
      onPanResponderTerminate: () => end(0, 0),
      onPanResponderTerminationRequest: () => true,
    });
  }, [count, front, index, onIndexChange, reducedMotion, sign, travel]);
  const shown = media[index]!;
  const turn = (step: number) => onIndexChange(Math.max(0, Math.min(count - 1, index + step)));
  const held = hold ? holdProps(hold) : undefined;
  // Sampled where the resolver bends; between the samples it is a straight line.
  const distances = [...Array.from({ length: maxBehind + 2 }, (_, step) => maxBehind + 1 - step), -fadeFrom, -1];
  const samples = distances.map(distance => resolveChatMediaStackCard(distance, count));
  const cards: ReactNode[] = [];
  // The farthest card first, so each nearer one is drawn over it. Photos further back mount as their turn comes.
  for (let at = Math.min(count - 1, index + maxBehind + 1); at >= Math.max(0, index - 1); at -= 1) {
    const inputRange = distances.map(distance => at - distance);
    const over = (value: (sample: (typeof samples)[number]) => number) => front.interpolate({ inputRange, outputRange: samples.map(value), extrapolate: "clamp" });
    const item = media[at]!;
    cards.push(<Animated.View key={item.id} pointerEvents={at === index ? "auto" : "none"} style={{
      position: "absolute", top: 0, start: 0, width, height, overflow: "hidden", borderRadius: chatMessageRecipe.bubbleRadius,
      // The page colour between two photos keeps their edges apart.
      borderWidth: chatMessageRecipe.mediaGap, borderColor: colors.bg, backgroundColor: colors.bg,
      opacity: over(sample => sample.opacity), transform: [{ translateX: over(sample => sample.offset * sign) }, { scale: over(sample => sample.scale) }],
    }}>{item.preview}</Animated.View>);
  }
  const frame: ViewStyle = { width: chatMessageRecipe.mediaWidth, height };
  if (still) return <View pointerEvents="none" accessible accessibilityRole="image" accessibilityLabel={shown.label} style={frame}>{cards}</View>;
  // One element for the whole stack: focus stays on it while the photos turn. Screen readers turn it as they adjust a slider.
  const spoken = {
    accessible: true, accessibilityRole: "adjustable" as const, accessibilityLabel: shown.label, accessibilityValue: { text: `${index + 1}/${count}` },
    accessibilityActions: [{ name: "increment" }, { name: "decrement" }, ...(held?.accessibilityActions ?? [])],
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === "increment") turn(1);
      else if (event.nativeEvent.actionName === "decrement") turn(-1);
      else held?.onAccessibilityAction(event);
    },
  };
  return <View {...pan.panHandlers} style={frame}
    onTouchStart={() => { dragOwner.current = dx => dragging.current || hasPhoto(dx); }} onTouchEnd={() => { dragOwner.current = null; }} onTouchCancel={() => { dragOwner.current = null; }}>
    {hold ? <Pressable {...held} {...spoken} onPress={() => hold.tap(shown.onPress)} style={frame}>{cards}</Pressable>
      : shown.onPress ? <Pressable {...spoken} onPress={shown.onPress} style={frame}>{cards}</Pressable>
      // Without a press of its own it leaves the hold to the message around it.
      : <View {...spoken} style={frame}>{cards}</View>}
  </View>;
}

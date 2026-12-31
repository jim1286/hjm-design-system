import { forwardRef, useContext, useId, useInsertionEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from "react";
import { Animated, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from "react-native";
import { useInnerScrollYield } from "./inner-scroll-yield.js";
import { SheetBodyScrollContext, SheetScrollOwnershipContext } from "./sheet-body-scroll.js";

export type SheetScrollViewProps = ScrollViewProps & Readonly<{
  /** Value-changing wheels and inner code panes keep the whole gesture, including at their top. */
  gestureRole?: "body" | "input";
}>;

const horizontalMarginKeys = ["marginHorizontal", "marginLeft", "marginRight", "marginStart", "marginEnd"] as const;
const wrapperLayoutKeys = ["flex", "flexGrow", "flexBasis", ...horizontalMarginKeys] as const;
type WrapperLayout = Pick<ViewStyle, (typeof wrapperLayoutKeys)[number]>;
// How the content container places its children, which are the pinned view's once there is one.
const childLayoutKeys = ["gap", "rowGap", "columnGap", "alignItems", "justifyContent"] as const;
type ChildLayout = Pick<ViewStyle, (typeof childLayoutKeys)[number]>;
const noHorizontalMargins: WrapperLayout = { marginHorizontal: 0, marginLeft: 0, marginRight: 0, marginStart: 0, marginEnd: 0 };

/** The scrollers of a Sheet's body lend their offsets to dismissal; deeper scrollers keep their own gesture. */
export const SheetScrollView = forwardRef<ComponentRef<typeof ScrollView>, SheetScrollViewProps>(function SheetScrollView(
  { gestureRole = "body", children, ...props }, ref,
) {
  const available = useContext(SheetBodyScrollContext);
  const ownership = useContext(SheetScrollOwnershipContext);
  const wiring = gestureRole === "body" ? available : null;
  const listener = useRef(props.onScroll);
  listener.current = props.onScroll;
  const offset = useRef(0);
  const id = useId();
  const pulls = wiring?.pulls, pull = pulls?.of(id), scrollEvent = wiring?.scrollEvent;
  useLayoutEffect(() => { if (pull) pulls?.join(pull); }, [pull, pulls]);
  // An insertion effect is cleaned up only when the list is gone: one hidden by an Activity keeps its pull. Fast Refresh
  // runs both halves again, so the setup takes back what the cleanup has just freed.
  useInsertionEffect(() => { pulls?.of(id); return () => pulls?.release(id); }, [id, pulls]);
  // Born with its listener and never taken apart: a hidden Activity cleans up effects but renders nothing anew, and a
  // listener removed there stayed away once the list was shown again (2026-12-24 review).
  const onScroll = useMemo(() => pull && scrollEvent?.(pull, event => {
    offset.current = event.nativeEvent.contentOffset.y;
    listener.current?.(event);
  }), [pull, scrollEvent]);
  const scrollProps = pull && wiring?.scrollProps(pull);
  const innerScrollYield = useInnerScrollYield();
  const responderProps = { ...innerScrollYield, disableScrollViewPanResponder: innerScrollYield.disableScrollViewPanResponder || props.disableScrollViewPanResponder === true };
  if (!ownership) return <ScrollView {...props} {...responderProps} ref={ref}>{children}</ScrollView>;
  // Flex layout is mirrored onto the responder wrapper and horizontal margins move to it; all visual/scroll viewport
  // props stay on the scroller. A VirtualList in a Sheet reaches past its box by a negative margin for the ListRow
  // bleed (listRowScrollRoom); left on the scroller inside a wrapper of the original width, that reach would hang
  // outside the wrapper, where Android stops taking touches (2026-12-08 HJM extension design 2 §3).
  const layout = StyleSheet.flatten(props.style as StyleProp<WrapperLayout>) ?? {};
  const wrapperLayout: WrapperLayout = Object.fromEntries(wrapperLayoutKeys.flatMap(key => layout[key] === undefined ? [] : [[key, layout[key]]]));
  const movesMargins = horizontalMarginKeys.some(key => layout[key] !== undefined);
  const content = StyleSheet.flatten(props.contentContainerStyle as StyleProp<ChildLayout>) ?? {};
  // Without these the rows of a photo grid lost the gap between them, and an empty list's line its centre (2026-12-31).
  const childLayout: ChildLayout = Object.fromEntries(childLayoutKeys.flatMap(key => content[key] === undefined ? [] : [[key, content[key]]]));
  const ScrollHost = wiring ? Animated.ScrollView : ScrollView;
  return <View {...wiring?.wrapperProps}
    // Capture runs from outer to inner: the deepest scroller decides ownership before any responder claims it.
    onTouchStartCapture={() => { if (wiring) wiring.startTouch(offset.current); else ownership.keepScroll(); }}
    style={{ flexShrink: 1, minHeight: 0, ...wrapperLayout }}>
    <ScrollHost {...props} {...responderProps} style={movesMargins ? [props.style, noHorizontalMargins] : props.style} ref={ref}
      scrollEnabled={props.scrollEnabled !== false && scrollProps?.scrollEnabled !== false}
      onLayout={event => { scrollProps?.onLayout?.(event); props.onLayout?.(event); }}
      // The AnimatedEvent itself, so iOS keeps the offset and the pin on the native driver. Its type is that of a handler.
      onScroll={(onScroll ?? props.onScroll) as ScrollViewProps["onScroll"]}
      scrollEventThrottle={wiring ? 16 : props.scrollEventThrottle}
      onScrollBeginDrag={event => { scrollProps?.onScrollBeginDrag?.(event); props.onScrollBeginDrag?.(event); }}
      onScrollEndDrag={event => { scrollProps?.onScrollEndDrag?.(event); props.onScrollEndDrag?.(event); }}>
      <SheetBodyScrollContext.Provider value={null}>
        {/* Pinned to the sheet while an iOS top overscroll moves it. */}
        {pull ? <Animated.View style={[{ flexGrow: 1 }, childLayout, { transform: [{ translateY: pull.pin }] }]}>{children}</Animated.View> : children}
      </SheetBodyScrollContext.Provider>
    </ScrollHost>
  </View>;
});

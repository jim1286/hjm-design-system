import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Animated, View, type ViewProps } from "react-native";
import type { easing } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "../provider.js";
import { ChevronGlyph } from "./lucide-glyph.js";
import { motionCurve } from "./overlay-motion.js";

type DisclosureStep = Readonly<{ duration: number; easing: keyof typeof easing }>;
export type DisclosureTransition = Readonly<{ enter: DisclosureStep; exit: DisclosureStep }>;

/** 0 closed, 1 open. Reversing midway continues from where the value is. */
function useDisclosureProgress(open: boolean, transition: DisclosureTransition, native: boolean, onSettled?: (open: boolean) => void): Animated.Value {
  const { environment } = useHjmNativeTheme();
  const [progress] = useState(() => new Animated.Value(open ? 1 : 0));
  const target = useRef(open);
  const settled = useRef(onSettled);
  settled.current = onSettled;
  useLayoutEffect(() => {
    if (target.current === open) return;
    target.current = open;
    if (environment.reducedMotion) {
      progress.stopAnimation();
      progress.setValue(open ? 1 : 0);
      settled.current?.(open);
      return;
    }
    const step = open ? transition.enter : transition.exit;
    Animated.timing(progress, {
      toValue: open ? 1 : 0, duration: step.duration, easing: motionCurve(step.easing), useNativeDriver: native,
    }).start(({ finished }) => { if (finished) settled.current?.(open); });
  }, [environment.reducedMotion, native, open, progress, transition]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  return progress;
}

/**
 * The content of one disclosure, opening and closing by its own height. LayoutAnimation did this before and animated
 * whatever else committed in the same frame anywhere in the app. The height is read from the committed layout before
 * paint; where a host cannot answer in time (the old architecture) the content appears at full height at once.
 */
export function DisclosurePanel({ open, keepMounted = false, transition, children, style, ...props }: Readonly<{
  open: boolean;
  keepMounted?: boolean;
  transition: DisclosureTransition;
  children: ReactNode;
}> & Omit<ViewProps, "children">) {
  const { environment } = useHjmNativeTheme();
  const [present, setPresent] = useState(open);
  // Outside a running transition the panel has no height of its own, so its content can grow freely.
  const [moving, setMoving] = useState(false);
  const [height, setHeight] = useState(0);
  const content = useRef<ComponentRef<typeof View>>(null);
  const wasOpen = useRef(open);
  if (open && !present) setPresent(true);
  const mounted = open || present;

  // Declared before the progress hook: its layout effect must run first, while the content still has its full size.
  useLayoutEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    if (environment.reducedMotion) return;
    let beforePaint = true;
    content.current?.measure?.((_x, _y, _width, measured) => {
      if (beforePaint && measured > 0) { setHeight(measured); setMoving(true); }
    });
    beforePaint = false;
  }, [environment.reducedMotion, open]);
  const progress = useDisclosureProgress(open, transition, false, (nowOpen) => {
    setMoving(false);
    if (!nowOpen) setPresent(false);
  });

  if (!mounted && !keepMounted) return null;
  return (
    <Animated.View
      pointerEvents={open ? "auto" : "none"}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
      style={[
        { display: mounted ? "flex" : "none" },
        moving ? { overflow: "hidden", opacity: progress, height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) } : null,
      ]}
    >
      <View {...props} ref={content} style={[style, { flexShrink: 0 }]}
        onLayout={event => { props.onLayout?.(event); if (moving && event.nativeEvent.layout.height > 0) setHeight(event.nativeEvent.layout.height); }}>
        {children}
      </View>
    </Animated.View>
  );
}

/** One chevron turning from the reading end to down, so the mark keeps its identity while the state changes. */
export function DisclosureMark({ open, transition, size, color }: Readonly<{ open: boolean; transition: DisclosureTransition; size: number; color: string }>) {
  const { environment } = useHjmNativeTheme();
  const progress = useDisclosureProgress(open, transition, true);
  const turn = environment.direction === "rtl" ? "-90deg" : "90deg";
  return (
    <Animated.View style={{ transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", turn] }) }] }}>
      <ChevronGlyph direction="end" size={size} color={color} />
    </Animated.View>
  );
}

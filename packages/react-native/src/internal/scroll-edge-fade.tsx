import { createContext, useEffect, useId, useRef, useState } from "react";
import { Animated } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { bottomCtaRecipe } from "@hjmds/design-contracts/recipes";
import { motion } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "../provider.js";

/**
 * Whether content continues under the screen's footer, for a footer that draws its own bar (`contentInset="none"`);
 * `undefined` outside a ScreenLayout. A footer separates itself from content that runs under it, so with nothing
 * left to scroll it draws no edge at all.
 */
export const ContentBelowContext = createContext<boolean | undefined>(undefined);

/** Set by a `scroll="content"` screen, whose scroller belongs to its body, so that scroller can answer instead. */
export const ContentBelowReporterContext = createContext<((below: boolean) => void) | null>(null);

/** Same owner: how far that scroller has moved, for the screen's title (`screenHeaderRecipe.titleAway`). */
export const BodyOffsetReporterContext = createContext<((y: number) => void) | null>(null);

export type ContentBelowTracker = Readonly<{
  onViewport: (height: number) => void;
  onContent: (height: number) => void;
  onOffset: (y: number) => void;
  /** The scroller is gone: nothing continues under the bar, and the next scroller is measured from scratch. */
  leave: () => void;
}>;

/** Follows one vertical scroller and calls `report` only when the answer changes. */
export function useContentBelowTracker(report: ((below: boolean) => void) | null): ContentBelowTracker {
  const latest = useRef(report);
  latest.current = report;
  const [tracker] = useState(() => {
    let viewport = 0, content = 0, offset = 0, last = false, present = true;
    const update = () => {
      // Under a point of rounding is not content.
      const next = present && viewport > 0 && content - offset - viewport > 1;
      if (next === last) return;
      last = next;
      latest.current?.(next);
    };
    return {
      onViewport: (height: number) => { viewport = height; update(); },
      onContent: (height: number) => { content = height; update(); },
      onOffset: (y: number) => { offset = y; update(); },
      leave: () => { viewport = 0; content = 0; offset = 0; update(); },
      attend: (attending: boolean) => { present = attending; update(); },
    };
  });
  // Going away answers "nothing below" but keeps the sizes: an Activity runs the same cleanup when it only hides the
  // screen, and a screen shown again at the same size is not measured again.
  useEffect(() => { tracker.attend(true); return () => tracker.attend(false); }, [tracker]);
  return tracker;
}

/**
 * The scrolling content dissolving into the ground just above a pinned bar, or (`edge="top"`) just under the header. A sibling of the bar's content, placed
 * outside its top edge by `gap`, the blank distance between the scroller's lower edge and the bar. Drawn with
 * react-native-svg, the one gradient every consumer already installs (required peer): expo-linear-gradient is
 * declared by one app only and Reanimated is missing in another.
 */
export function ScrollEdgeFade({ visible, color, gap = 0, edge = "bottom", testID }: Readonly<{ edge?: "top" | "bottom"; visible: boolean; color: string; gap?: number; testID?: string }>) {
  const { environment } = useHjmNativeTheme();
  const id = `hjm-edge-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [opacity] = useState(() => new Animated.Value(visible ? 1 : 0));
  const shown = useRef(visible);
  useEffect(() => {
    if (shown.current === visible) return;
    shown.current = visible;
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: environment.reducedMotion ? 0 : motion.fast, useNativeDriver: true }).start();
  }, [environment.reducedMotion, opacity, visible]);
  useEffect(() => () => opacity.stopAnimation(), [opacity]);
  const { height } = bottomCtaRecipe.fade;
  return (
    <Animated.View testID={testID} pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: edge === "top" ? 0 : -(height + gap), left: 0, right: 0, height, opacity }}>
      <Svg width="100%" height={height}>
        <Defs><LinearGradient id={id} x1="0" y1={edge === "top" ? "1" : "0"} x2="0" y2={edge === "top" ? "0" : "1"}>
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset="1" stopColor={color} stopOpacity={1} />
        </LinearGradient></Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

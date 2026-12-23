import { skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Animated, View, type LayoutRectangle, type ViewStyle } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
import { motionCurve } from "./overlay-motion.js";
import { PhysicalLayer } from "./physical-layer.js";
import { settleValue } from "./settle-value.js";

type LoadingPlaceholderOptions = Readonly<{
  /** The region is loading and has a placeholder. */
  loading: boolean;
  /** The region's own content can be drawn. Anything else (an error, an empty state) replaces the placeholder at once. */
  ready: boolean;
  /** One localized busy name for the whole placeholder. */
  label?: string | undefined;
  /**
   * The placeholder takes the whole body height, as ScreenLayout's ready body does. A screen body that fills it (a swipe
   * deck, a paged launcher, `flex: 1`) could not draw its shape at that size while the wrappers kept their content
   * height (2026-12-12 Utilverse feed card and home launcher skeletons). CompositionLayout leaves it off: its region
   * keeps its content height, so a footer after it does not move.
   */
  fill?: boolean;
  children: ReactNode;
}>;

/**
 * When a loading placeholder is seen (2026-12-23): not at all when the content arrives within `delay`, at least `minimum`
 * once it is on screen, and faded off the content that replaces it. Before that it already takes its place and announces
 * the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling
 * so that the content is neither wrapped nor mounted twice.
 */
export function useLoadingPlaceholder({ loading, ready, label, fill = false, children }: LoadingPlaceholderOptions): Readonly<{ held: ReactNode; leaving: ReactNode }> {
  const { delay, minimum, crossfade } = skeletonRecipe.timing;
  const { environment } = useHjmNativeTheme();
  const [phase, setPhase] = useState<"hidden" | "shown" | "leaving">("hidden");
  const [opacity] = useState(() => new Animated.Value(0));
  const shownAt = useRef(0);
  const box = useRef<LayoutRectangle | null>(null);
  // The product stops passing (or changes) its placeholder once the content is ready.
  const last = useRef<Readonly<{ label: string | undefined; children: ReactNode }>>({ label, children });
  if (loading) last.current = { label, children };

  useLayoutEffect(() => {
    if (loading) {
      if (phase === "shown") return;
      settleValue(opacity, 0);
      const timer = setTimeout(() => { shownAt.current = Date.now(); setPhase("shown"); }, delay);
      return () => clearTimeout(timer);
    }
    if (phase !== "shown") return;
    const rest = ready ? shownAt.current + minimum - Date.now() : 0;
    const leave = () => setPhase(ready ? "leaving" : "hidden");
    if (rest <= 0) { leave(); return; }
    const timer = setTimeout(leave, rest);
    return () => clearTimeout(timer);
  }, [loading, ready, phase, opacity, delay, minimum]);

  useEffect(() => {
    if (phase === "hidden") return;
    const animation = Animated.timing(opacity, {
      toValue: phase === "shown" ? 1 : 0, duration: crossfade, easing: motionCurve(phase === "shown" ? "enter" : "exit"), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished && phase === "leaving") setPhase("hidden"); });
    return () => animation.stop();
  }, [phase, opacity, crossfade]);

  const stretch: ViewStyle | undefined = fill ? { flexGrow: 1 } : undefined;
  const drawing = <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={stretch}>{last.current.children}</View>;
  const name = last.current.label;
  if (loading || (ready && phase === "shown")) {
    return { leaving: null, held: <Animated.View accessible accessibilityRole="progressbar" {...(name ? { accessibilityLabel: name } : {})} accessibilityState={{ busy: true }} accessibilityLiveRegion="polite"
      onLayout={event => { box.current = event.nativeEvent.layout; }} style={[stretch, { opacity }]}>{drawing}</Animated.View> };
  }
  const place = box.current;
  return { held: null, leaving: phase === "leaving" && place ? <PhysicalLayer><Animated.View testID="hjm-placeholder-leaving" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ direction: environment.direction, position: "absolute", left: place.x, top: place.y, width: place.width, height: place.height, overflow: "hidden", opacity }}>{drawing}</Animated.View></PhysicalLayer> : null };
}

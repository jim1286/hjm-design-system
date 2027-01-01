import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { marqueeTextRecipe, resolveMarqueePass } from "@hjmds/design-contracts/components/marquee-text";
import { useEffect, useState } from "react";
import { Animated, AppState, Easing, View } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text, type TextProps } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type MarqueeTextProps = Pick<TextProps, "tone" | "emphasis"> & Readonly<{
  /** Plain text. Line breaks are drawn as spaces. */
  children: string;
  variant?: TextVariant;
  /** dp a second. */
  speed?: number;
  /** Passes again and again. By default the line passes once and then stands with an ellipsis. */
  loop?: boolean;
  /** True holds the line still with an ellipsis: a pause button, a screen or row nobody sees. */
  paused?: boolean;
  /** Spoken instead of the text. */
  accessibilityLabel?: string;
  layoutStyle?: HjmCompositionStyleProp;
  testID?: string;
}>;

/**
 * MarqueeText (beta): a line that does not fit passes slowly, once unless `loop` (2027-01-01: text that never stops pulls
 * the eye from the rest of the screen); one that fits stands. With reduced motion it stands with an ellipsis. A screen
 * reader hears it once, whole.
 */
export function MarqueeText({ children, variant = "body", tone, emphasis, speed = marqueeTextRecipe.speed, loop = false, paused = false, accessibilityLabel, layoutStyle, testID }: MarqueeTextProps) {
  const { environment } = useHjmNativeTheme();
  const line = children.replace(/\s*[\r\n]+\s*/g, " ");
  const [box, setBox] = useState(0);
  const [text, setText] = useState(0);
  const [foreground, setForeground] = useState(AppState.currentState !== "background");
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => subscription.remove();
  }, []);
  const pass = resolveMarqueePass(text, box, speed);
  const [passed, setPassed] = useState<string | null>(null);
  const moving = pass !== null && !paused && !environment.reducedMotion && foreground && (loop || passed !== line);
  const rtl = environment.direction === "rtl";
  const distance = pass?.distance ?? 0;
  const duration = pass?.duration ?? 0;
  useEffect(() => {
    offset.setValue(0);
    if (!moving) return undefined;
    // The second copy stands where the first began, so jumping back to 0 is not seen.
    const once = Animated.sequence([
      Animated.delay(marqueeTextRecipe.pause),
      Animated.timing(offset, { toValue: rtl ? distance : -distance, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
    ]);
    const motion = loop ? Animated.loop(once) : once;
    motion.start(({ finished }) => { if (finished && !loop) setPassed(line); });
    return () => motion.stop();
  }, [moving, distance, duration, rtl, offset, line, loop]);
  const style = { ...(tone === undefined ? {} : { tone }), ...(emphasis === undefined ? {} : { emphasis }), variant };
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel ?? line}
      onLayout={(event) => setBox(event.nativeEvent.layout.width)} style={[{ alignSelf: "stretch", overflow: "hidden", direction: environment.direction }, layoutStyle]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {/* Gives the box its height in both states, and is what stands when the line does not move. */}
        <View style={{ opacity: moving ? 0 : 1 }}>
          <Text {...style} numberOfLines={1}>{line}</Text>
        </View>
        {/* A row wider than any line, so the copy inside takes its own width and can be measured. */}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, start: 0, width: marqueeTextRecipe.measureWidth, flexDirection: "row", opacity: 0 }}>
          <View onLayout={(event) => setText(event.nativeEvent.layout.width)}>
            <Text {...style} numberOfLines={1}>{line}</Text>
          </View>
        </View>
        {moving ? (
          <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, start: 0, width: distance * 2, flexDirection: "row", transform: [{ translateX: offset }] }}>
            {[0, 1].map((copy) => (
              <View key={copy} style={{ width: distance }}>
                <View style={{ width: Math.ceil(text) }}><Text {...style} numberOfLines={1}>{line}</Text></View>
              </View>
            ))}
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

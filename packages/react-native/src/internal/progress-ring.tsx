// The one ring renderer (2026-12-08 HJM extension design D1). Circular Progress drew its ring as two clipped,
// rotated half borders and TimerDisplay needs a ring whose arc moves continuously; two drawings of the same ring would
// let the next fix land on one of them only. Both draw here: an SVG track circle and an arc circle whose dash shows
// `fraction` of the circumference, starting at 12 o'clock and running clockwise (the half-border ring's geometry: the
// stroke sits inside the diameter, so the arc's centre line is at (diameter − stroke) / 2). Progress passes `butt` ends
// to keep its look; the timer passes `round`. react-native-svg is a required peer since the Lucide move (2026-11-05).
import { memo, useEffect, useRef, type ComponentRef } from "react";
import { StyleSheet, type Animated } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

export type ProgressRingProps = Readonly<{
  diameter: number;
  strokeWidth: number;
  /** Filled share of the ring, 0–1, at render. With `driver`, the value the arc starts from. */
  fraction: number;
  trackColor: string;
  color: string;
  linecap: "butt" | "round";
  /**
   * Moves the arc between renders. SVG geometry cannot run on the native driver (toggle-feedback.tsx has the same
   * constraint), so a JS-driven value sets the dash offset on the arc host directly instead of re-rendering the ring.
   */
  driver?: Animated.Value;
}>;

/** Dash offset that leaves `fraction` of the circumference drawn. */
export function progressRingDashOffset(circumference: number, fraction: number): number {
  return circumference * (1 - Math.max(0, Math.min(1, fraction)));
}

export const ProgressRing = memo(function ProgressRing({ diameter, strokeWidth, fraction, trackColor, color, linecap, driver }: ProgressRingProps) {
  const radius = (diameter - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const centre = diameter / 2;
  const arc = useRef<ComponentRef<typeof Circle>>(null);
  // An empty arc is not drawn: a round end would still paint a dot at 12 o'clock.
  const visible = (value: number) => value > 0.0005;
  useEffect(() => {
    if (!driver) return;
    const listener = driver.addListener(({ value }) => {
      (arc.current as { setNativeProps?: (props: Record<string, unknown>) => void } | null)?.setNativeProps?.({
        strokeDashoffset: progressRingDashOffset(circumference, value),
        strokeOpacity: visible(value) ? 1 : 0,
      });
    });
    return () => driver.removeListener(listener);
  }, [driver, circumference]);
  return (
    <Svg
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      width={diameter}
      height={diameter}
      viewBox={`0 0 ${diameter} ${diameter}`}
      style={StyleSheet.absoluteFill}
    >
      <Circle cx={centre} cy={centre} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
      <G rotation={-90} origin={`${centre}, ${centre}`}>
        <Circle
          ref={arc}
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap={linecap}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={progressRingDashOffset(circumference, fraction)}
          strokeOpacity={visible(fraction) ? 1 : 0}
        />
      </G>
    </Svg>
  );
});

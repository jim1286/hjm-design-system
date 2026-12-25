import { journeyProgressRecipe, resolveJourneyProgress, validateJourneyWaypoints, type JourneyEnd, type JourneyMarkerSize, type JourneyProgressDescriptor } from "@hjmds/design-contracts/components/journey-progress";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { Animated, AppState, View } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { motionCurve } from "./internal/overlay-motion.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { settleValue } from "./internal/settle-value.js";

export type { JourneyCertainty, JourneyEnd, JourneyMarkerSize } from "@hjmds/design-contracts/components/journey-progress";
export type JourneyProgressProps = JourneyProgressDescriptor & Readonly<{
  /** Decorative traveller (an animal, a plane), centred on the position. */
  marker: ReactNode;
  markerSize?: JourneyMarkerSize;
  /** Visible position under the marker ("60%", "about 60%"); omitted, the position is only spoken. */
  valueLabel?: string;
  start?: JourneyEnd;
  end?: JourneyEnd;
  /** Dots at both ends of the line. */
  showEndpoints?: boolean;
  /** Decorative stops on the line; `content` replaces the dot. Their meaning belongs in `label` or `valueText`. */
  waypoints?: readonly Readonly<{ id: string; progress: number; content?: ReactNode }>[];
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Something travelling from one place to another. A guessed position is dashed, spoken as one and never "arrived". */
export function JourneyProgress({ label, progress, certainty, valueText, stopped = false, marker, markerSize = journeyProgressRecipe.defaults.markerSize, valueLabel, start, end, showEndpoints = true, waypoints = [], layoutStyle }: JourneyProgressProps) {
  const recipe = journeyProgressRecipe;
  const theme = useHjmNativeTheme();
  const journey = resolveJourneyProgress({ label, progress, certainty, ...(valueText === undefined ? {} : { valueText }) });
  validateJourneyWaypoints(waypoints);
  // Both are read before the first paint: from onLayout alone the road and the value came in late (2026-12-23).
  const railRef = useRef<ComponentRef<typeof View>>(null), valueRef = useRef<ComponentRef<typeof View>>(null);
  const { width: railWidth, onWidthLayout } = useContainerWidth(railRef, undefined);
  const { width: valueWidth, onWidthLayout: onValueLayout } = useContainerWidth(valueRef, undefined);
  const width = railWidth ?? 0;
  const box = recipe.marker[markerSize];
  const track = Math.max(0, width - box);
  const rtl = theme.environment.direction === "rtl";
  const position = useRef(new Animated.Value(journey.position)).current;
  const reduced = theme.environment.reducedMotion;
  const placed = useRef(journey.position);
  useEffect(() => {
    if (placed.current === journey.position && !reduced) return;
    placed.current = journey.position;
    if (reduced || AppState.currentState !== "active") { settleValue(position, journey.position); return; }
    const move = Animated.timing(position, { toValue: journey.position, duration: recipe.move.duration, easing: motionCurve(recipe.move.easing), useNativeDriver: true });
    move.start();
    return () => move.stop();
  }, [journey.position, position, reduced]);
  const color = (reference: Parameters<typeof resolveColorReference>[0]) => resolveColorReference(reference, theme.palette);
  const ink = color(stopped ? recipe.line.stopped : recipe.line.travelled);
  const rest = color(recipe.line.rest);
  const along = (from: number, to: number) => position.interpolate({ inputRange: [0, 1], outputRange: rtl ? [-from, -to] : [from, to] });
  const lineTop = (box - recipe.line.width) / 2;
  const dot = (at: number, size: number, filled: boolean) => ({ position: "absolute" as const, top: (box - size) / 2, start: box / 2 + track * at - size / 2, width: size, height: size, borderRadius: size / 2,
    borderWidth: recipe.endpoint.border, borderColor: filled ? ink : rest, backgroundColor: filled ? ink : color(recipe.endpoint.ground) });
  const known = progress !== null;
  const line = (backgroundColor: string) => <View style={{ position: "absolute", top: lineTop, start: box / 2, width: track, height: recipe.line.width, backgroundColor }} />;
  const stops = (reached: boolean) => waypoints.map((waypoint) => waypoint.content === undefined ? <View key={waypoint.id} style={dot(waypoint.progress, recipe.waypoint.size, reached)} /> : null);
  // The road is open where the marker stands (2026-12-23): an outline glyph showed the line running through it, and a
  // patch behind it would need to know whether it lies on the canvas or a card. Each side is a window as wide as the rail
  // whose edge meets the marker's box; its content moves back by the same amount, so the road stays still and only
  // transforms move.
  const side = (part: "travelled" | "ahead", content: ReactNode) => {
    const [from, to] = part === "travelled" ? [-width, -box] as const : [box, width] as const;
    const least = Math.min(1, (box / 2 + recipe.leastRoad) / track);
    const opacity = part === "travelled"
      ? position.interpolate({ inputRange: [0, least, least, 1], outputRange: [0, 0, 1, 1] })
      : position.interpolate({ inputRange: [0, 1 - least, 1 - least, 1], outputRange: [1, 1, 0, 0] });
    // The window's box reaches past the rail; without this it would take touches meant for a neighbour (as Web).
    return <Animated.View testID={`hjm-journey-${part}-side`} pointerEvents="none" style={{ position: "absolute", top: 0, start: 0, width, height: box, overflow: "hidden", opacity, transform: [{ translateX: along(from, to) }] }}>
      <Animated.View style={{ width, height: box, transform: [{ translateX: along(-from, -to) }] }}>{content}</Animated.View>
    </Animated.View>;
  };
  return (
    <View style={[{ gap: recipe.gap, direction: theme.environment.direction }, layoutStyle]}>
      <View ref={railRef} accessible accessibilityRole="progressbar" accessibilityLabel={label}
        accessibilityValue={journey.valueNow === null ? { text: journey.valueText } : { min: 0, max: 100, now: journey.valueNow, text: journey.valueText }}
        onLayout={(event) => onWidthLayout(event.nativeEvent.layout.width)} style={{ height: box }}>
        {width > 0 ? <>
          {side("travelled", <>
            {line(rest)}
            {journey.line === "none" ? null : (
              <View testID="hjm-journey-travelled" style={{ position: "absolute", top: lineTop, start: box / 2, width: track, height: recipe.line.width, overflow: "hidden", flexDirection: "row", gap: recipe.dash.gap, ...(journey.line === "solid" ? { backgroundColor: ink } : {}) }}>
                {journey.line === "dashed"
                  ? Array.from({ length: Math.ceil(track / (recipe.dash.length + recipe.dash.gap)) }, (_, index) => <View key={index} style={{ width: recipe.dash.length, flexShrink: 0, backgroundColor: ink }} />)
                  : null}
              </View>
            )}
            {showEndpoints ? <View testID="hjm-journey-start" style={dot(0, recipe.endpoint.size, known)} /> : null}
            {stops(known)}
          </>)}
          {side("ahead", <>
            {line(rest)}
            {stops(false)}
            {/* Always open: on arrival the marker stands over it, so a fill could only show before the marker gets there. */}
            {showEndpoints ? <View testID="hjm-journey-destination" style={dot(1, recipe.endpoint.size, false)} /> : null}
          </>)}
          {waypoints.map((waypoint) => waypoint.content === undefined ? null
            : <View key={waypoint.id} style={{ position: "absolute", top: 0, start: track * waypoint.progress, width: box, height: box, alignItems: "center", justifyContent: "center" }}>{waypoint.content}</View>)}
          <Animated.View testID="hjm-journey-marker" style={{ position: "absolute", top: 0, start: 0, width: box, height: box, alignItems: "center", justifyContent: "center", transform: [{ translateX: along(0, track) }] }}>{marker}</Animated.View>
        </> : null}
      </View>
      {valueLabel === undefined ? null : (
        // The text crosses the width it leaves free on the marker's own value, so both move together and it never leaves
        // either edge. Until it is measured that width is unknown, and it waits unseen like the rail.
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row" }}>
          <Animated.View ref={valueRef} testID="hjm-journey-value" onLayout={(event) => onValueLayout(event.nativeEvent.layout.width)}
            style={{ flexShrink: 1, opacity: width > 0 && valueWidth !== null ? 1 : 0, transform: [{ translateX: along(0, Math.max(0, width - (valueWidth ?? 0))) }] }}>
            <Text variant={recipe.value.textVariant} color={color(recipe.value.color)} numeric="tabular">{valueLabel}</Text>
          </Animated.View>
        </View>
      )}
      {start || end ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: recipe.ends.gap }}>
          <End place={start} align="flex-start" />
          <End place={end} align="flex-end" />
        </View>
      ) : null}
    </View>
  );
}

function End({ place, align }: Readonly<{ place: JourneyEnd | undefined; align: "flex-start" | "flex-end" }>) {
  const { palette, environment } = useHjmNativeTheme();
  const recipe = journeyProgressRecipe.ends;
  // RN has no logical textAlign, so the side is resolved here.
  const textAlign = (align === "flex-start") === (environment.direction !== "rtl") ? "left" : "right";
  return (
    <View style={{ flex: 1, minWidth: 0, alignItems: align }}>
      {place ? <Text variant={recipe.textVariant} color={resolveColorReference(recipe.label, palette)} align={textAlign}>{place.label}</Text> : null}
      {place?.caption ? <Text variant={recipe.captionVariant} color={resolveColorReference(recipe.caption, palette)} align={textAlign}>{place.caption}</Text> : null}
    </View>
  );
}

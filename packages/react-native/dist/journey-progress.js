import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { journeyProgressRecipe, resolveJourneyProgress, validateJourneyWaypoints } from "@hjmds/design-contracts/components/journey-progress";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useRef } from "react";
import { Animated, AppState, View } from "react-native";
import { motionCurve } from "./internal/overlay-motion.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { settleValue } from "./internal/settle-value.js";
/** Something travelling from one place to another. A guessed position is dashed, spoken as one and never "arrived". */
export function JourneyProgress({ label, progress, certainty, valueText, stopped = false, marker, markerSize = journeyProgressRecipe.defaults.markerSize, valueLabel, start, end, showEndpoints = true, waypoints = [], layoutStyle }) {
    const recipe = journeyProgressRecipe;
    const theme = useHjmNativeTheme();
    const journey = resolveJourneyProgress({ label, progress, certainty, ...(valueText === undefined ? {} : { valueText }) });
    validateJourneyWaypoints(waypoints);
    // Both are read before the first paint: from onLayout alone the road and the value came in late (2026-12-23).
    const railRef = useRef(null), valueRef = useRef(null);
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
        if (placed.current === journey.position && !reduced)
            return;
        placed.current = journey.position;
        if (reduced || AppState.currentState !== "active") {
            settleValue(position, journey.position);
            return;
        }
        const move = Animated.timing(position, { toValue: journey.position, duration: recipe.move.duration, easing: motionCurve(recipe.move.easing), useNativeDriver: true });
        move.start();
        return () => move.stop();
    }, [journey.position, position, reduced]);
    const color = (reference) => resolveColorReference(reference, theme.palette);
    const ink = color(stopped ? recipe.line.stopped : recipe.line.travelled);
    const rest = color(recipe.line.rest);
    const along = (from, to) => position.interpolate({ inputRange: [0, 1], outputRange: rtl ? [-from, -to] : [from, to] });
    const lineTop = (box - recipe.line.width) / 2;
    const dot = (at, size, filled) => ({ position: "absolute", top: (box - size) / 2, start: box / 2 + track * at - size / 2, width: size, height: size, borderRadius: size / 2,
        borderWidth: recipe.endpoint.border, borderColor: filled ? ink : rest, backgroundColor: filled ? ink : color(recipe.endpoint.ground) });
    const known = progress !== null;
    const line = (backgroundColor) => _jsx(View, { style: { position: "absolute", top: lineTop, start: box / 2, width: track, height: recipe.line.width, backgroundColor } });
    const stops = (reached) => waypoints.map((waypoint) => waypoint.content === undefined ? _jsx(View, { style: dot(waypoint.progress, recipe.waypoint.size, reached) }, waypoint.id) : null);
    // The road is open where the marker stands (2026-12-23): an outline glyph showed the line running through it, and a
    // patch behind it would need to know whether it lies on the canvas or a card. Each side is a window as wide as the rail
    // whose edge meets the marker's box; its content moves back by the same amount, so the road stays still and only
    // transforms move.
    const side = (part, content) => {
        const [from, to] = part === "travelled" ? [-width, -box] : [box, width];
        const least = Math.min(1, (box / 2 + recipe.leastRoad) / track);
        const opacity = part === "travelled"
            ? position.interpolate({ inputRange: [0, least, least, 1], outputRange: [0, 0, 1, 1] })
            : position.interpolate({ inputRange: [0, 1 - least, 1 - least, 1], outputRange: [1, 1, 0, 0] });
        // The window's box reaches past the rail; without this it would take touches meant for a neighbour (as Web).
        return _jsx(Animated.View, { testID: `hjm-journey-${part}-side`, pointerEvents: "none", style: { position: "absolute", top: 0, start: 0, width, height: box, overflow: "hidden", opacity, transform: [{ translateX: along(from, to) }] }, children: _jsx(Animated.View, { style: { width, height: box, transform: [{ translateX: along(-from, -to) }] }, children: content }) });
    };
    return (_jsxs(View, { style: [{ gap: recipe.gap, direction: theme.environment.direction }, layoutStyle], children: [_jsx(View, { ref: railRef, accessible: true, accessibilityRole: "progressbar", accessibilityLabel: label, accessibilityValue: journey.valueNow === null ? { text: journey.valueText } : { min: 0, max: 100, now: journey.valueNow, text: journey.valueText }, onLayout: (event) => onWidthLayout(event.nativeEvent.layout.width), style: { height: box }, children: width > 0 ? _jsxs(_Fragment, { children: [side("travelled", _jsxs(_Fragment, { children: [line(rest), journey.line === "none" ? null : (_jsx(View, { testID: "hjm-journey-travelled", style: { position: "absolute", top: lineTop, start: box / 2, width: track, height: recipe.line.width, overflow: "hidden", flexDirection: "row", gap: recipe.dash.gap, ...(journey.line === "solid" ? { backgroundColor: ink } : {}) }, children: journey.line === "dashed"
                                        ? Array.from({ length: Math.ceil(track / (recipe.dash.length + recipe.dash.gap)) }, (_, index) => _jsx(View, { style: { width: recipe.dash.length, flexShrink: 0, backgroundColor: ink } }, index))
                                        : null })), showEndpoints ? _jsx(View, { testID: "hjm-journey-start", style: dot(0, recipe.endpoint.size, known) }) : null, stops(known)] })), side("ahead", _jsxs(_Fragment, { children: [line(rest), stops(false), showEndpoints ? _jsx(View, { testID: "hjm-journey-destination", style: dot(1, recipe.endpoint.size, false) }) : null] })), waypoints.map((waypoint) => waypoint.content === undefined ? null
                            : _jsx(View, { style: { position: "absolute", top: 0, start: track * waypoint.progress, width: box, height: box, alignItems: "center", justifyContent: "center" }, children: waypoint.content }, waypoint.id)), _jsx(Animated.View, { testID: "hjm-journey-marker", style: { position: "absolute", top: 0, start: 0, width: box, height: box, alignItems: "center", justifyContent: "center", transform: [{ translateX: along(0, track) }] }, children: marker })] }) : null }), valueLabel === undefined ? null : (
            // The text crosses the width it leaves free on the marker's own value, so both move together and it never leaves
            // either edge. Until it is measured that width is unknown, and it waits unseen like the rail.
            _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { flexDirection: "row" }, children: _jsx(Animated.View, { ref: valueRef, testID: "hjm-journey-value", onLayout: (event) => onValueLayout(event.nativeEvent.layout.width), style: { flexShrink: 1, opacity: width > 0 && valueWidth !== null ? 1 : 0, transform: [{ translateX: along(0, Math.max(0, width - (valueWidth ?? 0))) }] }, children: _jsx(Text, { variant: recipe.value.textVariant, color: color(recipe.value.color), numeric: "tabular", children: valueLabel }) }) })), start || end ? (_jsxs(View, { style: { flexDirection: "row", justifyContent: "space-between", gap: recipe.ends.gap }, children: [_jsx(End, { place: start, align: "flex-start" }), _jsx(End, { place: end, align: "flex-end" })] })) : null] }));
}
function End({ place, align }) {
    const { palette, environment } = useHjmNativeTheme();
    const recipe = journeyProgressRecipe.ends;
    // RN has no logical textAlign, so the side is resolved here.
    const textAlign = (align === "flex-start") === (environment.direction !== "rtl") ? "left" : "right";
    return (_jsxs(View, { style: { flex: 1, minWidth: 0, alignItems: align }, children: [place ? _jsx(Text, { variant: recipe.textVariant, color: resolveColorReference(recipe.label, palette), align: textAlign, children: place.label }) : null, place?.caption ? _jsx(Text, { variant: recipe.captionVariant, color: resolveColorReference(recipe.caption, palette), align: textAlign, children: place.caption }) : null] }));
}
//# sourceMappingURL=journey-progress.js.map
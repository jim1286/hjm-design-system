// JourneyProgress (beta, 2026-12-23 redesign): something travelling from one place to another. Diairy (a letter carried by
// an animal) and unairplane (a flight) each drew it. Progress is a filled 0–100 bar with no traveller, no ends and no way
// to say "this position is a guess"; Steps are discrete.
import { glyph, motion, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";
export const journeyProgressRecipe = {
    defaults: { markerSize: "regular" },
    /** Box of the marker; the line runs between the centres of its two extreme positions. */
    marker: { compact: glyph.sm, regular: glyph.xl },
    line: { width: stroke.strong, rest: semanticColors.border.default, travelled: semanticColors.content.brand, stopped: semanticColors.content.tertiary },
    dash: { length: spacing.xs, gap: spacing.xxs },
    /** Shortest road drawn on either side of the marker. Below it that side is empty: a sliver beside the marker, or its
     *  end dot cut in half, read as a speck (2026-12-25 unairplane at 5%). */
    leastRoad: spacing.xs,
    endpoint: { size: spacing.xs, border: stroke.strong, ground: semanticColors.canvas },
    waypoint: { size: spacing.xs },
    gap: spacing.xs,
    ends: { gap: spacing.md, label: semanticColors.content.primary, caption: semanticColors.content.secondary, textVariant: "label", captionVariant: "caption" },
    value: { color: semanticColors.content.secondary, textVariant: "label" },
    // The marker only moves when the position changes; the first drawing stands where it is.
    move: { duration: motion.slow, easing: "standard" },
};
export function resolveJourneyProgress({ label, progress, certainty, valueText }) {
    if (!label.trim())
        throw new TypeError("JourneyProgress label must not be empty");
    if (progress !== null && !Number.isFinite(progress))
        throw new RangeError("JourneyProgress progress must be a number or null");
    if (valueText !== undefined && !valueText.trim())
        throw new TypeError("JourneyProgress valueText must not be empty");
    const observed = progress !== null && certainty === "confirmed";
    if (!observed && valueText === undefined)
        throw new TypeError("JourneyProgress needs valueText unless the position is confirmed");
    // Clocks drift past either end of a schedule, so a position outside the line rests on its end.
    const position = progress === null ? 0.5 : Math.min(1, Math.max(0, progress));
    // Rounded down: 99.6% on the way is not 100%.
    const percent = Math.floor(position * 100 + 1e-9);
    return {
        position,
        line: progress === null || position === 0 ? "none" : observed ? "solid" : "dashed",
        arrived: observed && position === 1,
        valueText: valueText ?? `${percent}%`,
        valueNow: observed ? percent : null,
    };
}
/** Waypoints stand on the line; one outside it would be drawn off the component. */
export function validateJourneyWaypoints(waypoints) {
    if (new Set(waypoints.map(({ id }) => id)).size !== waypoints.length)
        throw new TypeError("JourneyProgress waypoint ids must be unique");
    if (waypoints.some(({ progress }) => !(progress >= 0 && progress <= 1)))
        throw new RangeError("JourneyProgress waypoint progress must be 0–1");
}
//# sourceMappingURL=journey-progress.js.map
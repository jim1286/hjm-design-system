// RangeBar (beta, 2026-12-30): one row's low to high on a scale that several rows share (a week of temperatures, blood
// pressure). ProportionBar divides one total, Progress fills from zero, and BarChart owns its axes and its rows; none of
// them can stand in a product's row between its own texts.
import { spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

/** The scale. Rows that are compared must be given the same one. */
export type RangeBarDomain = Readonly<{ min: number; max: number }>;

export type RangeBarDescriptor = Readonly<{
  /** The whole spoken text, values and units included ("Monday, low 3°, high 11°, now 7°"): only the product can word them. */
  label: string;
  domain: RangeBarDomain;
  low: number;
  high: number;
  /** One value on the same scale, such as the current one. It may lie outside low–high. */
  marker?: number | undefined;
}>;

/** Places on the scale, 0–1 from its start. */
export type ResolvedRangeBar = Readonly<{ low: number; high: number; marker: number | null }>;

const height = spacing.xs;
const markerSize = spacing.sm;

export const rangeBarRecipe = {
  height,
  radius: "full",
  fill: semanticColors.content.brand,
  // A hairline, not a filled groove: a grey plate in every row clouds the list (user rule 2026-12-08).
  line: { color: semanticColors.border.default, width: stroke.subtle },
  /** Filled with the ground and ringed with the text colour, so it reads on the bar and beside it. */
  marker: { size: markerSize, border: stroke.strong, ground: semanticColors.canvas, ink: semanticColors.content.primary },
  /** Each value is the centre of the bar's round end, so low = high is a dot and a narrow range is never drawn wider than a broad one. */
  cap: height / 2,
  /** Room at both ends of the scale for half a marker. Kept without one too, or a row with a marker would use another scale. */
  inset: markerSize / 2,
} as const;

export function resolveRangeBar({ label, domain, low, high, marker }: RangeBarDescriptor): ResolvedRangeBar {
  if (!label.trim()) throw new TypeError("RangeBar label must not be empty");
  const span = domain.max - domain.min;
  // Also false for NaN, an infinite bound, and two bounds too far apart to subtract.
  if (!Number.isFinite(span) || span < 0) throw new RangeError("RangeBar domain must be finite with min at or below max");
  if (!Number.isFinite(low) || !Number.isFinite(high)) throw new RangeError("RangeBar low and high must be finite numbers");
  // Not swapped: a reversed pair is a mistake in the data, and the label would still say it the wrong way round.
  if (low > high) throw new RangeError("RangeBar low must be at or below high");
  if (marker !== undefined && !Number.isFinite(marker)) throw new RangeError("RangeBar marker must be a finite number");
  // A scale without length has one place, and the middle claims neither end.
  const place = (value: number) => span === 0 ? 0.5 : (Math.min(domain.max, Math.max(domain.min, value)) - domain.min) / span;
  return { low: place(low), high: place(high), marker: marker === undefined ? null : place(marker) };
}

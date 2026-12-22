import { cellGridCategoryTones, type CellGridCategoryTone } from "./cell-grid.js";

/**
 * SpinWheel (2026-12-22 Utilverse parts loop: "벌칙 돌림판" was generated as a flickering text, because nothing drew a
 * wheel). The product draws the result first; the wheel only turns until that slice is under the pointer, so what it
 * shows can never differ from the stored result. Angles are degrees clockwise from the pointer at 12 o'clock.
 */
export const spinWheelRecipe = {
  /** Under two there is nothing to draw; over 24 a slice at the label's radius is thinner than its caption. */
  items: { min: 2, max: 24 },
  /** Whole turns before landing: enough to read as a spin, few enough that the slices stay visible at the start. */
  turns: 5,
  durationMs: 3200,
  /** The landing stays inside this share of the slice, so it never stops on a line between two results. */
  landing: 0.6,
  maxSize: 340,
  /** Label box along the radius, as shares of it. */
  label: { from: 0.26, to: 0.94 },
  hub: 0.12,
  pointer: 28,
} as const;

export type SpinWheelItem = Readonly<{ id: string; label: string }>;
export type SpinWheelSlice = Readonly<{ id: string; label: string; startAngle: number; endAngle: number; midAngle: number; tone: CellGridCategoryTone }>;

export function resolveSpinWheelSlices(items: readonly SpinWheelItem[]): SpinWheelSlice[] {
  const { min, max } = spinWheelRecipe.items;
  if (items.length < min || items.length > max) throw new RangeError(`SpinWheel requires ${min}–${max} items`);
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new TypeError("SpinWheel item ids must be unique");
  if (items.some((item) => !item.label.trim())) throw new TypeError("SpinWheel items require a label");
  const step = 360 / items.length;
  const tones = cellGridCategoryTones;
  return items.map((item, index) => {
    // The last slice touches the first: when the cycle would give both one colour it takes the next tone.
    const wraps = index === items.length - 1 && index % tones.length === 0;
    return { id: item.id, label: item.label, startAngle: index * step, endAngle: (index + 1) * step, midAngle: (index + 0.5) * step, tone: tones[(index + (wraps ? 1 : 0)) % tones.length]! };
  });
}

/** Same key, same place inside the slice: a re-render or a reopened screen rests where the spin landed. */
function landingShare(key: string): number {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.codePointAt(0)!) % 9973;
  return (hash / 9972 - 0.5) * spinWheelRecipe.landing;
}

/** The rotation (0–360) that puts the result's slice under the pointer, or `null` when no slice has that id. */
export function resolveSpinWheelRest(slices: readonly SpinWheelSlice[], resultId: string | null, spinKey: string): number | null {
  const slice = slices.find((entry) => entry.id === resultId);
  if (!slice) return null;
  const angle = slice.midAngle + landingShare(spinKey) * (slice.endAngle - slice.startAngle);
  return (360 - angle + 360) % 360;
}

/** Where a spin from `current` ends: the whole turns, then on to `rest`. Always forward. */
export function resolveSpinWheelTarget(current: number, rest: number): number {
  const from = ((current % 360) + 360) % 360;
  return current + spinWheelRecipe.turns * 360 + ((rest - from + 360) % 360);
}

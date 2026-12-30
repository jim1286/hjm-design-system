/**
 * TouchPicker (beta, 2026-12-30 Utilverse parts: "everyone puts a finger on the screen and one is picked" had no part
 * that follows more than one finger). The numbers fingers get, when a pick may happen and how it is drawn.
 */
import { cellGridCategoryTones, type CellGridCategoryTone } from "./cell-grid.js";
import { semanticColors } from "./semantic-colors.js";
import { stroke } from "./foundations.js";

export type TouchPickerMode = "one" | "teams";
/** Finger numbers, from 1. Every team has at least one finger, and team sizes differ by one at most. */
export type TouchPickerResult =
  | Readonly<{ mode: "one"; picked: readonly number[] }>
  | Readonly<{ mode: "teams"; teams: readonly (readonly number[])[] }>;

export const touchPickerRecipe = {
  /** How long the fingers have to stay the same people before a pick. */
  settleMs: 1500,
  /** An iPhone reports five at most, an iPad and most Android phones ten. */
  maxFingers: 10,
  minFingers: 2,
  teams: { min: 2, max: 5, default: 2 },
  pad: { background: semanticColors.canvas, border: semanticColors.border.default, borderWidth: stroke.default, radius: "lg", minHeight: 320 },
  /** Wide enough to be seen around a finger. Chosen and left-out rings differ in width and size, not in colour only. */
  rings: {
    waiting: { size: 104, width: 5, opacity: 1 },
    chosen: { size: 132, width: 12, opacity: 1 },
    rest: { size: 104, width: 2, opacity: 0.4 },
  },
  /** How much a waiting ring grows until the pick. */
  swell: 0.14,
  /** The number stands above the ring, where the hand does not cover it, and below it near the top edge. */
  badge: { size: 32, gap: 4 },
} as const;

export type TouchPickerRing = keyof typeof touchPickerRecipe.rings;

export function validateTouchPicker(input: Readonly<{ label: string; teams: number; settleMs: number }>): void {
  if (!input.label.trim()) throw new TypeError("TouchPicker requires a label");
  const { min, max } = touchPickerRecipe.teams;
  if (!Number.isInteger(input.teams) || input.teams < min || input.teams > max) throw new RangeError(`TouchPicker teams must be a whole number from ${min} to ${max}`);
  if (!Number.isFinite(input.settleMs) || input.settleMs <= 0) throw new RangeError("TouchPicker settleMs must be above 0");
}

/** The lowest free number, so the others keep theirs when one leaves. `null` when the pad is full. */
export function nextTouchPickerNumber(taken: readonly number[]): number | null {
  for (let number = 1; number <= touchPickerRecipe.maxFingers; number += 1) if (!taken.includes(number)) return number;
  return null;
}

/** Fewest fingers for a pick: two, or one for every team. */
export function touchPickerMinimum(mode: TouchPickerMode, teams: number): number {
  return mode === "teams" ? Math.max(touchPickerRecipe.minFingers, teams) : touchPickerRecipe.minFingers;
}

/** `random` gives 0 up to 1, like Math.random. */
export function pickTouchPickerResult(numbers: readonly number[], mode: TouchPickerMode, teams: number, random: () => number): TouchPickerResult {
  const draw = (count: number) => Math.max(0, Math.min(count - 1, Math.floor(random() * count)));
  if (mode === "one") return { mode, picked: numbers.length === 0 ? [] : [numbers[draw(numbers.length)]!] };
  const order = [...numbers];
  for (let left = order.length; left > 1; left -= 1) {
    const at = draw(left);
    [order[left - 1], order[at]] = [order[at]!, order[left - 1]!];
  }
  return { mode, teams: Array.from({ length: teams }, (_, team) => order.filter((_number, index) => index % teams === team).sort((a, b) => a - b)) };
}

/** How one finger's ring looks: its state, colour and the text on it. A team is a letter in front of the number ("A 3"). */
export function resolveTouchPickerRing(number: number, result: TouchPickerResult | null): Readonly<{ ring: TouchPickerRing; tone: CellGridCategoryTone; text: string }> {
  const tone = (index: number) => cellGridCategoryTones[index % cellGridCategoryTones.length]!;
  if (result?.mode === "teams") {
    const team = result.teams.findIndex((members) => members.includes(number));
    if (team >= 0) return { ring: "chosen", tone: tone(team), text: `${String.fromCharCode(65 + team)} ${number}` };
  }
  const ring = result === null ? "waiting" : result.mode === "one" && result.picked.includes(number) ? "chosen" : "rest";
  return { ring, tone: tone(number - 1), text: String(number) };
}

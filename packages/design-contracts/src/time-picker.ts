import type { BehaviorContract } from "./behaviors.js";
import { fieldFrameContract } from "./component-contracts.js";
import { control, spacing, stroke, typography } from "./foundations.js";

export type TimePickerPart = "period" | "hour" | "minute";
export type TimePickerPeriod = "am" | "pm";
/** `hour` is always 00-23. `period` only holds a half chosen before any hour; read it with `resolveTimePickerPart`. */
export type TimePickerDraft = Readonly<{ hour: string | null; minute: string | null; period?: TimePickerPeriod }>;
/** Column name and the two words, in the product's language. */
export type TimePickerDayPeriod = Readonly<{ label: string; am: string; pm: string }>;
export type TimePickerLabels = Readonly<{
  label: string; hour: string; minute: string; placeholder: string; confirm: string; cancel: string;
}>;
export type TimePickerOptions = Readonly<{
  value: string | null;
  onValueChange(value: string | null): void;
  labels: TimePickerLabels;
  /** Inline changes update the parent's draft; its enclosing form owns confirmation. */
  presentation?: "field" | "inline";
  /**
   * `wheel` turns and stops on a time; `list` is tapped. Default: `wheel` on iOS and Android, where a column of numbers
   * reads as one to turn, and `list` on the web, where a mouse clicks it. Both share one draft and confirmation.
   */
  selectionStyle?: "list" | "wheel";
  minuteStep?: number;
  /**
   * HH:mm an empty `field`'s wheel opens on, instead of the clock's time: a start set for another day opened on 18:45, and
   * turning only the hour saved 10:45 (2026-12-30). Never a value: nothing is sent before confirmation. A `list` and an
   * `inline` picker start empty and do not read it.
   */
  openAt?: string;
  /**
   * 12-hour reading: an 오전/오후 column before the hour, and hours 12, 1-11. Only what is shown and spoken changes; `value`
   * stays 24-hour HH:mm. The word comes before the time, the Korean, Japanese and Chinese order.
   */
  dayPeriod?: TimePickerDayPeriod;
  isTimeUnavailable?: (value: string) => boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** Marks the visible field label with *, as the other fields do. The product decides and checks what a form needs. */
  required?: boolean;
  description?: string;
  error?: string;
}>;

/**
 * The `ref` of a TimePicker on both renderers, for a form that confirms an `inline` wheel with its own button.
 * `settle()` waits until every column stands still and gives the time they stopped on, which `onValueChange` has already
 * received; a picker at rest answers at once. It gives null when there is nothing to confirm: no complete, available
 * time, a wheel touched again, the picker locked or removed while waiting, or another `settle()` already waiting, so a
 * second press never confirms twice.
 */
export type TimePickerHandle = Readonly<{ settle(): Promise<string | null> }>;

// A single two-column session replaces independently closing Select overlays (2026-10-19).
// Keep the five 44px selection rows, but use a compact readout: the 40px summary exceeded the shared
// 24px cap and dominated the mobile departure Sheet (2026-10-20 review; APP_VISUAL_QUALITY_STANDARD §4).
export const timePickerRecipe = {
  /** The field trigger is the shared field frame: a time beside a date starts its text on the same inset. */
  frame: fieldFrameContract,
  rowHeight: control.minTouchTarget, visibleRows: 5, gap: spacing.sm, sectionGap: spacing.md,
  radius: "md", readoutSize: typography.titleLarge.fontSize, readoutLineHeight: typography.titleLarge.lineHeight, panelWidth: 360,
  selectionStroke: stroke.default,
  // Native's default was `list` until 2026-12-23: it looked like the wheel, and people turned it and saw nothing chosen.
  defaults: { presentation: "field", selectionStyle: "list", nativeSelectionStyle: "wheel", minuteStep: 1 },
} as const;

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The time a picker draws for the value a product holds: anything but HH:mm ("", "9:30") is no time, as in `readCalendarDate`. */
export function readTimePickerValue(value: string | null | undefined): string | null {
  return typeof value === "string" && timePattern.test(value) ? value : null;
}

export function validateTimePicker(options: TimePickerOptions): void {
  if (options.value !== null && !timePattern.test(options.value)) throw new TypeError("TimePicker value must be HH:mm or null");
  const step = options.minuteStep ?? 1;
  if (!Number.isInteger(step) || step < 1 || step > 60 || 60 % step !== 0) throw new RangeError("TimePicker minuteStep must divide 60");
  for (const label of Object.values(options.labels)) if (!label.trim()) throw new TypeError("TimePicker labels must not be empty");
  if (options.dayPeriod) for (const label of Object.values(options.dayPeriod)) if (!label.trim()) throw new TypeError("TimePicker dayPeriod words must not be empty");
  if (options.presentation !== undefined && options.presentation !== "field" && options.presentation !== "inline") throw new TypeError("Invalid TimePicker presentation");
  if (options.selectionStyle !== undefined && options.selectionStyle !== "list" && options.selectionStyle !== "wheel") throw new TypeError("Invalid TimePicker selectionStyle");
}

/** Offset 0 centers the first row because both renderers add half a viewport of end padding. */
export function resolveTimePickerWheelIndex(items: readonly Readonly<{ disabled: boolean }>[], offset: number): number | null {
  const position = Math.max(0, offset) / timePickerRecipe.rowHeight;
  let nearest: number | null = null;
  for (let index = 0; index < items.length; index++) {
    if (!items[index]!.disabled && (nearest === null || Math.abs(index - position) < Math.abs(nearest - position))) nearest = index;
  }
  return nearest;
}

/**
 * Where an iOS glide ends: React Native's own row snapping (RCTEnhancedScrollView, `snapToStart`/`snapToEnd` off) applied
 * to the target a released drag reports. That target can be read before or after the native snapping, and snapping it
 * again changes nothing, so the answer is the same either way.
 */
export function resolveTimePickerLanding(items: readonly Readonly<{ disabled: boolean }>[], from: number, target: number, velocity: number): number {
  const rows = items.flatMap((item, index) => item.disabled ? [] : [index * timePickerRecipe.rowHeight]);
  const end = Math.max(0, (items.length - 1) * timePickerRecipe.rowHeight);
  const first = rows[0], last = rows.at(-1);
  let landing = target;
  if (first !== undefined && last !== undefined) {
    const before = rows.filter(row => row <= target).at(-1) ?? first, after = rows.find(row => row >= target) ?? last;
    // Past the outermost available row the wheel scrolls freely, unless it comes from inside.
    if (target >= last) landing = from >= last ? target : last;
    else if (target <= first) landing = from <= first ? target : first;
    else landing = velocity > 0 ? after : velocity < 0 ? before : target - before < after - target ? before : after;
  }
  return Math.min(Math.max(0, landing), end);
}

/** Keyboard and native adjustable actions use the same available slots, without wrapping. */
export function moveTimePickerWheelIndex(items: readonly Readonly<{ disabled: boolean }>[], from: number, direction: 1 | -1): number | null {
  for (let index = from < 0 ? (direction === 1 ? 0 : items.length - 1) : from + direction; index >= 0 && index < items.length; index += direction) {
    if (!items[index]!.disabled) return index;
  }
  return null;
}
export function timePickerDraft(value: string | null): TimePickerDraft {
  return { hour: value?.slice(0, 2) ?? null, minute: value?.slice(3, 5) ?? null };
}
/** The columns, in reading order. */
export function timePickerParts(options: Pick<TimePickerOptions, "dayPeriod">): readonly TimePickerPart[] {
  return options.dayPeriod ? ["period", "hour", "minute"] : ["hour", "minute"];
}
/** What a column stands on. The half follows the hour; before any hour it is the one chosen, morning first. */
export function resolveTimePickerPart(draft: TimePickerDraft, part: TimePickerPart): string | null {
  if (part !== "period") return draft[part];
  return draft.hour === null ? draft.period ?? "am" : draft.hour < "12" ? "am" : "pm";
}
/**
 * The draft after a column chose a row; the same object when nothing changed. Under `dayPeriod` an hour keeps the half
 * the draft is on: an hour column still turning reports rows of the half it was last drawn with, and taking those as
 * they are turned the half back.
 */
export function selectTimePickerPart(draft: TimePickerDraft, part: TimePickerPart, value: string, options: Pick<TimePickerOptions, "dayPeriod">): TimePickerDraft {
  const inHalf = (hour: string, period: string | null) => String(Number(hour) % 12 + (period === "pm" ? 12 : 0)).padStart(2, "0");
  if (part === "period") {
    if (resolveTimePickerPart(draft, "period") === value) return draft;
    return draft.hour === null ? { ...draft, period: value as TimePickerPeriod } : { ...draft, hour: inHalf(draft.hour, value) };
  }
  const next = part === "hour" && options.dayPeriod ? inHalf(value, resolveTimePickerPart(draft, "period")) : value;
  return draft[part] === next ? draft : { ...draft, [part]: next };
}
/** A row as shown and read: 00 and 12 are both 12 under `dayPeriod`. */
export function timePickerRowText(part: TimePickerPart, value: string, options: Pick<TimePickerOptions, "dayPeriod">): string {
  if (!options.dayPeriod || part === "minute") return value;
  if (part === "period") return options.dayPeriod[value as TimePickerPeriod];
  return String(Number(value) % 12 || 12);
}
/** The whole time as shown and read: "14:30", or "오후 2:30". */
export function timePickerText(draft: TimePickerDraft, options: Pick<TimePickerOptions, "dayPeriod">): string {
  const part = (name: TimePickerPart) => { const value = resolveTimePickerPart(draft, name); return value === null ? "--" : timePickerRowText(name, value, options); };
  return `${options.dayPeriod ? `${part("period")} ` : ""}${part("hour")}:${part("minute")}`;
}
export function resolveTimePickerValue(draft: TimePickerDraft, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable">): string | null {
  if (draft.hour === null || draft.minute === null) return null;
  const value = `${draft.hour}:${draft.minute}`;
  if (!timePattern.test(value) || Number(draft.minute) % (options.minuteStep ?? 1) !== 0 || options.isTimeUnavailable?.(value)) return null;
  return value;
}
/**
 * The time an empty field's wheel opens on. A wheel always shows some row in its centre, so the session starts on a real
 * time instead of framing one that is not chosen: `now` (or the product's `openAt`) on the minute grid, else the next available time, else the last
 * one before it. Null when no time is available. The product still receives nothing until confirmation.
 */
export function resolveTimePickerStart(now: string, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable">): string | null {
  const step = options.minuteStep ?? 1;
  const slots = Array.from({ length: 24 * 60 / step }, (_, index) => {
    const minutes = index * step;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  });
  const from = slots.filter(slot => slot <= now).length - 1;
  const open = (slot: string) => !options.isTimeUnavailable?.(slot);
  return slots.slice(from).find(open) ?? slots.slice(0, from).reverse().find(open) ?? null;
}
/** The row a wheel rests on. A value off the minute grid rests on the row before it, and an empty column on the first. */
export function resolveTimePickerRestIndex(items: readonly Readonly<{ value: string }>[], value: string | null): number {
  return value === null ? 0 : Math.max(0, items.filter(item => item.value <= value).length - 1);
}
export function timePickerItems(part: TimePickerPart, draft: TimePickerDraft, options: Pick<TimePickerOptions, "minuteStep" | "isTimeUnavailable" | "dayPeriod">): { value: string; disabled: boolean }[] {
  const step = options.minuteStep ?? 1;
  if (part === "period") return (["am", "pm"] as const).map(period => ({ value: period,
    disabled: timePickerItems("hour", { hour: null, minute: null, period }, options).every(item => item.disabled) }));
  // Under `dayPeriod` the hours are those of the draft's half, in the order 12, 1-11.
  const first = options.dayPeriod && resolveTimePickerPart(draft, "period") === "pm" ? 12 : 0;
  return Array.from({ length: part === "minute" ? 60 / step : options.dayPeriod ? 12 : 24 }, (_, index) => {
    const value = String(part === "hour" ? first + index : index * step).padStart(2, "0");
    // An hour remains available if any of its minute slots is valid. Never silently replace the minute.
    const disabled = part === "hour"
      ? !Array.from({ length: 60 / step }, (_, i) => `${value}:${String(i * step).padStart(2, "0")}`).some(time => !options.isTimeUnavailable?.(time))
      : draft.hour !== null && !!options.isTimeUnavailable?.(`${draft.hour}:${value}`);
    return { value, disabled };
  });
}

/**
 * Which columns are turning, and the one confirmation waiting for them. A confirmation waits for the wheel instead of
 * reading a row on the way: script runs a row or two behind the glide on screen, so any row taken mid-turn is not the
 * one the person sees (2026-12-23 Choose Window departure sheet saved 1-2 minutes off).
 */
export function createTimePickerMotion() {
  const turning = new Set<TimePickerPart>();
  let waiting: ((settled: boolean) => void) | null = null;
  const answer = (settled: boolean) => { const done = waiting; waiting = null; done?.(settled); };
  return {
    isTurning: (part: TimePickerPart) => turning.has(part),
    turn(part: TimePickerPart) { turning.add(part); },
    rest(part: TimePickerPart) { if (turning.delete(part) && turning.size === 0) answer(true); },
    cancel() { answer(false); },
    /** Answers in the same call when nothing turns. */
    settle(done: (settled: boolean) => void) {
      if (waiting) done(false);
      else if (turning.size === 0) done(true);
      else waiting = done;
    },
  };
}
export type TimePickerMotion = ReturnType<typeof createTimePickerMotion>;

/** A stop within a point of its row: Android reports whole pixels, so a row can read a fraction off. */
export function isTimePickerRow(offset: number, index: number): boolean {
  return Math.abs(offset - index * timePickerRecipe.rowHeight) < 1;
}

export const timePickerBehavior = {
  controlled: ["value", "onValueChange"], inputs: ["labels", "minuteStep", "dayPeriod", "isTimeUnavailable", "presentation", "selectionStyle"],
  stateAxes: { availability: ["enabled", "disabled", "readOnly"], value: ["empty", "partial", "selected"], interaction: ["closed", "editing"] },
  web: { roles: ["button", "dialog", "listbox", "option"], keyboard: ["Tab", "Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"], focus: "roving", dismiss: ["action", "escape", "outside", "blur"] },
  native: { roles: ["button", "dialog", "radio", "adjustable"], states: ["disabled", "expanded", "checked"], actions: ["activate", "dismiss", "increment", "decrement"], dismiss: ["action", "back", "outside"] },
  scenarios: ["two-columns-share-one-draft-and-overlay", "column-selection-never-dismisses", "confirm-commits-a-complete-available-HH:mm", "cancel-discards-edits", "external-value-reconciles-draft", "inline-parent-owns-confirmation", "unavailable-options-never-activate", "midnight-is-a-valid-value", "wheel-centers-available-slots-without-initial-commit", "wheel-adjustment-preserves-confirm-and-cancel", "confirm-waits-for-both-columns-to-stop"],
} as const satisfies BehaviorContract;

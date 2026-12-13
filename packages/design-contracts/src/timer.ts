// Timer (beta, 2026-12-08 HJM extension design §1-1): the stored state of a countdown, stopwatch or phased timer and
// how it reads at a given wall-clock time. Nothing here keeps time: a snapshot is a value the product stores (it can be
// persisted), and every reading takes `now`. Elapsed time is the wall-clock difference since the running stretch began,
// never a tick count, so a timer is right again the moment the screen wakes or the app returns from the background.
// Limit: a user changing the device clock moves the value; only a clock that went backwards is clamped (no negative
// elapsed time). A monotonic clock is not usable: it pauses with JS, which is exactly when the value must keep going.
import { heroNumeric, spacing } from "./foundations.js";
import { carouselRecipe } from "./carousel.js";
import { progressRecipe, type ProgressTone } from "./progress-recipe.js";

export type TimerStatus = "idle" | "running" | "paused" | "finished";
export type TimerSnapshot = Readonly<{
  status: TimerStatus;
  /** Time accumulated before the current running stretch began (ms). */
  elapsedMs: number;
  /** Wall-clock start of the current running stretch (epoch ms); a number only while running. */
  startedAt: number | null;
}>;
export type TimerPrecision = "seconds" | "centiseconds";
export type TimerRounding = "floor" | "ceil";

export const timerRecipe = {
  /** A countdown shorter than a second or of 100 hours and more is not a timer this display can show (h:mm:ss). */
  duration: { minMs: 1_000, maxMs: 100 * 60 * 60 * 1_000 },
  /**
   * `announceStatus`: whether a status change is spoken. On by default; one screen with several displays (a
   * stopwatch's lap rows, 2026-12-13 Utilverse QA) turns it off on all but the one that owns the status, or each
   * display queues the same "paused" again.
   */
  defaults: { size: "large", tone: "brand", announceStatus: true },
  ring: {
    sizes: { medium: 160, large: 232 },
    strokeWidth: { medium: 8, large: 10 },
    /** Same track and tones as circular Progress; the timer's arc ends are round (Progress keeps butt ends). */
    track: progressRecipe.track,
    tones: progressRecipe.tones,
    linecap: "round",
  },
  digits: {
    /** `large` draws the one value of the screen at the hero number size (the heroNumeric exception), `medium` as a title. */
    large: heroNumeric,
    medium: { variant: "title" },
    /** Hundredths sit one step smaller and muted after the seconds. */
    centiseconds: { large: "titleLarge", medium: "body" },
  },
  /** Phase name above the digits (caption, muted) and one dot per phase under the ring, PageIndicator's dots. */
  phase: { gap: spacing.xs, dot: carouselRecipe.dot },
  gap: spacing.sm,
  /** Hundredths redraw on animation frames, but at most every 33ms (≈30 fps): enough to read, half the work of 60. */
  centisecondFrameMs: 33,
} as const;

export const idleTimer: TimerSnapshot = Object.freeze({ status: "idle", elapsedMs: 0, startedAt: null });

const statuses = new Set<TimerStatus>(["idle", "running", "paused", "finished"]);

export function validateTimerSnapshot(snapshot: TimerSnapshot): void {
  if (!statuses.has(snapshot.status)) throw new TypeError(`Unsupported timer status: ${String(snapshot.status)}`);
  if (!Number.isFinite(snapshot.elapsedMs) || snapshot.elapsedMs < 0) throw new RangeError("Timer elapsedMs must be a finite non-negative number");
  if (snapshot.status === "running") {
    if (typeof snapshot.startedAt !== "number" || !Number.isFinite(snapshot.startedAt)) throw new TypeError("A running timer needs a finite startedAt");
  } else if (snapshot.startedAt !== null) throw new TypeError("Only a running timer has a startedAt");
}

export function validateTimerDuration(durationMs: number): void {
  if (!Number.isFinite(durationMs) || durationMs < timerRecipe.duration.minMs || durationMs >= timerRecipe.duration.maxMs) {
    throw new RangeError("Timer duration must be at least one second and under 100 hours");
  }
}

const assertNow = (now: number) => { if (!Number.isFinite(now)) throw new RangeError("Timer now must be a finite epoch time"); };

/** idle or paused → running from `now`; any other status is returned unchanged. */
export function startTimer(snapshot: TimerSnapshot, now: number): TimerSnapshot {
  validateTimerSnapshot(snapshot); assertNow(now);
  if (snapshot.status !== "idle" && snapshot.status !== "paused") return snapshot;
  return { status: "running", elapsedMs: snapshot.elapsedMs, startedAt: now };
}

/** running → paused, adding the running stretch to `elapsedMs`; any other status is returned unchanged. */
export function pauseTimer(snapshot: TimerSnapshot, now: number): TimerSnapshot {
  validateTimerSnapshot(snapshot); assertNow(now);
  if (snapshot.status !== "running") return snapshot;
  return { status: "paused", elapsedMs: timerElapsedMs(snapshot, now), startedAt: null };
}

export function resetTimer(): TimerSnapshot {
  return idleTimer;
}

/** Elapsed time at `now`. A clock that moved behind `startedAt` counts the running stretch as zero, never negative. */
export function timerElapsedMs(snapshot: TimerSnapshot, now: number): number {
  validateTimerSnapshot(snapshot); assertNow(now);
  return snapshot.status === "running" ? snapshot.elapsedMs + Math.max(0, now - (snapshot.startedAt as number)) : snapshot.elapsedMs;
}

/** Remaining time of a countdown at `now`, never below zero. */
export function timerRemainingMs(snapshot: TimerSnapshot, durationMs: number, now: number): number {
  validateTimerDuration(durationMs);
  return Math.max(0, durationMs - timerElapsedMs(snapshot, now));
}

/** A running countdown whose time is up becomes `finished` (elapsed = duration); anything else is unchanged. */
export function settleTimer(snapshot: TimerSnapshot, durationMs: number, now: number): TimerSnapshot {
  validateTimerDuration(durationMs);
  if (snapshot.status !== "running" || timerElapsedMs(snapshot, now) < durationMs) return snapshot;
  return { status: "finished", elapsedMs: durationMs, startedAt: null };
}

/**
 * Clock parts of a duration. A countdown rounds up (`ceil`: it shows 0:01 until it is over), a stopwatch rounds down.
 * With `seconds` precision `centiseconds` is 0.
 */
export function splitTimerValue(ms: number, precision: TimerPrecision, rounding: TimerRounding): Readonly<{ hours: number; minutes: number; seconds: number; centiseconds: number }> {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError("Timer value must be a finite non-negative number");
  const round = rounding === "ceil" ? Math.ceil : Math.floor;
  // Whole hundredths (or whole seconds) first, so rounding never shows 60 seconds or 100 hundredths.
  const unit = precision === "centiseconds" ? 10 : 1_000;
  const units = round(ms / unit);
  const totalSeconds = precision === "centiseconds" ? Math.floor(units / 100) : units;
  return {
    hours: Math.floor(totalSeconds / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    centiseconds: precision === "centiseconds" ? units % 100 : 0,
  };
}

/**
 * Milliseconds until the shown value next changes: a second boundary of the displayed time (seconds precision). The
 * renderer re-arms one timeout per change instead of a fixed interval, so the shown second never drifts.
 */
export function timerNextChangeMs(displayedMs: number, rounding: TimerRounding): number {
  if (!Number.isFinite(displayedMs) || displayedMs < 0) throw new RangeError("Timer value must be a finite non-negative number");
  const within = displayedMs % 1_000;
  // Counting down with ceil, the value changes when the remainder reaches a whole second; counting up with floor, when
  // the elapsed time reaches the next one.
  return rounding === "ceil" ? (within === 0 ? 1_000 : within) : 1_000 - within;
}

// --- phases -------------------------------------------------------------------------------------------------------

export type TimerPhaseTone = Exclude<ProgressTone, "danger">;
export type TimerPhase = Readonly<{ id: string; label: string; durationMs: number; tone?: TimerPhaseTone }>;
export type PhasedTimerSnapshot = TimerSnapshot & Readonly<{ phaseIndex: number; cycle: number }>;
export type PhasedTimerOptions = Readonly<{ advance: "auto" | "manual"; cycles: number | "endless" }>;

export function validateTimerPhases(phases: readonly TimerPhase[], options: PhasedTimerOptions): void {
  if (phases.length === 0) throw new RangeError("A phased timer needs at least one phase");
  const ids = new Set<string>();
  for (const phase of phases) {
    if (!phase.id.trim() || ids.has(phase.id)) throw new TypeError(`Timer phase ids must be unique and non-empty: ${phase.id}`);
    ids.add(phase.id);
    if (!phase.label.trim()) throw new TypeError(`Timer phase ${phase.id} requires a label`);
    validateTimerDuration(phase.durationMs);
  }
  if (options.advance !== "auto" && options.advance !== "manual") throw new TypeError(`Unsupported timer advance: ${String(options.advance)}`);
  if (options.cycles !== "endless" && (!Number.isInteger(options.cycles) || options.cycles < 1)) throw new RangeError("Timer cycles must be a positive integer or \"endless\"");
}

function validatePhasedSnapshot(snapshot: PhasedTimerSnapshot, phases: readonly TimerPhase[], options: PhasedTimerOptions): void {
  validateTimerSnapshot(snapshot);
  validateTimerPhases(phases, options);
  if (!Number.isInteger(snapshot.phaseIndex) || snapshot.phaseIndex < 0 || snapshot.phaseIndex >= phases.length) throw new RangeError("Timer phaseIndex is outside the phases");
  if (!Number.isInteger(snapshot.cycle) || snapshot.cycle < 0 || (options.cycles !== "endless" && snapshot.cycle >= options.cycles)) throw new RangeError("Timer cycle is outside the cycles");
}

const isLastPhase = (index: number, cycle: number, count: number, cycles: PhasedTimerOptions["cycles"]) =>
  index === count - 1 && cycles !== "endless" && cycle === cycles - 1;

/**
 * The phase a phased timer is in at `now` (focus → break, repeated). `auto` moves through every phase that ended since
 * the snapshot — coming back 40 minutes later lands in the right phase, `advanced` counting the phases that ended — and
 * starts each next phase at the wall-clock moment the previous one ended. `manual` stops at the end of the phase as
 * `finished` and waits; `nextTimerPhase` moves it on. After the last phase of the last cycle the timer is `finished`.
 */
export function resolvePhasedTimer(snapshot: PhasedTimerSnapshot, phases: readonly TimerPhase[], now: number, options: PhasedTimerOptions):
  Readonly<{ snapshot: PhasedTimerSnapshot; phase: TimerPhase; remainingMs: number; advanced: number }> {
  validatePhasedSnapshot(snapshot, phases, options); assertNow(now);
  let current: PhasedTimerSnapshot = snapshot;
  let advanced = 0;
  const phaseOf = (value: PhasedTimerSnapshot) => phases[value.phaseIndex]!;
  const finish = (value: PhasedTimerSnapshot): PhasedTimerSnapshot => ({ status: "finished", elapsedMs: phaseOf(value).durationMs, startedAt: null, phaseIndex: value.phaseIndex, cycle: value.cycle });
  const cycleMs = phases.reduce((total, phase) => total + phase.durationMs, 0);
  while (current.status === "running") {
    const duration = phaseOf(current).durationMs;
    const elapsed = timerElapsedMs(current, now);
    if (elapsed < duration) break;
    if (options.advance === "manual" || isLastPhase(current.phaseIndex, current.cycle, phases.length, options.cycles)) {
      current = finish(current);
      advanced += 1;
      break;
    }
    // The next phase begins when this one ended: its start is this stretch's phase start plus the phase's duration.
    const boundary = (current.startedAt as number) - current.elapsedMs + duration;
    const wraps = current.phaseIndex === phases.length - 1;
    current = { status: "running", elapsedMs: 0, startedAt: boundary, phaseIndex: wraps ? 0 : current.phaseIndex + 1, cycle: wraps ? current.cycle + 1 : current.cycle };
    advanced += 1;
    // At the start of a cycle, whole cycles that have also passed are skipped arithmetically (a 1-second endless
    // timer resumed a day later must not loop 86 400 times). A finite count keeps its last cycle to finish in the loop.
    if (current.phaseIndex === 0) {
      const passed = Math.floor(Math.max(0, now - boundary) / cycleMs);
      const room = options.cycles === "endless" ? passed : Math.max(0, Math.min(passed, options.cycles - 1 - current.cycle));
      if (room > 0) {
        current = { ...current, startedAt: boundary + room * cycleMs, cycle: current.cycle + room };
        advanced += room * phases.length;
      }
    }
  }
  const phase = phaseOf(current);
  return { snapshot: current, phase, remainingMs: Math.max(0, phase.durationMs - timerElapsedMs(current, now)), advanced };
}

/**
 * A `manual` phased timer waiting at the end of a phase moves to the next phase, idle (the product starts it with
 * `startTimer`). The end of the last cycle has no next phase and is returned unchanged.
 */
export function nextTimerPhase(snapshot: PhasedTimerSnapshot, phases: readonly TimerPhase[], options: PhasedTimerOptions): PhasedTimerSnapshot {
  validatePhasedSnapshot(snapshot, phases, options);
  if (isLastPhase(snapshot.phaseIndex, snapshot.cycle, phases.length, options.cycles)) return snapshot;
  const wraps = snapshot.phaseIndex === phases.length - 1;
  return { ...idleTimer, phaseIndex: wraps ? 0 : snapshot.phaseIndex + 1, cycle: wraps ? snapshot.cycle + 1 : snapshot.cycle };
}

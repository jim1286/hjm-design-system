import { describe, expect, it } from "vitest";
import {
  idleTimer, nextTimerPhase, pauseTimer, resetTimer, resolvePhasedTimer, settleTimer, splitTimerValue, startTimer,
  timerElapsedMs, timerNextChangeMs, timerRemainingMs, validateTimerDuration, validateTimerSnapshot,
  type PhasedTimerSnapshot, type TimerPhase,
} from "../src/timer.js";

describe("timer snapshot", () => {
  it("measures start, pause and resume by wall clock", () => {
    const running = startTimer(idleTimer, 1_000);
    expect(running).toEqual({ status: "running", elapsedMs: 0, startedAt: 1_000 });
    expect(timerElapsedMs(running, 4_500)).toBe(3_500);
    const paused = pauseTimer(running, 4_500);
    expect(paused).toEqual({ status: "paused", elapsedMs: 3_500, startedAt: null });
    expect(timerElapsedMs(paused, 99_000)).toBe(3_500);
    const resumed = startTimer(paused, 10_000);
    expect(timerElapsedMs(resumed, 11_000)).toBe(4_500);
    expect(startTimer(resumed, 20_000)).toBe(resumed);
    expect(pauseTimer(paused, 20_000)).toBe(paused);
    expect(resetTimer()).toBe(idleTimer);
  });

  it("never counts backwards when the clock moved behind the start", () => {
    const running = { status: "running", elapsedMs: 2_000, startedAt: 10_000 } as const;
    expect(timerElapsedMs(running, 5_000)).toBe(2_000);
  });

  it("counts down to zero and settles a finished countdown", () => {
    const running = startTimer(idleTimer, 0);
    expect(timerRemainingMs(running, 60_000, 59_001)).toBe(999);
    expect(timerRemainingMs(running, 60_000, 90_000)).toBe(0);
    expect(settleTimer(running, 60_000, 59_000)).toBe(running);
    expect(settleTimer(running, 60_000, 60_000)).toEqual({ status: "finished", elapsedMs: 60_000, startedAt: null });
  });

  it("rejects inconsistent snapshots and durations out of range", () => {
    expect(() => validateTimerSnapshot({ status: "running", elapsedMs: 0, startedAt: null })).toThrow(TypeError);
    expect(() => validateTimerSnapshot({ status: "paused", elapsedMs: 0, startedAt: 5 })).toThrow(TypeError);
    expect(() => validateTimerSnapshot({ status: "idle", elapsedMs: -1, startedAt: null })).toThrow(RangeError);
    expect(() => validateTimerDuration(999)).toThrow(RangeError);
    expect(() => validateTimerDuration(100 * 3_600_000)).toThrow(RangeError);
    expect(() => validateTimerDuration(1_000)).not.toThrow();
  });

  it("rounds a countdown up and a stopwatch down", () => {
    expect(splitTimerValue(1, "seconds", "ceil")).toEqual({ hours: 0, minutes: 0, seconds: 1, centiseconds: 0 });
    expect(splitTimerValue(59_999, "seconds", "floor")).toEqual({ hours: 0, minutes: 0, seconds: 59, centiseconds: 0 });
    expect(splitTimerValue(3_723_456, "centiseconds", "floor")).toEqual({ hours: 1, minutes: 2, seconds: 3, centiseconds: 45 });
    // Rounding up the hundredths carries into the second instead of showing 100.
    expect(splitTimerValue(1_995, "centiseconds", "ceil")).toEqual({ hours: 0, minutes: 0, seconds: 2, centiseconds: 0 });
  });

  it("times the next visible change to the displayed second", () => {
    expect(timerNextChangeMs(4_300, "ceil")).toBe(300);
    expect(timerNextChangeMs(4_000, "ceil")).toBe(1_000);
    expect(timerNextChangeMs(4_300, "floor")).toBe(700);
  });
});

describe("phased timer", () => {
  const phases: TimerPhase[] = [
    { id: "focus", label: "Focus", durationMs: 25 * 60_000, tone: "brand" },
    { id: "break", label: "Break", durationMs: 5 * 60_000, tone: "success" },
  ];
  const start = (at: number): PhasedTimerSnapshot => ({ ...startTimer(idleTimer, at), phaseIndex: 0, cycle: 0 });

  it("stays in the phase until it ends", () => {
    const result = resolvePhasedTimer(start(0), phases, 10 * 60_000, { advance: "auto", cycles: "endless" });
    expect(result).toMatchObject({ phase: phases[0], remainingMs: 15 * 60_000, advanced: 0 });
  });

  it("auto-advances through every phase that ended, starting each where the last ended", () => {
    // 40 minutes: focus (25) and break (5) ended, 10 minutes into the second focus.
    const result = resolvePhasedTimer(start(0), phases, 40 * 60_000, { advance: "auto", cycles: "endless" });
    expect(result.advanced).toBe(2);
    expect(result.snapshot).toMatchObject({ status: "running", phaseIndex: 0, cycle: 1, startedAt: 30 * 60_000, elapsedMs: 0 });
    expect(result.remainingMs).toBe(15 * 60_000);
  });

  it("skips whole cycles arithmetically for a long absence", () => {
    const short: TimerPhase[] = [{ id: "a", label: "A", durationMs: 1_000 }, { id: "b", label: "B", durationMs: 1_000 }];
    const result = resolvePhasedTimer({ ...start(0), phaseIndex: 0, cycle: 0 }, short, 86_400_500, { advance: "auto", cycles: "endless" });
    expect(result.snapshot).toMatchObject({ phaseIndex: 0, cycle: 43_200, startedAt: 86_400_000 });
    expect(result.advanced).toBe(86_400);
  });

  it("finishes after the last phase of the last cycle", () => {
    const result = resolvePhasedTimer(start(0), phases, 10 * 3_600_000, { advance: "auto", cycles: 2 });
    expect(result.snapshot).toMatchObject({ status: "finished", phaseIndex: 1, cycle: 1, elapsedMs: 5 * 60_000 });
    expect(result.remainingMs).toBe(0);
    expect(result.advanced).toBe(4);
  });

  it("waits at the end of a phase in manual mode and moves on with nextTimerPhase", () => {
    const options = { advance: "manual", cycles: 1 } as const;
    const result = resolvePhasedTimer(start(0), phases, 40 * 60_000, options);
    expect(result.snapshot).toMatchObject({ status: "finished", phaseIndex: 0, cycle: 0 });
    expect(result.advanced).toBe(1);
    const next = nextTimerPhase(result.snapshot, phases, options);
    expect(next).toEqual({ ...idleTimer, phaseIndex: 1, cycle: 0 });
    const last = { ...result.snapshot, phaseIndex: 1 };
    expect(nextTimerPhase(last, phases, options)).toBe(last);
  });

  it("rejects invalid phases and positions", () => {
    expect(() => resolvePhasedTimer(start(0), [], 0, { advance: "auto", cycles: 1 })).toThrow(RangeError);
    expect(() => resolvePhasedTimer(start(0), [phases[0]!, phases[0]!], 0, { advance: "auto", cycles: 1 })).toThrow(TypeError);
    expect(() => resolvePhasedTimer({ ...start(0), phaseIndex: 2 }, phases, 0, { advance: "auto", cycles: 1 })).toThrow(RangeError);
    expect(() => resolvePhasedTimer({ ...start(0), cycle: 1 }, phases, 0, { advance: "auto", cycles: 1 })).toThrow(RangeError);
    expect(() => resolvePhasedTimer(start(0), phases, 0, { advance: "auto", cycles: 0 })).toThrow(RangeError);
  });
});

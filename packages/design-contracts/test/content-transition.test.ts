import { expect, it } from "vitest";
import { resolveContentTransition, resolveOriginTransition, resolveStampTransition, type TransitionRect } from "../src/content-transition.js";
it("mirrors only inline travel and preserves the final content geometry", () => {
  expect(resolveContentTransition("slide", "rtl").translateX).toBe(-resolveContentTransition("slide", "ltr").translateX);
  expect(resolveContentTransition("rise", "rtl")).toEqual(resolveContentTransition("rise", "ltr"));
  expect(resolveContentTransition().scale).toBe(1);
  expect(resolveContentTransition("slide", "ltr", "backward").translateX).toBeLessThan(0);
  expect(resolveContentTransition("slide", "rtl", "backward").translateX).toBeGreaterThan(0);
});

it("rejects unknown presets instead of silently changing presentation", () => {
  expect(() => resolveContentTransition("unknown" as never)).toThrow(TypeError);
});


it("maps the destination corners onto a measured trigger around the destination center", () => {
  const origin = { x: 28, y: 72, width: 120, height: 44 };
  const destination = { x: 400, y: 150, width: 480, height: 360 };
  const transform = resolveOriginTransition(origin, destination)!;
  const center = { x: destination.x + destination.width / 2, y: destination.y + destination.height / 2 };
  // Verify geometry, rather than reproducing the resolver's center-difference expression.
  for (const [u, v] of [[0, 0], [1, 1], [0.5, 0.5]]) {
    expect(center.x + (u! - 0.5) * destination.width * transform.scaleX + transform.translateX).toBeCloseTo(origin.x + u! * origin.width);
    expect(center.y + (v! - 0.5) * destination.height * transform.scaleY + transform.translateY).toBeCloseTo(origin.y + v! * origin.height);
  }
});

it("uses physical geometry without mirroring RTL twice and tolerates a shared viewport offset", () => {
  const origin = { x: 720.5, y: -12.25, width: 100.5, height: 40 };
  const destination = { x: 200, y: 100, width: 400, height: 300 };
  const shift = (rect: TransitionRect) => ({ ...rect, x: rect.x - 40, y: rect.y + 200 });
  expect(resolveOriginTransition(shift(origin), shift(destination))).toEqual(resolveOriginTransition(origin, destination));
  expect(resolveOriginTransition(origin, origin)).toEqual({ translateX: 0, translateY: 0, scaleX: 1, scaleY: 1 });
});

it("falls back for reduced motion, absent, empty, invalid or overflowing measurements", () => {
  const rect = { x: 0, y: 0, width: 100, height: 100 };
  expect(resolveOriginTransition(rect, rect, true)).toBeNull();
  for (const invalid of [null, undefined, { ...rect, width: 0 }, { ...rect, height: -1 }, { ...rect, x: NaN }, { ...rect, y: Infinity }]) {
    expect(resolveOriginTransition(invalid, rect)).toBeNull();
    expect(resolveOriginTransition(rect, invalid)).toBeNull();
  }
  expect(resolveOriginTransition({ ...rect, width: Number.MAX_VALUE }, { ...rect, width: Number.MIN_VALUE })).toBeNull();
  expect(resolveOriginTransition({ ...rect, width: Number.MIN_VALUE }, { ...rect, width: Number.MAX_VALUE })).toBeNull();
});

it("slows a reveal's flicker from stagger.step to motion.fast and never lands on the same text it last showed", async () => {
  const { resolveRevealFrames, resolveRevealIntervals, revealTextMotion } = await import("../src/content-transition.js");
  const { motion, stagger } = await import("../src/foundations.js");
  const intervals = resolveRevealIntervals();
  expect(intervals).toHaveLength(revealTextMotion.steps);
  expect(intervals[0]).toBe(stagger.step);
  expect(intervals.at(-1)).toBe(motion.fast);
  expect(intervals.every((ms, index) => index === 0 || ms >= intervals[index - 1]!)).toBe(true);
  expect(resolveRevealIntervals(0)).toEqual([]);
  expect(() => resolveRevealIntervals(-1)).toThrow(RangeError);
  const frames = resolveRevealFrames(["김밥", "라면", "짜장면", "라면"], "라면");
  expect(frames).toEqual(["김밥", "짜장면", "김밥", "짜장면", "김밥", "짜장면", "김밥", "짜장면"]);
  // One other text alternates with the value and still ends on the other one.
  expect(resolveRevealFrames(["앞면", "뒷면"], "앞면")).toEqual(["뒷면", "앞면", "뒷면", "앞면", "뒷면", "앞면", "뒷면"]);
  expect(resolveRevealFrames(["라면"], "라면")).toEqual([]);
  expect(() => resolveRevealFrames(["김밥", " "], "라면")).toThrow(TypeError);
  expect(() => resolveRevealFrames(["김밥"], "")).toThrow(TypeError);
});
it("lets a stamp come from higher or later, but never from its own size or below", () => {
  expect(resolveStampTransition()).toEqual({ fromScale: 1.35, tiltDeg: -12, delayMs: 0 });
  expect(resolveStampTransition({ fromScale: 2, tiltDeg: 0, delayMs: 120 })).toEqual({ fromScale: 2, tiltDeg: 0, delayMs: 120 });
  expect(() => resolveStampTransition({ fromScale: 1 })).toThrow(RangeError);
  expect(() => resolveStampTransition({ delayMs: -1 })).toThrow(RangeError);
});

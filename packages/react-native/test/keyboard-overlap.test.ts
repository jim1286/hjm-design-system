import { Platform } from "react-native";
import { afterEach, describe, expect, it } from "vitest";
import { keyboardOverlap } from "../src/internal/keyboard-overlap.js";

const platform = Platform as unknown as { OS: string };
const before = platform.OS;
afterEach(() => { platform.OS = before; });

describe("keyboardOverlap", () => {
  // Pixel 10, gesture bar 24dp: 923.4dp tall, keyboard top at 587dp, height sent without the bar (2026-12-25 Spint).
  it("covers the navigation bar an Android height leaves out", () => {
    platform.OS = "android";
    expect(keyboardOverlap({ height: 312, screenY: 587 }, 923)).toBe(336);
  });

  it("adds nothing to a host the keyboard does not reach", () => {
    platform.OS = "android";
    expect(keyboardOverlap({ height: 312, screenY: 587 }, 587)).toBe(0);
    expect(keyboardOverlap({ height: 312, screenY: 587 }, 500)).toBe(0);
  });

  it("does not lift a host for a floating Android keyboard", () => {
    platform.OS = "android";
    expect(keyboardOverlap({ height: -24, screenY: 899 }, 923)).toBe(0);
    expect(keyboardOverlap({ height: 0, screenY: 899 }, 923)).toBe(0);
  });

  it("never lifts by more than the iOS keyboard", () => {
    platform.OS = "ios";
    expect(keyboardOverlap({ height: 336, screenY: 516 }, 852)).toBe(336);
    expect(keyboardOverlap({ height: 336, screenY: 516 }, 1000)).toBe(336);
  });
});

import { act } from "react-test-renderer";
import { Animated } from "react-native";
import { vi } from "vitest";

export type StartedAnimation = Readonly<{ kind: "timing" | "spring"; value: { current: number }; config: Record<string, unknown> & { toValue: number } }>;

/**
 * The mock completes every animation as it starts. This holds them until `finish`, so a test can look at what is drawn
 * while something moves. As on the native driver, starting or stopping reports the replaced animation as unfinished.
 */
export function driveAnimations() {
  const running = new Map<object, { toValue: number; end?: ((result: { finished: boolean }) => void) | undefined }>();
  const started: StartedAnimation[] = [];
  const halt = (value: object) => {
    const animation = running.get(value);
    running.delete(value);
    animation?.end?.({ finished: false });
  };
  const drive = (kind: StartedAnimation["kind"]) => ((value: { current: number }, config: StartedAnimation["config"]) => ({
    start: (end?: (result: { finished: boolean }) => void) => {
      halt(value);
      started.push({ kind, value, config });
      running.set(value, { toValue: config.toValue, end });
    },
    stop: () => halt(value),
  })) as never;
  vi.spyOn(Animated, "timing").mockImplementation(drive("timing"));
  vi.spyOn(Animated, "spring").mockImplementation(drive("spring"));
  const stop = Animated.Value.prototype.stopAnimation;
  vi.spyOn(Animated.Value.prototype, "stopAnimation").mockImplementation(function (this: object, callback) { halt(this); stop.call(this as never, callback); });
  return {
    started,
    /** Sets every running value `progress` of the way, without completing it. */
    advance: (progress: number) => { for (const [value, { toValue }] of running) { const at = value as { current: number }; at.current += (toValue - at.current) * progress; } },
    finish: () => act(() => {
      for (const [value, { toValue, end }] of [...running]) {
        running.delete(value);
        (value as { current: number }).current = toValue;
        end?.({ finished: true });
      }
    }),
  };
}

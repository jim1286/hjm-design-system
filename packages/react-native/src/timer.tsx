import { memo, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  splitTimerValue,
  timerElapsedMs,
  timerNextChangeMs,
  timerRecipe,
  timerRemainingMs,
  validateTimerDuration,
  validateTimerSnapshot,
  type TimerPhaseTone,
  type TimerPrecision,
  type TimerRounding,
  type TimerSnapshot,
} from "@hjmds/design-contracts/components/timer";
import { progressRecipe, resolveStatusSurface } from "@hjmds/design-contracts/recipes";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { ProgressRing } from "./internal/progress-ring.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { TimerPhaseTone, TimerPrecision, TimerSnapshot };
export type TimerDisplayTone = keyof typeof timerRecipe.ring.tones;

/**
 * TimerDisplay (beta): shows a countdown (ring) or a stopwatch (digits) from a snapshot the product stores. The time is
 * read from the wall clock against the snapshot, so it is right after the screen sleeps or the app returns; nothing is
 * counted in ticks. No start/pause/lap buttons: the screen's footer owns its primary action. The product moves the
 * snapshot with the pure functions of `@hjmds/design-contracts/components/timer` (startTimer, pauseTimer, settleTimer…).
 */
/**
 * A display speaks its status changes unless `announceStatus={false}`; one that stays silent needs no `statusLabels`.
 */
type TimerStatusAnnouncement =
  | Readonly<{
    /** Speak a status change (default `true`). */
    announceStatus?: true;
    /** Spoken once when the status changes to each of these. Not drawn. */
    statusLabels: Readonly<{ running: string; paused: string; finished: string }>;
  }>
  | Readonly<{
    /**
     * `false`: status changes are not spoken. For the other displays of a screen that already speaks the status
     * through one display (a stopwatch's main reading over its lap rows), so the same status is not queued once per
     * display. `announceRemainingAt` still speaks.
     */
    announceStatus: false;
    statusLabels?: Readonly<{ running: string; paused: string; finished: string }>;
  }>;
export type TimerDisplayProps = TimerStatusAnnouncement & Readonly<{
  /** Accessible name ("Egg timer"). Not drawn. */
  label: string;
  snapshot: TimerSnapshot;
  /** A countdown's length (1 s to under 100 h). Omit it for a stopwatch. */
  durationMs?: number;
  /** Countdown `ring`, stopwatch `digits`. A stopwatch has no end to fill, so `ring` without `durationMs` throws. */
  presentation?: "ring" | "digits";
  /** Ring 160/232 with stroke 8/10 (`timerRecipe.ring`); only a slot genuinely narrower than that shrinks it. */
  size?: "medium" | "large";
  /** Countdown `seconds` (rounded up: 0:01 until it is over), stopwatch `centiseconds` (rounded down). */
  precision?: TimerPrecision;
  tone?: TimerDisplayTone;
  /** A phased timer's current phase: its name above the digits and one dot per phase under the ring. */
  phase?: Readonly<{ label: string; index: number; count: number; tone?: TimerPhaseTone }>;
  /** Screen-reader value ("3 minutes 20 seconds left"); the product knows the language. */
  formatAccessibleValue: (ms: number) => string;
  /** Countdown only: when the remaining time passes one of these (ms), the formatted value is spoken once. */
  announceRemainingAt?: readonly number[];
  /** `false` while the screen is out of focus: no ticks, no animation, no callbacks. The app in the background is the same. */
  active?: boolean;
  /** A countdown reaching zero: once per running stretch (`startedAt`), also when it already ended at mount or on return. */
  onFinish?: () => void;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

function useAppActive(): boolean {
  const [active, setActive] = useState(() => AppState.currentState === "active");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setActive(state === "active"));
    return () => subscription.remove();
  }, []);
  return active;
}

const pad = (value: number) => String(value).padStart(2, "0");
function clockText(ms: number, precision: TimerPrecision, rounding: TimerRounding) {
  const parts = splitTimerValue(ms, precision, rounding);
  const whole = parts.hours > 0 ? `${parts.hours}:${pad(parts.minutes)}:${pad(parts.seconds)}` : `${parts.minutes}:${pad(parts.seconds)}`;
  return { whole, hundredths: precision === "centiseconds" ? `.${pad(parts.centiseconds)}` : null };
}

export function TimerDisplay({
  label, snapshot, durationMs, presentation: suppliedPresentation, size = timerRecipe.defaults.size, precision: suppliedPrecision,
  tone = timerRecipe.defaults.tone, phase, formatAccessibleValue, statusLabels, announceStatus = timerRecipe.defaults.announceStatus, announceRemainingAt = [], active = true, onFinish, layoutStyle,
}: TimerDisplayProps) {
  validateTimerSnapshot(snapshot);
  const countdown = durationMs !== undefined;
  if (countdown) validateTimerDuration(durationMs);
  const presentation = suppliedPresentation ?? (countdown ? "ring" : "digits");
  if (presentation === "ring" && !countdown) throw new TypeError("TimerDisplay presentation=\"ring\" needs durationMs: a stopwatch has no end to fill");
  if (!label.trim()) throw new TypeError("TimerDisplay requires a label");
  // Status labels are checked whenever given; a display that speaks its status must have them.
  if (announceStatus && !statusLabels) throw new TypeError("TimerDisplay requires statusLabels unless announceStatus is false");
  if (statusLabels && (!statusLabels.running.trim() || !statusLabels.paused.trim() || !statusLabels.finished.trim())) throw new TypeError("TimerDisplay requires a label and status labels");
  if (phase && (!phase.label.trim() || !Number.isInteger(phase.count) || phase.count < 1 || !Number.isInteger(phase.index) || phase.index < 0 || phase.index >= phase.count)) {
    throw new RangeError("TimerDisplay phase needs a label and an index inside its count");
  }
  if (announceRemainingAt.some((ms) => !Number.isFinite(ms) || ms < 0)) throw new RangeError("TimerDisplay announceRemainingAt values must be non-negative");
  const precision = suppliedPrecision ?? (countdown ? "seconds" : "centiseconds");
  const rounding: TimerRounding = countdown ? "ceil" : "floor";
  const { environment, palette } = useHjmNativeTheme();
  const reduced = environment.reducedMotion;
  const appActive = useAppActive();
  const live = active && appActive;
  const running = snapshot.status === "running";
  const valueAt = (time: number) => countdown ? timerRemainingMs(snapshot, durationMs, time) : timerElapsedMs(snapshot, time);
  // Second-level clock of the whole display: the accessible value, seconds digits and the reduced-motion ring step.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!running || !live) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    // One timeout to the next visible change, re-armed each time, instead of an interval that drifts.
    const arm = () => {
      const shown = valueAt(Date.now());
      if (countdown && shown === 0) return;
      timeout = setTimeout(() => { setNow(Date.now()); arm(); }, timerNextChangeMs(shown, rounding));
    };
    arm();
    return () => clearTimeout(timeout);
    // valueAt reads only the props listed here.
  }, [snapshot, durationMs, live, running, countdown, rounding]);
  const value = valueAt(now);

  const finishedFor = useRef<number | null>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  useEffect(() => {
    if (!countdown || !live || !running || value > 0 || finishedFor.current === snapshot.startedAt) return;
    finishedFor.current = snapshot.startedAt;
    finish.current?.();
  }, [countdown, live, running, value, snapshot.startedAt]);

  // Status changes and the requested remaining marks are spoken once, queued after what is being read, on both
  // platforms (neither reads a changed accessibilityValue on its own). The value itself is not a live region, so a
  // screen reader is not interrupted every second. Nothing is spoken while the app is in the background.
  const announce = (text: string) => AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
  const previousStatus = useRef(snapshot.status);
  useEffect(() => {
    if (previousStatus.current === snapshot.status) return;
    previousStatus.current = snapshot.status;
    if (announceStatus && statusLabels && snapshot.status !== "idle" && AppState.currentState === "active") announce(statusLabels[snapshot.status]);
  }, [snapshot.status, statusLabels, announceStatus]);
  const previousValue = useRef(value);
  useEffect(() => {
    const before = previousValue.current;
    previousValue.current = value;
    if (!countdown || !live || !running || value >= before) return;
    if (announceRemainingAt.some((mark) => before > mark && value <= mark)) announce(formatAccessibleValue(value));
  }, [value, countdown, live, running, announceRemainingAt, formatAccessibleValue]);

  const ringTone = phase?.tone ?? tone;
  const digits = (
    <TimerDigits snapshot={snapshot} durationMs={durationMs} precision={precision} rounding={rounding} size={size}
      secondNow={now} run={running && live} phaseLabel={phase?.label} />
  );
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={label}
      accessibilityValue={{ text: formatAccessibleValue(value) }}
      style={[{ alignItems: "center", alignSelf: "stretch", gap: timerRecipe.gap }, layoutStyle]}
    >
      {presentation === "ring" && countdown ? (
        <TimerRing
          size={timerRecipe.ring.sizes[size]}
          strokeWidth={timerRecipe.ring.strokeWidth[size]}
          trackColor={resolveStatusSurface(progressRecipe.trackSurfaces[ringTone], environment.theme, palette)}
          color={resolveColorReference(timerRecipe.ring.tones[ringTone], palette)}
          snapshot={snapshot}
          durationMs={durationMs}
          live={live}
          reduced={reduced}
          secondNow={now}
        >
          {digits}
        </TimerRing>
      ) : digits}
      {phase && phase.count > 1 ? (
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", direction: environment.direction, gap: timerRecipe.phase.dot.compactGap }}>
          {Array.from({ length: phase.count }, (_, index) => (
            <View key={index} style={{
              width: timerRecipe.phase.dot.diameter, height: timerRecipe.phase.dot.diameter, borderRadius: timerRecipe.phase.dot.diameter / 2,
              backgroundColor: resolveColorReference(index === phase.index ? timerRecipe.phase.dot.color.current : timerRecipe.phase.dot.color.inactive, palette),
            }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

type RingProps = Readonly<{
  size: number; strokeWidth: number; trackColor: string; color: string; snapshot: TimerSnapshot; durationMs: number;
  live: boolean; reduced: boolean; secondNow: number; children: React.ReactNode;
}>;

/**
 * The arc runs as one linear timing over the remaining time (SVG geometry: JS driver, like toggle-feedback). Pausing,
 * resuming or a new duration restarts it from the value the snapshot gives now, so it continues instead of jumping.
 * Reduced motion steps the arc once per second instead of moving it.
 */
function TimerRing({ size, strokeWidth, trackColor, color, snapshot, durationMs, live, reduced, secondNow, children }: RingProps) {
  const fractionAt = (time: number) => timerRemainingMs(snapshot, durationMs, time) / durationMs;
  const [driver] = useState(() => new Animated.Value(fractionAt(Date.now())));
  // The fraction handed to the ring changes only with the snapshot; per-second renders must not reset the arc that the
  // driver is moving between them.
  const startFraction = useMemo(() => fractionAt(Date.now()), [snapshot, durationMs]);
  useEffect(() => {
    driver.stopAnimation();
    const time = Date.now();
    const fraction = fractionAt(time);
    driver.setValue(fraction);
    if (snapshot.status !== "running" || !live || reduced || fraction === 0) return;
    const animation = Animated.timing(driver, { toValue: 0, duration: timerRemainingMs(snapshot, durationMs, time), easing: Easing.linear, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [driver, snapshot, durationMs, live, reduced]);
  useEffect(() => {
    if (reduced) driver.setValue(fractionAt(secondNow));
  }, [driver, reduced, secondNow]);
  // The ring sizes itself (2026-12-13): the recipe diameter, in a square that shrinks only when the row holding it is
  // capped by a genuinely narrower slot. It used to take min(recipe, the timer's measured width), but a content-sized
  // parent takes its width from the timer, so the ring followed its own contents: 24pt before start (only the phase
  // dots) and 110pt after (the digits). The measured square is only read back to draw the arc at the size laid out.
  const squareRef = useRef<ComponentRef<typeof View>>(null);
  const { width: diameter, onWidthLayout } = useContainerWidth(squareRef, undefined);
  return (
    <View style={{ flexDirection: "row", maxWidth: "100%" }}>
      <View ref={squareRef} onLayout={(event) => onWidthLayout(event.nativeEvent.layout.width)} style={{ width: size, flexShrink: 1, aspectRatio: 1, alignItems: "center", justifyContent: "center" }}>
        {/* Drawn at the size laid out, read before the paint, so a narrowed square never shows one frame of a full-size arc. */}
        {diameter !== null ? (
          <ProgressRing diameter={diameter} strokeWidth={strokeWidth} fraction={startFraction} trackColor={trackColor} color={color}
            linecap={timerRecipe.ring.linecap} driver={driver} />
        ) : null}
        {children}
      </View>
    </View>
  );
}

type DigitsProps = Readonly<{
  snapshot: TimerSnapshot; durationMs: number | undefined; precision: TimerPrecision; rounding: TimerRounding;
  size: "medium" | "large"; secondNow: number; run: boolean; phaseLabel: string | undefined;
}>;

/** Only this redraws on hundredths: at most every `timerRecipe.centisecondFrameMs` on animation frames. */
const TimerDigits = memo(function TimerDigits({ snapshot, durationMs, precision, rounding, size, secondNow, run, phaseLabel }: DigitsProps) {
  const [frameNow, setFrameNow] = useState(secondNow);
  useEffect(() => {
    if (precision !== "centiseconds" || !run) return;
    let frame = 0, last = 0;
    const loop = (timestamp: number) => {
      if (timestamp - last >= timerRecipe.centisecondFrameMs) { last = timestamp; setFrameNow(Date.now()); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [precision, run]);
  const time = precision === "centiseconds" && run ? Math.max(frameNow, secondNow) : secondNow;
  const ms = durationMs === undefined ? timerElapsedMs(snapshot, time) : timerRemainingMs(snapshot, durationMs, time);
  const text = clockText(ms, precision, rounding);
  const paused = snapshot.status === "paused";
  const tone = paused ? "muted" : "primary";
  const large = size === "large";
  return (
    <View accessible={false} style={{ alignItems: "center", gap: timerRecipe.phase.gap }}>
      {phaseLabel ? <Text variant="caption" tone="muted" numberOfLines={1}>{phaseLabel}</Text> : null}
      {/* One line that shrinks rather than wraps or overflows when the ring is narrowed to its slot. */}
      <Text
        numeric="tabular"
        tone={tone}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        variant={large ? "heading" : timerRecipe.digits.medium.variant}
        // `large` is the screen's one value: heroNumeric, the 2026-12-07 exception above the type scale (as Statistic hero).
        style={large ? { fontSize: timerRecipe.digits.large.fontSize, lineHeight: timerRecipe.digits.large.lineHeight, fontWeight: timerRecipe.digits.large.fontWeight, letterSpacing: timerRecipe.digits.large.letterSpacing } : undefined}
      >
        {text.whole}
        {text.hundredths ? <Text numeric="tabular" tone="muted" variant={timerRecipe.digits.centiseconds[size]}>{text.hundredths}</Text> : null}
      </Text>
    </View>
  );
});

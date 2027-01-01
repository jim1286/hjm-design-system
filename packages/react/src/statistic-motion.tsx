"use client";

import { useCallback, useState } from "react";
import NumberFlow, { type NumberFlowElement } from "@number-flow/react";
import { easing, motion } from "@hjmds/design-contracts/foundations";
import { digitTransitionRecipe } from "@hjmds/design-contracts/numeric-transition";
import { Statistic, type StatisticProps } from "./advanced-display.js";
import { useHjmTheme } from "./provider.js";

export type AnimatedStatisticProps = Omit<StatisticProps, "descriptor" | "renderValue"> & {
  descriptor: Omit<StatisticProps["descriptor"], "value">;
  value: number;
  /** Explicit locale keeps server/client formatting deterministic. */
  locale: string;
  format?: Intl.NumberFormatOptions;
  animated?: boolean;
};

// HJM's curve instead of NumberFlow's own 900ms spring, which outlasted every other motion on the page and Native's. Rolling
// through the digits between takes the slow step; Native swaps one glyph for the other in the normal one.
const curve = `cubic-bezier(${easing[digitTransitionRecipe.easing].join(",")})`;
const rollTiming = { duration: motion.slow, easing: curve };
const fadeTiming = { duration: motion.normal, easing: curve };

/** NumberFlow stays outside the base Statistic graph and its accessible text. */
export function AnimatedStatistic({ descriptor, value, locale, format, animated = true, ...props }: AnimatedStatisticProps) {
  const theme = useHjmTheme();
  const [visible, setVisible] = useState(true);
  const motionRef = useCallback((node: NumberFlowElement | null) => {
    if (!(node instanceof HTMLElement)) return;
    // NumberFlow skips new updates while hidden, but does not settle an already
    // running transition on visibility changes or disconnection. Finish rather
    // than cancel so its completion promises and latest digits settle together.
    const finish = () => node.shadowRoot?.getAnimations?.().forEach(animation => animation.finish());
    const visibility = () => { if (node.ownerDocument.visibilityState !== "visible") finish(); };
    const document = node.ownerDocument;
    document.addEventListener("visibilitychange", visibility);
    visibility();
    // NumberFlow checks display:none, but not viewport intersection. Keep its
    // host mounted so offscreen updates retain final values and can resume.
    const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(([entry]) => {
      const intersecting = entry?.isIntersecting ?? false;
      if (!intersecting) finish();
      setVisible(intersecting);
    });
    if (observer) observer.observe(node); else setVisible(false);
    return () => { observer?.disconnect(); document.removeEventListener("visibilitychange", visibility); finish(); };
  }, []);
  if (!Number.isFinite(value)) throw new TypeError("AnimatedStatistic value must be finite");
  const formatter = new Intl.NumberFormat(locale, format);
  const text = formatter.format(value);
  // Upstream cannot animate non-Latin digits, RTL or exponent notation reliably.
  // Preserve Intl output instead of transliterating the user's number format.
  const canAnimate = animated && !theme.environment.reducedMotion &&
    theme.environment.direction !== "rtl" && formatter.resolvedOptions().numberingSystem === "latn" &&
    !/^(ar|fa|he|ur)(-|$)/i.test(locale) &&
    !["scientific", "engineering"].includes(format?.notation ?? "standard");
  const animatedFormat = { ...format, notation: format?.notation === "compact" ? "compact" as const : "standard" as const };
  return <Statistic {...props} descriptor={{ ...descriptor, value: text }}
    renderValue={() => canAnimate
      ? <NumberFlow ref={motionRef} animated={visible} transformTiming={rollTiming} spinTiming={rollTiming} opacityTiming={fadeTiming} value={value} locales={locale} format={animatedFormat} respectMotionPreference />
      : text} />;
}

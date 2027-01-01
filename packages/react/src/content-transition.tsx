"use client";

import { resolveContentTransition, resolveStampTransition, stampTransition, type ContentTransitionPreset, type StampTransitionOptions } from "@hjmds/design-contracts/content-transition";
import { useCallback, useRef, useLayoutEffect, type ReactNode, type RefObject } from "react";
import { motion as timing } from "@hjmds/design-contracts/foundations";
import { useHjmTheme } from "./provider.js";
import { cssEasing } from "./internal/motion.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type ContentTransitionProps = {
  /** `stamp` comes down on its place and stops dead; only for a moment the product confirms, never a profile's default. */
  preset?: ContentTransitionPreset | "stamp"; travelDirection?: "forward" | "backward";
  /** `preset="stamp"` only. */
  stamp?: StampTransitionOptions;
  /** `preset="stamp"` only: it touches the page, once a stamp. At once when it does not animate. */
  onLand?: () => void;
  stateKey: string; children: ReactNode; motion?: "system" | "none";
  /** Opt-in measured height transition; never renders a second interactive panel. */
  animateHeight?: boolean;
  /** Animate newly inserted content without changing its stable key or delaying its data. */
  enterOnMount?: boolean;
  /** Layout belongs to the stable outer frame, not the keyed panel. */
  layoutStyle?: HjmCompositionStyleProp;
  /** Host chooses a meaningful focus destination, e.g. the new panel heading. */
  focusTarget?: RefObject<HTMLElement | null>;
};
/** Motion Primitives' keyed transition pattern, adapted to HJM's single active subtree.
 * No exiting interactive copy: it would duplicate fields and focus targets. See THIRD_PARTY_NOTICES. */
export function ContentTransition({ stateKey, children, motion: preference = "system", preset: suppliedPreset, travelDirection = "forward", focusTarget, animateHeight = false, enterOnMount = false, layoutStyle, stamp, onLand }: ContentTransitionProps) {
  const { environment, designProfile } = useHjmTheme();
  const stamping = suppliedPreset === "stamp";
  const preset = stamping ? "fade" : suppliedPreset ?? designProfile?.interactions.contentTransition ?? "fade";
  const from = resolveContentTransition(preset, environment.direction, travelDirection);
  const enabled = preference !== "none" && !environment.reducedMotion;
  const frame = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const outer = frame.current; const inner = measure.current;
    if (!outer || !inner || !animateHeight || !enabled || typeof ResizeObserver === "undefined") return;
    let previous = inner.getBoundingClientRect().height;
    let animation: Animation | undefined;
    const settle = () => { animation?.cancel(); animation = undefined; outer.style.height = ""; outer.style.overflow = ""; previous = inner.getBoundingClientRect().height; };
    const observer = new ResizeObserver(() => {
      const next = inner.getBoundingClientRect().height;
      if (Math.abs(next - previous) < 0.5) return;
      const fromHeight = animation ? outer.getBoundingClientRect().height : previous;
      animation?.cancel(); previous = next;
      if (document.hidden || typeof outer.animate !== "function") { settle(); return; }
      // Measure the unconfined inner flow; transform/layout projection would scale
      // text or duplicate input subtrees. WAAPI affects only the surrounding height.
      outer.style.height = `${next}px`; outer.style.overflow = "hidden";
      try {
        const current = outer.animate([{ height: `${fromHeight}px` }, { height: `${next}px` }], { duration: timing.normal, easing: cssEasing("enter") });
        animation = current;
        current.onfinish = () => { if (animation === current) settle(); };
      } catch { settle(); }
    });
    observer.observe(inner);
    const visibility = () => { if (document.hidden) settle(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); settle(); };
  }, [animateHeight, enabled]);
  const placed = useRef<string | null>(enterOnMount ? null : stateKey);
  const cut = useRef<string | null>(null);
  const entrance = useRef({ from, stamp: null as ReturnType<typeof resolveStampTransition> | null, onLand });
  entrance.current = { from, stamp: stamping ? resolveStampTransition(stamp) : null, onLand };
  const host = useRef<HTMLDivElement>(null);
  const restore = useRef(false);
  const capturePanel = useCallback((node: HTMLDivElement | null) => {
    // The keyed node detaches before DOM removal. Parent effect cleanup runs too
    // late: the browser has already moved focus to body by then.
    if (!node) restore.current = Boolean(host.current?.contains(document.activeElement));
    host.current = node;
  }, []);
  useLayoutEffect(() => {
    if (restore.current) focusTarget?.current?.focus();
    restore.current = false;
  }, [stateKey, focusTarget]);
  useLayoutEffect(() => {
    if (placed.current === stateKey && cut.current !== stateKey) return;
    placed.current = stateKey;
    cut.current = null;
    const node = host.current;
    const falling = entrance.current.stamp;
    if (!node || !enabled || document.hidden || typeof node.animate !== "function") {
      if (falling) entrance.current.onLand?.();
      return;
    }
    if (falling) {
      const coming = node.animate(
        // The easing is the whole effect's, so `offset` counts distance already covered, as Native's interpolation does.
        [{ opacity: 0, transform: `scale(${falling.fromScale}) rotate(${falling.tiltDeg}deg)` }, { opacity: 1, offset: stampTransition.solidAt }, { opacity: 1, transform: "scale(1) rotate(0deg)" }],
        { duration: stampTransition.duration, delay: falling.delayMs, fill: "backwards", easing: cssEasing(stampTransition.easing) },
      );
      let landed = false;
      coming.onfinish = () => { landed = true; entrance.current.onLand?.(); };
      return () => {
        if (!landed) cut.current = stateKey;
        coming.cancel();
      };
    }
    const { opacity, translateX, translateY, scale } = entrance.current.from;
    const animation = node.animate(
      [{ opacity, transform: `translate(${translateX}px, ${translateY}px) scale(${scale})` }, { opacity: 1, transform: "none" }],
      { duration: timing.normal, easing: cssEasing("enter") },
    );
    return () => {
      // Strict Mode runs effects twice: an entrance cut short there has not been shown yet.
      if (animation.playState !== "finished") cut.current = stateKey;
      animation.cancel();
    };
  }, [stateKey, enabled]);
  // A stamp turns about its own middle: in a full-width box a short mark swung in from outside the screen.
  // Caller placement stays on a separate stable wrapper so measuring and
  // animating the inner flow does not include the product margin or flex placement.
  return <div style={layoutStyle}><div ref={frame}><div ref={measure} style={{ display: "flow-root" }}><div ref={capturePanel} key={stateKey} style={stamping ? { inlineSize: "fit-content" } : undefined}>{children}</div></div></div></div>;
}
export type TextTransitionProps = { preset?: ContentTransitionPreset; text: string; motion?: "system" | "none"; layoutStyle?: HjmCompositionStyleProp };
/** Whole-text fade preserves graphemes, text wrapping, selection and a single spoken value. */
export function TextTransition({ text, motion: preference, preset, layoutStyle }: TextTransitionProps) {
  return <ContentTransition stateKey={text} {...(preset ? { preset } : {})} {...(preference ? { motion: preference } : {})} {...(layoutStyle ? { layoutStyle } : {})}>{text}</ContentTransition>;
}
export { EnterStagger, type EnterStaggerProps } from "./enter-stagger.js";
export { IconTransition, type IconTransitionProps } from "./icon-transition.js";

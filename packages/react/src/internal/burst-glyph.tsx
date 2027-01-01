"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { resolveToggleFeedbackFrame, toggleFeedbackRecipe } from "@hjmds/design-contracts/toggle-feedback";
import { Heart } from "lucide";
import { useHjmTheme } from "../provider.js";
import { LucideGlyph } from "./lucide-glyph.js";

const rest = resolveToggleFeedbackFrame("burst", 1);
const overhang = (toggleFeedbackRecipe.glyphSize - toggleFeedbackRecipe.effectSize) / 2;

/**
 * The heart ToggleFeedbackButton and LikeButton share: red in every state, filled when on and outlined when off, with
 * rays and a small pulse when it is turned on.
 */
export function BurstGlyph({ selected, active = true, plays, icon }: Readonly<{
  selected: boolean;
  active?: boolean;
  /**
   * Counts the presses that turned it on, 0 once turned off. Given, only a higher count plays, so a change that came
   * from elsewhere stays still; omitted, `selected` turning on plays.
   */
  plays?: number;
  icon?: ReactNode;
}>) {
  const trigger = plays ?? Number(selected);
  const glyph = useRef<HTMLSpanElement>(null), rays = useRef<SVGPathElement>(null), previous = useRef(trigger);
  const reduced = useHjmTheme().environment.reducedMotion;
  useEffect(() => {
    const entering = trigger > previous.current; previous.current = trigger;
    let frame = 0, start: number | undefined;
    const draw = (p: number) => {
      const f = resolveToggleFeedbackFrame("burst", p);
      glyph.current?.style.setProperty("transform", `scale(${f.scale})`);
      rays.current?.setAttribute("d", f.rays);
      rays.current?.setAttribute("opacity", String(f.opacity));
    };
    const settle = () => { cancelAnimationFrame(frame); draw(1); };
    const animate = (now: number) => { start ??= now; const p = Math.min(1, (now - start) / toggleFeedbackRecipe.duration); draw(p); if (p < 1) frame = requestAnimationFrame(animate); };
    // The old trigger consumes the event; environment changes never replay it.
    if (!entering || reduced || !active || document.hidden) settle(); else { draw(0); frame = requestAnimationFrame(animate); }
    const visibility = () => { if (document.hidden) settle(); }; document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", visibility); };
  }, [trigger, active, reduced]);
  return <span aria-hidden="true" style={{ position: "relative", display: "inline-flex", flexShrink: 0, width: toggleFeedbackRecipe.glyphSize, height: toggleFeedbackRecipe.glyphSize, color: "var(--hjm-color-danger-fill)" }}>
    <span ref={glyph} style={{ display: "inline-flex" }}>{icon ?? <LucideGlyph node={Heart} size={toggleFeedbackRecipe.glyphSize} strokeWidth={1.7} filled={selected} />}</span>
    <svg data-toggle-effect="burst" width={toggleFeedbackRecipe.effectSize} height={toggleFeedbackRecipe.effectSize} viewBox="0 0 40 40" focusable="false" style={{ position: "absolute", left: overhang, top: overhang, pointerEvents: "none" }} fill="none" stroke="currentColor" strokeWidth={1.7}><path ref={rays} d={rest.rays} opacity={0} strokeLinecap="round" /></svg>
  </span>;
}

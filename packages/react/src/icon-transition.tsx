"use client";

import { contentTransitionMotion } from "@hjmds/design-contracts/content-transition";
import { easing, motion as timing } from "@hjmds/design-contracts/foundations";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useHjmTheme } from "./provider.js";

export type IconTransitionProps = Readonly<{
  /** The state the glyph shows ("copy" → "copied"); a new key swaps the glyph. */
  stateKey: string;
  children: ReactNode;
  motion?: "system" | "none";
}>;

type Glyph = Readonly<{ key: string; node: ReactNode }>;

/**
 * A glyph swapped when its state changes (copy → check), as Native's: the old one fades and shrinks to
 * `contentTransitionMotion.icon` in place while the new one grows from it, over `motion.fast`. The glyph is hidden from
 * assistive tech; the button's label names it. Reduced motion swaps at once. CSS only, so a button that uses it does not
 * pull an animation library into its bundle.
 */
export function IconTransition({ stateKey, children, motion: preference = "system" }: IconTransitionProps) {
  const { environment } = useHjmTheme();
  const [previous, setPrevious] = useState<Glyph | null>(null);
  const shown = useRef<Glyph>({ key: stateKey, node: children });
  // Before paint, so the new glyph never shows a frame alone at full size.
  useLayoutEffect(() => {
    const old = shown.current;
    if (old.key !== stateKey) setPrevious(environment.reducedMotion || preference === "none" || document.hidden ? null : old);
  }, [stateKey]);
  // Track what is on screen after the swap check above has read the previous glyph.
  useLayoutEffect(() => { shown.current = { key: stateKey, node: children }; });
  useEffect(() => {
    if (previous === null) return;
    // A timer, not `animationend`: a glyph inside `display: none` never ends its animation.
    const timer = setTimeout(() => setPrevious(null), timing.fast);
    return () => clearTimeout(timer);
  }, [previous]);
  return (
    <span className="hjm-icon-transition" aria-hidden="true" style={{ "--hjm-icon-transition-scale": contentTransitionMotion.icon, "--hjm-icon-transition-easing": `cubic-bezier(${easing.standard.join(", ")})` } as CSSProperties}>
      <span key={stateKey} className="hjm-icon-transition__glyph" data-entering={previous !== null || undefined}>{children}</span>
      {previous === null ? null : <span key={`leaving-${previous.key}`} className="hjm-icon-transition__glyph" data-leaving="">{previous.node}</span>}
    </span>
  );
}

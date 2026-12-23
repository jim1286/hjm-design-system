"use client";

import { skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const { delay, minimum, crossfade } = skeletonRecipe.timing;
const timing = { "--hjm-placeholder-delay": `${delay}ms`, "--hjm-placeholder-fade": `${crossfade}ms` } as CSSProperties;

type LoadingPlaceholderOptions = Readonly<{
  /** The region is loading and has a placeholder. */
  loading: boolean;
  /** The region's own content can be drawn. Anything else (an error, an empty state) replaces the placeholder at once. */
  ready: boolean;
  /** One localized busy name for the whole placeholder. */
  label: string;
  children: ReactNode;
}>;

/**
 * When a loading placeholder is seen (same rule as Native): not at all when the content arrives within `delay`, at least
 * `minimum` once it is on screen, and faded off the content that replaces it. Before that it already takes its place and
 * announces the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling.
 */
export function useLoadingPlaceholder({ loading, ready, label, children }: LoadingPlaceholderOptions): Readonly<{ held: ReactNode; leaving: ReactNode }> {
  const [phase, setPhase] = useState<"hidden" | "shown" | "leaving">("hidden");
  const shownAt = useRef(0);
  const node = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties>();
  // The product stops passing (or changes) its placeholder once the content is ready.
  const last = useRef({ label, children });
  if (loading) last.current = { label, children };
  useLayoutEffect(() => {
    if (loading) {
      if (phase === "shown") return;
      if (phase === "leaving") { setPhase("hidden"); return; }
      const timer = setTimeout(() => { shownAt.current = performance.now(); setPhase("shown"); }, delay);
      return () => clearTimeout(timer);
    }
    if (phase === "hidden") return;
    if (!ready) { setPhase("hidden"); return; }
    const leave = () => {
      if (phase === "leaving") { setPhase("hidden"); return; }
      const box = node.current;
      if (box) setPlace({ insetBlockStart: box.offsetTop, left: box.offsetLeft, inlineSize: box.offsetWidth, blockSize: box.offsetHeight });
      setPhase(box ? "leaving" : "hidden");
    };
    const timer = setTimeout(leave, phase === "leaving" ? crossfade : Math.max(0, shownAt.current + minimum - performance.now()));
    return () => clearTimeout(timer);
  }, [loading, ready, phase]);

  const drawing = <div aria-hidden="true">{last.current.children}</div>;
  if (loading || (ready && phase === "shown")) {
    return { leaving: null, held: <div ref={node} role="status" aria-busy="true" aria-label={last.current.label} className="hjm-loading-placeholder" style={timing}>{drawing}</div> };
  }
  return { held: null, leaving: ready && phase === "leaving" ? <div className="hjm-loading-placeholder" data-leaving="" aria-hidden="true" style={{ ...timing, ...place }}>{drawing}</div> : null };
}

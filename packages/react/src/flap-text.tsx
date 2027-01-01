"use client";

import { flapTextRecipe, isFlapSeparator, resolveFlapCells, resolveFlapDelays, type FlapTextAppearance, type FlapTextColor, type FlapTextMetrics, type FlapTextSize } from "@hjmds/design-contracts/components/flap-text";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { fontWeight } from "@hjmds/design-contracts/foundations";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTheme } from "./provider.js";

export type { FlapTextAppearance, FlapTextSize };
export type FlapTextCell = Readonly<{ char: string; index: number; width: number; height: number; fontSize: number }>;
export type FlapTextProps = Readonly<{
  /** A few characters: a time, a score, a code. One cell each; a colon stands between leaves. */
  value: string;
  /** Least number of cells. The ones after the value stay blank; a longer value is not cut. */
  length?: number;
  size?: FlapTextSize;
  /** The product's board colors. Without it the board takes the theme's. */
  appearance?: FlapTextAppearance;
  /** Draws the character that falls. The leaf behind it is colored with `appearance`. */
  renderCell?: (cell: FlapTextCell) => ReactNode;
  /** The whole board's name, such as "07:45 departure". Default: the value. */
  accessibilityLabel?: string;
  className?: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
type Colors = Readonly<Record<FlapTextColor, string>>;

/** FlapText (beta): a split-flap board for a short value that changes now and then. Display only. */
export function FlapText({ value, length, size = flapTextRecipe.defaults.size, appearance, renderCell, accessibilityLabel, className, layoutStyle }: FlapTextProps) {
  const { environment, palette } = useHjmTheme();
  const metrics: FlapTextMetrics = flapTextRecipe.sizes[size];
  const color = (key: FlapTextColor) => appearance?.[key] ?? resolveColorReference(flapTextRecipe.colors[key], palette);
  const colors: Colors = { ink: color("ink"), leaf: color("leaf"), leafUpper: color("leafUpper"), hinge: color("hinge"), edge: color("edge") };
  const cells = resolveFlapCells(value, length);
  // A new board starts blank, so its first value falls in too.
  const [shown, setShown] = useState(() => ({ cells, delays: resolveFlapDelays([], cells) }));
  if (shown.cells.join("") !== cells.join("")) setShown({ cells, delays: resolveFlapDelays(shown.cells, cells) });
  return <span className={className} data-hjm-flap-text="" style={{ display: "inline-flex", ...layoutStyle }}>
    <span className="hjm-visually-hidden">{(accessibilityLabel ?? value).trim()}</span>
    {/* Times, scores and codes read left to right in every language. */}
    <span aria-hidden="true" dir="ltr" style={{ display: "flex", alignItems: "center", gap: metrics.gap }}>
      {cells.map((char, index) => isFlapSeparator(char) ? <Separator key={index} metrics={metrics} ink={colors.ink} />
        : <Flap key={index} char={char} delay={environment.reducedMotion ? null : shown.delays[index] ?? null} metrics={metrics} colors={colors}>
          {renderCell?.({ char, index, width: metrics.width, height: metrics.height, fontSize: metrics.fontSize })}
        </Flap>)}
    </span>
  </span>;
}

function Separator({ metrics: { separator }, ink }: Readonly<{ metrics: FlapTextMetrics; ink: string }>) {
  const dot = { width: separator.dot, height: separator.dot, borderRadius: "50%", background: ink };
  return <span style={{ display: "flex", flexDirection: "column", alignItems: "center", width: separator.width, gap: separator.gap }}><span style={dot} /><span style={dot} /></span>;
}

function Flap({ char, delay, metrics, colors, children }: Readonly<{ char: string; delay: number | null; metrics: FlapTextMetrics; colors: Colors; children?: ReactNode }>) {
  const leaf = useRef<HTMLSpanElement>(null);
  // Only a new character turns the leaf: the delay belongs to that change, and a later render must not play it again.
  useLayoutEffect(() => {
    const node = leaf.current;
    if (delay === null || !node || typeof node.animate !== "function") return;
    const { angle, duration, easing, opacity, perspective } = flapTextRecipe.fall;
    const fall = node.animate([
      { opacity, transform: `perspective(${perspective}px) rotateX(${angle}deg)` },
      { opacity: 1, transform: `perspective(${perspective}px) rotateX(0deg)` },
    ], { delay, duration, easing, fill: "backwards" });
    return () => fall.cancel();
  }, [char]);
  return <span style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", width: metrics.width, height: metrics.height,
    boxSizing: "border-box", border: `1px solid ${colors.edge}`, borderRadius: "var(--hjm-radius-sm)", background: colors.leaf }}>
    <span style={{ position: "absolute", inset: "0 0 50%", background: colors.leafUpper }} />
    <span ref={leaf} style={{ position: "relative" }}>
      {children ?? <span style={{ display: "block", whiteSpace: "pre", color: colors.ink, fontFamily: "var(--hjm-font-family-ui, inherit)", fontSize: metrics.fontSize, fontWeight: fontWeight.bold,
        fontVariantNumeric: "tabular-nums", lineHeight: `${metrics.height}px` }}>{char}</span>}
    </span>
    <span style={{ position: "absolute", insetInline: 0, top: "50%", height: flapTextRecipe.hinge, marginTop: -flapTextRecipe.hinge / 2, background: colors.hinge }} />
  </span>;
}

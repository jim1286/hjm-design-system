"use client";

import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useId, useRef, type CSSProperties } from "react";
import { ratingRecipe, resolveRating, resolveRatingSize, type RatingDescriptor, type RatingSize, type RatingValueLabelVisibility } from "@hjmds/design-contracts/reference-controls";
import { control } from "@hjmds/design-contracts/foundations";
import { Button } from "./actions.js";
import { isolateValue } from "./internal/isolate-value.js";
import { Star as StarNode } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";

export type { RatingSize, RatingValueLabelVisibility };
export type RatingProps = Omit<RatingDescriptor, "size"> & Readonly<{
  /** Product-localized score and unrated text, also used as the radio name. */
  getValueLabel: (value: number | null) => string;
  disabled?: boolean;
  layoutStyle?: HjmCompositionStyleProp;
  clearLabel?: string;
  name?: string;
  /**
   * `hidden`: no value text beside (read-only) or under (input) the stars, for a row or screen that already shows the
   * score. The accessible name still carries it (`label: value`; an input's radios announce their own scores).
   */
  valueLabelVisibility?: RatingValueLabelVisibility;
}> & (Readonly<{ readOnly: true; onValueChange?: never; /** `small`: the 14px row size. Read-only only. */ size?: RatingSize }> |
  Readonly<{ readOnly?: false; onValueChange: (value: number | null) => void; size?: "medium" }>);
/** Star size in em of the 16px root, so it scales with text as the 1.75em (28px) star always did. */
function Star({ fraction, size }: { fraction: number; size: number }) {
  return <span aria-hidden="true" style={{ pointerEvents: "none", position: "relative", display: "inline-flex", fontSize: `${size / 16}em`, color: "var(--hjm-color-content-brand, currentColor)" }}>
    <LucideGlyph node={StarNode} /><span style={{ position: "absolute", inset: 0, width: `${fraction * 100}%`, overflow: "hidden" }}><LucideGlyph node={StarNode} filled /></span>
  </span>;
}
/** Controlled score input, with a distinct non-interactive average representation. */
export function Rating(props: RatingProps) {
  const { label, value, readOnly = false, disabled = false, getValueLabel, clearLabel, name, layoutStyle, valueLabelVisibility = ratingRecipe.defaults.valueLabelVisibility } = props;
  const { max, fractions, size } = resolveRating(props);
  const metrics = resolveRatingSize(size);
  const id = useId();
  const firstOption = useRef<HTMLInputElement>(null);
  const valueLabel = getValueLabel(value);
  if (!valueLabel.trim() || (clearLabel !== undefined && !clearLabel.trim())) throw new TypeError("Rating text must not be empty");
  const showValue = valueLabelVisibility === "visible";
  const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: `var(--hjm-space-${metrics.gapToken})` };
  if (readOnly) return <div role="img" aria-label={`${label}: ${valueLabel}`} data-size={size} style={{ ...row, ...layoutStyle }}>
    {fractions.map((fraction, index) => <Star key={index} fraction={fraction} size={metrics.star} />)}
    {showValue ? <span aria-hidden="true" style={size === "small" ? { fontSize: "var(--hjm-type-caption-size)", lineHeight: "var(--hjm-type-caption-line-height)" } : undefined}>{isolateValue(valueLabel)}</span> : null}
  </div>;
  return <fieldset className="hjm-rating-control" disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0, ...layoutStyle }}>
    <legend>{label}</legend>
    {/* The 44 targets touch, and the first star's own room hangs outside so it starts where the label does (as Native). */}
    <div style={{ ...row, gap: 0, marginInlineStart: -(control.minTouchTarget - metrics.star) / 2 }}>{Array.from({ length: max }, (_, index) => {
      const score = index + 1;
      const optionLabel = getValueLabel(score);
      if (!optionLabel.trim()) throw new TypeError("Rating option text must not be empty");
      return <label key={score} className="hjm-rating__option">
        <input ref={index === 0 ? firstOption : undefined} type="radio" name={name ?? id} value={score} checked={value === score} aria-label={optionLabel} onChange={() => { if (!disabled) props.onValueChange?.(score); }} />
        <Star fraction={fractions[index]!} size={metrics.star} />
      </label>;
    })}</div>
    {showValue ? <div role="status">{isolateValue(valueLabel)}</div> : null}
    {clearLabel ? <Button tone="ghost" disabled={disabled || value === null} onClick={() => {
      // Clearing disables this button. Move focus before the controlled update so
      // keyboard users can choose again instead of losing their place to body.
      firstOption.current?.focus();
      props.onValueChange?.(null);
    }}>{clearLabel}</Button> : null}
  </fieldset>;
}

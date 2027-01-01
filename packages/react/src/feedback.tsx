"use client";

import { glyph } from "@hjmds/design-contracts/foundations";
import { Bell, Check, Info, OctagonAlert, TriangleAlert, X, type IconNode } from "lucide";
import { wordFloor } from "./internal/word-floor.js";
import { ActionRow } from "./internal/action-row.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import {
  emptyStateRecipe,
  noticeRecipe,
  progressRecipe,
  resolveProgressSegments,
  skeletonRecipe,
  type NoticeTone,
  type ProgressShape,
  type ProgressSize,
  type ProgressTone,
} from "@hjmds/design-contracts/recipes";
import {
  resolveResultDescriptor,
  resultRecipe,
  type ResultDescriptor,
  type ResultStatus,
} from "@hjmds/design-contracts/components/result";
import {
  forwardRef,
  useContext,
  useId,
  type HTMLAttributes,
  type ProgressHTMLAttributes,
  type ReactNode,
  type CSSProperties,
} from "react";
import { resolveDefaultButtonShape, type ButtonShape } from "@hjmds/design-contracts/recipes/base";
import { DesignProfileContext, classNames } from "./internal.js";
import { isProgressNumber, ProgressAuxiliaryValue } from "./internal/progress-value.js";
import { Button } from "./actions.js";
import { Text } from "./layout.js";
import { Badge } from "./display.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

// The HTML `title` attribute (tooltip string) shares its name with the heading slot.
// Left in the intersection, `string & ReactNode` collapses the slot to `string`, so
// consumers had to cast heading elements (BurnTok, 2026-09-27 audit). Omit it like
// Result/Card/Section already do.
export type NoticeProps = Omit<HTMLAttributes<HTMLElement>, "title"> &
  Readonly<{
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    /** Replaces the tone's own mark; `null` draws none. The `status` appearance has no default mark. */
    icon?: ReactNode;
    tone?: NoticeTone;
    /** Unframed status beside the result; shares Notice live-region semantics. */
    appearance?: keyof typeof noticeRecipe.appearances;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

const noticeGlyphs: Record<NoticeTone, IconNode> = { info: Info, success: Check, warning: TriangleAlert, attention: Bell, danger: OctagonAlert };

export const Notice = forwardRef<HTMLElement, NoticeProps>(function Notice(
  {
    title,
    description,
    action,
    icon,
    tone = noticeRecipe.defaults.tone,
    appearance = noticeRecipe.defaults.appearance,
    className,
    layoutStyle,
    ...props
  },
  ref,
) {
  const urgent = tone === "danger";
  const mark = icon === undefined && appearance === "panel" ? <LucideGlyph node={noticeGlyphs[tone]} size={glyph[noticeRecipe.iconSize]} /> : icon;
  return (
    <section
      {...props}
      style={{ ...props.style, ...layoutStyle }}
      ref={ref}
      className={classNames("hjm-notice", className)}
      data-tone={tone}
      data-appearance={appearance}
      role={urgent ? "alert" : "status"}
      // A background refresh can retain content while reporting danger. Honor the
      // public HTML live-region override instead of forcing every danger to interrupt.
      aria-live={props["aria-live"] ?? (urgent ? "assertive" : "polite")}
    >
      {mark ? <div className="hjm-notice__icon" aria-hidden="true">{mark}</div> : null}
      <div className="hjm-notice__content">
        {appearance === "status" ? <Badge tone={tone} size="small">{title}</Badge> : <strong className="hjm-notice__title">{title}</strong>}
        {description ? <div className="hjm-notice__description">{description}</div> : null}
      </div>
      {action ? <div className="hjm-notice__action">{action}</div> : null}
    </section>
  );
});

type EmptyStateDensity = keyof typeof emptyStateRecipe.density;

export type EmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> &
  Readonly<{
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    /** One glyph on the shared pale brand disc; HJM sizes and tints it. For artwork at its own size use `illustration`. */
    icon?: ReactNode;
    /** Product artwork at its own size, without the disc. */
    illustration?: ReactNode;
    /** First use only: one or two example rows showing what will stand here. Hidden from assistive tech and input. */
    preview?: ReactNode;
    density?: EmptyStateDensity;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  function EmptyState(
    {
      title,
      description,
      action,
      icon,
      illustration,
      preview,
      density = emptyStateRecipe.defaults.density,
      className,
      layoutStyle,
      ...props
    },
    ref,
  ) {
    return (
      <div
        {...props}
        style={{ ...props.style, ...layoutStyle }}
        ref={ref}
        className={classNames("hjm-empty-state", className)}
        data-density={density}
        role="status"
      >
        {preview ? <div className="hjm-empty-state__preview" aria-hidden="true" inert>{preview}</div> : null}
        {icon ? <div className="hjm-empty-state__icon" aria-hidden="true">{icon}</div> : null}
        {illustration ? <div aria-hidden="true">{illustration}</div> : null}
        <strong className="hjm-empty-state__title" {...wordFloor(title)}>{title}</strong>
        {description ? <div className="hjm-empty-state__description" {...wordFloor(description)}>{description}</div> : null}
        {action ? <div className="hjm-empty-state__action">{action}</div> : null}
      </div>
    );
  },
);

export type ResultProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "title"
> &
  ResultDescriptor &
  Readonly<{
    headingLevel?: 1 | 2;
    /** Optional product glyph; its meaning is already carried by title/status. */
    icon?: ReactNode;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

const resultGlyphs: Record<ResultStatus, IconNode> = { success: Check, failure: X, info: Info };

/** A terminal flow outcome. EmptyState remains reserved for fillable content. */
export const Result = forwardRef<HTMLDivElement, ResultProps>(function Result(
  {
    status,
    title,
    description,
    actions,
    headingLevel = 2,
    icon,
    className,
    role,
    layoutStyle,
    ...props
  },
  ref,
) {
  const result = resolveResultDescriptor({
    status,
    title,
    ...(description === undefined ? {} : { description }),
    ...(actions === undefined ? {} : { actions }),
  });
  const Heading = headingLevel === 1 ? "h1" : "h2";

  return (
    <div
      {...props}
      style={{ ...props.style, ...layoutStyle }}
      ref={ref}
      className={classNames("hjm-result", className)}
      data-status={result.status}
      role={role ?? (result.status === "failure" ? "alert" : "status")}
    >
      <span className="hjm-result__icon" aria-hidden="true">
        {icon ?? <LucideGlyph node={resultGlyphs[result.status]} size={glyph[resultRecipe.mark.size]} strokeWidth={resultRecipe.mark.strokeWidth} />}
      </span>
      <Heading className="hjm-result__title">{result.title}</Heading>
      {result.description ? (
        <p className="hjm-result__description">{result.description}</p>
      ) : null}
      {result.primaryAction || result.secondaryAction ? (
        <ActionRow className="hjm-result__actions" capped lone="own">
          {/* Button row rule (usage/components/button.md): secondary → primary, so the main action ends the row
              like Dialog footers. Until 2026-10-06 Result drew primary first, the reverse of every other action row. */}
          {result.secondaryAction ? (
            <Button
              aria-label={result.secondaryAction.accessibilityLabel}
              onClick={result.secondaryAction.onAction}
              tone="secondary"
            >
              {result.secondaryAction.label}
            </Button>
          ) : null}
          {result.primaryAction ? (
            <Button
              aria-label={result.primaryAction.accessibilityLabel}
              onClick={result.primaryAction.onAction}
            >
              {result.primaryAction.label}
            </Button>
          ) : null}
        </ActionRow>
      ) : null}
    </div>
  );
});

// Same naming contract as Native: a composition that already shows the label and value elsewhere (TargetSummary's
// Statistic) names the bar with `aria-label` alone instead of printing the copy twice (2026-10-17 composition review).
type ProgressName =
  | Readonly<{ label: ReactNode; "aria-label"?: string }>
  | Readonly<{ label?: never; "aria-label": string }>;

export type ProgressProps = Omit<
  ProgressHTMLAttributes<HTMLProgressElement>,
  "children" | "max" | "size" | "value" | "aria-label"
> &
  ProgressName &
  Readonly<{
    value?: number;
    max?: number;
    /** Equal visual units for determinate linear progress; fractions fill a partial unit. */
    segments?: number;
    valueText?: string;
    /** Hide only the visible auxiliary value when the label already contains a count; accessibility keeps its value. */
    showValue?: boolean;
    size?: ProgressSize;
    tone?: ProgressTone;
    /**
     * `circular` draws the same value as a ring. It is a shape, not a second
     * component: min/max/now, the indeterminate case and the announcement are
     * identical, so the accessibility contract stays in one place.
     */
    shape?: ProgressShape;
    /** Content inside the ring — a percentage, a count, an icon. Ignored when linear. */
    children?: ReactNode;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const Progress = forwardRef<HTMLProgressElement, ProgressProps>(
  function Progress(
    {
      label,
      value,
      valueText,
      segments,
      showValue = progressRecipe.defaults.showValue,
      max = progressRecipe.defaults.max,
      size = progressRecipe.defaults.size,
      tone = progressRecipe.defaults.tone,
      shape = progressRecipe.defaults.shape,
      children,
      className,
      layoutStyle,
      ...props
    },
    ref,
  ) {
    if (typeof max !== "number" || !Number.isFinite(max) || max <= 0) {
      throw new RangeError("Progress max must be a positive finite number");
    }
    if (value !== undefined && !Number.isFinite(value)) {
      throw new RangeError("Progress value must be a finite number");
    }
    // 12 of a goal of 10 is real data: the bar is full and the text keeps the value given (2026-12-24).
    const filled = value === undefined ? undefined : Math.min(max, Math.max(0, value));
    const segmentFills = resolveProgressSegments(value, max, segments, shape);
    const labelId = useId();
    const auxiliary = useContext(ProgressAuxiliaryValue);
    // usage/components/progress.md: valueText defaults to the percentage. Only Native applied it, so the same
    // StepPlayer/ScrollProgress inputs showed "0%" on Native and nothing on Web (2026-10-17 review F N4).
    const resolvedValueText = valueText ?? (value === undefined ? undefined : `${Math.round((value / max) * 100)}%`);
    const diameter = progressRecipe.circular.sizes[size];
    const strokeWidth = progressRecipe.circular.strokeWidth[size];
    return (
      <div
        className={classNames("hjm-progress", className)}
        data-size={size}
        data-tone={tone}
        data-shape={shape}
        data-segmented={segmentFills ? "true" : undefined}
        data-state={value === undefined ? "indeterminate" : "determinate"}
        // `layoutStyle` lands on this frame, not on the native <progress> that
        // receives the rest props, so placement moves the label and bar together.
        style={{
          ...layoutStyle,
          ...(shape === "circular" ? { "--hjm-progress-diameter": `${diameter}px`, "--hjm-progress-stroke": `${strokeWidth}px` } : {}),
          // Conic sweep instead of an SVG arc: the same token drives the ring, the segments and the bar's least width, and
          // no second color pipeline appears. An unknown value leaves it unset (styles.css draws the quarter),
          // so the first known value is drawn at once instead of moving from the quarter.
          ...(filled === undefined ? {} : { "--hjm-progress-sweep": `${(filled / max) * 100}%` }),
        } as CSSProperties}
      >
        {label === undefined ? null : (
          <span className="hjm-progress__copy">
            <Text id={labelId} variant="label">{label}</Text>
            {/* Tabular digits keep a changing value from shifting the row (2026-12-08 HJM extension design §3-2-8). A thin
                bar or a host with little room keeps the worded size. */}
            {!showValue || !resolvedValueText ? null : size !== "small" && !auxiliary && isProgressNumber(resolvedValueText)
              ? <Text className="hjm-progress__amount" variant={progressRecipe.value.textVariant} tone="primary" numeric="tabular" style={{ fontWeight: progressRecipe.value.fontWeight }}>{resolvedValueText}</Text>
              : <Text variant={progressRecipe.value.wordedVariant} tone="muted" numeric="tabular">{resolvedValueText}</Text>}
          </span>
        )}
        {shape === "circular" ? (
          <span className="hjm-progress__ring" aria-hidden="true">
            {children ? <span className="hjm-progress__ring-content">{children}</span> : null}
          </span>
        ) : null}
        {segmentFills ? <span className="hjm-progress__segments" aria-hidden="true" style={{ gap: progressRecipe.segmented.gap, height: progressRecipe.sizes[size] }}>
          {/* Every unit reads the one moving sweep, so a change runs through the units in order instead of filling them at once. */}
          {segmentFills.map((_, index) => {
            const share = `(var(--hjm-progress-sweep) * ${segmentFills.length} - ${index * 100}%)`;
            return <span key={index}><i style={{ width: `clamp(0%, calc${share}, 100%)`, minWidth: `clamp(0px, calc(${share} * 100), var(--hjm-progress-height))` }} /></span>;
          })}
        </span> : null}
        <progress
          {...props}
          ref={ref}
          className="hjm-progress__native"
          max={max}
          {...(filled === undefined ? {} : { value: filled })}
          aria-labelledby={props["aria-labelledby"] ?? (props["aria-label"] === undefined ? labelId : undefined)}
          aria-valuetext={resolvedValueText}
        />
      </div>
    );
  },
);

export { Spinner, type SpinnerProps } from "./internal/spinner.js";

type SkeletonShape = keyof typeof skeletonRecipe.shapes;

export type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  Readonly<{
    shape?: SkeletonShape;
    animated?: boolean;
    /**
     * `text` only: draw this many lines with the last one shorter (`skeletonRecipe.lines`), so a paragraph
     * placeholder is not rebuilt from loose bars in every product. `width` sizes the whole group.
     */
    lines?: number;
    /**
     * `button` only: the Button `shape` this placeholder stands in for (default: Button's default). Products that use
     * `shape="pill"` buttons pass the same value so the placeholder matches (BurnTok, 2026-10-17).
     */
    buttonShape?: ButtonShape;
    width?: string | number;
    height?: string | number;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(
  function Skeleton(
    {
      shape = skeletonRecipe.defaults.shape,
      animated = skeletonRecipe.defaults.animated,
      lines = skeletonRecipe.defaults.lines,
      buttonShape,
      width,
      height,
      className,
      style,
      layoutStyle,
      ...props
    },
    ref,
  ) {
    const profile = useContext(DesignProfileContext);
    const standInShape = buttonShape ?? profile?.controls?.button?.shape ?? resolveDefaultButtonShape(profile?.tokens.radius);
    const lineCount = shape === "text" ? Math.max(1, Math.floor(lines)) : 1;
    if (lineCount > 1) {
      // One pulse on the group keeps the lines in phase; the bars themselves do not animate.
      return (
        <span
          {...props}
          ref={ref}
          className={classNames("hjm-skeleton-lines", className)}
          data-animated={animated}
          aria-hidden="true"
          style={{ width, ...style, ...layoutStyle }}
        >
          {Array.from({ length: lineCount }, (_, index) => (
            <span key={index} className="hjm-skeleton" data-shape="text" data-last={index === lineCount - 1 || undefined} style={{ height }} />
          ))}
        </span>
      );
    }
    return (
      <span
        {...props}
        ref={ref}
        className={classNames("hjm-skeleton", className)}
        data-shape={shape}
        data-button-shape={shape === "button" ? standInShape : undefined}
        data-animated={animated}
        aria-hidden="true"
        style={{ width, height, ...style, ...layoutStyle }}
      />
    );
  },
);

// ActivityChip is a feedback-category status trigger (its panel is the Toast in this module). Also exported here so
// apps can import it from an existing subpath: Next dev with HJM_LOCAL_SOURCE rejected the new ./activity-chip
// subpath before aliasing because the installed release lacks it (BurnTok 2026-10-10).
export { ActivityChip, type ActivityChipProps } from "./activity-chip.js";

export { PendingContent, type PendingContentProps } from "./internal/pending-content.js";

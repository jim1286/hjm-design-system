import type { ComponentRef } from "react";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { ProgressBarFill, ProgressFollowsSource, ProgressRingFill, ProgressSegmentFills } from "./internal/progress-fill.js";
import { isProgressNumber } from "./internal/progress-value.js";
import { DangerActionContext } from "./internal/slot-contexts.js";
import { resolveToastLift } from "./internal/toast-lift.js";
import { ProgressRing } from "./internal/progress-ring.js";
import { useSkeletonOpacity } from "./internal/skeleton-pulse.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, glyph, overlayMotion, radius, spacing, spring } from "@hjmds/design-contracts/foundations";
import {
  resolveControlAccessibleName,
} from "@hjmds/design-contracts/behaviors";
import {
  emptyStateRecipe,
  noticeRecipe,
  progressRecipe,
  resolveDefaultButtonShape,
  resolveProgressSegments,
  resolveStatusSurface,
  resolveToastMaterial,
  skeletonRecipe,
  textRecipe,
  toastRecipe,
  type NoticeTone as ContractNoticeTone,
  type ProgressShape,
  type ProgressSize,
  type ProgressTone,
  type ToastPlacement,
  type ToastTone,
  type ToastToneMark,
} from "@hjmds/design-contracts/recipes";
import {
  resolveResultDescriptor,
  resultRecipe,
  type ResultDescriptor,
  type ResultStatus,
} from "@hjmds/design-contracts/components/result";
import {
  liquidToastRecipe,
  createToastSession,
  createToastStore,
  resolveToastDescriptor,
  toastBehaviorDefaults,
  type ToastDescriptor,
  type ToastDismissReason,
  type ToastDuplicatePolicy,
  type ToastOverflowPolicy,
  type ToastPauseReason,
  type ToastProgressDescriptor,
  type ToastPublishResult,
  type ToastSessionSnapshot,
  type ToastStore,
  type ToastStoreSnapshot,
  type ToastTimerUpdatePolicy,
} from "@hjmds/design-contracts/components/toast";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Keyboard,
  type KeyboardEvent,
  PanResponder,
  Platform,
  Pressable,
  View,
  type ViewProps,
  type StyleProp,
  type ViewStyle,
  type LayoutChangeEvent,
} from "react-native";

import { PressableSurface } from "./internal/pressable-surface.js";
import { resolveSheetOverdrag, sheetDragRecipe } from "@hjmds/design-contracts/components/sheet";
import { resolveOverlayEdgeWidth } from "./internal/overlay-motion.js";
import type { ToastPresentationAdapter } from "./internal/toast-presentation.js";
import { buttonRecipe, type ButtonShape } from "@hjmds/design-contracts/recipes/base";
export type { ToastPresentationAdapter } from "./internal/toast-presentation.js";

import { Button, IconButton } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { Badge } from "./data-display.js";
import { useHjmNativeTheme } from "./provider.js";
import X from "lucide-react-native/icons/x";
import Bell from "lucide-react-native/icons/bell";
import Check from "lucide-react-native/icons/check";
import Info from "lucide-react-native/icons/info";
import OctagonAlert from "lucide-react-native/icons/octagon-alert";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import type { LucideIcon } from "lucide-react-native";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ActionRow } from "./internal/action-row.js";
import { EnterRise, ResultEntranceContext } from "./internal/result-entrance.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { keyboardOverlap } from "./internal/keyboard-overlap.js";
import { ScreenHeaderEdgeReporterContext, type ScreenHeaderEdgeReporter } from "./internal/screen-footer.js";

export type AnnouncementMode = "none" | "polite" | "assertive";
export type NoticeTone = ContractNoticeTone;

export type NoticeIconRenderProps = Readonly<{
  tone: NoticeTone;
  color: string;
  size: number;
}>;

export type NoticeProps = Omit<ViewProps, "children" | "style"> & Readonly<{
  title: string;
  description?: string;
  tone?: NoticeTone;
  /** Unframed status beside its saved item; retains the same announcement lifecycle. */
  appearance?: keyof typeof noticeRecipe.appearances;
  announcement?: AnnouncementMode;
  icon?: ReactNode;
  renderIcon?: (props: NoticeIconRenderProps) => ReactNode;
  action?: ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

// Without the front bar the glyph is what carries the tone beside colour, so a Notice draws one by itself; `icon={null}`
// leaves it out.
const noticeToneGlyphs = {
  info: Info,
  success: Check,
  warning: TriangleAlert,
  attention: Bell,
  danger: OctagonAlert,
} as const satisfies Record<NoticeTone, LucideIcon>;

export function Notice({
  title,
  description,
  tone = noticeRecipe.defaults.tone,
  appearance = noticeRecipe.defaults.appearance,
  announcement = "none",
  icon,
  renderIcon,
  action,
  layoutStyle,
  ...props
}: NoticeProps) {
  assertNoRemovedStyleProps("Notice", props, ["style"]);
  const theme = useHjmNativeTheme();
  const toneContract = noticeRecipe.tones[tone];
  const foreground = resolveColorReference(toneContract.foreground, theme.palette);
  const panel = appearance === "panel";
  const announcementText = [title, description].filter(Boolean).join(". ");

  useEffect(() => {
    if (Platform.OS !== "ios" || announcement === "none") return;
    AccessibilityInfo.announceForAccessibilityWithOptions(announcementText, {
      queue: announcement === "polite",
    });
  }, [announcement, announcementText]);

  const iconProps = { tone, color: foreground, size: glyph[noticeRecipe.iconSize] } as const;
  const resolvedIcon = icon !== undefined ? icon : renderIcon ? renderIcon(iconProps)
    : panel ? <LucideGlyph icon={noticeToneGlyphs[tone]} size={iconProps.size} color={foreground} /> : null;
  // The icon box spans the title's rendered first line (token × text scale) so the glyph centers on it at any text
  // scale, like Web's 1lh anchor (2026-10-17 measured audit).
  const titleLineHeight = theme.tokens.typography[noticeRecipe.title.textVariant].lineHeight * theme.textScaling.scale;
  return (
    <View
      {...props}
      accessibilityLiveRegion={announcement}
      accessibilityRole={announcement === "assertive" ? "alert" : undefined}
      style={[
        {
          // Opaque, so map/photo content cannot show through the message.
          backgroundColor: panel ? resolveStatusSurface(noticeRecipe.surfaces[tone], theme.environment.theme, theme.palette) : "transparent",
          borderRadius: theme.tokens.radius[noticeRecipe.radius],
          borderWidth: noticeRecipe.appearances[appearance].borderWidth,
          direction: theme.environment.direction,
          flexDirection: "row",
          gap: noticeRecipe.gap,
          padding: noticeRecipe.appearances[appearance].padding,
        },
        layoutStyle,
      ]}
    >
      {/* The action sits at the end of the copy row, like Web; it wraps under the copy only when the copy column
          would drop below the recipe share (2026-10-25: a stacked lone retry button read as a second block). */}
      <View style={{ alignItems: "center", flexDirection: "row", flexGrow: 1, flexShrink: 1, flexWrap: "wrap", gap: noticeRecipe.gap, minWidth: 0 }}>
        {/* Grow into a stretched row, but keep a real basis: `flex: 1` (basis 0) collapsed a centered,
            content-width status Notice to an empty pill (2026-10-23 BurnTok welcome).
            The share is a minimum, not the basis: Yoga resolves a percentage basis once, before the row has a width, and
            keeps that 0, so the action never wrapped and a 160pt photo slot broke the copy one letter per line (2026-12-24). */}
        <View style={{ alignItems: "flex-start", flexBasis: "auto",
          flexDirection: "row", flexGrow: 1, flexShrink: 1, gap: noticeRecipe.gap, minWidth: action ? `${noticeRecipe.contentMinWidthPercent}%` : 0 }}>
          {resolvedIcon === undefined || resolvedIcon === null ? null : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                alignItems: "center",
                height: Math.max(glyph[noticeRecipe.iconSize], titleLineHeight),
                justifyContent: "center",
                width: glyph[noticeRecipe.iconSize],
              }}
            >
              {resolvedIcon}
            </View>
          )}
          <View style={{ flexGrow: 1, flexShrink: 1, gap: noticeRecipe.contentGap, minWidth: 0 }}>
            {appearance === "status" ? <Badge label={title} tone={tone} size="small" /> : <Text
              style={{ color: resolveColorReference(noticeRecipe.title.color, theme.palette), fontWeight: noticeRecipe.title.fontWeight }}
              variant={noticeRecipe.title.textVariant}
            >
              {title}
            </Text>}
            {description ? (
              <Text
                style={{ color: resolveColorReference(noticeRecipe.description.color, theme.palette) }}
                variant={noticeRecipe.description.textVariant}
              >
                {description}
              </Text>
            ) : null}
          </View>
        </View>
        {action === undefined || action === null ? null : (
          <View style={{ flexShrink: 0, maxWidth: "100%" }}>
            <DangerActionContext.Provider value={tone === "danger"}>{action}</DangerActionContext.Provider>
          </View>
        )}
      </View>
    </View>
  );
}

export type EmptyStateAlign = "center" | "upper";

export type EmptyStateProps = Omit<ViewProps, "children" | "style"> & Readonly<{
  title?: string;
  description?: string;
  /** Product artwork at its own size. For a Lucide glyph pass `icon` instead. */
  illustration?: ReactNode;
  /** One glyph on the shared pale brand disc; gets its size and colour from HJM (`<Icon>` or a Lucide component). */
  icon?: (glyph: Readonly<{ size: number; color: string }>) => ReactNode;
  /** First use only: one or two example rows showing what will stand here. Hidden from assistive tech and input. */
  preview?: ReactNode;
  action?: ReactNode;
  density?: keyof typeof emptyStateRecipe.density;
  align?: EmptyStateAlign;
  announcement?: AnnouncementMode;
  accessibilityLabel?: string;
  titleRole?: "header";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function EmptyState({
  title,
  description,
  illustration,
  icon,
  preview,
  action,
  density = emptyStateRecipe.defaults.density,
  align = "center",
  announcement = "none",
  accessibilityLabel,
  titleRole = "header",
  layoutStyle,
  ...props
}: EmptyStateProps) {
  assertNoRemovedStyleProps("EmptyState", props, ["style","illustrationStyle","titleStyle","descriptionStyle","actionStyle"]);
  const theme = useHjmNativeTheme();
  const contentLabel = [title, description].filter(Boolean).join(", ");
  const announcementText = accessibilityLabel ?? [title, description].filter(Boolean).join(". ");
  if (!announcementText) {
    throw new TypeError("EmptyState requires title, description, or accessibilityLabel");
  }
  useEffect(() => {
    if (Platform.OS !== "ios" || announcement === "none") return;
    AccessibilityInfo.announceForAccessibilityWithOptions(announcementText, {
      queue: announcement === "polite",
    });
  }, [announcement, announcementText]);
  const usesUpperSpacers = align === "upper" && density !== "compact";
  return (
    <View
      {...props}
      accessibilityLabel={accessibilityLabel ?? contentLabel}
      accessible={false}
      style={[
        {
          alignItems: "center",
          flexGrow: density === "compact" ? 0 : 1,
          gap: emptyStateRecipe.gap,
          justifyContent: align === "center" ? "center" : "flex-start",
          paddingHorizontal: emptyStateRecipe.paddingHorizontal,
          paddingVertical: emptyStateRecipe.density[density].paddingVertical,
        },
        layoutStyle,
      ]}
    >
      {announcement === "none" || Platform.OS === "ios" ? null : (
        <Text
          accessibilityLabel={announcementText}
          accessibilityLiveRegion={announcement}
          accessibilityRole={announcement === "assertive" ? "alert" : undefined}
          accessible
          style={{ height: 1, opacity: 0, position: "absolute", width: 1 }}
        >
          {announcementText}
        </Text>
      )}
      {usesUpperSpacers ? <View accessible={false} style={{ flexGrow: 1 }} /> : null}
      {preview ? <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ alignSelf: "stretch", opacity: emptyStateRecipe.preview.opacity, marginBottom: emptyStateRecipe.preview.gap - emptyStateRecipe.gap }}>{preview}</View> : null}
      {icon ? <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{
        width: emptyStateRecipe.icon.plate.size, height: emptyStateRecipe.icon.plate.size, borderRadius: radius.full, alignItems: "center", justifyContent: "center",
        marginBottom: emptyStateRecipe.icon.plate.gap, backgroundColor: resolveColorReference(emptyStateRecipe.icon.plate.background, theme.palette),
      }}>{icon({ size: glyph[emptyStateRecipe.icon.size], color: resolveColorReference(emptyStateRecipe.icon.color, theme.palette) })}</View> : null}
      {illustration ? (
        <View
          accessibilityElementsHidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={[
            {
              alignItems: "center",
              // Larger illustrations own their intrinsic size; icons retain a minimum frame.
              minHeight: glyph[emptyStateRecipe.icon.size],
              justifyContent: "center",
              minWidth: glyph[emptyStateRecipe.icon.size],
            },
          ]}
        >
          {illustration}
        </View>
      ) : null}
      {title === undefined ? null : <Text
        align="center"
        accessibilityRole={titleRole}
        style={[
          {
            color: resolveColorReference(emptyStateRecipe.title.color, theme.palette),
            fontWeight: emptyStateRecipe.title.fontWeight,
          },
        ]}
        variant={emptyStateRecipe.title.textVariant}
      >
        {title}
      </Text>}
      {description ? (
        <Text
          align="center"
          style={[
            {
              color: resolveColorReference(
                emptyStateRecipe.description.color,
                theme.palette,
              ),
            },
          ]}
          variant={emptyStateRecipe.description.textVariant}
        >
          {description}
        </Text>
      ) : null}
      {/* Percentage-width actions need a definite parent width; intrinsic sizing here
          makes Yoga resolve the stack and its full-width buttons against each other. */}
      {action ? <View style={{ alignSelf: "stretch", alignItems: "center", marginTop: emptyStateRecipe.actionGap - emptyStateRecipe.gap }}>{action}</View> : null}
      {usesUpperSpacers ? <View accessible={false} style={{ flexGrow: 3 }} /> : null}
    </View>
  );
}

export type ResultIconRenderProps = Readonly<{
  status: ResultStatus;
  color: string;
  backgroundColor: string;
}>;

export type ResultProps = Omit<ViewProps, "children" | "style"> &
  ResultDescriptor &
  Readonly<{
    renderIcon?: (props: ResultIconRenderProps) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

const resultGlyphs = { success: Check, failure: X, info: Info } as const satisfies Record<ResultStatus, LucideIcon>;

/** Terminal flow outcome with platform announcement and canonical actions. */
export function Result({
  status,
  title,
  description,
  actions,
  renderIcon,
  layoutStyle,
  ...props
}: ResultProps) {
  assertNoRemovedStyleProps("Result", props, ["style"]);
  const theme = useHjmNativeTheme();
  const result = resolveResultDescriptor({
    status,
    title,
    ...(description === undefined ? {} : { description }),
    ...(actions === undefined ? {} : { actions }),
  });
  const tone = resultRecipe.tones[result.status];
  const iconColor = resolveColorReference(tone.icon, theme.palette);
  const iconBackgroundColor = resolveColorReference(
    tone.iconBackground,
    theme.palette,
  );
  const failureAnnouncement = [result.title, result.description]
    .filter(Boolean)
    .join(". ");

  useEffect(() => {
    if (
      result.status !== "failure" ||
      failureAnnouncement.length === 0 ||
      Platform.OS !== "ios"
    ) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      AccessibilityInfo.announceForAccessibilityWithOptions(
        failureAnnouncement,
        { queue: false },
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [failureAnnouncement, result.status]);

  const entrance = useContext(ResultEntranceContext);
  const icon = (
      <View
        accessible={false}
        style={{
          alignItems: "center",
          backgroundColor: iconBackgroundColor,
          borderRadius: theme.tokens.radius.full,
          height: 56,
          justifyContent: "center",
          width: 56,
        }}
      >
        {renderIcon ? renderIcon({
          status: result.status,
          color: iconColor,
          backgroundColor: iconBackgroundColor,
        }) : (
          <LucideGlyph icon={resultGlyphs[result.status]} size={glyph[resultRecipe.mark.size]} color={iconColor} strokeWidth={resultRecipe.mark.strokeWidth} />
        )}
      </View>
  );
  const heading = (
      <Text
        accessibilityLiveRegion={
          result.status === "failure" ? "assertive" : "none"
        }
        accessibilityRole="header"
        align="center"
        emphasis="strong"
        style={{
          color: resolveColorReference(resultRecipe.title.color, theme.palette),
          maxWidth: 520,
        }}
        variant={resultRecipe.title.textVariant}
      >
        {result.title}
      </Text>
  );
  const body = result.description ? (
        <Text
          align="center"
          style={{
            color: resolveColorReference(
              resultRecipe.description.color,
              theme.palette,
            ),
            maxWidth: 520,
          }}
          variant={resultRecipe.description.textVariant}
        >
          {result.description}
        </Text>
      ) : null;
  return (
    <View
      {...props}
      style={[
        {
          alignItems: "center",
          gap: resultRecipe.gap,
          paddingHorizontal: resultRecipe.paddingHorizontal,
          paddingVertical: resultRecipe.paddingVertical,
        },
        layoutStyle,
      ]}
    >
      {entrance ? <Animated.View style={{ opacity: entrance.iconOpacity, transform: [{ scale: entrance.iconScale }] }}>{icon}</Animated.View> : icon}
      {entrance ? <EnterRise progress={entrance.title} distance={entrance.distance}>{heading}</EnterRise> : heading}
      {entrance && body ? <EnterRise progress={entrance.description} distance={entrance.distance}>{body}</EnterRise> : body}
      {result.primaryAction || result.secondaryAction ? (
        <View style={{ alignItems: "center", alignSelf: "stretch", marginTop: spacing.xs }}><ActionRow capped lone="own">
          {/* Button row rule (usage/components/button.md): secondary → primary, so the main action ends the row
              like Dialog footers. Until 2026-10-06 Result drew primary first, the reverse of every other action row. */}
          {result.secondaryAction ? (
            <Button
              accessibilityLabel={result.secondaryAction.accessibilityLabel}
              onPress={result.secondaryAction.onAction}
              tone="secondary"
            >
              {result.secondaryAction.label}
            </Button>
          ) : null}
          {result.primaryAction ? (
            <Button
              accessibilityLabel={result.primaryAction.accessibilityLabel}
              onPress={result.primaryAction.onAction}
            >
              {result.primaryAction.label}
            </Button>
          ) : null}
        </ActionRow></View>
      ) : null}
    </View>
  );
}

type ProgressName =
  | Readonly<{ label: string; accessibilityLabel?: string }>
  | Readonly<{ label?: never; accessibilityLabel: string }>;

export type ProgressProps = ProgressName & Readonly<{
  value?: number;
  max?: number;
  /** Equal visual units for determinate linear progress; fractions fill a partial unit. */
  segments?: number;
  valueText?: string;
  /** Hide only the visible auxiliary value when the label already contains a count; accessibility keeps its value. */
  showValue?: boolean;
  accessibilityHint?: string;
  size?: ProgressSize;
  /**
   * `circular` draws the same value as a ring (the shared SVG ring, internal/progress-ring.tsx) — still one
   * accessibility contract, because the announcing element is unchanged.
   */
  shape?: ProgressShape;
  /** Content inside the ring. Ignored when linear. */
  children?: ReactNode;
  tone?: ProgressTone;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  testID?: string;
}>;

export function Progress({
  value,
  max = progressRecipe.defaults.max,
  label,
  accessibilityLabel,
  valueText,
  segments,
  showValue = progressRecipe.defaults.showValue,
  accessibilityHint,
  size = progressRecipe.defaults.size,
  tone = progressRecipe.defaults.tone,
  shape = progressRecipe.defaults.shape,
  children,
  layoutStyle,
  testID,
}: ProgressProps) {
  if (!Number.isFinite(max) || max <= 0) {
    throw new RangeError("Progress max must be a positive finite number");
  }
  if (value !== undefined && !Number.isFinite(value)) {
    throw new RangeError("Progress value must be a finite number");
  }
  const segmentFills = resolveProgressSegments(value, max, segments, shape);
  const theme = useHjmNativeTheme();
  const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Progress");
  // 12 of a goal of 10 is real data: the bar is full and the text keeps the value given (2026-12-24).
  const percentage = value === undefined ? undefined : Math.min(100, Math.max(0, Math.round((value / max) * 100)));
  const resolvedValueText = valueText ?? (value === undefined ? undefined : `${Math.round((value / max) * 100)}%`);
  const fraction = value === undefined ? undefined : Math.min(1, Math.max(0, value / max));
  const trackColor = resolveStatusSurface(progressRecipe.trackSurfaces[tone], theme.environment.theme, theme.palette);
  // A thin bar, or one that only follows a scroller, has no room for the large amount.
  const followsSource = useContext(ProgressFollowsSource);
  const showsAmount = size !== "small" && !followsSource && resolvedValueText !== undefined && isProgressNumber(resolvedValueText);
  // The amount's taller line is pulled back into the label's, around the shared baseline, so the row keeps its height when
  // an unknown amount becomes known (Web does the same).
  const amountOverhang = (theme.tokens.typography[progressRecipe.value.textVariant].lineHeight - theme.tokens.typography.label.lineHeight) * theme.textScaling.scale;
  const fillColor = resolveColorReference(progressRecipe.tones[tone], theme.palette);
  const ring = {
    diameter: progressRecipe.circular.sizes[size],
    strokeWidth: progressRecipe.circular.strokeWidth[size],
    trackColor,
    color: fillColor,
    linecap: "butt",
  } as const;
  return (
    <View
      accessible
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibleName}
      accessibilityRole="progressbar"
      accessibilityState={value === undefined ? { busy: true } : undefined}
      accessibilityValue={{
        min: 0,
        max: 100,
        ...(percentage === undefined ? {} : { now: percentage }),
        ...(resolvedValueText === undefined ? {} : { text: resolvedValueText }),
      }}
      testID={testID}
      style={[{ gap: spacing.xs }, layoutStyle]}
    >
      {label === undefined ? null : (
        <View
          accessible={false}
          style={{
            alignItems: "baseline",
            direction: theme.environment.direction,
            flexDirection: "row",
            gap: spacing.md,
            justifyContent: "space-between",
          }}
        >
          {/* The label wraps beside the value; a long worded value wraps too instead of leaving the label no room. */}
          <Text variant="label" style={{ flexShrink: 1, minWidth: 0 }}>{label}</Text>
          {/* The value changes in place as the task runs: tabular digits keep "9%" → "10%" from shifting the row
              (2026-12-08 HJM extension design §3-2-8). */}
          {!showValue || !resolvedValueText ? null : showsAmount ? (
            <Text tone="primary" variant={progressRecipe.value.textVariant} numeric="tabular" style={{
              flexShrink: 0, fontWeight: progressRecipe.value.fontWeight,
              marginTop: -Math.round(amountOverhang * 0.8), marginBottom: -Math.round(amountOverhang * 0.2),
            }}>{resolvedValueText}</Text>
          ) : (
            <Text tone="muted" variant={progressRecipe.value.wordedVariant} numeric="tabular" style={{ flexShrink: 0, maxWidth: "70%" }}>{resolvedValueText}</Text>
          )}
        </View>
      )}
      {shape === "circular" ? (
        <View
          accessible={false}
          style={{
            alignItems: "center",
            height: progressRecipe.circular.sizes[size],
            justifyContent: "center",
            width: progressRecipe.circular.sizes[size],
          }}
        >
          {/* Drawn by the shared SVG ring (D1, 2026-12-08) with butt ends and the recipe diameter/stroke, so it looks as
              the clipped half-border ring did. An indeterminate ring keeps its fixed quarter. */}
          {fraction === undefined ? <ProgressRing {...ring} fraction={0.25} /> : <ProgressRingFill {...ring} fraction={fraction} />}
          {children}
        </View>
      ) : segmentFills && fraction !== undefined ? (
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", direction: theme.environment.direction, gap: progressRecipe.segmented.gap }}>
          <ProgressSegmentFills fraction={fraction} count={segmentFills.length} color={fillColor} trackColor={trackColor}
            height={progressRecipe.sizes[size]} radius={theme.tokens.radius[progressRecipe.radius]} />
        </View>
      ) : (
      <View
        accessible={false}
        style={[
          {
            backgroundColor: trackColor,
            borderRadius: theme.tokens.radius[progressRecipe.radius],
            height: progressRecipe.sizes[size],
            overflow: "hidden",
          },
        ]}
      >
        {fraction === undefined
          ? <View style={{ backgroundColor: fillColor, borderRadius: theme.tokens.radius[progressRecipe.fillRadius], height: "100%", width: "30%" }} />
          : <ProgressBarFill fraction={fraction} color={fillColor} height={progressRecipe.sizes[size]} radius={theme.tokens.radius[progressRecipe.fillRadius]} />}
      </View>
      )}
    </View>
  );
}

export { Spinner, type SpinnerProps } from "./internal/spinner.js";

export type SkeletonShape = keyof typeof skeletonRecipe.shapes;

export type SkeletonProps = Readonly<{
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
  width?: ViewStyle["width"];
  height?: number;
  radius?: number;
  accessibilityLabel?: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Consumes the same skeletonRecipe as the web renderer. Until 0.10.0 this drew a
 * static View at a fixed height of 16, reading neither the recipe shapes nor its
 * animation, so the two surfaces sharing one contract looked different.
 *
 * width/height/radius stay for callers already on the 0.9 train and win over
 * `shape`. Migration: .changeset/skeleton-pulse-by-default.md
 */
export function Skeleton({
  shape = skeletonRecipe.defaults.shape,
  animated = skeletonRecipe.defaults.animated,
  lines = skeletonRecipe.defaults.lines,
  buttonShape,
  width,
  height,
  radius: radiusValue,
  accessibilityLabel,
  layoutStyle,
}: SkeletonProps) {
  const { palette, tokens, designProfile } = useHjmNativeTheme();
  const standInShape = buttonShape ?? designProfile?.controls?.button?.shape ?? resolveDefaultButtonShape(tokens.radius);
  const shapeSpec = skeletonRecipe.shapes[shape];
  // The pulse (static under reduced motion) is shared with ListRow `loading` so both read as one state.
  const opacity = useSkeletonOpacity(animated);
  // Filled placeholder, no outline: canvas + hairline was invisible on white (2026-10-17, skeleton.md rationale).
  const fill = {
    backgroundColor: resolveColorReference(skeletonRecipe.background, palette),
    // A button placeholder takes the corner from the same Button shape axis and theme radius as Button itself.
    borderRadius: radiusValue ?? tokens.radius[shape === "button" ? buttonRecipe.shapes[standInShape] : shapeSpec.radius],
  } as const;
  // A labelled skeleton is the region's single busy announcement; an unlabelled one is hidden on both platforms.
  const accessibility = {
    accessibilityLabel,
    accessibilityState: accessibilityLabel ? { busy: true } : undefined,
    accessible: accessibilityLabel !== undefined,
    importantForAccessibility: accessibilityLabel ? "yes" : "no-hide-descendants",
  } as const;

  const lineCount = shape === "text" ? Math.max(1, Math.floor(lines)) : 1;
  if (lineCount > 1) {
    const lineHeight = height ?? shapeSpec.defaultHeight;
    // One pulse on the group keeps the lines in phase.
    return (
      <Animated.View
        {...accessibility}
        style={[{ gap: skeletonRecipe.lines.gap, opacity, width: width ?? "100%" }, layoutStyle]}
      >
        {Array.from({ length: lineCount }, (_, index) => (
          <View
            key={index}
            style={[fill, {
              height: lineHeight,
              width: index === lineCount - 1 ? `${skeletonRecipe.lines.lastLineWidthPercent}%` : "100%",
            }]}
          />
        ))}
      </Animated.View>
    );
  }

  const resolvedWidth =
    width ?? (shape === "circle" ? shapeSpec.defaultHeight ?? undefined : "100%");
  const resolvedHeight = height ?? shapeSpec.defaultHeight ?? undefined;

  return (
    <Animated.View
      {...accessibility}
      style={[
        {
          ...fill,
          ...(resolvedHeight === undefined && shapeSpec.aspectRatio !== null
            ? { aspectRatio: shapeSpec.aspectRatio }
            : { height: resolvedHeight }),
          // An avatar beside text lines keeps its diameter in a row (Web: flex: none).
          ...(shape === "circle" ? { flexShrink: 0 } : {}),
          opacity,
          width: resolvedWidth,
        },
        layoutStyle,
      ]}
    />
  );
}

/**
 * Native toast anatomy. `panel` (default) is the published 1.20 panel: tone badge for every tone, the action as a pill
 * under the copy, and a close button on every toast. `row` is the one-row result notice (Utilverse 2026-12-08, local
 * source only): a status glyph only for info/success/warning/danger, the single action as a text button at the end of
 * the copy row, and "×" only when the toast has an action, is a danger failure, or stays until closed. Plain
 * confirmations then leave on their own timer without a close control.
 */
export type ToastLayout = "panel" | "row";

export type ToastProps = Readonly<{
  descriptor: ToastDescriptor;
  onDismiss?: (reason: ToastDismissReason) => void;
  placement?: ToastPlacement;
  /** Anatomy of the surface; see ToastLayout. Native only. */
  layout?: ToastLayout;
  renderToneIcon?: (props: ToastToneIconRenderProps) => ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export type ToastToneIconRenderProps = Readonly<{
  color: string;
  mark: ToastToneMark;
  size: number;
  tone: ToastTone;
}>;

type ToastSurfaceProps = Readonly<{
  snapshot: ToastSessionSnapshot;
  /** The optional presentation owns motion; this surface still owns accessible controls. */
  managedMotion?: boolean;
  announces?: boolean;
  suspended?: boolean;
  onDismiss: (reason: ToastDismissReason) => void;
  onAction: () => void;
  onPress: () => void;
  onExitComplete: () => void;
  onPause: (reason: ToastPauseReason) => void;
  onResume: (reason: ToastPauseReason) => void;
  placement: ToastPlacement;
  layout?: ToastLayout;
  renderToneIcon?: (props: ToastToneIconRenderProps) => ReactNode;
  /** Its place among several toasts of one region. */
  stack?: Readonly<{
    /** Lies under the front toast. */
    covered: boolean;
    frontHeight: number;
    /** On the front toast of a folded stack. */
    onExpand?: (() => void) | undefined;
    onMeasure: (height: number) => void;
  }>;
  style?: StyleProp<ViewStyle>;
}>;


const toastActionAlign: Readonly<Record<"start" | "end", "flex-start" | "flex-end">> = { start: "flex-start", end: "flex-end" };

// The one-line toast's tone mark, the same Lucide marks Web's ToneGlyph draws (react/src/toast.tsx). Both renderers
// carry tone by this glyph's shape (docs/toast.md; colour stays the neutral material since 2026-10-20). Native used to
// draw it only when the product passed `renderToneIcon` — a pre-Lucide hook for products' own icon sets — so a host
// without one showed danger exactly like neutral (Utilverse mini-app toast, 2026-12-08). `renderToneIcon` still replaces it.
const toastToneGlyphs = {
  notifications: Bell,
  info: Info,
  success: Check,
  warning: TriangleAlert,
  alert: OctagonAlert,
} as const satisfies Record<ToastToneMark, LucideIcon>;

// Step dots beside their labels so state never depends on colour alone (WCAG 1.4.1). The spoken message
// already names the running step (resolveToastDescriptor), so the dots are hidden from assistive technology.
function ToastProgressRow({ progress }: { progress: ToastProgressDescriptor }) {
  const theme = useHjmNativeTheme();
  const contract = toastRecipe.progress;
  return (
    <View style={{ alignItems: "center", columnGap: contract.gap, direction: theme.environment.direction, flexDirection: "row", flexWrap: "wrap", marginTop: spacing.xxs, rowGap: spacing.xxs }}>
      {progress.steps.map((step, index) => {
        const state = index < progress.current ? "done" : index === progress.current ? "current" : "upcoming";
        return (
          <View key={`${index}-${step}`} style={{ alignItems: "center", flexDirection: "row", gap: spacing.xxs }}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                backgroundColor: resolveColorReference(state === "upcoming" ? contract.upcomingColor : contract.doneColor, theme.palette),
                borderRadius: contract.dotSize / 2,
                height: contract.dotSize,
                transform: [{ scale: state === "current" ? contract.currentScale : 1 }],
                width: contract.dotSize,
              }}
            />
            <Text
              style={{
                color: resolveColorReference(state === "current" ? contract.currentLabelColor : contract.labelColor, theme.palette),
                ...(state === "current" ? { fontWeight: textRecipe.emphasis.strong } : {}),
              }}
              variant={contract.textVariant}
            >
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
function ToastSurface({
  snapshot,
  managedMotion = false,
  announces = true,
  suspended = false,
  onDismiss,
  onAction,
  onPress,
  onExitComplete,
  onPause,
  onResume,
  placement,
  layout = "panel",
  renderToneIcon,
  stack,
  style,
}: ToastSurfaceProps) {
  const resolved = snapshot.descriptor;
  const covered = stack?.covered ?? false;
  // On a folded stack the press opens it; the toast's own press works once the stack is open. Undo and close stay live.
  const expand = stack?.onExpand;
  const press = expand ? { accessibilityLabel: resolved.announcement, onPress: expand }
    : resolved.press ? { accessibilityLabel: resolved.press.accessibilityLabel, onPress } : null;
  const row = layout === "row";
  // Row anatomy (ToastLayout): neutral carries no glyph, and a plain confirmation that times out has nothing to close.
  const showsToneGlyph = !row || resolved.tone !== "neutral";
  const showsClose = !row || resolved.action !== null || resolved.tone === "danger" || resolved.durationMs === null;
  const [pressFocused, setPressFocused] = useState(false);
  const theme = useHjmNativeTheme();
  // The managed liquid presentation paints this same lift itself.
  const { lifted, shadow: surfaceShadow } = resolveToastLift(theme);
  // RN content clipping and the optional Skia card must resolve the same corner;
  // preserve the liquid recipe for existing consumers without a profile.
  const surfaceRadius = managedMotion ? theme.designProfile?.tokens.radius[toastRecipe.surface.radius] ?? liquidToastRecipe.radius : toastRecipe.material.radius;
  const [motionProgress] = useState(
    () => new Animated.Value(0),
  );
  const exitCompleteRef = useRef(onExitComplete);
  exitCompleteRef.current = onExitComplete;
  const tone = toastRecipe.tones[resolved.tone];
  const material = resolveToastMaterial(theme.environment.theme, theme.palette);
  const accent = material.foreground;
  const actionBackground = toastRecipe.action.background === null ? "transparent" : resolveColorReference(toastRecipe.action.background, theme.palette);
  // Core Native has no backdrop host: keep the same neutral paint opaque and readable.
  const background = material.background;
  const border = material.border;
  const pauseFocus = () => onPause("focus");
  const resumeFocus = () => onResume("focus");
  const blockEdge = toastRecipe.placements[placement].blockEdge;
  const edgeDirection = blockEdge === "top" ? -1 : 1;
  const entryOffset = edgeDirection * toastRecipe.transition.distance;
  const [drag] = useState(() => new Animated.Value(0));
  const height = useRef<number>(toastRecipe.surface.minHeight);
  const swipe = useRef({ enabled: false, edgeDirection, onDismiss, onPause, onResume });
  // The optional presentation has a swipe of its own.
  swipe.current = { enabled: !managedMotion && !suspended && snapshot.phase === "visible", edgeDirection, onDismiss, onPause, onResume };
  const [swipePan] = useState(() => {
    const settle = (velocity: number) => {
      swipe.current.onResume("pointer");
      Animated.spring(drag, { toValue: 0, velocity: velocity * 1000, ...spring.settle, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      // Capture: the press card and the buttons under the finger must let go once it moves.
      onMoveShouldSetPanResponderCapture: (_, gesture) => swipe.current.enabled && (gesture.numberActiveTouches ?? 1) === 1
        && Math.abs(gesture.dy) > sheetDragRecipe.activationDistance && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => { drag.stopAnimation(); swipe.current.onPause("pointer"); },
      onPanResponderMove: (_, gesture) => {
        const { edgeDirection: edge } = swipe.current;
        const travel = gesture.dy * edge;
        drag.setValue(edge * (travel >= 0 ? travel : -resolveSheetOverdrag(-travel)));
      },
      onPanResponderRelease: (_, gesture) => {
        const { edgeDirection: edge, enabled } = swipe.current;
        const travel = gesture.dy * edge;
        if (enabled && travel > 0 && (travel > height.current * sheetDragRecipe.dismissDistanceRatio || gesture.vy * edge > sheetDragRecipe.dismissVelocity)) {
          swipe.current.onDismiss("swipe");
        } else settle(gesture.vy);
      },
      onPanResponderTerminate: () => settle(0),
      onPanResponderTerminationRequest: () => false,
    });
  });

  useEffect(() => {
    if (managedMotion || snapshot.phase === "queued" || snapshot.phase === "closed") return;
    const phase = snapshot.phase === "closing" ? "exit" : "enter";
    const transition = toastRecipe.transition.native[phase];
    const target = phase === "exit" ? 0 : 1;
    // Reduced motion keeps a short fade: the text must not appear from nothing under the reader's finger.
    const duration = suspended ? 0 : theme.environment.reducedMotion ? Math.min(transition.duration, overlayMotion.reduced.duration) : transition.duration;
    motionProgress.stopAnimation();
    if (duration === 0) {
      motionProgress.setValue(target);
      if (phase === "exit") exitCompleteRef.current();
      return;
    }
    const curve = easing[transition.easing];
    const animation = Animated.timing(motionProgress, {
      duration,
      easing: Easing.bezier(curve[0], curve[1], curve[2], curve[3]),
      toValue: target,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && phase === "exit") exitCompleteRef.current();
    });
    return () => animation.stop();
  }, [managedMotion, suspended, motionProgress, snapshot.phase, theme.environment.reducedMotion]);

  useEffect(() => {
    if (!announces || suspended || Platform.OS !== "ios" || snapshot.phase !== "visible") return;
    AccessibilityInfo.announceForAccessibilityWithOptions(resolved.announcement, {
      queue: resolved.priority !== "high",
    });
  }, [resolved.announcement, resolved.id, resolved.priority, snapshot.phase, suspended, announces]);

  if (snapshot.phase === "queued" || snapshot.phase === "closed") return null;
  const translateY = managedMotion || theme.environment.reducedMotion
    ? 0
    : motionProgress.interpolate({ inputRange: [0, 1], outputRange: [entryOffset, 0] });
  const toneIconProps = { color: accent, mark: tone.mark, size: glyph[toastRecipe.icon.glyph], tone: resolved.tone } as const;
  const renderedToneIcon = renderToneIcon
    ? renderToneIcon(toneIconProps)
    : <LucideGlyph icon={toastToneGlyphs[tone.mark]} size={toneIconProps.size} color={toneIconProps.color} />;

  // First-line anchor (toastRecipe.anchor, 2026-10-17): centre the first copy line on the badge box using the line
  // height Text actually renders (token × the Provider's controlled or OS text scale), so badge/media column, first
  // line and close share one centre and extra lines grow downward. Negative when a large line exceeds the box.
  const firstLineVariant = resolved.title ? toastRecipe.title.textVariant : toastRecipe.description.textVariant;
  const firstLineHeight = theme.tokens.typography[firstLineVariant].lineHeight * theme.textScaling.scale;
  const firstLineInset = (toastRecipe.anchor.blockSize - firstLineHeight) / 2;

  const closeControl = <IconButton
    label={resolved.closeLabel}
    onBlur={resumeFocus}
    onFocus={pauseFocus}
    onPress={() => onDismiss("close-action")}
    // The 44 target overhangs: block so it centres on the anchor without stretching the row, inline-end so the glyph
    // (not the hit area) ends at the md padding edge like the badge's start inset (toastRecipe.close).
    layoutStyle={{ marginVertical: -toastRecipe.close.blockOverhang, marginEnd: -toastRecipe.close.inlineOverhang }}
  >
    <LucideGlyph icon={X} size={glyph[toastRecipe.close.glyph]} color={material.close} />
  </IconButton>;

  const edgeWidth = managedMotion || lifted ? 0 : resolveOverlayEdgeWidth(toastRecipe.surface, theme.environment.theme, surfaceShadow.opacity > 0);

  return (
    <Animated.View
      {...(managedMotion ? {} : swipePan.panHandlers)}
      onLayout={event => { height.current = event.nativeEvent.layout.height; }}
      accessible={false}
      onTouchCancel={() => onResume("pointer")}
      onTouchEnd={() => onResume("pointer")}
      onTouchStart={() => onPause("pointer")}
      style={[
        {
          alignItems: "stretch",
          // Liquid owns the surface; a second RN fill/border/shadow produced a double rim on iPhone (2026-10-01).
          backgroundColor: managedMotion ? "transparent" : background,
          borderColor: border,
          borderRadius: surfaceRadius,
          borderWidth: edgeWidth,
          gap: toastRecipe.surface.gap,
          maxWidth: toastRecipe.surface.maxWidth,
          minHeight: managedMotion ? liquidToastRecipe.minHeight : toastRecipe.surface.minHeight,
          opacity: managedMotion ? 1 : motionProgress,
          // The surface owns its shadow; clip only media so the shadow remains visible.
          overflow: "visible",
          elevation: managedMotion ? 0 : surfaceShadow.elevation,
          paddingHorizontal: toastRecipe.surface.padding.inline,
          paddingVertical: toastRecipe.surface.padding.block,
          shadowColor: surfaceShadow.color,
          shadowOffset: { width: 0, height: surfaceShadow.offsetY },
          shadowOpacity: managedMotion ? 0 : surfaceShadow.opacity,
          shadowRadius: surfaceShadow.radius,
          transform: managedMotion ? [] : [{ translateY }, { translateY: drag }],
          width: "100%",
        },
        // Under the front toast: its size, so a taller one does not stick out.
        covered ? { height: stack?.frontHeight, minHeight: 0 } : null,
        style,
      ]}
    >
      {press ? (
        // A sibling hit surface lets text/media/padding activate the card while the
        // explicit controls stay separate accessibility targets. Liquid's parent
        // PanResponder can cancel this Pressable when it claims an upward swipe.
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={press.accessibilityLabel}
          {...(expand ? { accessibilityState: { expanded: false } } : { accessibilityHint: resolved.announcement })}
          disabled={snapshot.phase !== "visible" || suspended}
          onPress={press.onPress}
          onFocus={() => { setPressFocused(true); pauseFocus(); }}
          onBlur={() => { setPressFocused(false); resumeFocus(); }}
          style={({ pressed }) => ({
            position: "absolute", top: 0, bottom: 0, start: 0, end: 0,
            borderRadius: surfaceRadius,
            borderWidth: pressFocused || pressed ? toastRecipe.states.focus.width : 0,
            borderColor: resolveColorReference(toastRecipe.states.focus.color, theme.palette),
          })}
        />
      ) : null}
      {!announces || Platform.OS === "ios" ? null : (
        <Text
          accessibilityLabel={resolved.announcement}
          accessibilityLiveRegion={resolved.priority === "high" ? "assertive" : "polite"}
          accessibilityRole={resolved.priority === "high" ? "alert" : undefined}
          accessible
          style={{ height: 1, opacity: 0, position: "absolute", width: 1 }}
        >
          {resolved.announcement}
        </Text>
      )}
      {/* 2026-10-10 panel toast: the liquid presentation used a full-width editorial banner (title row +
          absolute close). The user asked for one panel everywhere ("the panel becomes the toast"), so the liquid
          surface now carries the same media/badge · copy · close columns; only its chrome stays transparent. */}
      <View
        pointerEvents={press ? "box-none" : "auto"}
        // The copy keeps its own height while the surface is cut to the front toast's, so the list knows where to put it.
        {...(stack ? { onLayout: (event: LayoutChangeEvent) => stack.onMeasure(event.nativeEvent.layout.height + 2 * (toastRecipe.surface.padding.block + edgeWidth)) } : {})}
        style={{
          opacity: covered ? 0 : 1,
          // Start-aligned so a multi-line or large-text toast keeps its badge beside the title (Web does the same).
          alignItems: "flex-start",
          direction: theme.environment.direction,
          flexDirection: "row",
          gap: toastRecipe.surface.gap,
        }}
      >
        {resolved.media !== null ? (
          // Product media replaces the tone badge in the same column; it is decorative, the copy carries meaning.
          <View
            pointerEvents={press ? "none" : "auto"}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              alignItems: "center",
              borderRadius: theme.tokens.radius.full,
              flexShrink: 0,
              height: toastRecipe.media.size,
              justifyContent: "center",
              overflow: "hidden",
              width: toastRecipe.media.size,
            }}
          >
            {resolved.media as ReactNode}
          </View>
        ) : resolved.title || !showsToneGlyph || renderedToneIcon === undefined ? null : (
          <View
            pointerEvents={press ? "none" : "auto"}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              alignItems: "center",
              backgroundColor: "transparent",
              borderRadius: theme.tokens.radius[toastRecipe.icon.badgeRadius],
              flexShrink: 0,
              height: toastRecipe.icon.badgeDiameter,
              justifyContent: "center",
              width: toastRecipe.icon.badgeDiameter,
            }}
          >
            {renderedToneIcon}
          </View>
        )}
        <View pointerEvents={press ? "box-none" : "auto"} style={{ flex: 1, gap: toastRecipe.content.gap, minHeight: toastRecipe.anchor.blockSize, minWidth: 0 }}>
          <View pointerEvents={press ? "none" : "auto"} style={{ gap: toastRecipe.content.gap, marginTop: firstLineInset }}>
            {resolved.title ? (
              <Text
                style={{
                  color: material.foreground,
                  fontWeight: toastRecipe.title.fontWeight,
                }}
                variant={toastRecipe.title.textVariant}
              >
                {resolved.title}
              </Text>
            ) : null}
            <Text
              style={{ color: resolved.title ? material.secondary : material.foreground }}
              variant={toastRecipe.description.textVariant}
            >
              {resolved.description}
            </Text>
            {resolved.progress ? <ToastProgressRow progress={resolved.progress} /> : null}
          </View>
          {resolved.action && !row ? (
            // 1.10.0 tinted pill; 1.20 panel: under the copy at the start edge (toastRecipe.action.align).
            <PressableSurface press="control"
              accessibilityLabel={resolved.action.accessibilityLabel}
              accessibilityRole="button"
              onBlur={resumeFocus}
              onFocus={pauseFocus}
              onPress={onAction}
              style={({ pressed }) => ({
                alignItems: "center",
                alignSelf: toastActionAlign[toastRecipe.action.align],
                backgroundColor: actionBackground,
                borderRadius: theme.tokens.radius[toastRecipe.action.radius],
                justifyContent: "center",
                marginTop: spacing.xs,
                minHeight: toastRecipe.action.minHeight,
                opacity: pressed ? toastRecipe.states.pressedOpacity : 1,
                paddingHorizontal: toastRecipe.action.paddingHorizontal,
              })}
            >
              <Text
                fontRole="ui"
                style={{
                  color: resolveColorReference(toastRecipe.action.color, theme.palette),
                  fontWeight: toastRecipe.action.fontWeight,
                }}
                variant={toastRecipe.action.textVariant}
              >
                {resolved.action.label}
              </Text>
            </PressableSurface>
          ) : null}
        </View>
        {resolved.action && row ? (
          // Row anatomy: a brand text button on the copy row. The 44 target overhangs the 32 anchor like the close
          // button, so it centres on the first line without making the one-line toast taller.
          <PressableSurface press="control"
            accessibilityLabel={resolved.action.accessibilityLabel}
            accessibilityRole="button"
            onBlur={resumeFocus}
            onFocus={pauseFocus}
            onPress={onAction}
            style={({ pressed }) => ({
              alignItems: "center",
              flexShrink: 0,
              justifyContent: "center",
              marginVertical: -toastRecipe.close.blockOverhang,
              minHeight: toastRecipe.action.minHeight,
              minWidth: toastRecipe.action.minHeight,
              opacity: pressed ? toastRecipe.states.pressedOpacity : 1,
              paddingHorizontal: spacing.xs,
            })}
          >
            <Text
              fontRole="ui"
              numberOfLines={1}
              style={{
                color: resolveColorReference(toastRecipe.action.color, theme.palette),
                fontWeight: toastRecipe.action.fontWeight,
              }}
              variant={toastRecipe.action.textVariant}
            >
              {resolved.action.label}
            </Text>
          </PressableSurface>
        ) : null}
        {showsClose ? closeControl : null}
      </View>
    </Animated.View>
  );
}

/** One Native toast driven by the same exactly-once session as a queued region. */
export function Toast({
  descriptor,
  onDismiss,
  placement = toastRecipe.defaults.placement,
  layout = "panel",
  renderToneIcon,
  layoutStyle,
}: ToastProps) {
  const descriptorRef = useRef(descriptor);
  const additionalDismissRef = useRef(onDismiss);
  descriptorRef.current = descriptor;
  additionalDismissRef.current = onDismiss;
  const decorate = useCallback(
    (next: ToastDescriptor): ToastDescriptor => ({
      ...next,
      onDismiss: (reason) => {
        descriptorRef.current.onDismiss?.(reason);
        additionalDismissRef.current?.(reason);
      },
    }),
    [],
  );
  const [session] = useState(() => {
    const created = createToastSession(decorate(descriptor));
    created.show();
    return created;
  });
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const previousDescriptor = useRef(descriptor);
  const lastTime = useRef(performance.now());
  const flushTime = useCallback(() => {
    const now = performance.now();
    const elapsed = Math.max(0, now - lastTime.current);
    lastTime.current = now;
    session.advanceTime(elapsed);
  }, [session]);

  useEffect(() => {
    if (previousDescriptor.current !== descriptor) {
      flushTime();
      session.update(decorate(descriptor));
      previousDescriptor.current = descriptor;
    }
  }, [decorate, descriptor, session, flushTime]);
  const mountGeneration = useRef(0);
  useEffect(() => {
    const generation = ++mountGeneration.current;
    // StrictMode replays cleanup before reattaching the same session. Interrupt
    // only a real unmount, like ToastRegion's store disposal lifecycle.
    return () => { queueMicrotask(() => { if (mountGeneration.current === generation) session.interrupt(); }); };
  }, [session]);
  useEffect(() => {
    if (snapshot.timer.status !== "running" || snapshot.timer.remainingMs === null) return;
    lastTime.current = performance.now();
    const timeout = setTimeout(flushTime, snapshot.timer.remainingMs);
    return () => clearTimeout(timeout);
  }, [flushTime, snapshot.timer.remainingMs, snapshot.timer.status]);

  const completeDismiss = (reason: ToastDismissReason) => {
    session.dismiss(reason);
  };
  return (
    <ToastSurface
      onAction={() => {
        session.invokeAction();
      }}
      onPress={() => { session.invokePress(); }}
      onDismiss={completeDismiss}
      onExitComplete={() => session.completeExit()}
      onPause={(reason) => { flushTime(); session.pause(reason); }}
      onResume={(reason) => { flushTime(); session.resume(reason); }}
      placement={placement}
      layout={layout}
      {...(renderToneIcon === undefined ? {} : { renderToneIcon })}
      snapshot={snapshot}
      style={[layoutStyle]}
    />
  );
}

export type ToastRegionController = Readonly<{
  /** Queues a toast; the same name as the Web `useToast().publish` and the contract store. */
  publish: (descriptor: ToastDescriptor) => ToastPublishResult;
  dismiss: (id: string, reason?: ToastDismissReason) => boolean;
  pause: (id: string, reason?: ToastPauseReason) => boolean;
  resume: (id: string, reason?: ToastPauseReason) => boolean;
}>;

const ToastRegionContext = createContext<ToastRegionController | null>(null);

export type ToastSafeAreaInsets = Readonly<{
  top?: number;
  bottom?: number;
  /** Physical insets from `react-native-safe-area-context`. */
  left?: number;
  right?: number;
  /** Optional logical overrides; useful when the surrounding layout already resolved direction. */
  start?: number;
  end?: number;
}>;

export type ToastRegionProps = Readonly<{
  /**
   * Optional renderer from the toast-liquid subpath. Requires top placement and one visible slot.
   * @deprecated Leave it out (2027-01-01): the standard Toast replaces the liquid one.
   */
  presentationAdapter?: ToastPresentationAdapter;
  /** Host modal ownership: hide and pause announcements without creating a second queue. */
  occluded?: boolean;
  children?: ReactNode;
  /** Optional localized name for the region; individual toasts remain self-announcing. */
  accessibilityLabel?: string;
  /** External collection compatibility; the contract store still owns each lifecycle. */
  toasts?: readonly ToastDescriptor[];
  defaultToasts?: readonly ToastDescriptor[];
  onToastsChange?: (toasts: readonly ToastDescriptor[]) => void;
  maxVisible?: number;
  maxQueued?: number;
  duplicatePolicy?: ToastDuplicatePolicy;
  timerUpdatePolicy?: ToastTimerUpdatePolicy;
  overflowPolicy?: ToastOverflowPolicy;
  placement?: ToastPlacement;
  safeAreaInsets?: ToastSafeAreaInsets;
  /** Observe the Native keyboard and keep bottom placements above it. */
  avoidKeyboard?: boolean;
  /**
   * Height of product chrome at the bottom of the region (a tab bar, a ScreenLayout footer) the toasts stand above.
   * It is not measured. While the keyboard covers that chrome, the toasts stand on the keyboard instead.
   */
  keyboardOffset?: number;
  /**
   * Top placements only: extra room below the top safe-area inset for product chrome the region covers that is not a
   * ScreenLayout header (a TopBar the host draws, a control row under it). ScreenLayout headers inside the region are
   * measured by the region itself (ScreenHeaderEdgeReporterContext) and are not added here; the toasts start under
   * whichever reaches lower. Products had added a header to a faked `safeAreaInsets.top` instead (2026-12-07 Utilverse
   * BurnTok zone), which also shrank the bottom-measured room.
   */
  topOffset?: number;
  /**
   * Top placements only. `false` (default): toasts start right under the top safe area over every screen's header, so
   * every product shows them at one height on every screen (2027-01-01 user decision, 2026-12-09 in Utilverse; the
   * measured headers put a toast under the tallest covered screen's search row). A swipe uncovers the header. `true`:
   * they start under the lowest ScreenLayout header inside the region.
   */
  clearScreenHeaders?: boolean;
  /** Anatomy of every toast in this region; see ToastLayout. Native only. */
  layout?: ToastLayout;
  renderToneIcon?: (props: ToastToneIconRenderProps) => ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * How far the keyboard covers the region's bottom edge, measured as useKeyboardAvoidanceHost does: a region that ends
 * above a tab bar, or that a resized Android window already shortened, must not add the full keyboard height
 * (2026-12-23 B-14). That hook itself is not used because it carries what a screen needs and a toast region does not: the
 * motion of a footer and a body, and the claims of nested regions. Toasts only stand above the keyboard once it is there.
 */
function useToastKeyboardOverlap(region: RefObject<ComponentRef<typeof View> | null>, enabled: boolean): { overlap: number; remeasure: () => void } {
  const [overlap, setOverlap] = useState(0);
  const keyboard = useRef<KeyboardEvent["endCoordinates"] | null>(null);
  const remeasure = useCallback(() => {
    const shown = keyboard.current;
    if (!shown) { setOverlap(0); return; }
    if (shown.screenY === undefined || !region.current?.measureInWindow) { setOverlap(Math.max(0, shown.height)); return; }
    region.current.measureInWindow((_x, y, _width, height) => {
      // The keyboard may have hidden while the measurement was on its way.
      if (keyboard.current === shown) setOverlap(keyboardOverlap(shown, y + height));
    });
  }, [region]);
  useEffect(() => {
    if (!enabled) { keyboard.current = null; setOverlap(0); return; }
    const shown = Keyboard.addListener("keyboardDidShow", (event) => { keyboard.current = event.endCoordinates; remeasure(); });
    const hidden = Keyboard.addListener("keyboardDidHide", () => { keyboard.current = null; remeasure(); });
    return () => { shown.remove(); hidden.remove(); };
  }, [enabled, remeasure]);
  return { overlap: enabled ? overlap : 0, remeasure };
}

function assertNonNegativeOffset(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`ToastRegion ${field} must be non-negative`);
  }
}

function snapshotDescriptor(snapshot: ToastSessionSnapshot): ToastDescriptor {
  const descriptor = snapshot.descriptor;
  return {
    id: descriptor.id,
    ...(descriptor.title === null ? {} : { title: descriptor.title }),
    description: descriptor.description,
    tone: descriptor.tone,
    presentation: descriptor.presentation,
    priority: descriptor.priority,
    announcement: descriptor.announcement,
    durationMs: descriptor.durationMs,
    ...(descriptor.action === null
      ? {}
      : {
          action: {
            label: descriptor.action.label,
            accessibilityLabel: descriptor.action.accessibilityLabel,
            onAction: descriptor.action.onAction,
            dismissOnAction: descriptor.action.dismissOnAction,
          },
        }),
    ...(descriptor.press === null ? {} : { press: descriptor.press }),
    // Panel fields must survive the controlled-collection round trip, or `onToastsChange` would drop them.
    ...(descriptor.media === null ? {} : { media: descriptor.media }),
    ...(descriptor.progress === null ? {} : { progress: descriptor.progress }),
    closeLabel: descriptor.closeLabel,
    ...(descriptor.onDismiss === null ? {} : { onDismiss: descriptor.onDismiss }),
  };
}

function allToastSnapshots(snapshot: ToastStoreSnapshot): readonly ToastSessionSnapshot[] {
  return [...snapshot.visible, ...snapshot.queued];
}

function PresentedToast({ adapter, width, availableHeight, windowOrigin, ...props }: ToastSurfaceProps & {
  adapter: ToastPresentationAdapter | undefined;
  width: number;
  availableHeight: number;
  windowOrigin: { x: number; y: number } | undefined;
}) {
  // Updating a job's copy must not replay its entrance or replace its presentation mid-session.
  const [enhanced] = useState(() => props.snapshot.descriptor.presentation === "liquid");
  const selected = enhanced ? adapter : undefined;
  const enabled = selected !== undefined;
  const callbacks = useRef(props);
  callbacks.current = props;
  useLayoutEffect(() => {
    if (enabled) callbacks.current.onPause("presentation");
    else callbacks.current.onResume("presentation");
  }, [enabled]);
  const announcement = props.snapshot.descriptor;
  const lastAnnouncement = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (props.suspended || props.snapshot.phase !== "visible" || Platform.OS !== "ios") return;
    const key = `${announcement.id}:${announcement.priority}:${announcement.announcement}`;
    if (lastAnnouncement.current === key) return;
    lastAnnouncement.current = key;
    AccessibilityInfo.announceForAccessibilityWithOptions(announcement.announcement, { queue: announcement.priority !== "high" });
  }, [announcement.announcement, announcement.priority, props.snapshot.phase, props.suspended]);
  const announcer = Platform.OS === "ios" || props.suspended ? null : <Text
    accessibilityLabel={announcement.announcement} accessibilityLiveRegion={announcement.priority === "high" ? "assertive" : "polite"}
    accessible style={{ height: 1, opacity: 0, position: "absolute", width: 1 }}>{announcement.announcement}</Text>;
  const fallback = <ToastSurface {...props} announces={false} />;
  if (!selected) return <>{announcer}{fallback}</>;
  const Surface = selected.Surface;
  return <>{announcer}<Surface anchor={selected.anchor} snapshot={props.snapshot} width={width} availableHeight={availableHeight}
    {...(windowOrigin === undefined ? {} : { windowOrigin })}
    suspended={props.suspended ?? false}
    body={<ToastSurface {...props} announces={false} managedMotion />}
    fallback={fallback} onPause={props.onPause} onResume={props.onResume}
    onDismiss={props.onDismiss} onExitComplete={props.onExitComplete} /></>;
}

type ToastPlace = Readonly<{ offset: number; scale: number; covered: boolean }>;

/** Moves one toast of a region to its place in the stack or the list. A leaving toast has no place: it stays where it was. */
function ToastSlot({ place, inFlow, bottom, order, align, children }: Readonly<{
  place: ToastPlace | null;
  /** The front toast gives the region its height; the others lie over it. */
  inFlow: boolean;
  bottom: boolean;
  order: number;
  align: "flex-start" | "center" | "flex-end";
  children: (covered: boolean) => ReactNode;
}>) {
  const reducedMotion = useHjmNativeTheme().environment.reducedMotion;
  const last = useRef<ToastPlace>({ offset: 0, scale: 1, covered: false });
  if (place) last.current = place;
  const { offset, scale, covered } = last.current;
  const [motion] = useState(() => ({ offset: new Animated.Value(offset), scale: new Animated.Value(scale) }));
  useEffect(() => {
    if (reducedMotion) {
      motion.offset.setValue(offset);
      motion.scale.setValue(scale);
      return;
    }
    const move = Animated.parallel([
      Animated.spring(motion.offset, { toValue: offset, ...spring.settle, useNativeDriver: true }),
      Animated.spring(motion.scale, { toValue: scale, ...spring.settle, useNativeDriver: true }),
    ]);
    move.start();
    return () => move.stop();
  }, [motion, offset, reducedMotion, scale]);
  return (
    <Animated.View
      pointerEvents={covered ? "none" : "box-none"}
      accessibilityElementsHidden={covered}
      importantForAccessibility={covered ? "no-hide-descendants" : "auto"}
      style={[
        { alignItems: align, alignSelf: "stretch", transform: [{ translateY: motion.offset }, { scale: motion.scale }], transformOrigin: bottom ? "top" : "bottom", zIndex: order },
        inFlow ? null : { position: "absolute", start: 0, end: 0, ...(bottom ? { bottom: 0 } : { top: 0 }) },
      ]}
    >
      {children(covered)}
    </Animated.View>
  );
}

/** Bounded FIFO region with one clock, app-state pause and teardown interruption. */
export function ToastRegion({
  presentationAdapter,
  occluded = false,
  children,
  accessibilityLabel,
  toasts,
  defaultToasts = [],
  onToastsChange,
  // The liquid presentation draws one toast.
  maxVisible = presentationAdapter ? 1 : toastBehaviorDefaults.maxVisible,
  maxQueued = toastBehaviorDefaults.maxQueued,
  duplicatePolicy = toastBehaviorDefaults.duplicatePolicy,
  timerUpdatePolicy = toastBehaviorDefaults.timerUpdatePolicy,
  overflowPolicy = toastBehaviorDefaults.overflowPolicy,
  placement = toastRecipe.defaults.placement,
  safeAreaInsets = {},
  avoidKeyboard = true,
  keyboardOffset = 0,
  topOffset = 0,
  clearScreenHeaders = false,
  layout = "panel",
  renderToneIcon,
  layoutStyle,
}: ToastRegionProps) {
  if (presentationAdapter && (presentationAdapter.kind !== "liquid" || placement !== "top" || maxVisible !== 1)) {
    throw new TypeError("Liquid Toast requires top placement and maxVisible=1");
  }
  defaultToasts.forEach(resolveToastDescriptor);
  toasts?.forEach(resolveToastDescriptor);
  const [store] = useState<ToastStore>(() =>
    createToastStore({
      maxVisible,
      maxQueued,
      duplicatePolicy,
      timerUpdatePolicy,
      overflowPolicy,
    }),
  );
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const lastTime = useRef(performance.now());
  // False before the first commit, and while an Activity or a suspended child hides the region.
  const shown = useRef(false);
  const flushTime = useCallback(() => {
    // Time counts while the toasts can be seen. The way back onto the screen starts it anew.
    if (!shown.current) return;
    const now = performance.now();
    const elapsed = Math.max(0, now - lastTime.current);
    lastTime.current = now;
    // Settle before publish/pause/resume, otherwise frequent updates reset the deadline.
    if (elapsed > 0) store.advanceTime(elapsed);
  }, [store]);
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  // Toasts size against the screen they float over: the nearest OverlayRegion inside one (a mini-app body under the
  // host's bar), the window otherwise (2026-12-08). `y` is that screen's window-space top.
  const viewport = useRegionViewport();
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);
  const [windowOrigin, setWindowOrigin] = useState<{ x: number; y: number }>();
  const rawDescriptors = useRef(new Map<string, ToastDescriptor>());
  const initialDescriptors = useRef(toasts === undefined ? defaultToasts : []);
  const onToastsChangeRef = useRef(onToastsChange);
  onToastsChangeRef.current = onToastsChange;
  const theme = useHjmNativeTheme();
  const placementContract = toastRecipe.placements[placement];
  const bottomPlacement = placementContract.blockEdge === "bottom";
  const regionRef = useRef<ComponentRef<typeof View>>(null);
  const { overlap: keyboardOverlap, remeasure: remeasureKeyboard } = useToastKeyboardOverlap(regionRef, avoidKeyboard && bottomPlacement);
  // Window-space bottom edges of the headers of the ScreenLayouts inside a top region, by screen
  // (ScreenHeaderEdgeReporterContext). The lowest one, made relative to this region's own window top, is the top chrome
  // the toasts start under; it is compared with the safe area and `topOffset`, so a screen without a header, or a header
  // above product chrome passed as `topOffset`, still clears both.
  const headerEdges = useRef(new Map<object, number>());
  const [headerEdge, setHeaderEdge] = useState(0);
  const reportHeaderEdge = useMemo<ScreenHeaderEdgeReporter>(() => (key, windowBottom) => {
    if (Number.isFinite(windowBottom) && windowBottom > 0) headerEdges.current.set(key, windowBottom);
    else headerEdges.current.delete(key);
    const lowest = Math.max(0, ...headerEdges.current.values());
    setHeaderEdge(current => current === lowest ? current : lowest);
  }, []);
  const [regionTop, setRegionTop] = useState<number | null>(null);
  const safeTop = safeAreaInsets.top ?? 0;
  const safeBottom = safeAreaInsets.bottom ?? 0;
  const safeLeft = safeAreaInsets.left ?? 0;
  const safeRight = safeAreaInsets.right ?? 0;
  const safeStart = safeAreaInsets.start
    ?? (theme.environment.direction === "rtl" ? safeRight : safeLeft);
  const safeEnd = safeAreaInsets.end
    ?? (theme.environment.direction === "rtl" ? safeLeft : safeRight);
  assertNonNegativeOffset(keyboardOffset, "keyboardOffset");
  assertNonNegativeOffset(topOffset, "topOffset");
  assertNonNegativeOffset(safeTop, "safeAreaInsets.top");
  assertNonNegativeOffset(safeBottom, "safeAreaInsets.bottom");
  assertNonNegativeOffset(safeLeft, "safeAreaInsets.left");
  assertNonNegativeOffset(safeRight, "safeAreaInsets.right");
  assertNonNegativeOffset(safeStart, "safeAreaInsets.start");
  assertNonNegativeOffset(safeEnd, "safeAreaInsets.end");

  const pruneRaw = useCallback(() => {
    const ids = new Set(allToastSnapshots(store.getSnapshot()).map((entry) => entry.descriptor.id));
    for (const id of rawDescriptors.current.keys()) {
      if (!ids.has(id)) rawDescriptors.current.delete(id);
    }
  }, [store]);
  const emitChange = useCallback(() => {
    pruneRaw();
    const next = allToastSnapshots(store.getSnapshot()).map(
      (entry) => rawDescriptors.current.get(entry.descriptor.id) ?? snapshotDescriptor(entry),
    );
    onToastsChangeRef.current?.(next);
  }, [pruneRaw, store]);
  const completeExit = useCallback((id: string) => {
    flushTime();
    const changed = store.completeExit(id);
    if (changed) {
      pruneRaw();
      emitChange();
    }
    return changed;
  }, [emitChange, pruneRaw, store, flushTime]);

  // The one store lives as long as the region. Hidden (an Activity, a suspended child), React cleans layout and passive
  // effects up as for an unmount, yet the region comes back with the same state and its controller is called meanwhile:
  // only the clock stops, and nothing waits for an exit that nobody sees.
  const finishClosing = useCallback(() => {
    const closing = shown.current ? [] : store.getSnapshot().visible.filter((entry) => entry.phase === "closing");
    return closing.map((entry) => store.completeExit(entry.descriptor.id)).includes(true);
  }, [store]);
  const renderedToasts = useRef(toasts);
  renderedToasts.current = toasts;
  const committedToasts = useRef(toasts);
  useInsertionEffect(() => { committedToasts.current = toasts; });
  const appliedToasts = useRef<readonly ToastDescriptor[] | undefined>(undefined);
  /**
   * Makes the store hold the product's latest list. Also before the store is asked anything: what the product is told
   * starts from the whole list, and no effect brings a hidden region a new one. On screen it is the list of the toasts
   * that are seen: a transition renders its own ahead, and for as long as it is suspended that one took the toast away
   * from under the finger pressing it (2026-12-24 review).
   */
  const catchUp = useCallback((next = shown.current ? committedToasts.current : renderedToasts.current) => {
    if (next === undefined || next === appliedToasts.current) return;
    appliedToasts.current = next;
    const nextIds = new Set(next.map((descriptor) => descriptor.id));
    for (const descriptor of next) {
      if (rawDescriptors.current.get(descriptor.id) !== descriptor) {
        rawDescriptors.current.set(descriptor.id, descriptor);
        store.publish(descriptor);
      }
    }
    for (const entry of allToastSnapshots(store.getSnapshot())) {
      if (!nextIds.has(entry.descriptor.id)) store.dismiss(entry.descriptor.id, "programmatic");
    }
    pruneRaw();
  }, [pruneRaw, store]);
  useLayoutEffect(() => {
    // What the product took out meanwhile does not come back to be seen leaving.
    catchUp(committedToasts.current);
    finishClosing();
    shown.current = true;
    lastTime.current = performance.now();
    return () => {
      flushTime();
      shown.current = false;
      // The list first: what is closing is still in it, and would be published anew once it is gone.
      catchUp();
      if (finishClosing()) emitChange();
    };
  }, [catchUp, emitChange, finishClosing, flushTime]);

  const mounted = useRef(false);
  // Of all effects only this kind outlives being hidden: its cleanup is the end of the region.
  useInsertionEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Not here, where React allows no updates and the callbacks of the toasts may ask for some. Fast Refresh sets the
      // effect up again at once.
      queueMicrotask(() => { if (!mounted.current) store.dispose(); });
    };
  }, [store]);
  const hasSeededDefaults = useRef(false);
  useEffect(() => {
    if (hasSeededDefaults.current) return;
    hasSeededDefaults.current = true;
    for (const descriptor of initialDescriptors.current) {
      rawDescriptors.current.set(descriptor.id, descriptor);
      store.publish(descriptor);
    }
  }, [store]);

  useEffect(() => {
    flushTime();
    catchUp();
  }, [catchUp, flushTime, toasts]);

  useEffect(() => {
    const updateWindowPause = (state: string | null | undefined) => {
      flushTime();
      setAppActive(state === "active");
      if (state === "active") store.resumeAll("window");
      else store.pauseAll("window");
    };
    updateWindowPause(AppState.currentState);
    const subscription = AppState.addEventListener("change", updateWindowPause);
    return () => subscription.remove();
  }, [store, flushTime]);

  useLayoutEffect(() => {
    flushTime();
    if (occluded) store.pauseAll("occlusion");
    else store.resumeAll("occlusion");
  }, [occluded, store, flushTime]);

  useEffect(() => {
    const running = snapshot.visible
      .flatMap(({ timer }) => (timer.status === "running" ? timer.remainingMs : timer.standRemainingMs) ?? []);
    if (running.length === 0) return;
    const remaining = Math.min(...running);
    const timeout = setTimeout(() => {
      flushTime();
    }, remaining);
    return () => clearTimeout(timeout);
  }, [snapshot.visible, store, flushTime]);

  /**
   * Every question to the store goes through here. While the region is hidden no toast is closing before one, or after:
   * it would keep its id and its place from the next, and nothing would come to end it.
   */
  const ask = useCallback(<Answer,>(question: () => Answer, tells: (answer: Answer) => boolean): Answer => {
    flushTime();
    catchUp();
    const before = finishClosing();
    const answer = question();
    const after = finishClosing();
    if (before || after || tells(answer)) emitChange();
    return answer;
  }, [catchUp, emitChange, finishClosing, flushTime]);
  const publish = useCallback((descriptor: ToastDescriptor) => ask(() => {
    rawDescriptors.current.set(descriptor.id, descriptor);
    const result = store.publish(descriptor);
    pruneRaw();
    return result;
    // The list of a region that is over is the product's again.
  }, result => !(result.outcome === "ignored" && result.reason === "disposed")), [ask, pruneRaw, store]);
  const dismiss = useCallback((id: string, reason: ToastDismissReason = "programmatic") =>
    ask(() => store.dismiss(id, reason), changed => changed), [ask, store]);
  const invokePress = useCallback((id: string) => ask(() => store.invokePress(id), () => false), [ask, store]);
  const invokeAction = useCallback((id: string) => ask(() => store.invokeAction(id), () => false), [ask, store]);
  const pause = useCallback((id: string, reason: ToastPauseReason = "programmatic") =>
    ask(() => store.pause(id, reason), () => false), [ask, store]);
  const resume = useCallback((id: string, reason: ToastPauseReason = "programmatic") =>
    ask(() => store.resume(id, reason), () => false), [ask, store]);
  // useToastRegion() hands this object to consumers, who list it as an effect/callback dependency. A fresh literal
  // per render made every region render look like a new controller, and a Utilverse consumer reloaded in a loop
  // (2026-12-08). It depends only on the store-bound callbacks, so it stays the same for the region's lifetime.
  const controller = useMemo(
    () => ({ publish, dismiss, pause, resume }) satisfies ToastRegionController,
    [publish, dismiss, pause, resume],
  );

  // The newest toast lies in front. A leaving one has no place any more, so the next comes forward at once.
  const live = snapshot.visible.filter((entry) => entry.phase === "visible").map((entry) => entry.descriptor.id).reverse();
  const [expanded, setExpanded] = useState(false);
  // Any touch on an open list starts its reading time anew.
  const [touches, setTouches] = useState(0);
  const [heights, setHeights] = useState<Readonly<Record<string, number>>>({});
  const measure = useCallback((id: string, height: number) => {
    setHeights(current => current[id] === height ? current : { ...current, [id]: height });
  }, []);
  const expand = useCallback(() => {
    flushTime();
    store.pauseAll("stack");
    setExpanded(true);
  }, [flushTime, store]);
  const stacked = live.length > 1;
  useEffect(() => {
    if (!expanded) return;
    const fold = () => {
      flushTime();
      store.resumeAll("stack");
      setExpanded(false);
    };
    if (!stacked) { fold(); return; }
    const timeout = setTimeout(fold, toastRecipe.stack.readingMs);
    return () => clearTimeout(timeout);
  }, [expanded, flushTime, stacked, store, touches]);
  const open = expanded && stacked;
  const heightOf = (id: string) => heights[id] ?? toastRecipe.surface.minHeight;
  const frontHeight = live[0] === undefined ? 0 : heightOf(live[0]);
  const listHeight = live.reduce((total, id) => total + heightOf(id) + toastRecipe.viewport.gap, -toastRecipe.viewport.gap);
  const placeOf = (id: string): ToastPlace | null => {
    const depth = live.indexOf(id);
    if (depth < 0) return null;
    const away = bottomPlacement ? -1 : 1;
    return open
      ? { offset: away * live.slice(0, depth).reduce((total, above) => total + heightOf(above) + toastRecipe.viewport.gap, 0), scale: 1, covered: false }
      : { offset: away * depth * toastRecipe.stack.peek, scale: 1 - depth * toastRecipe.stack.scaleStep, covered: depth > 0 };
  };

  const suspended = occluded || !appActive;
  const width = viewportWidth ?? Math.max(0, viewport.width - safeLeft - safeRight - toastRecipe.viewport.inset * 2);
  // Before the viewport is measured, a top region's origin is estimated with its top edge (safe area and `topOffset`, or
  // the lowest measured header); once measured, the window origin already includes it. Both are compared with the
  // screen's window-space bottom.
  const headerClearance = clearScreenHeaders && headerEdge > 0 && regionTop !== null ? Math.max(0, headerEdge - regionTop) : 0;
  const topEdge = Math.max(safeTop + topOffset, headerClearance);
  const toastTop = windowOrigin?.y ?? viewport.y + (bottomPlacement ? safeTop : topEdge) + toastRecipe.viewport.inset;
  const availableHeight = Math.max(0, viewport.y + viewport.height - toastTop - safeBottom - toastRecipe.viewport.inset);
  const hasChildren = children !== undefined && children !== null;
  const inlineAlignment = placementContract.inlineEdge === "start"
    ? "flex-start"
    : placementContract.inlineEdge === "end"
      ? "flex-end"
      : "center";
  const blockOffset = toastRecipe.viewport.inset
    // The keyboard covers the home indicator and the product's bottom bar, so it replaces them instead of adding to them.
    + (bottomPlacement ? Math.max(keyboardOverlap, safeBottom + keyboardOffset) : topEdge);
  return (
    <ToastRegionContext.Provider value={controller}>
      <View
        ref={regionRef}
        onLayout={bottomPlacement ? remeasureKeyboard : () => regionRef.current?.measureInWindow?.((_x, y) => setRegionTop(y))}
        style={[{ flex: hasChildren ? 1 : undefined }, layoutStyle]}
      >
        {/* A bottom region sets null too: the screens inside it belong to it, not to a top region further out. */}
        <ScreenHeaderEdgeReporterContext.Provider value={bottomPlacement || !clearScreenHeaders ? null : reportHeaderEdge}>{children}</ScreenHeaderEdgeReporterContext.Provider>
        <View
          ref={viewportRef}
          onLayout={event => {
            setViewportWidth(event.nativeEvent.layout.width);
            viewportRef.current?.measureInWindow?.((x, y) => setWindowOrigin(previous => previous?.x === x && previous?.y === y ? previous : { x, y }));
          }}
          accessibilityLabel={accessibilityLabel}
          accessibilityElementsHidden={suspended}
          importantForAccessibility={suspended ? "no-hide-descendants" : "auto"}
          pointerEvents={suspended ? "none" : "box-none"}
          style={{
            opacity: suspended ? 0 : 1,
            alignItems: inlineAlignment,
            direction: theme.environment.direction,
            elevation: toastRecipe.viewport.layer,
            end: toastRecipe.viewport.inset + safeEnd,
            justifyContent: bottomPlacement ? "flex-end" : "flex-start",
            // Android drops touches outside the parent, so the region is as tall as what it shows.
            ...(stacked ? { minHeight: open ? listHeight : frontHeight + (live.length - 1) * toastRecipe.stack.peek } : {}),
            position: hasChildren ? "absolute" : "relative",
            start: toastRecipe.viewport.inset + safeStart,
            zIndex: toastRecipe.viewport.layer,
            ...(bottomPlacement ? { bottom: blockOffset } : { top: blockOffset }),
          }}
        >
          {snapshot.visible.map((entry, order) => {
            const id = entry.descriptor.id;
            return (
              <ToastSlot
                key={id}
                place={placeOf(id)}
                inFlow={live.length > 0 ? live[0] === id : order === snapshot.visible.length - 1}
                bottom={bottomPlacement}
                order={order}
                align={inlineAlignment}
              >
                {covered => (
                  <PresentedToast
                    adapter={presentationAdapter}
                    width={width}
                    availableHeight={availableHeight}
                    windowOrigin={windowOrigin}
                    suspended={suspended}
                    onAction={() => invokeAction(id)}
                    onPress={() => invokePress(id)}
                    onDismiss={(reason) => dismiss(id, reason)}
                    onExitComplete={() => completeExit(id)}
                    onPause={(reason) => { setTouches(count => count + 1); controller.pause(id, reason); }}
                    onResume={(reason) => { controller.resume(id, reason); }}
                    placement={placement}
                    layout={layout}
                    {...(renderToneIcon === undefined ? {} : { renderToneIcon })}
                    stack={{ covered, frontHeight, onExpand: stacked && !open && live[0] === id ? expand : undefined, onMeasure: height => measure(id, height) }}
                    snapshot={entry}
                  />
                )}
              </ToastSlot>
            );
          }).reverse()}
        </View>
      </View>
    </ToastRegionContext.Provider>
  );
}

export function useToastRegion(): ToastRegionController {
  const controller = useContext(ToastRegionContext);
  if (controller === null) throw new Error("useToastRegion must be used inside ToastRegion");
  return controller;
}

// ActivityChip is a feedback-category status trigger (its panel is the Toast in this module). Also exported here so
// apps can import it from an existing subpath: Next dev with HJM_LOCAL_SOURCE rejected the new ./activity-chip
// subpath before aliasing because the installed release lacks it (BurnTok 2026-10-10).
export { ActivityChip, type ActivityChipProps } from "./activity-chip.js";

export { PendingContent, type PendingContentProps } from "./internal/pending-content.js";

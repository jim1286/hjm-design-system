import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { ProgressBarFill, ProgressFollowsSource, ProgressRingFill, ProgressSegmentFills } from "./internal/progress-fill.js";
import { isProgressNumber } from "./internal/progress-value.js";
import { DangerActionContext } from "./internal/slot-contexts.js";
import { resolveToastLift } from "./internal/toast-lift.js";
import { ProgressRing } from "./internal/progress-ring.js";
import { useSkeletonOpacity } from "./internal/skeleton-pulse.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, glyph, overlayMotion, radius, spacing, spring } from "@hjmds/design-contracts/foundations";
import { resolveControlAccessibleName, } from "@hjmds/design-contracts/behaviors";
import { emptyStateRecipe, noticeRecipe, progressRecipe, resolveDefaultButtonShape, resolveProgressSegments, resolveStatusSurface, resolveToastMaterial, skeletonRecipe, textRecipe, toastRecipe, } from "@hjmds/design-contracts/recipes";
import { resolveResultDescriptor, resultRecipe, } from "@hjmds/design-contracts/components/result";
import { liquidToastRecipe, createToastSession, createToastStore, resolveToastDescriptor, toastBehaviorDefaults, } from "@hjmds/design-contracts/components/toast";
import { createContext, useCallback, useContext, useEffect, useInsertionEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, Keyboard, PanResponder, Platform, Pressable, View, } from "react-native";
import { PressableSurface } from "./internal/pressable-surface.js";
import { resolveSheetOverdrag, sheetDragRecipe } from "@hjmds/design-contracts/components/sheet";
import { resolveOverlayEdgeWidth } from "./internal/overlay-motion.js";
import { buttonRecipe } from "@hjmds/design-contracts/recipes/base";
import { Button, IconButton } from "./actions.js";
import { Text } from "./primitives.js";
import { Badge } from "./data-display.js";
import { useHjmNativeTheme } from "./provider.js";
import X from "lucide-react-native/icons/x";
import Bell from "lucide-react-native/icons/bell";
import Check from "lucide-react-native/icons/check";
import Info from "lucide-react-native/icons/info";
import OctagonAlert from "lucide-react-native/icons/octagon-alert";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ActionRow } from "./internal/action-row.js";
import { EnterRise, ResultEntranceContext } from "./internal/result-entrance.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { keyboardOverlap } from "./internal/keyboard-overlap.js";
import { ScreenHeaderEdgeReporterContext } from "./internal/screen-footer.js";
// Without the front bar the glyph is what carries the tone beside colour, so a Notice draws one by itself; `icon={null}`
// leaves it out.
const noticeToneGlyphs = {
    info: Info,
    success: Check,
    warning: TriangleAlert,
    attention: Bell,
    danger: OctagonAlert,
};
export function Notice({ title, description, tone = noticeRecipe.defaults.tone, appearance = noticeRecipe.defaults.appearance, announcement = "none", icon, renderIcon, action, layoutStyle, ...props }) {
    assertNoRemovedStyleProps("Notice", props, ["style"]);
    const theme = useHjmNativeTheme();
    const toneContract = noticeRecipe.tones[tone];
    const foreground = resolveColorReference(toneContract.foreground, theme.palette);
    const panel = appearance === "panel";
    const announcementText = [title, description].filter(Boolean).join(". ");
    useEffect(() => {
        if (Platform.OS !== "ios" || announcement === "none")
            return;
        AccessibilityInfo.announceForAccessibilityWithOptions(announcementText, {
            queue: announcement === "polite",
        });
    }, [announcement, announcementText]);
    const iconProps = { tone, color: foreground, size: glyph[noticeRecipe.iconSize] };
    const resolvedIcon = icon !== undefined ? icon : renderIcon ? renderIcon(iconProps)
        : panel ? _jsx(LucideGlyph, { icon: noticeToneGlyphs[tone], size: iconProps.size, color: foreground }) : null;
    // The icon box spans the title's rendered first line (token × text scale) so the glyph centers on it at any text
    // scale, like Web's 1lh anchor (2026-10-17 measured audit).
    const titleLineHeight = theme.tokens.typography[noticeRecipe.title.textVariant].lineHeight * theme.textScaling.scale;
    return (_jsx(View, { ...props, accessibilityLiveRegion: announcement, accessibilityRole: announcement === "assertive" ? "alert" : undefined, style: [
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
        ], children: _jsxs(View, { style: { alignItems: "center", flexDirection: "row", flexGrow: 1, flexShrink: 1, flexWrap: "wrap", gap: noticeRecipe.gap, minWidth: 0 }, children: [_jsxs(View, { style: { alignItems: "flex-start", flexBasis: "auto",
                        flexDirection: "row", flexGrow: 1, flexShrink: 1, gap: noticeRecipe.gap, minWidth: action ? `${noticeRecipe.contentMinWidthPercent}%` : 0 }, children: [resolvedIcon === undefined || resolvedIcon === null ? null : (_jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                                alignItems: "center",
                                height: Math.max(glyph[noticeRecipe.iconSize], titleLineHeight),
                                justifyContent: "center",
                                width: glyph[noticeRecipe.iconSize],
                            }, children: resolvedIcon })), _jsxs(View, { style: { flexGrow: 1, flexShrink: 1, gap: noticeRecipe.contentGap, minWidth: 0 }, children: [appearance === "status" ? _jsx(Badge, { label: title, tone: tone, size: "small" }) : _jsx(Text, { style: { color: resolveColorReference(noticeRecipe.title.color, theme.palette), fontWeight: noticeRecipe.title.fontWeight }, variant: noticeRecipe.title.textVariant, children: title }), description ? (_jsx(Text, { style: { color: resolveColorReference(noticeRecipe.description.color, theme.palette) }, variant: noticeRecipe.description.textVariant, children: description })) : null] })] }), action === undefined || action === null ? null : (_jsx(View, { style: { flexShrink: 0, maxWidth: "100%" }, children: _jsx(DangerActionContext.Provider, { value: tone === "danger", children: action }) }))] }) }));
}
export function EmptyState({ title, description, illustration, icon, preview, action, density = emptyStateRecipe.defaults.density, align = "center", announcement = "none", accessibilityLabel, titleRole = "header", layoutStyle, ...props }) {
    assertNoRemovedStyleProps("EmptyState", props, ["style", "illustrationStyle", "titleStyle", "descriptionStyle", "actionStyle"]);
    const theme = useHjmNativeTheme();
    const contentLabel = [title, description].filter(Boolean).join(", ");
    const announcementText = accessibilityLabel ?? [title, description].filter(Boolean).join(". ");
    if (!announcementText) {
        throw new TypeError("EmptyState requires title, description, or accessibilityLabel");
    }
    useEffect(() => {
        if (Platform.OS !== "ios" || announcement === "none")
            return;
        AccessibilityInfo.announceForAccessibilityWithOptions(announcementText, {
            queue: announcement === "polite",
        });
    }, [announcement, announcementText]);
    const usesUpperSpacers = align === "upper" && density !== "compact";
    return (_jsxs(View, { ...props, accessibilityLabel: accessibilityLabel ?? contentLabel, accessible: false, style: [
            {
                alignItems: "center",
                flexGrow: density === "compact" ? 0 : 1,
                gap: emptyStateRecipe.gap,
                justifyContent: align === "center" ? "center" : "flex-start",
                paddingHorizontal: emptyStateRecipe.paddingHorizontal,
                paddingVertical: emptyStateRecipe.density[density].paddingVertical,
            },
            layoutStyle,
        ], children: [announcement === "none" || Platform.OS === "ios" ? null : (_jsx(Text, { accessibilityLabel: announcementText, accessibilityLiveRegion: announcement, accessibilityRole: announcement === "assertive" ? "alert" : undefined, accessible: true, style: { height: 1, opacity: 0, position: "absolute", width: 1 }, children: announcementText })), usesUpperSpacers ? _jsx(View, { accessible: false, style: { flexGrow: 1 } }) : null, preview ? _jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { alignSelf: "stretch", opacity: emptyStateRecipe.preview.opacity, marginBottom: emptyStateRecipe.preview.gap - emptyStateRecipe.gap }, children: preview }) : null, icon ? _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                    width: emptyStateRecipe.icon.plate.size, height: emptyStateRecipe.icon.plate.size, borderRadius: radius.full, alignItems: "center", justifyContent: "center",
                    marginBottom: emptyStateRecipe.icon.plate.gap, backgroundColor: resolveColorReference(emptyStateRecipe.icon.plate.background, theme.palette),
                }, children: icon({ size: glyph[emptyStateRecipe.icon.size], color: resolveColorReference(emptyStateRecipe.icon.color, theme.palette) }) }) : null, illustration ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: [
                    {
                        alignItems: "center",
                        // Larger illustrations own their intrinsic size; icons retain a minimum frame.
                        minHeight: glyph[emptyStateRecipe.icon.size],
                        justifyContent: "center",
                        minWidth: glyph[emptyStateRecipe.icon.size],
                    },
                ], children: illustration })) : null, title === undefined ? null : _jsx(Text, { align: "center", accessibilityRole: titleRole, style: [
                    {
                        color: resolveColorReference(emptyStateRecipe.title.color, theme.palette),
                        fontWeight: emptyStateRecipe.title.fontWeight,
                    },
                ], variant: emptyStateRecipe.title.textVariant, children: title }), description ? (_jsx(Text, { align: "center", style: [
                    {
                        color: resolveColorReference(emptyStateRecipe.description.color, theme.palette),
                    },
                ], variant: emptyStateRecipe.description.textVariant, children: description })) : null, action ? _jsx(View, { style: { alignSelf: "stretch", alignItems: "center", marginTop: emptyStateRecipe.actionGap - emptyStateRecipe.gap }, children: action }) : null, usesUpperSpacers ? _jsx(View, { accessible: false, style: { flexGrow: 3 } }) : null] }));
}
const resultGlyphs = { success: Check, failure: X, info: Info };
/** Terminal flow outcome with platform announcement and canonical actions. */
export function Result({ status, title, description, actions, renderIcon, layoutStyle, ...props }) {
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
    const iconBackgroundColor = resolveColorReference(tone.iconBackground, theme.palette);
    const failureAnnouncement = [result.title, result.description]
        .filter(Boolean)
        .join(". ");
    useEffect(() => {
        if (result.status !== "failure" ||
            failureAnnouncement.length === 0 ||
            Platform.OS !== "ios") {
            return undefined;
        }
        const frame = requestAnimationFrame(() => {
            AccessibilityInfo.announceForAccessibilityWithOptions(failureAnnouncement, { queue: false });
        });
        return () => cancelAnimationFrame(frame);
    }, [failureAnnouncement, result.status]);
    const entrance = useContext(ResultEntranceContext);
    const icon = (_jsx(View, { accessible: false, style: {
            alignItems: "center",
            backgroundColor: iconBackgroundColor,
            borderRadius: theme.tokens.radius.full,
            height: 56,
            justifyContent: "center",
            width: 56,
        }, children: renderIcon ? renderIcon({
            status: result.status,
            color: iconColor,
            backgroundColor: iconBackgroundColor,
        }) : (_jsx(LucideGlyph, { icon: resultGlyphs[result.status], size: glyph[resultRecipe.mark.size], color: iconColor, strokeWidth: resultRecipe.mark.strokeWidth })) }));
    const heading = (_jsx(Text, { accessibilityLiveRegion: result.status === "failure" ? "assertive" : "none", accessibilityRole: "header", align: "center", emphasis: "strong", style: {
            color: resolveColorReference(resultRecipe.title.color, theme.palette),
            maxWidth: 520,
        }, variant: resultRecipe.title.textVariant, children: result.title }));
    const body = result.description ? (_jsx(Text, { align: "center", style: {
            color: resolveColorReference(resultRecipe.description.color, theme.palette),
            maxWidth: 520,
        }, variant: resultRecipe.description.textVariant, children: result.description })) : null;
    return (_jsxs(View, { ...props, style: [
            {
                alignItems: "center",
                gap: resultRecipe.gap,
                paddingHorizontal: resultRecipe.paddingHorizontal,
                paddingVertical: resultRecipe.paddingVertical,
            },
            layoutStyle,
        ], children: [entrance ? _jsx(Animated.View, { style: { opacity: entrance.iconOpacity, transform: [{ scale: entrance.iconScale }] }, children: icon }) : icon, entrance ? _jsx(EnterRise, { progress: entrance.title, distance: entrance.distance, children: heading }) : heading, entrance && body ? _jsx(EnterRise, { progress: entrance.description, distance: entrance.distance, children: body }) : body, result.primaryAction || result.secondaryAction ? (_jsx(View, { style: { alignItems: "center", alignSelf: "stretch", marginTop: spacing.xs }, children: _jsxs(ActionRow, { capped: true, lone: "own", children: [result.secondaryAction ? (_jsx(Button, { accessibilityLabel: result.secondaryAction.accessibilityLabel, onPress: result.secondaryAction.onAction, tone: "secondary", children: result.secondaryAction.label })) : null, result.primaryAction ? (_jsx(Button, { accessibilityLabel: result.primaryAction.accessibilityLabel, onPress: result.primaryAction.onAction, children: result.primaryAction.label })) : null] }) })) : null] }));
}
export function Progress({ value, max = progressRecipe.defaults.max, label, accessibilityLabel, valueText, segments, showValue = progressRecipe.defaults.showValue, accessibilityHint, size = progressRecipe.defaults.size, tone = progressRecipe.defaults.tone, shape = progressRecipe.defaults.shape, children, layoutStyle, testID, }) {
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
    };
    return (_jsxs(View, { accessible: true, accessibilityHint: accessibilityHint, accessibilityLabel: accessibleName, accessibilityRole: "progressbar", accessibilityState: value === undefined ? { busy: true } : undefined, accessibilityValue: {
            min: 0,
            max: 100,
            ...(percentage === undefined ? {} : { now: percentage }),
            ...(resolvedValueText === undefined ? {} : { text: resolvedValueText }),
        }, testID: testID, style: [{ gap: spacing.xs }, layoutStyle], children: [label === undefined ? null : (_jsxs(View, { accessible: false, style: {
                    alignItems: "baseline",
                    direction: theme.environment.direction,
                    flexDirection: "row",
                    gap: spacing.md,
                    justifyContent: "space-between",
                }, children: [_jsx(Text, { variant: "label", style: { flexShrink: 1, minWidth: 0 }, children: label }), !showValue || !resolvedValueText ? null : showsAmount ? (_jsx(Text, { tone: "primary", variant: progressRecipe.value.textVariant, numeric: "tabular", style: {
                            flexShrink: 0, fontWeight: progressRecipe.value.fontWeight,
                            marginTop: -Math.round(amountOverhang * 0.8), marginBottom: -Math.round(amountOverhang * 0.2),
                        }, children: resolvedValueText })) : (_jsx(Text, { tone: "muted", variant: progressRecipe.value.wordedVariant, numeric: "tabular", style: { flexShrink: 0, maxWidth: "70%" }, children: resolvedValueText }))] })), shape === "circular" ? (_jsxs(View, { accessible: false, style: {
                    alignItems: "center",
                    height: progressRecipe.circular.sizes[size],
                    justifyContent: "center",
                    width: progressRecipe.circular.sizes[size],
                }, children: [fraction === undefined ? _jsx(ProgressRing, { ...ring, fraction: 0.25 }) : _jsx(ProgressRingFill, { ...ring, fraction: fraction }), children] })) : segmentFills && fraction !== undefined ? (_jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { flexDirection: "row", direction: theme.environment.direction, gap: progressRecipe.segmented.gap }, children: _jsx(ProgressSegmentFills, { fraction: fraction, count: segmentFills.length, color: fillColor, trackColor: trackColor, height: progressRecipe.sizes[size], radius: theme.tokens.radius[progressRecipe.radius] }) })) : (_jsx(View, { accessible: false, style: [
                    {
                        backgroundColor: trackColor,
                        borderRadius: theme.tokens.radius[progressRecipe.radius],
                        height: progressRecipe.sizes[size],
                        overflow: "hidden",
                    },
                ], children: fraction === undefined
                    ? _jsx(View, { style: { backgroundColor: fillColor, borderRadius: theme.tokens.radius[progressRecipe.fillRadius], height: "100%", width: "30%" } })
                    : _jsx(ProgressBarFill, { fraction: fraction, color: fillColor, height: progressRecipe.sizes[size], radius: theme.tokens.radius[progressRecipe.fillRadius] }) }))] }));
}
export { Spinner } from "./internal/spinner.js";
/**
 * Consumes the same skeletonRecipe as the web renderer. Until 0.10.0 this drew a
 * static View at a fixed height of 16, reading neither the recipe shapes nor its
 * animation, so the two surfaces sharing one contract looked different.
 *
 * width/height/radius stay for callers already on the 0.9 train and win over
 * `shape`. Migration: .changeset/skeleton-pulse-by-default.md
 */
export function Skeleton({ shape = skeletonRecipe.defaults.shape, animated = skeletonRecipe.defaults.animated, lines = skeletonRecipe.defaults.lines, buttonShape, width, height, radius: radiusValue, accessibilityLabel, layoutStyle, }) {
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
    };
    // A labelled skeleton is the region's single busy announcement; an unlabelled one is hidden on both platforms.
    const accessibility = {
        accessibilityLabel,
        accessibilityState: accessibilityLabel ? { busy: true } : undefined,
        accessible: accessibilityLabel !== undefined,
        importantForAccessibility: accessibilityLabel ? "yes" : "no-hide-descendants",
    };
    const lineCount = shape === "text" ? Math.max(1, Math.floor(lines)) : 1;
    if (lineCount > 1) {
        const lineHeight = height ?? shapeSpec.defaultHeight;
        // One pulse on the group keeps the lines in phase.
        return (_jsx(Animated.View, { ...accessibility, style: [{ gap: skeletonRecipe.lines.gap, opacity, width: width ?? "100%" }, layoutStyle], children: Array.from({ length: lineCount }, (_, index) => (_jsx(View, { style: [fill, {
                        height: lineHeight,
                        width: index === lineCount - 1 ? `${skeletonRecipe.lines.lastLineWidthPercent}%` : "100%",
                    }] }, index))) }));
    }
    const resolvedWidth = width ?? (shape === "circle" ? shapeSpec.defaultHeight ?? undefined : "100%");
    const resolvedHeight = height ?? shapeSpec.defaultHeight ?? undefined;
    return (_jsx(Animated.View, { ...accessibility, style: [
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
        ] }));
}
const toastActionAlign = { start: "flex-start", end: "flex-end" };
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
};
// Step dots beside their labels so state never depends on colour alone (WCAG 1.4.1). The spoken message
// already names the running step (resolveToastDescriptor), so the dots are hidden from assistive technology.
function ToastProgressRow({ progress }) {
    const theme = useHjmNativeTheme();
    const contract = toastRecipe.progress;
    return (_jsx(View, { style: { alignItems: "center", columnGap: contract.gap, direction: theme.environment.direction, flexDirection: "row", flexWrap: "wrap", marginTop: spacing.xxs, rowGap: spacing.xxs }, children: progress.steps.map((step, index) => {
            const state = index < progress.current ? "done" : index === progress.current ? "current" : "upcoming";
            return (_jsxs(View, { style: { alignItems: "center", flexDirection: "row", gap: spacing.xxs }, children: [_jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                            backgroundColor: resolveColorReference(state === "upcoming" ? contract.upcomingColor : contract.doneColor, theme.palette),
                            borderRadius: contract.dotSize / 2,
                            height: contract.dotSize,
                            transform: [{ scale: state === "current" ? contract.currentScale : 1 }],
                            width: contract.dotSize,
                        } }), _jsx(Text, { style: {
                            color: resolveColorReference(state === "current" ? contract.currentLabelColor : contract.labelColor, theme.palette),
                            ...(state === "current" ? { fontWeight: textRecipe.emphasis.strong } : {}),
                        }, variant: contract.textVariant, children: step })] }, `${index}-${step}`));
        }) }));
}
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
function ToastSurface({ snapshot, managedMotion = false, announces = true, suspended = false, onDismiss, onAction, onPress, onExitComplete, onPause, onResume, placement, layout = "panel", renderToneIcon, stack, style, }) {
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
    const [motionProgress] = useState(() => new Animated.Value(0));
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
    const height = useRef(toastRecipe.surface.minHeight);
    const swipe = useRef({ enabled: false, edgeDirection, onDismiss, onPause, onResume });
    // The optional presentation has a swipe of its own.
    swipe.current = { enabled: !managedMotion && !suspended && snapshot.phase === "visible", edgeDirection, onDismiss, onPause, onResume };
    const [swipePan] = useState(() => {
        const settle = (velocity) => {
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
                }
                else
                    settle(gesture.vy);
            },
            onPanResponderTerminate: () => settle(0),
            onPanResponderTerminationRequest: () => false,
        });
    });
    useEffect(() => {
        if (managedMotion || snapshot.phase === "queued" || snapshot.phase === "closed")
            return;
        const phase = snapshot.phase === "closing" ? "exit" : "enter";
        const transition = toastRecipe.transition.native[phase];
        const target = phase === "exit" ? 0 : 1;
        // Reduced motion keeps a short fade: the text must not appear from nothing under the reader's finger.
        const duration = suspended ? 0 : theme.environment.reducedMotion ? Math.min(transition.duration, overlayMotion.reduced.duration) : transition.duration;
        motionProgress.stopAnimation();
        if (duration === 0) {
            motionProgress.setValue(target);
            if (phase === "exit")
                exitCompleteRef.current();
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
            if (finished && phase === "exit")
                exitCompleteRef.current();
        });
        return () => animation.stop();
    }, [managedMotion, suspended, motionProgress, snapshot.phase, theme.environment.reducedMotion]);
    useEffect(() => {
        if (!announces || suspended || Platform.OS !== "ios" || snapshot.phase !== "visible")
            return;
        AccessibilityInfo.announceForAccessibilityWithOptions(resolved.announcement, {
            queue: resolved.priority !== "high",
        });
    }, [resolved.announcement, resolved.id, resolved.priority, snapshot.phase, suspended, announces]);
    if (snapshot.phase === "queued" || snapshot.phase === "closed")
        return null;
    const translateY = managedMotion || theme.environment.reducedMotion
        ? 0
        : motionProgress.interpolate({ inputRange: [0, 1], outputRange: [entryOffset, 0] });
    const toneIconProps = { color: accent, mark: tone.mark, size: glyph[toastRecipe.icon.glyph], tone: resolved.tone };
    const renderedToneIcon = renderToneIcon
        ? renderToneIcon(toneIconProps)
        : _jsx(LucideGlyph, { icon: toastToneGlyphs[tone.mark], size: toneIconProps.size, color: toneIconProps.color });
    // First-line anchor (toastRecipe.anchor, 2026-10-17): centre the first copy line on the badge box using the line
    // height Text actually renders (token × the Provider's controlled or OS text scale), so badge/media column, first
    // line and close share one centre and extra lines grow downward. Negative when a large line exceeds the box.
    const firstLineVariant = resolved.title ? toastRecipe.title.textVariant : toastRecipe.description.textVariant;
    const firstLineHeight = theme.tokens.typography[firstLineVariant].lineHeight * theme.textScaling.scale;
    const firstLineInset = (toastRecipe.anchor.blockSize - firstLineHeight) / 2;
    const closeControl = _jsx(IconButton, { label: resolved.closeLabel, onBlur: resumeFocus, onFocus: pauseFocus, onPress: () => onDismiss("close-action"), 
        // The 44 target overhangs: block so it centres on the anchor without stretching the row, inline-end so the glyph
        // (not the hit area) ends at the md padding edge like the badge's start inset (toastRecipe.close).
        layoutStyle: { marginVertical: -toastRecipe.close.blockOverhang, marginEnd: -toastRecipe.close.inlineOverhang }, children: _jsx(LucideGlyph, { icon: X, size: glyph[toastRecipe.close.glyph], color: material.close }) });
    const edgeWidth = managedMotion || lifted ? 0 : resolveOverlayEdgeWidth(toastRecipe.surface, theme.environment.theme, surfaceShadow.opacity > 0);
    return (_jsxs(Animated.View, { ...(managedMotion ? {} : swipePan.panHandlers), onLayout: event => { height.current = event.nativeEvent.layout.height; }, accessible: false, onTouchCancel: () => onResume("pointer"), onTouchEnd: () => onResume("pointer"), onTouchStart: () => onPause("pointer"), style: [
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
        ], children: [press ? (
            // A sibling hit surface lets text/media/padding activate the card while the
            // explicit controls stay separate accessibility targets. Liquid's parent
            // PanResponder can cancel this Pressable when it claims an upward swipe.
            _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: press.accessibilityLabel, ...(expand ? { accessibilityState: { expanded: false } } : { accessibilityHint: resolved.announcement }), disabled: snapshot.phase !== "visible" || suspended, onPress: press.onPress, onFocus: () => { setPressFocused(true); pauseFocus(); }, onBlur: () => { setPressFocused(false); resumeFocus(); }, style: ({ pressed }) => ({
                    position: "absolute", top: 0, bottom: 0, start: 0, end: 0,
                    borderRadius: surfaceRadius,
                    borderWidth: pressFocused || pressed ? toastRecipe.states.focus.width : 0,
                    borderColor: resolveColorReference(toastRecipe.states.focus.color, theme.palette),
                }) })) : null, !announces || Platform.OS === "ios" ? null : (_jsx(Text, { accessibilityLabel: resolved.announcement, accessibilityLiveRegion: resolved.priority === "high" ? "assertive" : "polite", accessibilityRole: resolved.priority === "high" ? "alert" : undefined, accessible: true, style: { height: 1, opacity: 0, position: "absolute", width: 1 }, children: resolved.announcement })), _jsxs(View, { pointerEvents: press ? "box-none" : "auto", ...(stack ? { onLayout: (event) => stack.onMeasure(event.nativeEvent.layout.height + 2 * (toastRecipe.surface.padding.block + edgeWidth)) } : {}), style: {
                    opacity: covered ? 0 : 1,
                    // Start-aligned so a multi-line or large-text toast keeps its badge beside the title (Web does the same).
                    alignItems: "flex-start",
                    direction: theme.environment.direction,
                    flexDirection: "row",
                    gap: toastRecipe.surface.gap,
                }, children: [resolved.media !== null ? (
                    // Product media replaces the tone badge in the same column; it is decorative, the copy carries meaning.
                    _jsx(View, { pointerEvents: press ? "none" : "auto", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                            alignItems: "center",
                            borderRadius: theme.tokens.radius.full,
                            flexShrink: 0,
                            height: toastRecipe.media.size,
                            justifyContent: "center",
                            overflow: "hidden",
                            width: toastRecipe.media.size,
                        }, children: resolved.media })) : resolved.title || !showsToneGlyph || renderedToneIcon === undefined ? null : (_jsx(View, { pointerEvents: press ? "none" : "auto", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                            alignItems: "center",
                            backgroundColor: "transparent",
                            borderRadius: theme.tokens.radius[toastRecipe.icon.badgeRadius],
                            flexShrink: 0,
                            height: toastRecipe.icon.badgeDiameter,
                            justifyContent: "center",
                            width: toastRecipe.icon.badgeDiameter,
                        }, children: renderedToneIcon })), _jsxs(View, { pointerEvents: press ? "box-none" : "auto", style: { flex: 1, gap: toastRecipe.content.gap, minHeight: toastRecipe.anchor.blockSize, minWidth: 0 }, children: [_jsxs(View, { pointerEvents: press ? "none" : "auto", style: { gap: toastRecipe.content.gap, marginTop: firstLineInset }, children: [resolved.title ? (_jsx(Text, { style: {
                                            color: material.foreground,
                                            fontWeight: toastRecipe.title.fontWeight,
                                        }, variant: toastRecipe.title.textVariant, children: resolved.title })) : null, _jsx(Text, { style: { color: resolved.title ? material.secondary : material.foreground }, variant: toastRecipe.description.textVariant, children: resolved.description }), resolved.progress ? _jsx(ToastProgressRow, { progress: resolved.progress }) : null] }), resolved.action && !row ? (
                            // 1.10.0 tinted pill; 1.20 panel: under the copy at the start edge (toastRecipe.action.align).
                            _jsx(PressableSurface, { press: "control", accessibilityLabel: resolved.action.accessibilityLabel, accessibilityRole: "button", onBlur: resumeFocus, onFocus: pauseFocus, onPress: onAction, style: ({ pressed }) => ({
                                    alignItems: "center",
                                    alignSelf: toastActionAlign[toastRecipe.action.align],
                                    backgroundColor: actionBackground,
                                    borderRadius: theme.tokens.radius[toastRecipe.action.radius],
                                    justifyContent: "center",
                                    marginTop: spacing.xs,
                                    minHeight: toastRecipe.action.minHeight,
                                    opacity: pressed ? toastRecipe.states.pressedOpacity : 1,
                                    paddingHorizontal: toastRecipe.action.paddingHorizontal,
                                }), children: _jsx(Text, { fontRole: "ui", style: {
                                        color: resolveColorReference(toastRecipe.action.color, theme.palette),
                                        fontWeight: toastRecipe.action.fontWeight,
                                    }, variant: toastRecipe.action.textVariant, children: resolved.action.label }) })) : null] }), resolved.action && row ? (
                    // Row anatomy: a brand text button on the copy row. The 44 target overhangs the 32 anchor like the close
                    // button, so it centres on the first line without making the one-line toast taller.
                    _jsx(PressableSurface, { press: "control", accessibilityLabel: resolved.action.accessibilityLabel, accessibilityRole: "button", onBlur: resumeFocus, onFocus: pauseFocus, onPress: onAction, style: ({ pressed }) => ({
                            alignItems: "center",
                            flexShrink: 0,
                            justifyContent: "center",
                            marginVertical: -toastRecipe.close.blockOverhang,
                            minHeight: toastRecipe.action.minHeight,
                            minWidth: toastRecipe.action.minHeight,
                            opacity: pressed ? toastRecipe.states.pressedOpacity : 1,
                            paddingHorizontal: spacing.xs,
                        }), children: _jsx(Text, { fontRole: "ui", numberOfLines: 1, style: {
                                color: resolveColorReference(toastRecipe.action.color, theme.palette),
                                fontWeight: toastRecipe.action.fontWeight,
                            }, variant: toastRecipe.action.textVariant, children: resolved.action.label }) })) : null, showsClose ? closeControl : null] })] }));
}
/** One Native toast driven by the same exactly-once session as a queued region. */
export function Toast({ descriptor, onDismiss, placement = toastRecipe.defaults.placement, layout = "panel", renderToneIcon, layoutStyle, }) {
    const descriptorRef = useRef(descriptor);
    const additionalDismissRef = useRef(onDismiss);
    descriptorRef.current = descriptor;
    additionalDismissRef.current = onDismiss;
    const decorate = useCallback((next) => ({
        ...next,
        onDismiss: (reason) => {
            descriptorRef.current.onDismiss?.(reason);
            additionalDismissRef.current?.(reason);
        },
    }), []);
    const [session] = useState(() => {
        const created = createToastSession(decorate(descriptor));
        created.show();
        return created;
    });
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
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
        return () => { queueMicrotask(() => { if (mountGeneration.current === generation)
            session.interrupt(); }); };
    }, [session]);
    useEffect(() => {
        if (snapshot.timer.status !== "running" || snapshot.timer.remainingMs === null)
            return;
        lastTime.current = performance.now();
        const timeout = setTimeout(flushTime, snapshot.timer.remainingMs);
        return () => clearTimeout(timeout);
    }, [flushTime, snapshot.timer.remainingMs, snapshot.timer.status]);
    const completeDismiss = (reason) => {
        session.dismiss(reason);
    };
    return (_jsx(ToastSurface, { onAction: () => {
            session.invokeAction();
        }, onPress: () => { session.invokePress(); }, onDismiss: completeDismiss, onExitComplete: () => session.completeExit(), onPause: (reason) => { flushTime(); session.pause(reason); }, onResume: (reason) => { flushTime(); session.resume(reason); }, placement: placement, layout: layout, ...(renderToneIcon === undefined ? {} : { renderToneIcon }), snapshot: snapshot, style: [layoutStyle] }));
}
const ToastRegionContext = createContext(null);
/**
 * How far the keyboard covers the region's bottom edge, measured as useKeyboardAvoidanceHost does: a region that ends
 * above a tab bar, or that a resized Android window already shortened, must not add the full keyboard height
 * (2026-12-23 B-14). That hook itself is not used because it carries what a screen needs and a toast region does not: the
 * motion of a footer and a body, and the claims of nested regions. Toasts only stand above the keyboard once it is there.
 */
function useToastKeyboardOverlap(region, enabled) {
    const [overlap, setOverlap] = useState(0);
    const keyboard = useRef(null);
    const remeasure = useCallback(() => {
        const shown = keyboard.current;
        if (!shown) {
            setOverlap(0);
            return;
        }
        if (shown.screenY === undefined || !region.current?.measureInWindow) {
            setOverlap(Math.max(0, shown.height));
            return;
        }
        region.current.measureInWindow((_x, y, _width, height) => {
            // The keyboard may have hidden while the measurement was on its way.
            if (keyboard.current === shown)
                setOverlap(keyboardOverlap(shown, y + height));
        });
    }, [region]);
    useEffect(() => {
        if (!enabled) {
            keyboard.current = null;
            setOverlap(0);
            return;
        }
        const shown = Keyboard.addListener("keyboardDidShow", (event) => { keyboard.current = event.endCoordinates; remeasure(); });
        const hidden = Keyboard.addListener("keyboardDidHide", () => { keyboard.current = null; remeasure(); });
        return () => { shown.remove(); hidden.remove(); };
    }, [enabled, remeasure]);
    return { overlap: enabled ? overlap : 0, remeasure };
}
function assertNonNegativeOffset(value, field) {
    if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`ToastRegion ${field} must be non-negative`);
    }
}
function snapshotDescriptor(snapshot) {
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
function allToastSnapshots(snapshot) {
    return [...snapshot.visible, ...snapshot.queued];
}
function PresentedToast({ adapter, width, availableHeight, windowOrigin, ...props }) {
    // Updating a job's copy must not replay its entrance or replace its presentation mid-session.
    const [enhanced] = useState(() => props.snapshot.descriptor.presentation === "liquid");
    const selected = enhanced ? adapter : undefined;
    const enabled = selected !== undefined;
    const callbacks = useRef(props);
    callbacks.current = props;
    useLayoutEffect(() => {
        if (enabled)
            callbacks.current.onPause("presentation");
        else
            callbacks.current.onResume("presentation");
    }, [enabled]);
    const announcement = props.snapshot.descriptor;
    const lastAnnouncement = useRef(undefined);
    useEffect(() => {
        if (props.suspended || props.snapshot.phase !== "visible" || Platform.OS !== "ios")
            return;
        const key = `${announcement.id}:${announcement.priority}:${announcement.announcement}`;
        if (lastAnnouncement.current === key)
            return;
        lastAnnouncement.current = key;
        AccessibilityInfo.announceForAccessibilityWithOptions(announcement.announcement, { queue: announcement.priority !== "high" });
    }, [announcement.announcement, announcement.priority, props.snapshot.phase, props.suspended]);
    const announcer = Platform.OS === "ios" || props.suspended ? null : _jsx(Text, { accessibilityLabel: announcement.announcement, accessibilityLiveRegion: announcement.priority === "high" ? "assertive" : "polite", accessible: true, style: { height: 1, opacity: 0, position: "absolute", width: 1 }, children: announcement.announcement });
    const fallback = _jsx(ToastSurface, { ...props, announces: false });
    if (!selected)
        return _jsxs(_Fragment, { children: [announcer, fallback] });
    const Surface = selected.Surface;
    return _jsxs(_Fragment, { children: [announcer, _jsx(Surface, { anchor: selected.anchor, snapshot: props.snapshot, width: width, availableHeight: availableHeight, ...(windowOrigin === undefined ? {} : { windowOrigin }), suspended: props.suspended ?? false, body: _jsx(ToastSurface, { ...props, announces: false, managedMotion: true }), fallback: fallback, onPause: props.onPause, onResume: props.onResume, onDismiss: props.onDismiss, onExitComplete: props.onExitComplete })] });
}
/** Moves one toast of a region to its place in the stack or the list. A leaving toast has no place: it stays where it was. */
function ToastSlot({ place, inFlow, bottom, order, align, children }) {
    const reducedMotion = useHjmNativeTheme().environment.reducedMotion;
    const last = useRef({ offset: 0, scale: 1, covered: false });
    if (place)
        last.current = place;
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
    return (_jsx(Animated.View, { pointerEvents: covered ? "none" : "box-none", accessibilityElementsHidden: covered, importantForAccessibility: covered ? "no-hide-descendants" : "auto", style: [
            { alignItems: align, alignSelf: "stretch", transform: [{ translateY: motion.offset }, { scale: motion.scale }], transformOrigin: bottom ? "top" : "bottom", zIndex: order },
            inFlow ? null : { position: "absolute", start: 0, end: 0, ...(bottom ? { bottom: 0 } : { top: 0 }) },
        ], children: children(covered) }));
}
/** Bounded FIFO region with one clock, app-state pause and teardown interruption. */
export function ToastRegion({ presentationAdapter, occluded = false, children, accessibilityLabel, toasts, defaultToasts = [], onToastsChange, 
// The liquid presentation draws one toast.
maxVisible = presentationAdapter ? 1 : toastBehaviorDefaults.maxVisible, maxQueued = toastBehaviorDefaults.maxQueued, duplicatePolicy = toastBehaviorDefaults.duplicatePolicy, timerUpdatePolicy = toastBehaviorDefaults.timerUpdatePolicy, overflowPolicy = toastBehaviorDefaults.overflowPolicy, placement = toastRecipe.defaults.placement, safeAreaInsets = {}, avoidKeyboard = true, keyboardOffset = 0, topOffset = 0, clearScreenHeaders = false, layout = "panel", renderToneIcon, layoutStyle, }) {
    if (presentationAdapter && (presentationAdapter.kind !== "liquid" || placement !== "top" || maxVisible !== 1)) {
        throw new TypeError("Liquid Toast requires top placement and maxVisible=1");
    }
    defaultToasts.forEach(resolveToastDescriptor);
    toasts?.forEach(resolveToastDescriptor);
    const [store] = useState(() => createToastStore({
        maxVisible,
        maxQueued,
        duplicatePolicy,
        timerUpdatePolicy,
        overflowPolicy,
    }));
    const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    const lastTime = useRef(performance.now());
    // False before the first commit, and while an Activity or a suspended child hides the region.
    const shown = useRef(false);
    const flushTime = useCallback(() => {
        // Time counts while the toasts can be seen. The way back onto the screen starts it anew.
        if (!shown.current)
            return;
        const now = performance.now();
        const elapsed = Math.max(0, now - lastTime.current);
        lastTime.current = now;
        // Settle before publish/pause/resume, otherwise frequent updates reset the deadline.
        if (elapsed > 0)
            store.advanceTime(elapsed);
    }, [store]);
    const [appActive, setAppActive] = useState(AppState.currentState === "active");
    // Toasts size against the screen they float over: the nearest OverlayRegion inside one (a mini-app body under the
    // host's bar), the window otherwise (2026-12-08). `y` is that screen's window-space top.
    const viewport = useRegionViewport();
    const viewportRef = useRef(null);
    const [viewportWidth, setViewportWidth] = useState(null);
    const [windowOrigin, setWindowOrigin] = useState();
    const rawDescriptors = useRef(new Map());
    const initialDescriptors = useRef(toasts === undefined ? defaultToasts : []);
    const onToastsChangeRef = useRef(onToastsChange);
    onToastsChangeRef.current = onToastsChange;
    const theme = useHjmNativeTheme();
    const placementContract = toastRecipe.placements[placement];
    const bottomPlacement = placementContract.blockEdge === "bottom";
    const regionRef = useRef(null);
    const { overlap: keyboardOverlap, remeasure: remeasureKeyboard } = useToastKeyboardOverlap(regionRef, avoidKeyboard && bottomPlacement);
    // Window-space bottom edges of the headers of the ScreenLayouts inside a top region, by screen
    // (ScreenHeaderEdgeReporterContext). The lowest one, made relative to this region's own window top, is the top chrome
    // the toasts start under; it is compared with the safe area and `topOffset`, so a screen without a header, or a header
    // above product chrome passed as `topOffset`, still clears both.
    const headerEdges = useRef(new Map());
    const [headerEdge, setHeaderEdge] = useState(0);
    const reportHeaderEdge = useMemo(() => (key, windowBottom) => {
        if (Number.isFinite(windowBottom) && windowBottom > 0)
            headerEdges.current.set(key, windowBottom);
        else
            headerEdges.current.delete(key);
        const lowest = Math.max(0, ...headerEdges.current.values());
        setHeaderEdge(current => current === lowest ? current : lowest);
    }, []);
    const [regionTop, setRegionTop] = useState(null);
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
            if (!ids.has(id))
                rawDescriptors.current.delete(id);
        }
    }, [store]);
    const emitChange = useCallback(() => {
        pruneRaw();
        const next = allToastSnapshots(store.getSnapshot()).map((entry) => rawDescriptors.current.get(entry.descriptor.id) ?? snapshotDescriptor(entry));
        onToastsChangeRef.current?.(next);
    }, [pruneRaw, store]);
    const completeExit = useCallback((id) => {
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
    const appliedToasts = useRef(undefined);
    /**
     * Makes the store hold the product's latest list. Also before the store is asked anything: what the product is told
     * starts from the whole list, and no effect brings a hidden region a new one. On screen it is the list of the toasts
     * that are seen: a transition renders its own ahead, and for as long as it is suspended that one took the toast away
     * from under the finger pressing it (2026-12-24 review).
     */
    const catchUp = useCallback((next = shown.current ? committedToasts.current : renderedToasts.current) => {
        if (next === undefined || next === appliedToasts.current)
            return;
        appliedToasts.current = next;
        const nextIds = new Set(next.map((descriptor) => descriptor.id));
        for (const descriptor of next) {
            if (rawDescriptors.current.get(descriptor.id) !== descriptor) {
                rawDescriptors.current.set(descriptor.id, descriptor);
                store.publish(descriptor);
            }
        }
        for (const entry of allToastSnapshots(store.getSnapshot())) {
            if (!nextIds.has(entry.descriptor.id))
                store.dismiss(entry.descriptor.id, "programmatic");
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
            if (finishClosing())
                emitChange();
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
            queueMicrotask(() => { if (!mounted.current)
                store.dispose(); });
        };
    }, [store]);
    const hasSeededDefaults = useRef(false);
    useEffect(() => {
        if (hasSeededDefaults.current)
            return;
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
        const updateWindowPause = (state) => {
            flushTime();
            setAppActive(state === "active");
            if (state === "active")
                store.resumeAll("window");
            else
                store.pauseAll("window");
        };
        updateWindowPause(AppState.currentState);
        const subscription = AppState.addEventListener("change", updateWindowPause);
        return () => subscription.remove();
    }, [store, flushTime]);
    useLayoutEffect(() => {
        flushTime();
        if (occluded)
            store.pauseAll("occlusion");
        else
            store.resumeAll("occlusion");
    }, [occluded, store, flushTime]);
    useEffect(() => {
        const running = snapshot.visible
            .flatMap(({ timer }) => (timer.status === "running" ? timer.remainingMs : timer.standRemainingMs) ?? []);
        if (running.length === 0)
            return;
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
    const ask = useCallback((question, tells) => {
        flushTime();
        catchUp();
        const before = finishClosing();
        const answer = question();
        const after = finishClosing();
        if (before || after || tells(answer))
            emitChange();
        return answer;
    }, [catchUp, emitChange, finishClosing, flushTime]);
    const publish = useCallback((descriptor) => ask(() => {
        rawDescriptors.current.set(descriptor.id, descriptor);
        const result = store.publish(descriptor);
        pruneRaw();
        return result;
        // The list of a region that is over is the product's again.
    }, result => !(result.outcome === "ignored" && result.reason === "disposed")), [ask, pruneRaw, store]);
    const dismiss = useCallback((id, reason = "programmatic") => ask(() => store.dismiss(id, reason), changed => changed), [ask, store]);
    const invokePress = useCallback((id) => ask(() => store.invokePress(id), () => false), [ask, store]);
    const invokeAction = useCallback((id) => ask(() => store.invokeAction(id), () => false), [ask, store]);
    const pause = useCallback((id, reason = "programmatic") => ask(() => store.pause(id, reason), () => false), [ask, store]);
    const resume = useCallback((id, reason = "programmatic") => ask(() => store.resume(id, reason), () => false), [ask, store]);
    // useToastRegion() hands this object to consumers, who list it as an effect/callback dependency. A fresh literal
    // per render made every region render look like a new controller, and a Utilverse consumer reloaded in a loop
    // (2026-12-08). It depends only on the store-bound callbacks, so it stays the same for the region's lifetime.
    const controller = useMemo(() => ({ publish, dismiss, pause, resume }), [publish, dismiss, pause, resume]);
    // The newest toast lies in front. A leaving one has no place any more, so the next comes forward at once.
    const live = snapshot.visible.filter((entry) => entry.phase === "visible").map((entry) => entry.descriptor.id).reverse();
    const [expanded, setExpanded] = useState(false);
    // Any touch on an open list starts its reading time anew.
    const [touches, setTouches] = useState(0);
    const [heights, setHeights] = useState({});
    const measure = useCallback((id, height) => {
        setHeights(current => current[id] === height ? current : { ...current, [id]: height });
    }, []);
    const expand = useCallback(() => {
        flushTime();
        store.pauseAll("stack");
        setExpanded(true);
    }, [flushTime, store]);
    const stacked = live.length > 1;
    useEffect(() => {
        if (!expanded)
            return;
        const fold = () => {
            flushTime();
            store.resumeAll("stack");
            setExpanded(false);
        };
        if (!stacked) {
            fold();
            return;
        }
        const timeout = setTimeout(fold, toastRecipe.stack.readingMs);
        return () => clearTimeout(timeout);
    }, [expanded, flushTime, stacked, store, touches]);
    const open = expanded && stacked;
    const heightOf = (id) => heights[id] ?? toastRecipe.surface.minHeight;
    const frontHeight = live[0] === undefined ? 0 : heightOf(live[0]);
    const listHeight = live.reduce((total, id) => total + heightOf(id) + toastRecipe.viewport.gap, -toastRecipe.viewport.gap);
    const placeOf = (id) => {
        const depth = live.indexOf(id);
        if (depth < 0)
            return null;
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
    return (_jsx(ToastRegionContext.Provider, { value: controller, children: _jsxs(View, { ref: regionRef, onLayout: bottomPlacement ? remeasureKeyboard : () => regionRef.current?.measureInWindow?.((_x, y) => setRegionTop(y)), style: [{ flex: hasChildren ? 1 : undefined }, layoutStyle], children: [_jsx(ScreenHeaderEdgeReporterContext.Provider, { value: bottomPlacement || !clearScreenHeaders ? null : reportHeaderEdge, children: children }), _jsx(View, { ref: viewportRef, onLayout: event => {
                        setViewportWidth(event.nativeEvent.layout.width);
                        viewportRef.current?.measureInWindow?.((x, y) => setWindowOrigin(previous => previous?.x === x && previous?.y === y ? previous : { x, y }));
                    }, accessibilityLabel: accessibilityLabel, accessibilityElementsHidden: suspended, importantForAccessibility: suspended ? "no-hide-descendants" : "auto", pointerEvents: suspended ? "none" : "box-none", style: {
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
                    }, children: snapshot.visible.map((entry, order) => {
                        const id = entry.descriptor.id;
                        return (_jsx(ToastSlot, { place: placeOf(id), inFlow: live.length > 0 ? live[0] === id : order === snapshot.visible.length - 1, bottom: bottomPlacement, order: order, align: inlineAlignment, children: covered => (_jsx(PresentedToast, { adapter: presentationAdapter, width: width, availableHeight: availableHeight, windowOrigin: windowOrigin, suspended: suspended, onAction: () => invokeAction(id), onPress: () => invokePress(id), onDismiss: (reason) => dismiss(id, reason), onExitComplete: () => completeExit(id), onPause: (reason) => { setTouches(count => count + 1); controller.pause(id, reason); }, onResume: (reason) => { controller.resume(id, reason); }, placement: placement, layout: layout, ...(renderToneIcon === undefined ? {} : { renderToneIcon }), stack: { covered, frontHeight, onExpand: stacked && !open && live[0] === id ? expand : undefined, onMeasure: height => measure(id, height) }, snapshot: entry })) }, id));
                    }).reverse() })] }) }));
}
export function useToastRegion() {
    const controller = useContext(ToastRegionContext);
    if (controller === null)
        throw new Error("useToastRegion must be used inside ToastRegion");
    return controller;
}
// ActivityChip is a feedback-category status trigger (its panel is the Toast in this module). Also exported here so
// apps can import it from an existing subpath: Next dev with HJM_LOCAL_SOURCE rejected the new ./activity-chip
// subpath before aliasing because the installed release lacks it (BurnTok 2026-10-10).
export { ActivityChip } from "./activity-chip.js";
export { PendingContent } from "./internal/pending-content.js";
//# sourceMappingURL=feedback.js.map
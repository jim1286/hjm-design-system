import { emptyStateRecipe, noticeRecipe, skeletonRecipe, type NoticeTone as ContractNoticeTone, type ProgressShape, type ProgressSize, type ProgressTone, type ToastPlacement, type ToastTone, type ToastToneMark } from "@hjmds/design-contracts/recipes";
import { type ResultDescriptor, type ResultStatus } from "@hjmds/design-contracts/components/result";
import { type ToastDescriptor, type ToastDismissReason, type ToastDuplicatePolicy, type ToastOverflowPolicy, type ToastPauseReason, type ToastPublishResult, type ToastTimerUpdatePolicy } from "@hjmds/design-contracts/components/toast";
import { type ReactNode } from "react";
import { type ViewProps, type ViewStyle } from "react-native";
import type { ToastPresentationAdapter } from "./internal/toast-presentation.js";
import { type ButtonShape } from "@hjmds/design-contracts/recipes/base";
export type { ToastPresentationAdapter } from "./internal/toast-presentation.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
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
export declare function Notice({ title, description, tone, appearance, announcement, icon, renderIcon, action, layoutStyle, ...props }: NoticeProps): import("react").JSX.Element;
export type EmptyStateAlign = "center" | "upper";
export type EmptyStateProps = Omit<ViewProps, "children" | "style"> & Readonly<{
    title?: string;
    description?: string;
    /** Product artwork at its own size. For a Lucide glyph pass `icon` instead. */
    illustration?: ReactNode;
    /** One glyph on the shared pale brand disc; gets its size and colour from HJM (`<Icon>` or a Lucide component). */
    icon?: (glyph: Readonly<{
        size: number;
        color: string;
    }>) => ReactNode;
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
export declare function EmptyState({ title, description, illustration, icon, preview, action, density, align, announcement, accessibilityLabel, titleRole, layoutStyle, ...props }: EmptyStateProps): import("react").JSX.Element;
export type ResultIconRenderProps = Readonly<{
    status: ResultStatus;
    color: string;
    backgroundColor: string;
}>;
export type ResultProps = Omit<ViewProps, "children" | "style"> & ResultDescriptor & Readonly<{
    renderIcon?: (props: ResultIconRenderProps) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Terminal flow outcome with platform announcement and canonical actions. */
export declare function Result({ status, title, description, actions, renderIcon, layoutStyle, ...props }: ResultProps): import("react").JSX.Element;
type ProgressName = Readonly<{
    label: string;
    accessibilityLabel?: string;
}> | Readonly<{
    label?: never;
    accessibilityLabel: string;
}>;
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
export declare function Progress({ value, max, label, accessibilityLabel, valueText, segments, showValue, accessibilityHint, size, tone, shape, children, layoutStyle, testID, }: ProgressProps): import("react").JSX.Element;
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
export declare function Skeleton({ shape, animated, lines, buttonShape, width, height, radius: radiusValue, accessibilityLabel, layoutStyle, }: SkeletonProps): import("react").JSX.Element;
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
/** One Native toast driven by the same exactly-once session as a queued region. */
export declare function Toast({ descriptor, onDismiss, placement, layout, renderToneIcon, layoutStyle, }: ToastProps): import("react").JSX.Element;
export type ToastRegionController = Readonly<{
    /** Queues a toast; the same name as the Web `useToast().publish` and the contract store. */
    publish: (descriptor: ToastDescriptor) => ToastPublishResult;
    dismiss: (id: string, reason?: ToastDismissReason) => boolean;
    pause: (id: string, reason?: ToastPauseReason) => boolean;
    resume: (id: string, reason?: ToastPauseReason) => boolean;
}>;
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
/** Bounded FIFO region with one clock, app-state pause and teardown interruption. */
export declare function ToastRegion({ presentationAdapter, occluded, children, accessibilityLabel, toasts, defaultToasts, onToastsChange, maxVisible, maxQueued, duplicatePolicy, timerUpdatePolicy, overflowPolicy, placement, safeAreaInsets, avoidKeyboard, keyboardOffset, topOffset, clearScreenHeaders, layout, renderToneIcon, layoutStyle, }: ToastRegionProps): import("react").JSX.Element;
export declare function useToastRegion(): ToastRegionController;
export { ActivityChip, type ActivityChipProps } from "./activity-chip.js";
export { PendingContent, type PendingContentProps } from "./internal/pending-content.js";
//# sourceMappingURL=feedback.d.ts.map
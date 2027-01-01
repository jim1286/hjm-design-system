import { type PressMotion } from "./internal/pressable-surface.js";
import { type AvatarFallbackContext } from "@hjmds/design-contracts/avatar-fallback";
import { type TextVariant } from "@hjmds/design-contracts/foundations";
import { type DescriptionListDescriptor } from "@hjmds/design-contracts/components/description-list";
import { type ResolvedStatisticDescriptor, type StatisticDescriptor, type StatisticGroupDescriptor } from "@hjmds/design-contracts/components/statistic";
import { type TagTone as ContractTagTone, type TagVariant } from "@hjmds/design-contracts/components/tag";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type CardTextSize } from "@hjmds/design-contracts/components/card";
import { type ImageDescriptor, type ImageFit, type ImageLoadStatus, type ResolvedImageDescriptor } from "@hjmds/design-contracts/components/image";
import { type ComposeTimelineAccessibleName, type ResolvedTimelineItemDescriptor, type TimelineItemDescriptor } from "@hjmds/design-contracts/components/timeline";
import { type AvatarFrame, type AvatarShape, type AvatarSize, type CornerAccessoryPlacement } from "@hjmds/design-contracts/recipes";
import { listRecipe, listRowRecipe, statisticRecipe, type AccordionDensity, type BadgeAdornmentContext, type BadgeSize, type BadgeTone, type BadgeVariant as ContractBadgeVariant, type CounterBadgeSize, type CounterBadgeTone, type CounterBadgeVariant, type DividerLineStyle, type BadgeCategoryColor, type ListRowDensity, type ListRowLeadingShape, type ListRowTrailingAccessory, type ListRowTextSize, type StatisticDensity, type StatisticPresentation } from "@hjmds/design-contracts/recipes";
import { type ComponentRef, type ReactNode, type Ref } from "react";
import { View, type ImageProps as NativeImageProps, type ImageSourcePropType, type ImageStyle, type PressableProps, type StyleProp, type TextStyle, type ViewProps } from "react-native";
import { type SurfacePadding, type SurfaceProps } from "./primitives.js";
export type StatusTone = BadgeTone;
export type BadgeVariant = ContractBadgeVariant;
export type BadgeProps = Omit<ViewProps, "accessibilityLabel" | "accessible" | "children" | "style"> & Readonly<{
    label: string | number;
    tone?: StatusTone;
    /**
     * Product classification color per theme (series, grade…) in place of `tone`. HJM keeps the frame and picks the
     * label ink; a color whose label cannot reach AA 4.5 throws instead of rendering unreadable.
     */
    categoryColor?: BadgeCategoryColor;
    size?: BadgeSize;
    variant?: BadgeVariant;
    leading?: ReactNode | ((context: BadgeAdornmentContext) => ReactNode);
    trailing?: ReactNode | ((context: BadgeAdornmentContext) => ReactNode);
    accessibilityLabel?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Badge({ label, tone: toneProp, categoryColor, size, variant, leading, trailing, accessibilityLabel, layoutStyle, ...props }: BadgeProps): import("react").JSX.Element;
export type TagTone = ContractTagTone;
export type TagProps = Omit<ViewProps, "accessibilityLabel" | "accessible" | "children" | "style"> & Readonly<{
    children: string;
    tone?: TagTone;
    variant?: TagVariant;
    accessibilityLabel?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Tag({ children, tone, variant, accessibilityLabel, layoutStyle, ...props }: TagProps): import("react").JSX.Element;
export type CardProps = Omit<SurfaceProps, "children" | "padding"> & Readonly<{
    children?: ReactNode;
    title?: ReactNode;
    description?: ReactNode;
    /**
     * Most lines the title takes before ending in an ellipsis, as ListRow's. A `title` is drawn inside HJM's own text, so
     * a line limit on a Text passed as the title does nothing. Omit to wrap freely.
     */
    titleLines?: number;
    /** `large`: title and description one type step up (cardRecipe.textSizes). Default `regular`. */
    textSize?: CardTextSize;
    leading?: ReactNode;
    /** Independent identity destination, outside the card activation host. */
    leadingAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    media?: ReactNode;
    /** Decorative artwork behind the shared body/actions; its host determines the available height. */
    backgroundMedia?: ReactNode;
    /** Platform gesture/accessibility host behind content. Requires backgroundMedia; never put metadata/actions here. */
    backgroundInteraction?: ReactNode;
    /** Non-interactive cover classification at the shared top/end inset. Requires backgroundMedia. */
    mediaBadges?: ReactNode;
    badges?: ReactNode;
    /** Corner labels float above content without changing card height; keep their copy short. */
    badgesPlacement?: "body" | "corner";
    /** Centre short metadata beneath artwork without product-owned badge layout. */
    badgesAlign?: "start" | "center";
    /** Activate only the passive cover; other card content/actions keep independent targets. */
    mediaAction?: Readonly<{
        label: string;
        onActivate(): void;
        icon?: (context: Readonly<{
            color: string;
            size: number;
        }>) => ReactNode;
    }>;
    actions?: ReactNode;
    /** Independent commands at the header end; never nested in whole-card activation. */
    headerActions?: ReactNode;
    selected?: boolean;
    /**
     * Whole-card activation. With `actions`, media and body become one Pressable and the actions row stays a sibling,
     * so each action is its own accessible target (an accessible Pressable would swallow nested buttons for screen
     * readers). Keep other children passive.
     */
    onActivate?: () => void;
    disabled?: boolean;
    /** Press response of a whole-card target. `none` keeps the fade and drops the shrink. */
    pressMotion?: PressMotion;
    padding?: SurfacePadding;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Card({ children, title, description, titleLines, textSize, leading, leadingAction, media, backgroundMedia, backgroundInteraction, mediaBadges, badges, badgesAlign, badgesPlacement, mediaAction, actions, headerActions, selected, onActivate, disabled, pressMotion, accessibilityLabel, accessibilityHint, tone, bordered: borderedProp, padding, layoutStyle, radius: radiusProp, ...props }: CardProps): import("react").JSX.Element;
export type QuoteCardProps = Omit<ViewProps, "children" | "style"> & Readonly<{
    children: ReactNode;
    attribution?: string;
    renderMark?: (context: {
        color: string;
        size: number;
    }) => ReactNode;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** The quotation and caption stay one visual unit; nested disclosures remain independently accessible. */
export declare function QuoteCard({ children, attribution, renderMark, ...props }: QuoteCardProps): import("react").JSX.Element;
export type ListRowLeadingIconRenderProps = Readonly<{
    color: string;
    size: number;
    strokeWidth: number;
}>;
/**
 * A row's Lucide mark that ListRow draws in its leading frame (listRowRecipe.leadingIcon). `plate`: the settings mark,
 * a white glyph on one flat `color` fill (the neutral sunken surface without one). `glyph`: the bare glyph in `color`, the
 * body ink, or the danger ink on a `tone="danger"` row. The product picks the glyph and the colour from its own palette;
 * HJM owns the plate, sizes and stroke. Exclusive with `leading`.
 */
export type ListRowLeadingIcon = Readonly<{
    render: (props: ListRowLeadingIconRenderProps) => ReactNode;
    color?: string;
    presentation?: "plate" | "glyph";
}>;
/**
 * One piece of a row's value. A row that writes two values as one text ("3,000원 · 2개") had one colour for both, so
 * "개수만 파란색으로" could not be drawn without taking the value out of `trailingText` (2026-12-24, Utilverse 간식 장부).
 */
export type ListRowValuePart = Readonly<{
    text: string;
    tone?: keyof typeof listRowRecipe.valueTones;
}>;
export type ListRowProps = Omit<PressableProps, "accessibilityLabel" | "accessibilityRole" | "children" | "disabled" | "style"> & Readonly<{
    /**
     * The row's press target, for `returnFocusRef` and `setAccessibilityFocus`. It is already forwarded with the other
     * press props; RN 0.88 generated types leave `ref` out of `PressableProps`, so it is declared here.
     */
    ref?: Ref<ComponentRef<typeof View>>;
    title: string;
    /** Parts are drawn as one text, each in its own `tone`, or in `descriptionTone` without one, like `trailingText`. */
    description?: string | readonly ListRowValuePart[];
    /**
     * Most lines the title / description take before ending in an ellipsis (unreleased, 2026-12-09 Utilverse
     * MINIAPP_LIST_BROWSING_DESIGN §2-6: a dense list of hundreds of rows keeps every row at the two-line height, so a
     * long introduction cannot double one row). Omit to wrap freely, as before. The spoken name keeps the full text.
     */
    titleLines?: number;
    descriptionLines?: number;
    leading?: ReactNode;
    /** HJM-drawn Lucide mark in the leading frame (coloured plate or bare glyph); exclusive with `leading`. */
    leadingIcon?: ListRowLeadingIcon;
    /** Independent member destination; rendered beside, never inside, the row command. */
    leadingAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    trailing?: ReactNode;
    /**
     * `disclosure`: the row opens another screen. HJM draws the decorative chevron after `trailing`/`trailingText`,
     * inside the row command (before any `trailingAction`), mirrored in RTL; size and color come from
     * `listRowRecipe.accessories`.
     */
    trailingAccessory?: ListRowTrailingAccessory;
    /** Visible metadata placed beside the title, such as a Badge. */
    titleMetadata?: ReactNode;
    /** A separate accessible target rendered beside, never inside, the row command. */
    trailingAction?: ReactNode;
    /** The row's value. Parts are drawn as one text, each in its own `tone`, or in `trailingTextTone` without one. */
    trailingText?: string | readonly ListRowValuePart[];
    /** Spoken equivalent for meaningful metadata or decorative trailing content. */
    metadataLabel?: string;
    trailingLabel?: string;
    onPress?: PressableProps["onPress"];
    accessibilityLabel?: string;
    accessibilityHint?: string;
    disabled?: boolean;
    density?: ListRowDensity;
    /** `large`: title, description and trailing text one type step up (listRowRecipe.textSizes); by slot, `{ title: "large" }`. Default `regular`. */
    textSize?: ListRowTextSize;
    /** Title colour: `danger` for destructive destinations, or a meaning colour (Text's tones); selection stays independent. */
    tone?: keyof typeof listRowRecipe.tones;
    /**
     * Colour of the `description` / `trailingText` value, apart from the title (listRowRecipe.valueTones, Text's tone names).
     * Omit for the recipe ink. The text stays in place, so the spoken name still reads it.
     */
    descriptionTone?: keyof typeof listRowRecipe.valueTones;
    trailingTextTone?: keyof typeof listRowRecipe.valueTones;
    /** Reserve the real row geometry without exposing its commands or content. */
    loading?: boolean;
    /** Localized status name; omit on duplicate placeholder rows. */
    loadingLabel?: string;
    /**
     * While `loading`, drawn inside the leading frame in place of the filled frame: a composed leading (a rank column
     * beside a picture, widened through `leadingStyle`) is not one block, so the product passes its pieces as Skeletons
     * (2026-12-12 Utilverse 랭킹: the frame drew one wide rectangle where the rank and the tile would stand).
     */
    loadingLeading?: ReactNode;
    selected?: boolean;
    /**
     * A checklist row: `true` draws the done title (tertiary ink, struck through; `listRowRecipe.completed`) and a
     * pressable row reports `checked`, so give it whenever the row is in a checklist (`false` for an open item). Use on
     * rows whose press toggles completion. Exclusive with `selected` (a pick list).
     */
    completed?: boolean;
    /** Frame the ListRow paints around `leading`; the recipe owns its size. */
    leadingShape?: ListRowLeadingShape;
    /** Large member portraits use the shared 48px frame; icons retain the default frame. */
    leadingSize?: "default" | "large";
    /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    leadingStyle?: HjmCompositionStyleProp;
    contentStyle?: HjmCompositionStyleProp;
    titleRowStyle?: HjmCompositionStyleProp;
    trailingStyle?: HjmCompositionStyleProp;
    trailingActionStyle?: HjmCompositionStyleProp;
    containerProps?: Omit<ViewProps, "children" | "style">;
}>;
export declare function ListRow({ title, tone, description: descriptionValue, descriptionTone, trailingTextTone, titleLines, descriptionLines, leading: leadingProp, leadingIcon, leadingAction, trailing, trailingAccessory, titleMetadata, trailingAction, trailingText: trailingValue, metadataLabel, trailingLabel, onPress, accessibilityLabel, accessibilityHint, disabled, density: suppliedDensity, textSize, loading, loadingLabel, loadingLeading, selected: selectedProp, completed, leadingShape, leadingSize, layoutStyle, leadingStyle, contentStyle, titleRowStyle, trailingStyle, trailingActionStyle, containerProps, accessibilityState, ...forwarded }: ListRowProps): import("react").JSX.Element;
export type AvatarImageRenderProps = Readonly<{
    source: ImageSourcePropType;
    size: number;
    /** Canonical initials/custom fallback, for the host to keep visible until display. */
    fallback: ReactNode;
    /** Report a failure for this source generation; replaced-source callbacks are ignored. */
    onError: () => void;
}>;
type AvatarBaseProps = Readonly<{
    /** Profile navigation; products provide the member route and localized name. */
    action?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    source?: ImageSourcePropType;
    /** contain preserves the entire picture inside the shaped frame, including its corners. */
    imageFit?: "cover" | "contain";
    /** Product image host (e.g. Expo disk caching), without changing the avatar frame. */
    renderImage?: (props: AvatarImageRenderProps) => ReactNode;
    initials?: string;
    /** Stable public id that picks the plate colour of initials, so a renamed member keeps it. Omitted, the name picks. */
    tintSeed?: string;
    renderFallback?: (context: AvatarFallbackContext) => ReactNode;
    /**
     * A step from avatarRecipe.sizes (`xxsmall` 22 … `xlarge` 64), or points for existing callers. Numbers below the
     * smallest step (22) throw. The default is 48 (`large`); dense lists choose their smaller step explicitly.
     */
    size?: AvatarSize | number;
    shape?: AvatarShape;
    /** Border/background treatment from avatarRecipe.frames; `none` when product artwork fills the frame. */
    frame?: AvatarFrame;
    /** A small mark (team badge, status dot) on a corner of the avatar's box. It is not clipped by the frame. */
    accessory?: ReactNode;
    accessoryPlacement?: CornerAccessoryPlacement;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * A meaningful avatar needs `name` (initials) and `accessibilityLabel`; a decorative one — next to a visible
 * author name, or ornament with no person — is hidden and may omit `name` (2026-10-23 Burntok adoption).
 */
type AvatarIdentity = Readonly<{
    decorative: true;
    accessibilityLabel?: never;
    name?: string;
}> | Readonly<{
    decorative?: false;
    accessibilityLabel: string;
    name: string;
}>;
export type AvatarProps = AvatarBaseProps & AvatarIdentity;
export declare function Avatar({ imageFit, action, source, renderImage, name, initials, tintSeed, renderFallback, size: sizeProp, shape, frame, accessory, accessoryPlacement, decorative, accessibilityLabel, layoutStyle, }: AvatarProps): import("react").JSX.Element;
export type DividerProps = Readonly<{
    orientation?: "horizontal" | "vertical";
    inset?: number;
    /** `dashed`: a break inside one surface rather than a new section; dash/gap from dividerRecipe.lineStyles. */
    lineStyle?: DividerLineStyle;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Divider({ orientation, inset, lineStyle, layoutStyle }: DividerProps): import("react").JSX.Element;
export type AccordionItem<Value extends string = string> = Readonly<{
    value: Value;
    title: string;
    description?: string;
    content: ReactNode;
    disabled?: boolean;
    /** Optional localized name for the disclosure trigger. */
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** Optional localized name for the expanded content region. */
    contentAccessibilityLabel?: string;
}>;
export type AccordionIndicatorRenderProps<Value extends string = string> = Readonly<{
    value: Value;
    expanded: boolean;
    disabled: boolean;
    color: string;
    size: number;
}>;
export type AccordionProps<Value extends string = string> = Readonly<{
    label: string;
    items: readonly AccordionItem<Value>[];
    expandedValues?: readonly Value[];
    defaultExpandedValues?: readonly Value[];
    onExpandedValuesChange?: (values: readonly Value[]) => void;
    multiple?: boolean;
    density?: AccordionDensity;
    renderIndicator?: (props: AccordionIndicatorRenderProps<Value>) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Draws nothing while `items` is empty. */
export declare function Accordion<Value extends string = string>(props: AccordionProps<Value>): import("react").JSX.Element | null;
export type DescriptionListProps<Id extends string = string> = Omit<ViewProps, "accessibilityLabel" | "accessibilityRole" | "children" | "style"> & Readonly<{
    label: string;
    descriptor: DescriptionListDescriptor<Id>;
    /** Explicit inner width wins; otherwise the rendered container is measured. */
    availableWidth?: number;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Draws nothing while `descriptor.items` is empty. */
export declare function DescriptionList<Id extends string = string>(props: DescriptionListProps<Id>): import("react").JSX.Element | null;
type ImageNativeProps = Omit<NativeImageProps, "accessibilityElementsHidden" | "accessibilityLabel" | "accessibilityRole" | "accessible" | "alt" | "aria-hidden" | "aria-label" | "height" | "importantForAccessibility" | "onError" | "onLoad" | "resizeMode" | "role" | "source" | "src" | "srcSet" | "style" | "width">;
type ImageAdapterBaseProps = Readonly<{
    source: ImageSourcePropType;
    accessible: boolean;
    accessibilityRole?: "image";
    accessibilityLabel?: string;
    onError: NonNullable<NativeImageProps["onError"]>;
    onLoad: NonNullable<NativeImageProps["onLoad"]>;
    /** Event-shape-neutral callbacks for expo-image and other transports. */
    reportError: (event?: unknown) => void;
    reportLoad: (event?: unknown) => void;
    resizeMode?: NativeImageProps["resizeMode"];
    status: Extract<ImageLoadStatus, "loading" | "loaded">;
    style?: StyleProp<ImageStyle>;
    nativeProps: ImageNativeProps & Readonly<{
        height?: number;
        resizeMode?: NativeImageProps["resizeMode"];
        width?: number;
    }>;
}>;
/** Canonical props handed to an optimized image host such as `expo-image`. */
export type CanonicalImageRenderProps = ImageAdapterBaseProps & Readonly<{
    descriptor: ResolvedImageDescriptor;
    src: string;
    width: number;
    height: number;
    fit: ImageFit;
}>;
export type ImageRenderProps = CanonicalImageRenderProps;
export type ImageSourceAdapter = (descriptor: ResolvedImageDescriptor) => ImageSourcePropType;
type ImageSharedProps = ImageNativeProps & Readonly<{
    /** Visual content only; HJM retains the image's accessible name. */
    fallback?: ReactNode;
    onError?: NativeImageProps["onError"];
    onLoad?: NativeImageProps["onLoad"];
    onLoadStatusChange?: (status: Extract<ImageLoadStatus, "loaded" | "error">) => void;
    resizeMode?: NativeImageProps["resizeMode"];
    /** Image-host style. `layoutStyle` places the reserved root frame. */
    style?: StyleProp<ImageStyle>;
    /** Canonical layout-only placement of the reserved frame. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type CanonicalImageProps = ImageSharedProps & ImageDescriptor & Readonly<{
    source?: never;
    /** Convert the canonical URL to a React Native source (headers/cache included). */
    sourceAdapter?: ImageSourceAdapter;
    renderImage?: (props: CanonicalImageRenderProps) => ReactNode;
}>;
export type ImageProps = CanonicalImageProps;
/** Intrinsic-size Native image with canonical fit, accessibility, and fallback semantics. */
export declare function Image(imageProps: ImageProps): import("react").JSX.Element;
export type CounterBadgeProps = Readonly<{
    count: number;
    /** Omit only when a labelled parent already announces the counter. */
    accessibilityLabel?: string;
    max?: number;
    tone?: CounterBadgeTone;
    size?: CounterBadgeSize;
    variant?: CounterBadgeVariant;
    /**
     * Says "there is something new" without a number (counterBadgeRecipe.dotSize), as on Web. Use it where the count is
     * unknown or not worth reading; it still hides at zero. Requires `accessibilityLabel`.
     */
    dot?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function CounterBadge({ count, accessibilityLabel, max, tone, size, variant, dot, layoutStyle, }: CounterBadgeProps): import("react").JSX.Element | null;
/** `filled`: rows on the theme's `surface` card over a grey grouped canvas (Surface tone `filled` for a list). */
export type ListAppearance = keyof typeof listRecipe.appearances;
export type ListProps = Omit<ViewProps, "accessibilityLabel" | "accessibilityRole" | "children" | "style"> & Readonly<{
    /** Localized accessible name for this list. */
    label: string;
    children: ReactNode;
    separator?: keyof typeof listRecipe.separators;
    appearance?: ListAppearance;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Semantic list container that owns separator rhythm around composed rows. */
export declare function List(listProps: ListProps): import("react").JSX.Element;
export type ListSeparatorProps = Readonly<{
    /** content: already padded rows; full: ListRow surface; indented: ListRow text column. */
    separator?: keyof typeof listRecipe.separators;
    leading?: boolean;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Decorative separator for a product-owned virtual collection; never replaces its accessible row. */
export declare function ListSeparator({ separator, leading, layoutStyle }: ListSeparatorProps): import("react").JSX.Element | null;
export type StatisticTrendMarkRenderProps = Readonly<{
    name: (typeof statisticRecipe.trend.marks)[keyof typeof statisticRecipe.trend.marks];
    color: string;
    size: number;
}>;
export type ComposeStatisticAccessibilityLabel<Id extends string = string> = (input: Readonly<{
    contextLabel?: string;
    descriptor: ResolvedStatisticDescriptor<Id>;
    valueText: string;
}>) => string;
export type StatisticProps<Id extends string = string> = Readonly<{
    descriptor: StatisticDescriptor<Id>;
    density?: StatisticDensity;
    presentation?: StatisticPresentation;
    contextLabel?: string;
    accessibilityLabel?: string;
    composeAccessibilityLabel?: ComposeStatisticAccessibilityLabel<Id>;
    leading?: ReactNode;
    /** Product-owned series/category color shared by value and leading. */
    valueColor?: string;
    renderTrendMark?: (props: StatisticTrendMarkRenderProps) => ReactNode;
    /** Draws the value itself (e.g. digit by digit) from the text style it would have had; the announcement stays here. */
    renderValue?: (value: string, text: Readonly<{
        variant: TextVariant;
        style: TextStyle;
    }>) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Statistic<Id extends string = string>(props: StatisticProps<Id>): import("react").JSX.Element;
export type StatisticGroupArrangement = "grid" | "bar" | "inline";
export type StatisticItemAction = Readonly<{
    onPress: () => void;
    accessibilityLabel?: string;
    disabled?: boolean;
}>;
export type StatisticGroupProps<Id extends string = string> = Omit<ViewProps, "accessibilityLabel" | "accessibilityRole" | "children" | "style"> & Readonly<{
    label: string;
    descriptor: StatisticGroupDescriptor<Id>;
    availableWidth?: number;
    /** `hero` is a single result number's density; a group of values cannot use it. */
    density?: Exclude<StatisticDensity, "hero">;
    presentation?: StatisticPresentation;
    composeAccessibilityLabel?: ComposeStatisticAccessibilityLabel<Id>;
    /**
     * `grid` (default) cells, `bar` one divided row, or `inline`: one wrapping metadata line, value before label
     * ("7 users · 5 followers", statisticRecipe.group.inline). `renderLeading` draws a small icon before each count there.
     */
    arrangement?: StatisticGroupArrangement;
    renderLeading?: (item: StatisticDescriptor<Id>, context: {
        color: string;
        size: number;
    }) => ReactNode;
    /**
     * `inline` only: makes a count a button (followers → the follower list). When any item has one, every item keeps the
     * 44 touch height so the line keeps one baseline. `accessibilityLabel` replaces the item's announcement.
     */
    getItemAction?: (item: StatisticDescriptor<Id>) => StatisticItemAction | undefined;
    getValueColor?: (item: StatisticDescriptor<Id>) => string | undefined;
    renderTrendMark?: (props: StatisticTrendMarkRenderProps) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Draws nothing while `descriptor.items` is empty. */
export declare function StatisticGroup<Id extends string = string>(props: StatisticGroupProps<Id>): import("react").JSX.Element | null;
export type TimelineProps<Id extends string = string> = Omit<ViewProps, "children" | "style"> & Readonly<{
    items: readonly TimelineItemDescriptor<Id>[];
    /** Unfilled reading rows with selected-record disclosure. */
    variant?: "record" | "journal";
    composeAccessibleName: ComposeTimelineAccessibleName;
    renderMetadata?: (item: TimelineItemDescriptor<Id>) => ReactNode;
    /** Per-record commands of a passive Timeline. Not allowed together with selection. */
    renderActions?: (item: TimelineItemDescriptor<Id>) => ReactNode;
    /**
     * Makes each record a selectable button (controlled, single). `null` = selectable with nothing chosen. Supply
     * together with `onSelectedIdChange`. The selected record reads as selected to assistive tech and paints the
     * neutral selection surface in variant="record"; journal uses a rail marker and expanded state.
     */
    selectedId?: Id | null;
    onSelectedIdChange?: (id: Id) => void;
    /** Virtualization host only; the shared renderer still owns every record, rail, label and command target. */
    renderList?: (context: Readonly<{
        items: readonly ResolvedTimelineItemDescriptor<Id>[];
        renderItem: (item: ResolvedTimelineItemDescriptor<Id>, index: number) => ReactNode;
        separator: ReactNode;
    }>) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Ordered record of completed events; unlike Steps it has no current cursor. Draws nothing while `items` is empty. */
export declare function Timeline<Id extends string = string>(props: TimelineProps<Id>): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=data-display.d.ts.map
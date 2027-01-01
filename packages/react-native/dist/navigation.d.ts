import { type AsyncCollectionState, type CollectionItemDescriptor, type CollectionSelectionModel, type TabsActivationMode, type TabsDirection, type TabsMountPolicy, type TabsOrientation, type TabsPanelMode } from "@hjmds/design-contracts/behaviors";
import { type BottomNavigationActivation, type BottomNavigationConfiguration, type BottomNavigationDescriptor, type ResolvedBottomNavigationCounterBadge, type ResolvedBottomNavigationItemDescriptor } from "@hjmds/design-contracts/components/bottom-navigation";
import { type CollectionSource } from "@hjmds/design-contracts/components/collection";
import type { LinkDestination } from "@hjmds/design-contracts/components/link";
import { type LoadMoreDescriptor, type LoadMoreMode, type LoadMoreRequestHandler, type LoadMoreRequestOutcome, type LoadMoreRequestReason } from "@hjmds/design-contracts/components/load-more";
import { type TabSwipePosition, type TabsAppearance } from "@hjmds/design-contracts/gooey-navigation";
import { type LoadMoreDensity, type MenuDensity, type MenuPresentation, type TabSize, type TabsIndicator, type TabsLayout, type TabsOverflow } from "@hjmds/design-contracts/recipes";
import { type ReactElement, type ReactNode } from "react";
import { type ModalProps, type PressableProps } from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
export { BottomNavigationInsetProvider, useBottomNavigationInset, type BottomNavigationInsetProviderProps, } from "./internal/bottom-navigation-inset.js";
export type { TabsAppearance };
import { type ScreenExit } from "./internal/screen-exit.js";
import { type TopBarActionGroupItemDescriptor } from "@hjmds/design-contracts/screen-patterns";
export type TabItem<Value extends string = string> = Readonly<{
    id: Value;
    label: string;
    disabled?: boolean;
    badge?: string;
    badgeAccessibilityLabel?: string;
    renderLeading?: (appearance: TabLeadingRenderProps) => ReactNode;
    /** Optional localized name for this item's tab panel. */
    panelAccessibilityLabel?: string;
    panel?: ReactNode;
}>;
export type TabLeadingRenderProps = Readonly<{
    selected: boolean;
    disabled: boolean;
    color: string;
    /** Pixel size resolved from `tabsRecipe.icon.glyph`. */
    size: number;
}>;
type TabsSelection<Value extends string> = Readonly<{
    value: Value;
    defaultValue?: never;
    onValueChange: (value: Value) => void;
}> | Readonly<{
    value?: never;
    defaultValue?: Value;
    onValueChange?: (value: Value) => void;
}>;
type TabsBaseProps<Value extends string> = Readonly<{
    /** Stable id used to associate external panels and automation targets. */
    id?: string;
    label: string;
    activationMode?: TabsActivationMode;
    mountPolicy?: TabsMountPolicy;
    panelMode?: TabsPanelMode;
    appearance?: TabsAppearance;
    /** How the mark reaches the chosen tab. Default `slide`; `none` places it at once. */
    selectionMotion?: "slide" | "none";
    /** Fractional pager position; selection commits through onValueChange. Horizontal only. */
    swipePosition?: TabSwipePosition;
    orientation?: TabsOrientation;
    direction?: TabsDirection;
    loop?: boolean;
    size?: TabSize;
    layout?: TabsLayout;
    overflow?: TabsOverflow;
    /** Selection mark: the 2pt underline (default) or a brand-tinted pill behind the selected tab. */
    indicator?: TabsIndicator;
    /** Set false when panels are rendered separately with `TabPanel`. */
    renderPanels?: boolean;
    children?: (selectedValue: Value) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type TabsCollectionProps<Value extends string> = Readonly<{
    items: readonly TabItem<Value>[];
}>;
export type TabsProps<Value extends string = string> = TabsBaseProps<Value> & TabsCollectionProps<Value> & TabsSelection<Value>;
export declare function getTabId(tabsId: string, value: string): string;
export declare function getTabPanelId(tabsId: string, value: string, mode?: TabsPanelMode): string;
export declare function getDynamicTabPanelId(tabsId: string): string;
type ExternalTabPanelBaseProps = Readonly<{
    tabsId: string;
    activeValue: string;
    label: string;
    children: ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type TabPanelProps = ExternalTabPanelBaseProps & (Readonly<{
    mode: "dynamic";
    value?: never;
    mountPolicy?: never;
}> | Readonly<{
    mode?: "keyed";
    value: string;
    mountPolicy?: TabsMountPolicy;
}>);
/** External panel host for products that keep routing, query, or list state outside Tabs. */
export declare function TabPanel(props: TabPanelProps): import("react").JSX.Element | null;
/** Draws nothing while `items` is empty: a list still on its way or emptied by its reader must not take the screen down. */
export declare function Tabs<Value extends string = string>(props: TabsProps<Value>): import("react").JSX.Element | null;
export type BottomNavigationIconRenderProps<Key extends string = string, IconName extends string = string> = Readonly<{
    item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
    name: IconName;
    selected: boolean;
    color: string;
    size: number;
    strokeWidth: number;
}>;
export type BottomNavigationBadgeRenderProps<Key extends string = string, IconName extends string = string> = Readonly<{
    item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
    badge: ResolvedBottomNavigationCounterBadge;
    count: number;
    max?: number;
    selected: boolean;
}>;
export type BottomNavigationProps<Key extends string = string, IconName extends string = string> = Readonly<{
    descriptor: BottomNavigationDescriptor<Key, IconName>;
    onActivate: (activation: BottomNavigationActivation<Key>) => void;
    /** Optional router adapter for tabLongPress or an equivalent intent. */
    onLongActivate?: (activation: BottomNavigationActivation<Key>) => void;
    renderIcon: (props: BottomNavigationIconRenderProps<Key, IconName>) => ReactNode;
    /** Product badge adapter; its subtree remains hidden from accessibility. */
    renderBadge?: (props: BottomNavigationBadgeRenderProps<Key, IconName>) => ReactNode;
    getItemTestID?: (item: ResolvedBottomNavigationItemDescriptor<Key, IconName>) => string | undefined;
    /**
     * Centered sibling action. Pair with `distribution: "center-gap"`; in a capsule it sits beside the destinations,
     * or among them with `configuration.primaryActionPlacement: "inline"`.
     */
    primaryAction?: ReactNode;
    /**
     * Capsule only: a separate round control before the capsule (for example "back to home"). HJM draws the round
     * frame in the capsule's paint and height; pass an icon-only `IconButton` (it carries the accessible name).
     */
    leadingAction?: ReactNode;
    /**
     * Capsule only: the material the capsule is made of, drawn behind its destinations in place of the opaque surface, its
     * line and its shadow (a system glass view, for example). It fills the capsule and owns its own edge. Unreleased
     * (2027-01-01, Unairplane): HJM does not depend on a glass library, so the product hands the view over.
     */
    renderSurface?: () => ReactNode;
    configuration?: BottomNavigationConfiguration;
    safeAreaBottom?: number;
    /**
     * `inline` (default) takes its own height in the host layout, as a navigator tab bar does. `overlay` pins the
     * bar to the bottom of its host over the screens, so content scrolls behind a floating bar, and publishes the
     * covered height to the nearest BottomNavigationInsetProvider (ScreenLayout pads by it). Native only: the Web
     * bar is always `position: fixed`, i.e. always an overlay.
     */
    placement?: "inline" | "overlay";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Router-owned persistent destinations; activation emits intent without mutating selection. */
export declare function BottomNavigation<Key extends string = string, IconName extends string = string>({ descriptor, onActivate, onLongActivate, renderIcon, renderBadge, getItemTestID, primaryAction, leadingAction, renderSurface, configuration, safeAreaBottom, placement, layoutStyle, ...removedProps }: BottomNavigationProps<Key, IconName>): import("react").JSX.Element | null;
type TopBarActionHostProps = Omit<PressableProps, "accessible" | "accessibilityLabel" | "accessibilityRole" | "accessibilityState" | "children" | "disabled" | "onPress" | "role" | "style">;
export type TopBarActionControlProps = TopBarActionHostProps & Readonly<{
    accessible: true;
    accessibilityLabel: string;
    accessibilityRole: "button" | "link";
    accessibilityState: NonNullable<PressableProps["accessibilityState"]>;
    children: ReactNode;
    disabled: boolean;
    onPress: NonNullable<PressableProps["onPress"]>;
    role: "button" | "link";
    style: NonNullable<PressableProps["style"]>;
}>;
export type TopBarLinkRenderProps = TopBarActionControlProps & Readonly<{
    destination: LinkDestination;
}>;
type TopBarActionBaseProps = TopBarActionHostProps & Readonly<{
    /** Visible micro copy and the default accessible name; products own localization. */
    label: string;
    accessibilityLabel?: string;
    accessibilityState?: PressableProps["accessibilityState"];
    children: ReactNode;
    disabled?: boolean;
    /** Back/close affordances may keep the product label accessibility-only. */
    labelVisibility?: "visible" | "accessibility-only";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type TopBarButtonActionProps = TopBarActionBaseProps & Readonly<{
    intent?: "button";
    onPress: NonNullable<PressableProps["onPress"]>;
    destination?: never;
    onNavigate?: never;
    renderAction?: (props: TopBarActionControlProps) => ReactElement;
    renderLink?: never;
}>;
type TopBarLinkActionProps = TopBarActionBaseProps & Readonly<{
    intent: "link";
    destination: LinkDestination;
    /** Optional when the router adapter owns activation (for example Expo Router `Link`). */
    onNavigate?: (destination: LinkDestination) => void | Promise<void>;
    onPress?: never;
    renderAction?: never;
    renderLink?: (props: TopBarLinkRenderProps) => ReactElement;
}>;
export type TopBarActionProps = TopBarButtonActionProps | TopBarLinkActionProps;
/** Recipe-owned icon-over-micro-label action for Native screen chrome. */
export declare function TopBarAction(props: TopBarActionProps): import("react").JSX.Element;
export type TopBarActionGroupIconRenderProps = Readonly<{
    color: string;
    /** Pixel size resolved from `topBarRecipe.actionGroup.glyph`. */
    size: number;
    strokeWidth: number;
    disabled: boolean;
}>;
export type TopBarActionGroupAction = TopBarActionGroupItemDescriptor & Readonly<{
    onPress: () => void;
    /** Lucide icon for this tool; HJM supplies color, size and stroke. */
    renderIcon: (props: TopBarActionGroupIconRenderProps) => ReactNode;
    testID?: string;
}>;
export type TopBarActionGroupProps = Readonly<{
    /** Two or three icon-only tools in reading order, e.g. more then close. */
    actions: readonly TopBarActionGroupAction[];
    /** Optional localized name for the whole group, e.g. "Mini-app menu". */
    accessibilityLabel?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export declare function TopBarActionGroup(props: TopBarActionGroupProps): import("react").JSX.Element;
export type TopBarProps = Readonly<{
    title?: string;
    /** Product control in the shared title slot; exclusive with text title affordances. */
    titleContent?: ReactNode;
    /** @deprecated Header supporting copy is no longer displayed; retained until the next major API cleanup. */
    subtitle?: string;
    /** Optional visual before the title, such as a small product avatar. */
    titleLeading?: ReactNode;
    /** Makes the complete title slot a named 44pt action. */
    onTitlePress?: NonNullable<PressableProps["onPress"]>;
    titleAccessibilityLabel?: string;
    titleAccessibilityHint?: string;
    /** Leaving this screen: icon-only back/close fixed at the leading edge (2026-10-17). Exclusive with `leading`. */
    exit?: ScreenExit;
    leading?: ReactNode;
    trailing?: ReactNode;
    /** Semantic alias for trailing actions; do not combine with `trailing`. */
    actions?: ReactNode;
    centered?: boolean;
    safeAreaTop?: number;
    /** Share a product scene behind the bar without replacing its layout or controls. */
    surface?: "default" | "transparent";
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Native screen top bar with logical action slots and large-text reflow. */
export declare function TopBar({ title, titleContent: customTitleContent, subtitle, titleLeading, onTitlePress, titleAccessibilityLabel, titleAccessibilityHint, exit, leading: leadingSlot, trailing, actions, centered, safeAreaTop, surface, layoutStyle, ...removedProps }: TopBarProps): import("react").JSX.Element;
/** Flat and sectioned menus share collection identifiers and rendering slots. */
export type MenuItem<Value extends string = string> = Omit<CollectionItemDescriptor<Value>, "textValue"> & Readonly<{
    textValue?: string;
}>;
export type MenuSection<Value extends string = string, SectionKey extends string = string> = Readonly<{
    id: SectionKey;
    items: readonly MenuItem<Value>[];
}> & (Readonly<{
    label: string;
    accessibilityLabel?: string;
}> | Readonly<{
    label?: string;
    accessibilityLabel: string;
}>);
export type MenuOpenChangeReason = "trigger" | "selection" | "escape" | "outside" | "programmatic";
export type MenuItemRenderProps = Readonly<{
    selected: boolean;
    disabled: boolean;
    color: string;
    size: number;
}>;
export type MenuTriggerRenderProps = Readonly<{
    accessibilityState: Readonly<{
        busy: boolean;
        disabled: boolean;
        expanded: boolean;
    }>;
    onPress: () => void;
}>;
export type MenuProps<Value extends string = string, SectionKey extends string = string> = Omit<ModalProps, "animationType" | "children" | "onDismiss" | "onRequestClose" | "onShow" | "style" | "transparent" | "visible"> & Readonly<{
    triggerLabel: string;
    title?: string;
    description?: string;
    /** Header close keeps long modal action collections compact; footer preserves existing menus. */
    dismissPlacement?: "header" | "footer" | "none";
    /** Native defaults to grouped; anchored follows the trigger, bottom presents an action list. */
    presentation?: MenuPresentation;
    items?: readonly MenuItem<Value>[];
    sections?: readonly MenuSection<Value, SectionKey>[];
    source?: CollectionSource<Value, SectionKey>;
    selection?: CollectionSelectionModel<Value>;
    onAction?: (value: Value) => void | Promise<void>;
    onActionAfterDismiss?: (value: Value) => void | Promise<void>;
    onSelectionAfterDismiss?: (value: Value) => void | Promise<void>;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, reason: MenuOpenChangeReason) => void;
    onDismiss?: (reason: MenuOpenChangeReason) => void;
    disabled?: boolean;
    readOnly?: boolean;
    busy?: boolean;
    readOnlyLabel?: string;
    asyncState?: AsyncCollectionState;
    onRetry?: () => void;
    retryLabel?: string;
    density?: MenuDensity;
    renderLeading?: (item: CollectionItemDescriptor<Value>, props: MenuItemRenderProps) => ReactNode;
    renderTrailing?: (item: CollectionItemDescriptor<Value>) => ReactNode;
    /** Localized accessible name and visible label for dismissing the menu. */
    dismissLabel: string;
    /** What the menu button looks like; the menu owns the press, even over a pressable such as IconButton. */
    trigger?: ReactNode;
    renderTrigger?: (props: MenuTriggerRenderProps) => ReactElement;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Sectioned Native action/selection menu with teardown-safe action callbacks. */
export declare function Menu<Value extends string = string, SectionKey extends string = string>({ triggerLabel, title, description, dismissPlacement, presentation, items, sections, source: sourceProp, selection, onAction, onActionAfterDismiss, onSelectionAfterDismiss, open, defaultOpen, onOpenChange, onDismiss, disabled, readOnly, busy, readOnlyLabel, asyncState, onRetry, retryLabel, density: suppliedDensity, renderLeading, renderTrailing, dismissLabel, trigger, renderTrigger, layoutStyle, ...modalProps }: MenuProps<Value, SectionKey>): import("react").JSX.Element;
export type LoadMoreProps = Readonly<{
    descriptor: LoadMoreDescriptor;
    /** Temporarily block pagination during a product mutation/refetch without claiming a page is loading. */
    disabled?: boolean;
    onLoadMore: LoadMoreRequestHandler;
    mode?: LoadMoreMode;
    density?: LoadMoreDensity;
    onRequestOutcome?: (outcome: LoadMoreRequestOutcome, reason: LoadMoreRequestReason) => void;
    onRequestError?: (error: unknown, reason: LoadMoreRequestReason) => void;
    /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type LoadMoreHandle = Readonly<{
    /** Pass this method to FlatList.onEndReached through a small callback. */
    onEndReached(): Promise<LoadMoreRequestOutcome>;
}>;
/** Collection footer that de-duplicates automatic and manual page requests. */
export declare const LoadMore: import("react").ForwardRefExoticComponent<Readonly<{
    descriptor: LoadMoreDescriptor;
    /** Temporarily block pagination during a product mutation/refetch without claiming a page is loading. */
    disabled?: boolean;
    onLoadMore: LoadMoreRequestHandler;
    mode?: LoadMoreMode;
    density?: LoadMoreDensity;
    onRequestOutcome?: (outcome: LoadMoreRequestOutcome, reason: LoadMoreRequestReason) => void;
    onRequestError?: (error: unknown, reason: LoadMoreRequestReason) => void;
    /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & import("react").RefAttributes<Readonly<{
    /** Pass this method to FlatList.onEndReached through a small callback. */
    onEndReached(): Promise<LoadMoreRequestOutcome>;
}>>>;
//# sourceMappingURL=navigation.d.ts.map
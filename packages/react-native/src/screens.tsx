import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import { BodyOffsetReporterContext, ContentBelowContext, ContentBelowReporterContext, ScrollEdgeFade, useContentBelowTracker } from "./internal/scroll-edge-fade.js";
import { SurfaceFrameContext } from "./internal/surface-frame.js";
import { SurfaceFillContext } from "./internal/surface-fill.js";
import { IdentityAction, IdentityNameAction } from "./internal/identity-action.js";
import { withAlpha } from "@hjmds/design-contracts/colors";
import type { ComponentRef } from "react";
import { iconTileRecipe, resolveIconTileFillEdge, notificationRowRecipe as notificationRecipe, type IconTileArtwork, type IconTileFrame, type IconTileShape, type IconTileSize } from "@hjmds/design-contracts/screen-patterns";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { cornerAccessoryPlacements, groupedCanvas, iconButtonRecipe, topBarRecipe, type CornerAccessoryPlacement } from "@hjmds/design-contracts/recipes";
import { resolveComposerLimit, type ComposerLengthFeedback } from "@hjmds/design-contracts/communication";
import { Progress } from "./feedback.js";
import { resolveDesignProfileScreen, type DesignProfileScreenPresentation } from "@hjmds/design-contracts/design-profile-layout";
import { AttachedReactions, attachedReactionsReach, MessageReactions, ReactionSummaryButton, ReactionSummaryText, omitReactionSummary, useHeldTap, type MessageMenuAction, type MessageReactionsHandle } from "./internal/message-reactions.js";
import { MediaAlbumView, useMediaAlbumIndex, type MediaAlbum } from "./internal/media-album.js";
import { ChatMediaView, type ChatMediaDragOwner } from "./internal/chat-media.js";
import { mediaAlbumRecipe, validateMediaSetChoice } from "@hjmds/design-contracts/screen-patterns";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
export type { MediaAlbum, MediaAlbumPageStatusProps } from "./internal/media-album.js";
// Loading/failed page rendered inside `mediaAlbum.renderPage` (2026-10-18); comment rows use the same component.
export { MediaAlbumPageStatus } from "./internal/media-album.js";

/**
 * Content embedded in a page rather than being the page, such as a running mini-app preview under a page header and
 * above its composer (Utilverse draft page, 2026-12-07): screens and fields inside take no entry focus, so the embedded
 * screen's first field does not open the keyboard over the host page. The same boundary page footers already use.
 */
export function EntryFocusBoundary({ children }: Readonly<{ children: ReactNode }>) {
  return <BottomEntryFocusBoundary>{children}</BottomEntryFocusBoundary>;
}
import type { ReactionPickerProps } from "./reaction-picker.js";
import { Button, IconButton } from "./actions.js";
import { TextArea } from "./inputs.js";
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Keyboard, PanResponder, Platform, Pressable, RefreshControl, ScrollView, TextInput, View, useWindowDimensions, type AccessibilityActionEvent, type LayoutChangeEvent, type RefreshControlProps, type ScrollViewProps } from "react-native";
import { PressableSurface } from "./internal/pressable-surface.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { Spinner } from "./internal/spinner.js";
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext, type NestedKeyboardOwners, useInsideKeyboardAvoidance, useKeyboardAvoidanceHost } from "./keyboard.js";
import { useFocusedInputReveal, useRevealWithGlide } from "./internal/focused-input-reveal.js";
import { KeyboardGlideContext, measurePlace, stillPart, useCutInset, useGlidePart, type GlidePartView, type KeyboardGlideScope, type KeyboardLift } from "./internal/keyboard-glide.js";
import X from "lucide-react-native/icons/x";
import { useLoadingPlaceholder } from "./internal/loading-placeholder.js";
import { FixedGlyph } from "./internal/fixed-glyph.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ScreenExitButton, type ScreenExit } from "./internal/screen-exit.js";
import { HiddenPaneContext } from "./internal/hidden-pane.js";
import { TitleBadge } from "./internal/title-badge.js";
import { ScreenFooterContext, ScreenHeaderEdgeReporterContext, resolveScreenBottomPadding } from "./internal/screen-footer.js";
import { ScreenScrollStageContext, useScreenScrollStage } from "./internal/sticky-header.js";
import { HostInlineInsetContext, ScreenBodyInsetContext, ScreenBodyScrollContext, ScreenBodyViewportContext, type ScreenBodyViewport } from "./internal/screen-body-inset.js";
import { BottomNavigationInsetContext } from "./internal/bottom-navigation-inset.js";
import { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
import { HostTopForgetContext, HostTopTintContext, useHostTopTint, useReportTopTint } from "./internal/host-top-tint.js";
import { BottomEntryFocusBoundary, InitialFocusProvider, useInitialFocusScope } from "./internal/initial-focus.js";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { useScreenPullDismiss } from "./internal/screen-dismiss.js";
import { commentThreadRecipe, isReplySwipe, timestampRevealOffset, canSubmitMessage, validateMessageAttachments, type MessageAttachmentDescriptor, resolveScreenContentState, resolveCompositionStateMinHeight, type CompositionStateHeight, screenPatternRecipe, chatMessageRecipe, composerQuickInsertRecipe, resolveChatMessageGroupDisplay, type ChatMediaLayout, resolveChatReactionSummary, type ChatReactionSummary, typingIndicatorRecipe, chatDateSeparatorRecipe, screenHeaderRecipe, screenLeadRecipe, type ScreenLeadTone, validateScreenExit, resolveScreenHostInsets, screenHostDefaults, type ScreenHostEdge, type ScreenHostSurface, type ChatMessageDescriptor, type MessageComposerDescriptor, type ScreenContentState, type ScreenContentInset, initialFocusDefaults, type ScreenInitialFocus } from "@hjmds/design-contracts/screen-patterns";
import { glyph, motion } from "@hjmds/design-contracts/foundations";
import { ScreenRefreshContext, type ScreenRefreshState } from "./internal/slot-contexts.js";
import { InheritedTextColorContext } from "./internal/text-colors.js";
import { Stack, Text } from "./primitives.js";
import { Heading } from "./heading.js";
import { List, ListRow, type ListRowProps } from "./data-display.js";
import type { ListRowPrivateProps } from "./internal/list-row-private.js";
import { NotificationPortrait, NotificationSentence, actorSentence, spokenUnread, type NotificationBadgeContent } from "./internal/notification-parts.js";
import type { FieldPrivateProps } from "./internal/field-private.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "./provider.js";
import { steadySize, useMeasureBeforePaint, useMeasureSlotBeforePaint } from "./internal/use-measure-before-paint.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { settleValue } from "./internal/settle-value.js";

/** Internal: lets ChatScreen narrow only the timeline gutter without a public spacing escape hatch. */
/**
 * `hjmExitSlot`: lay the compact header out as if an exit were there, without one. A flow whose later steps put "back"
 * in the header (OnboardingScreen backPlacement="header") keeps the first step's heading at the same height
 * (2026-12-09, Diairy onboarding: step 1 had no header row, so its title sat higher and jumped on the next step).
 * `hjmBodyFollowsKeyboard`: the ready body stands on the footer (a timeline that starts at its end), so it goes up with it.
 */
type ScreenLayoutPrivateProps = Readonly<{ hjmBodyInlinePadding?: number; hjmExitSlot?: boolean; hjmBodyFollowsKeyboard?: boolean; hjmSingleLineTitle?: boolean }>;

export type ScreenRefreshPull = Readonly<{
  /** How far the body is dragged below its top (pt, 0 at rest). iOS only: Android's control does not move the body, so it stays 0. */
  pull: Animated.Value;
  refreshing: boolean;
}>;
/**
 * For a `loadingIndicator` that follows the finger: the distance the enclosing ScreenLayout's body is pulled down
 * (2026-12-22 Utilverse: its mascot rises over the content's edge as far as the pull). An Animated.Value, so following it
 * renders nothing again. A `scroll="content"` list reports its scroll through `useScreenRefreshScroll`.
 */
export function useScreenRefreshPull(): ScreenRefreshPull {
  const refresh = useContext(ScreenRefreshContext);
  if (refresh === null) throw new TypeError("useScreenRefreshPull must render inside a ScreenLayout with onRefresh");
  return refresh;
}
/**
 * The scroll report a `scroll="content"` list owes its ScreenLayout, beside `<ScreenRefreshControl />`: call it from the
 * list's `onScroll`. The layout owns no scroll view there, so without it the product indicator shows only while refreshing.
 */
export function useScreenRefreshScroll(): (event: Readonly<{ nativeEvent: Readonly<{ contentOffset: Readonly<{ y: number }> }> }>) => void {
  const refresh = useContext(ScreenRefreshContext);
  if (refresh === null) throw new TypeError("useScreenRefreshScroll must render inside a ScreenLayout with onRefresh");
  const { trackPull } = refresh;
  return useCallback((event) => trackPull(event.nativeEvent.contentOffset.y), [trackPull]);
}

// ScrollView/VirtualizedList clone this element with `style` (and the scroll view as `children` on Android); pass them on.
function HjmRefreshControl({ refresh, ...props }: Omit<RefreshControlProps, "refreshing" | "onRefresh"> & Readonly<{ refresh: ScreenRefreshState }>) {
  const { palette } = useHjmNativeTheme();
  // A product visual replaces the system spinner; the control stays for the gesture and the iOS top inset.
  const tint = refresh.productIndicator ? "transparent" : resolveColorReference(screenPatternRecipe.refresh.tint, palette);
  const plate = refresh.productIndicator ? "transparent" : resolveColorReference(screenPatternRecipe.refresh.background, palette);
  return <RefreshControl {...props} refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={tint} colors={[tint]} progressBackgroundColor={plate} progressViewOffset={refresh.progressViewOffset} />;
}

export type ScreenRefreshControlProps = Omit<RefreshControlProps, "refreshing" | "onRefresh" | "tintColor" | "colors" | "progressBackgroundColor" | "progressViewOffset">;
/**
 * The enclosing ScreenLayout's pull to refresh for a `scroll="content"` list: `<FlatList refreshControl={<ScreenRefreshControl />} />`.
 * State, colors and the product indicator come from that ScreenLayout's `onRefresh`/`refreshing`/`loadingIndicator`.
 */
export function ScreenRefreshControl(props: ScreenRefreshControlProps) {
  const refresh = useContext(ScreenRefreshContext);
  if (refresh === null) throw new TypeError("ScreenRefreshControl must render inside a ScreenLayout with onRefresh");
  return <HjmRefreshControl {...props} refresh={refresh} />;
}

export type ScreenLayoutProps = Readonly<{
  title: string;
  /** The shared header owns badge placement; the product supplies its meaning and label. */
  titleBadge?: ReactNode;
  /**
   * Identity mark or artwork before the title (team logo, tool artwork). Decorative: the title stays the header and
   * the accessible name. With `titleVisibility="hidden"` the mark stands alone in the title slot as the header,
   * named by `title` (2026-10-18: yajalal team detail and Utilverse tool headers rebuilt the header to get this).
   */
  titleLeading?: ReactNode;
  /** Optional navigation for the identity mark; the product owns the destination and translated label. */
  titleLeadingAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
  /**
   * Hide names the bottom or top navigation already shows; retain titles that identify a subject or a task.
   */
  titleVisibility?: "visible" | "hidden";
  /**
   * `center` (default, 2027-01-01 user decision): small in the middle of the bar, leaving with the content as the body scrolls
   * (`screenHeaderRecipe.titleAway`). `start`: 24 at the bar's start, for a pane of a wide desktop page.
   */
  headerAlignment?: "start" | "center";
  /** Host navigation can supply its existing header while the shared shell owns scrolling and state. */
  header?: ReactNode;
  /** Overlay the custom header; shared scrolling reserves its measured height for the first content. */
  headerPosition?: "flow" | "overlay";
  /** Decorative top scroll-edge material. The host owns its measured frame and excludes it from input/a11y. */
  scrollEdgeEffect?: ReactNode;
  /**
   * Hosts that already inset routes avoid applying the shared gutter twice (`none`). `body-edge` keeps the header,
   * notice and footer gutter and drops only the body's horizontal padding so full-width list rows own their inset.
   * `body-bleed` keeps the same gutters and drops every body padding, so a map or canvas runs edge to edge.
   */
  contentInset?: ScreenContentInset;
  /** Center a product prompt in the available body without inventing a query state. */
  contentAlignment?: "start" | "center";
  /** `transparent` keeps a product wallpaper supplied by the outer host visible; `grouped` sets carded groups off the page (groupedCanvas). */
  surface?: "default" | "transparent" | "grouped";
  /** Explicit layout wins over the nearest design profile. */
  presentation?: DesignProfileScreenPresentation;
  /** @deprecated Screen headers no longer show supporting copy (2026-10-18). Move required guidance into body content. Retained until the next major API cleanup. */
  description?: string;
  /**
   * Leaving this screen (back, close, settings exit): icon-only button fixed at the header's leading edge.
   * The leading edge has no free slot (2026-10-17): every product use was a hand-made back button.
   */
  exit?: ScreenExit;
  /**
   * The one thing this screen shows first (photo, large number, profile, the product's own object), edge to edge at the
   * top of the scrolling body. Needs `scroll="screen"`; a list that scrolls itself puts its lead in its own header.
   */
  lead?: ReactNode;
  /** `brand` tints the lead and the bar above it as one region; `plain` (default) leaves the ground to the picture. */
  leadTone?: ScreenLeadTone;
  actions?: ReactNode;
  notice?: ReactNode;
  footer?: ReactNode;
  state?: ScreenContentState;
  stateAction?: ReactNode;
  /** Brand visual for `state.kind === "loading"`; the shared state group keeps copy, centering and announcement (as CompositionLayout). */
  loadingIndicator?: ReactNode;
  /**
   * Shape of the arriving content (Skeleton, ListRow `loading`) drawn in the content's own place while
   * `state.kind === "loading"`, instead of the centered Spinner (2026-11-26, 오늘야구 스켈레톤). The region is announced once
   * as busy with `state.title`; the placeholder itself is hidden from assistive tech. Ignored for other states.
   */
  loadingPlaceholder?: ReactNode;
  children?: ReactNode;
  /** Use content when the child is a FlatList/virtualized timeline. */
  scroll?: "screen" | "content";
  /** Host owns safe areas and navigation bars, avoiding double insets inside nested routes. */
  layoutStyle?: HjmCompositionStyleProp;
  /**
   * Bottom safe-area inset of the window edge this screen reaches (`useSafeAreaInsets().bottom`; 0 above a tab bar
   * or inside a host that already insets the bottom). The footer — or the body when there is none — pads
   * max(16, inset) instead of the host's inset plus 16 (a footer stands 16 above Android's navigation buttons), matching Web's `max(padding, env(safe-area-inset-bottom))`
   * (2026-10-17 user report: too much space below buttons). Pass it instead of a bottom SafeAreaView edge, never both.
   */
  safeAreaBottom?: number;
  /** Top window inset for an edge-to-edge body without a header; backgrounds still reach the window edge. */
  safeAreaTop?: number;
  testID?: string;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  /** The BottomNavigation destination this screen is: pressing it again while selected scrolls the body to the top. Needs BottomNavigationInsetProvider. */
  navigationKey?: string;
  /** Native reading route: handle or a new downward pull at the top calls the existing close exit. */
  pullToDismiss?: boolean;
  /**
   * Keeps the footer and focused field above the keyboard (default on, 2026-10-16 keyboard audit).
   * Skipped inside KeyboardAvoiding or a keyboard-aware Sheet/Dialog, which already handle it.
   */
  keyboardAvoidance?: boolean;
  /**
   * Focus the marked, else first enabled input once on page entry (default `first-input`). Never steals an existing
   * input's focus or focuses below an overlay. A pending entry can wait for data; after user interaction it ends.
   * Bottom sheets disable automatic focus for this screen and all nested inputs, regardless of this prop.
   */
  initialFocus?: ScreenInitialFocus;
  /**
   * Pull to refresh, owned by the screen (2026-10-23: spint Home/Notifications/Cell hid the system spinner with
   * `tintColor="transparent"` and drew FlowerSpinner in a list header by hand). `scroll="screen"` attaches the control
   * to the body; a `scroll="content"` list passes `<ScreenRefreshControl />` as its `refreshControl`. With
   * `loadingIndicator` the system spinner is transparent and that product visual shows below the body top while
   * `refreshing`; without it the system spinner uses `screenPatternRecipe.refresh`. Bind only the user's pull: a
   * background refetch should not set `refreshing`. Requires `refreshLabel`; not with `pullToDismiss` or
   * `scrollProps.refreshControl`.
   */
  onRefresh?: () => void;
  /** The product's pull-refresh request is running (default false). */
  refreshing?: boolean;
  /** Spoken name of the refresh in progress, in the product language (e.g. "Loading new posts"). */
  refreshLabel?: string;
  scrollProps?: Pick<ScrollViewProps, "refreshControl" | "keyboardDismissMode" | "showsVerticalScrollIndicator" | "showsHorizontalScrollIndicator" | "onScroll" | "onScrollBeginDrag" | "onScrollEndDrag" | "scrollEventThrottle" | "alwaysBounceVertical" | "automaticallyAdjustKeyboardInsets">;
}>;

/**
 * For a layout nested in a body that keeps its place: the footer in there ends where this body ends. The object is stable,
 * because a part registers with it once.
 */
function useBodyGlideScope(scope: KeyboardGlideScope | null, roomLost: KeyboardGlideScope["roomLost"], ground: string | undefined): KeyboardGlideScope | null {
  const latest = useRef(roomLost);
  latest.current = roomLost;
  return useMemo(() => scope && { add: scope.add, held: scope.held, roomLost: (from, to) => latest.current(from, to), ground }, [ground, scope]);
}

/** Lifts the whole body with the footer; what passes the body's top edge is cut there instead of crossing the header. */
function FollowingBody({ enabled, glide, bodyRef, onBodyLayout, children }: Readonly<{ enabled: boolean; glide: GlidePartView; bodyRef: Ref<ComponentRef<typeof View>>; onBodyLayout(y: number): void; children: ReactNode }>) {
  if (!enabled) return children;
  const fill = { flex: 1, minHeight: 0 } as const;
  return <View ref={bodyRef} testID="hjm-screen-following-body" collapsable={false} onLayout={event => { onBodyLayout(event.nativeEvent.layout.y); glide.refresh(); }} style={{ ...fill, overflow: "hidden" }}>
    <View pointerEvents="box-none" collapsable={false} style={{ ...fill, ...glide.fixedStyle }}><Animated.View collapsable={false} style={{ ...fill, transform: [{ translateY: glide.shift }] }}>{children}</Animated.View></View>
  </View>;
}

/** Only the layout that avoids the keyboard hears a nested region's claim; one that defers to an outer avoider leaves the outer one's. */
function NestedKeyboardOwnersHost({ avoiding, owners, children }: Readonly<{ avoiding: boolean; owners: NestedKeyboardOwners; children: ReactNode }>) {
  return avoiding ? <NestedKeyboardOwnersContext.Provider value={owners}>{children}</NestedKeyboardOwnersContext.Provider> : <>{children}</>;
}

/**
 * Starting height for the next overlay header, corrected by its own measurement. iOS paints the first commit before a
 * layout-effect update lands, so starting from 0 still showed four frames of body under the header when a screen swapped
 * its loading layout for content (2026-12-22 Diairy, 60fps). Overlay headers are a safe area plus a fixed app bar, so the
 * previous screen's height is normally exact.
 */
let lastOverlayHeaderHeight = 0;

/** The centred title goes up with the content and is gone within `titleAway.distance`; `gone` only stops its touches. */
function useTitleAway(enabled: boolean) {
  const { environment } = useHjmNativeTheme();
  const [offset] = useState(() => new Animated.Value(0));
  const [gone, setGone] = useState(false);
  const { distance, rise } = screenHeaderRecipe.titleAway;
  // A body that stops partway, or has too little to scroll, left the title half faded like a disabled word (2027-01-02
  // Choose Window QA). At rest it goes to the nearer end and stays there until the scroll leaves the fading stretch.
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null), rested = useRef<number | null>(null);
  const stopWaiting = () => { if (rest.current !== null) clearTimeout(rest.current); rest.current = null; };
  useEffect(() => stopWaiting, []);
  const onOffset = useCallback((y: number) => {
    if (!enabled) return;
    stopWaiting();
    const between = y > 0 && y < distance;
    if (between && rested.current !== null) return;
    rested.current = null;
    offset.setValue(y); setGone(y >= distance);
    if (between) rest.current = setTimeout(() => {
      const end = y < distance / 2 ? 0 : distance;
      rested.current = end; setGone(end === distance);
      Animated.timing(offset, { toValue: end, duration: environment.reducedMotion ? 0 : motion.fast, useNativeDriver: false }).start();
    }, 120);
  }, [distance, enabled, environment.reducedMotion, offset]);
  const [leaving] = useState(() => ({
    opacity: offset.interpolate({ inputRange: [0, distance], outputRange: [1, 0], extrapolate: "clamp" }),
    translateY: offset.interpolate({ inputRange: [0, distance], outputRange: [0, -rise], extrapolate: "clamp" }),
  }));
  return { gone, onOffset, style: enabled ? { opacity: leaving.opacity, ...(environment.reducedMotion ? {} : { transform: [{ translateY: leaving.translateY }] }) } : null };
}
/** What the bar answers to: whether anything has gone under it, and whether the lead is gone. State changes only at the two edges. */
function useTopEdge() {
  const [scrolled, setScrolled] = useState(false), [leadPassed, setLeadPassed] = useState(false);
  const end = useRef(Number.POSITIVE_INFINITY), offset = useRef(0);
  const settle = () => { setScrolled(offset.current > 1); setLeadPassed(offset.current >= end.current); };
  return {
    scrolled, leadPassed,
    onOffset(y: number) { offset.current = y; settle(); },
    onLeadLayout(event: LayoutChangeEvent) { end.current = event.nativeEvent.layout.y + event.nativeEvent.layout.height; settle(); },
  };
}
function BodyScrollView({ onScroll, ...props }: ScrollViewProps) {
  const report = useContext(BodyOffsetReporterContext);
  return <SheetScrollView scrollEventThrottle={16} {...props} onScroll={event => { report?.(event.nativeEvent.contentOffset.y); onScroll?.(event); }} />;
}
/**
 * For a product's own list in a `scroll="content"` ScreenLayout, so that the title leaves with the content:
 * `<FlatList renderScrollComponent={renderScreenBodyScroll} />`. VirtualList and a screen-scrolled body need nothing.
 */
export function renderScreenBodyScroll(props: ScrollViewProps) {
  return <BodyScrollView {...props} />;
}
export function ScreenLayout({ title, titleBadge, titleLeading, titleLeadingAction, titleVisibility = "visible", headerAlignment = "center", header, headerPosition = "flow", scrollEdgeEffect, contentInset = "default", contentAlignment = "start", surface = "default", presentation: suppliedPresentation, exit, lead, leadTone = screenLeadRecipe.defaults.tone, actions, notice, footer, state = { kind: "ready" }, stateAction, loadingIndicator, loadingPlaceholder, children, scroll = "screen", layoutStyle, testID, scrollRef, navigationKey, scrollProps, pullToDismiss = false, keyboardAvoidance = true, safeAreaBottom = 0, safeAreaTop = 0, initialFocus = initialFocusDefaults.screen, onRefresh, refreshing = false, refreshLabel, hjmBodyInlinePadding, hjmExitSlot = false, hjmBodyFollowsKeyboard = false, hjmSingleLineTitle = false }: ScreenLayoutProps & ScreenLayoutPrivateProps) {
  if (exit) validateScreenExit(exit, false);
  if (!Number.isFinite(safeAreaTop) || safeAreaTop < 0) throw new RangeError("ScreenLayout safeAreaTop must be non-negative");
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) throw new RangeError("ScreenLayout safeAreaBottom must be non-negative");
  if (pullToDismiss && (exit?.kind !== "close" || scroll !== "screen" || header != null)) throw new TypeError("ScreenLayout pullToDismiss requires its own close exit and screen scrolling");
  if (onRefresh !== undefined) {
    if (!refreshLabel?.trim()) throw new TypeError("ScreenLayout onRefresh requires a localized refreshLabel");
    // Both read a downward pull at the top of the body; one gesture cannot mean close and reload.
    if (pullToDismiss) throw new TypeError("ScreenLayout onRefresh cannot be combined with pullToDismiss");
    if (scrollProps?.refreshControl) throw new TypeError("ScreenLayout owns the refresh control with onRefresh; drop scrollProps.refreshControl");
  }
  if (lead != null && scroll !== "screen") throw new TypeError('ScreenLayout lead requires scroll="screen"');
  const dismissal = useScreenPullDismiss(pullToDismiss && !exit?.disabled, exit?.onPress, testID, exit?.label);
  // A pull-dismiss sheet exposes its close action on the handle, without a second header row.
  const leading = exit && !pullToDismiss ? <ScreenExitButton {...exit} />
    : hjmExitSlot ? <View accessible={false} style={{ width: iconButtonRecipe.sizes.small.diameter, height: iconButtonRecipe.sizes.small.diameter }} /> : null;
  const insideAvoidance = useInsideKeyboardAvoidance();
  const avoidKeyboard = keyboardAvoidance && !insideAvoidance;
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const { overlap: liveKeyboardOverlap, glide, nestedOwners, onHostLayout: keyboardHostLayout } = useKeyboardAvoidanceHost(rootRef, avoidKeyboard);
  const keyboardOverlap = glide.layout.inset;
  const outerGlide = useContext(KeyboardGlideContext);
  // Whose keyboard motion carries this screen: its own, or that of the layout which keeps it above the keyboard.
  const glideScope = avoidKeyboard ? glide.scope : insideAvoidance ? outerGlide : null;
  // Without a footer nothing here may move, but the body is still cut late: cut as the keyboard is announced, it left an
  // empty band below it until the keyboard had come up.
  useGlidePart(avoidKeyboard ? glide.scope : null, stillPart);
  const contentBodyRef = useRef<ComponentRef<typeof View>>(null);
  const followingBodyRef = useRef<ComponentRef<typeof View>>(null);
  const centeredRef = useRef<ComponentRef<typeof View>>(null);
  const footerRef = useRef<ComponentRef<typeof View>>(null);
  const { height: windowHeight } = useWindowDimensions();
  const bodyScroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const reselectMotion = useHjmNativeTheme().environment.reducedMotion;
  useBottomNavigationReselect(navigationKey, () => bodyScroll.current?.scrollTo({ y: 0, animated: !reselectMotion }));
  const focusScope = useInitialFocusScope({ mode: initialFocus });
  const focusedInputReveal = useFocusedInputReveal(bodyScroll, { enabled: avoidKeyboard, mode: "keyboard", pendingCut: () => glide.pending((from, to) => bodyRoomLost(from, to)) });
  useRevealWithGlide(focusedInputReveal, glide, liveKeyboardOverlap);
  const cutInset = useCutInset(keyboardOverlap);
  // A product indicator makes the system control transparent, so it must also stand in for the pull itself: a refresh
  // that starts at the pull threshold and settles before release (2026-12-09 Diairy nest, one quick request) otherwise
  // never shows anything while the body is dragged down. iOS reports the overscroll as a negative offset; Android's
  // SwipeRefreshLayout does not overscroll and keeps showing the indicator only while refreshing.
  const [pulled, setPulled] = useState(false);
  const [pull] = useState(() => new Animated.Value(0));
  const trackPull = useCallback((y: number) => { pull.setValue(Math.max(0, -y)); setPulled(y < 0); }, [pull]);
  // ScrollView decorates object refs with scrollTo/scrollToEnd; mirror that instance into the host ref
  // after commit (child layout effects run before host effects) instead of passing a callback ref.
  useLayoutEffect(() => {
    if (typeof scrollRef === "function") scrollRef(bodyScroll.current);
    else if (scrollRef) (scrollRef as { current: ComponentRef<typeof ScrollView> | null }).current = bodyScroll.current;
  });
  // A top ToastRegion around this screen starts its toasts below this screen's header and notice
  // (ScreenHeaderEdgeReporterContext): the chrome height is where the body begins (or the overlay header's height), and
  // the root's window position turns it into the edge the region compares with its own. No header reports 0, and the
  // screen leaving reports 0 under the same key.
  const reportHeaderEdge = useContext(ScreenHeaderEdgeReporterContext);
  const [headerKey] = useState(() => ({}));
  const chromeHeight = useRef(0);
  const measureHeaderEdge = useCallback(() => {
    if (!reportHeaderEdge) return;
    const height = chromeHeight.current;
    if (height <= 0) { reportHeaderEdge(headerKey, 0); return; }
    rootRef.current?.measureInWindow?.((_x, y) => reportHeaderEdge(headerKey, y + height));
  }, [headerKey, reportHeaderEdge]);
  useEffect(() => {
    if (!reportHeaderEdge) return undefined;
    // Again after a hidden Activity, whose cleanup took it back: a layout that did not change sends no onLayout.
    if (chromeHeight.current > 0) measureHeaderEdge();
    return () => reportHeaderEdge(headerKey, 0);
  }, [headerKey, measureHeaderEdge, reportHeaderEdge]);
  const [overlayHeaderHeight, setOverlayHeaderHeight] = useState(lastOverlayHeaderHeight);
  const overlayHeader = headerPosition === "overlay" && header != null;
  // Measured before the first paint. onLayout answers a frame or more later, and while a heavy screen was still mounting
  // the body sat under the header for up to a second, then dropped (2026-12-22 Diairy letter). onLayout keeps following
  // later changes such as rotation.
  const overlayHeaderRef = useRef<ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    if (!overlayHeader) return;
    overlayHeaderRef.current?.measure?.((_x, _y, _width, height) => { if (height > 0) { lastOverlayHeaderHeight = height; setOverlayHeaderHeight(height); } });
  }, [overlayHeader]);
  const hasMark = titleLeading !== undefined && titleLeading !== null && titleLeading !== false;
  const showHeader = titleVisibility === "visible" || hasMark || !!leading || !!actions;
  // What covers the first in-flow region from above: the floating header, or the status area with no header at all. One
  // region clears it once, the notice when there is one; given to the body it left the notice under the status bar and a
  // gap below it, and drew the refresh spinner in the notch (2026-12-23).
  const topInset = overlayHeader ? overlayHeaderHeight : header == null && !showHeader ? safeAreaTop : 0;
  const bodyTopInset = notice ? 0 : topInset;
  const [bodyTop, setBodyTop] = useState(0);
  const refresh = useMemo<ScreenRefreshState | null>(() => onRefresh === undefined ? null : {
    refreshing, onRefresh, productIndicator: loadingIndicator != null, progressViewOffset: bodyTopInset, pull, trackPull,
  }, [bodyTopInset, loadingIndicator, onRefresh, pull, refreshing, trackPull]);
  const onBodyLayout = (y: number) => {
    if (refresh) setBodyTop(y);
    if (!overlayHeader) { chromeHeight.current = y; measureHeaderEdge(); }
  };
  // The screen-scrolled body's viewport height, for what must fit on screen inside it (ScreenBodyViewportContext).
  const [bodyViewportHeight, setBodyViewportHeight] = useState<number | null>(null);
  // Before the first paint too, so that content is not drawn a few frames after the screen (SwipeDeck, 2026-12-23).
  useMeasureBeforePaint(bodyScroll, bodyViewportHeight === null, ({ height }) => { if (height > 0) setBodyViewportHeight(height); });
  const [leadingWidth, setLeadingWidth] = useState(0), [actionsWidth, setActionsWidth] = useState(0);
  const sideWidth = Math.max(leadingWidth, actionsWidth);
  const hostInline = useContext(HostInlineInsetContext);
  const barCentered = headerAlignment === "center";
  // A timeline rests at its end, so a chat's subject stays (hjmSingleLineTitle).
  const titleAway = useTitleAway(header == null && barCentered && !hjmSingleLineTitle);
  const onTitleOffset = titleAway.onOffset;
  const scrollEdges = useTopEdge();
  const { stage: scrollStage, covered: headerPinned } = useScreenScrollStage(bodyScroll, bodyTopInset);
  const centeredHeader = !overlayHeader && header == null && showHeader && barCentered;
  // Equal side columns are measured before the first paint, as the overlay header: from onLayout alone the title was drawn
  // 18 off centre beside a lone exit and then slid into place (2026-12-23). onLayout keeps following later changes.
  const leadingRef = useRef<ComponentRef<typeof View>>(null), actionsRef = useRef<ComponentRef<typeof View>>(null);
  const hasLeading = !!leading, hasActions = !!actions;
  useLayoutEffect(() => {
    if (!centeredHeader) return;
    leadingRef.current?.measure?.((_x, _y, width) => setLeadingWidth(held => steadySize(held, width)));
    actionsRef.current?.measure?.((_x, _y, width) => setActionsWidth(held => steadySize(held, width)));
  }, [centeredHeader, hasLeading, hasActions]);
  const resolved = resolveScreenContentState(state);
  const screenScrolls = scroll === "screen" || resolved.replacesContent;
  // What the footer's fade answers to: the layout's own scroller, or the one inside a `scroll="content"` body.
  const [contentBelow, setContentBelow] = useState(false);
  const belowTracker = useContentBelowTracker(setContentBelow);
  // The screen's scroller is gone once its loading state gives way to a body that scrolls itself; its last answer goes
  // with it, before the body's own scroller reports.
  // Compared with the last commit, not left to an effect cleanup: Suspense runs that one too when it hides a screen, and
  // a screen shown again at the same size is not measured again.
  const screenScrolled = useRef(screenScrolls);
  useLayoutEffect(() => {
    if (screenScrolled.current && !screenScrolls) belowTracker.leave();
    // A scroller replaced while pulled never reports its return to the top, and the next one starts there.
    if (screenScrolled.current !== screenScrolls) { trackPull(0); onTitleOffset(0); }
    screenScrolled.current = screenScrolls;
  }, [belowTracker, onTitleOffset, screenScrolls, trackPull]);
  const { colors, palette, environment, designProfile } = useHjmNativeTheme();
  const presentation = suppliedPresentation ?? designProfile?.screens.overview;
  const profileLayout = presentation === undefined ? undefined : resolveDesignProfileScreen(presentation);
  const recipe = screenPatternRecipe;
  const padding = contentInset === "none" ? 0 : recipe.padding;
  // Inside a Sheet the sheet's own inline padding is the gutter; this screen keeps only its vertical padding.
  const inline = hostInline ? 0 : padding;
  // body-edge (review S5#9): list rows supply their own 16pt inset, so the body adds none; ChatScreen's narrower
  // timeline gutter only replaces the shared default gutter.
  const bodyInline = contentInset === "default" && !hostInline ? hjmBodyInlinePadding ?? padding : 0;
  // Icon-only route headers need no title breathing room: otherwise the 60pt
  // heading plus full body inset leaves category tabs detached from navigation.
  const compactHeader = header == null && showHeader && barCentered && titleVisibility !== "visible" && !hasMark;
  const headerVerticalPadding = compactHeader ? screenHeaderRecipe.compactPaddingVertical : screenHeaderRecipe.paddingVertical;
  // The centred header's one-line band (44 in both sizes). Its columns centre their content in this band instead of
  // in the row, so a title that wraps grows downward while exit and actions stay where a one-line header puts them
  // (2026-12-12 Utilverse device QA: beside a two-line draft name the close and ticket pill sank to the block's middle).
  const headerBand = (compactHeader ? screenHeaderRecipe.compactMinHeight : screenHeaderRecipe.minHeight) - headerVerticalPadding * 2;
  // body-bleed: a map or canvas body has no gutter on any side; header, notice and footer keep theirs.
  const bleed = contentInset === "body-bleed";
  // A notice can contain navigation tabs; keep its separation from body filters.
  const bodyPaddingTop = bleed || lead != null ? 0 : compactHeader && !notice ? Math.min(padding, screenHeaderRecipe.compactBodyTop) : padding;
  // The last region owns the bottom inset once. A footer uses max(gutter, safe area), never gutter + inset; a body that
  // ends the screen adds its gutter above the inset (see bodyEndPadding).
  // An overlay BottomNavigation covers `navigationInset` of the screen bottom (its safe area included), so the last
  // region keeps the gutter above the bar instead of each tab screen adding a spacer (BottomNavigationInsetProvider).
  // This is the only place the inset is applied: `scroll="content"` lists inside must not add it again.
  const navigationInset = useContext(BottomNavigationInsetContext);
  const lastRegionBottom = (gutter: number, overlap = keyboardOverlap) => {
    const edge = resolveScreenBottomPadding(gutter, safeAreaBottom, overlap > 0);
    return navigationInset > 0 && overlap === 0 ? Math.max(edge, gutter + navigationInset) : edge;
  };
  const bottomPadding = lastRegionBottom(padding);
  // A body that ends the screen keeps its gutter above the home indicator, the way a tab body keeps it above the bar.
  // max(gutter, inset) suits footer buttons (2026-10-17), but put the last scrolled row flush on the safe-area edge
  // (2026-11-26 오늘야구 주루 rows "세이프 존 때문에 이상해"). Bars and the keyboard already cover the inset themselves.
  // Only a screen-scrolled body: a `scroll="content"` list scrolls inside and would leave a gap under its viewport.
  const bodyEndPaddingAt = (overlap: number) => overlap > 0 || navigationInset > 0 ? lastRegionBottom(padding, overlap)
    : scroll === "screen" ? padding + safeAreaBottom : Math.max(padding, safeAreaBottom);
  // A bleeding last body still clears the safe area and the bar, only without the gutter.
  const bodyPaddingBottomAt = (overlap: number) => footer ? (bleed ? 0 : padding) : bleed ? lastRegionBottom(0, overlap) : bodyEndPaddingAt(overlap);
  const bodyPaddingBottom = bodyPaddingBottomAt(keyboardOverlap);
  const visibleBottom = bodyViewportHeight === null ? null : bodyViewportHeight - bodyPaddingBottom;
  const bodyViewport = useMemo<ScreenBodyViewport>(() => ({ visibleBottom, content: () => bodyScroll.current?.getInnerViewRef() ?? null }), [visibleBottom]);
  const placeholder = useLoadingPlaceholder({ loading: resolved.busy && loadingPlaceholder != null, ready: state.kind === "ready", label: loadingLabel(state), fill: true, children: loadingPlaceholder });
  // What a keyboard motion does to this screen (keyboard-glide.ts). The screen loses the keyboard's height at its lower
  // edge, or what the layout around it loses; the footer goes up by that, less the padding it no longer needs. A body
  // read from the top stays, one centred in what is left goes half the way, one that stands on the footer goes with it.
  const overlapAt = (lift: KeyboardLift) => avoidKeyboard ? lift.inset : 0;
  function bodyRoomLost(from: KeyboardLift, to: KeyboardLift): number {
    const lost = glideScope?.roomLost(from, to) ?? 0;
    return footer ? lost - (lastRegionBottom(padding, overlapAt(from)) - lastRegionBottom(padding, overlapAt(to))) : lost;
  }
  const contentRoomLost = (from: KeyboardLift, to: KeyboardLift) => bodyRoomLost(from, to) - (bodyPaddingBottomAt(overlapAt(from)) - bodyPaddingBottomAt(overlapAt(to)));
  const footerGlide = useGlidePart(footer ? glideScope : null, {
    measure: () => measurePlace(footerRef, rootRef),
    predict: (from, to) => -bodyRoomLost(from, to),
  });
  const centersReady = contentAlignment === "center" && state.kind === "ready";
  // Read against the scrolled content, or a scroll would count as a change of place.
  const [scrolledContent] = useState(() => ({ get current() { return bodyScroll.current?.getInnerViewRef?.() ?? null; } }));
  const isCentered = !placeholder.held && (centersReady || state.kind !== "ready");
  const centered = useGlidePart(isCentered ? glideScope : null, {
    measure: () => measurePlace(centeredRef, screenScrolls ? scrolledContent : contentBodyRef),
    predict: (from, to) => {
      const lost = contentRoomLost(from, to), height = centered.part.frame?.height;
      const viewport = measurePlace(screenScrolls ? bodyScroll : contentBodyRef, rootRef)?.height;
      if (height === undefined || viewport === undefined) return -lost / 2;
      const free = viewport - bodyPaddingTop - bodyTopInset - bodyPaddingBottom - height;
      return (Math.max(0, free - lost) - Math.max(0, free)) / 2;
    },
  });
  // Around the centred block alone: its size does not change with the viewport, as the body's does.
  const center = (children: ReactNode) => <View ref={centeredRef} testID="hjm-screen-center" pointerEvents="box-none" collapsable={false} onLayout={centered.refresh} style={{ marginVertical: "auto", flexShrink: 0, width: "100%", ...centered.fixedStyle }}>
    <Animated.View collapsable={false} style={{ transform: [{ translateY: centered.shift }] }}>{children}</Animated.View>
  </View>;
  const ready = contentAlignment === "center" ? center(children) : children;
  // body-edge/body-bleed hand the body gutter to product content (rows, a map); the shared state group has no inset
  // of its own, so it keeps the screen gutter instead of putting copy against the screen edge.
  const stateInline = contentInset === "body-edge" || bleed ? inline : 0;
  const bodyFollows = hjmBodyFollowsKeyboard && !isCentered && (placeholder.held !== null || (state.kind === "ready" && !screenScrolls));
  const following = useGlidePart(bodyFollows ? glideScope : null, {
    // Its lower edge is what stands on the footer.
    measure: () => {
      const frame = measurePlace(followingBodyRef, rootRef);
      return frame && { y: frame.y + frame.height - bodyPaddingBottom, height: frame.height };
    },
    predict: (from, to) => -contentRoomLost(from, to),
  });
  const canvas = surface === "transparent" || designProfile?.material.canvas ? "transparent" : surface === "grouped" ? groupedCanvas(colors) : colors.bg;
  // A transparent screen in a Sheet stands on the sheet's colour.
  const ground = canvas === "transparent" ? glideScope?.ground : canvas;
  const hasLead = lead != null && !resolved.replacesContent;
  const leadTint = hasLead && leadTone === "brand" ? resolveColorReference(screenLeadRecipe.background, palette) : null;
  const barTint = leadTint !== null && !scrollEdges.leadPassed ? leadTint : null;
  // The host keeps the status bar clear and paints it with the page colour, which cut a tinted lead off below the clock
  // (2027-01-01 Yajalal), and a navigator clips what a screen draws above itself. So the screen tells ScreenHost its tint.
  const windowTop = useHjmNativeSafeAreaInsets().top ?? 0;
  const [underStatusBar, setUnderStatusBar] = useState(false);
  const measureWindowTop = () => { if (windowTop > 0) rootRef.current?.measureInWindow?.((_x, y) => setUnderStatusBar(Math.abs(y - windowTop) < 1)); };
  useReportTopTint(underStatusBar, barTint);
  const bodyGlide = useBodyGlideScope(glideScope !== null && !screenScrolls && !bodyFollows && !isCentered ? glideScope : null, contentRoomLost, ground);
  const body = placeholder.held || state.kind === "ready" ? <ScreenBodyInsetContext.Provider value={bodyInline}>{placeholder.held ?? ready}</ScreenBodyInsetContext.Provider> : center(<View style={{ alignItems: "center", gap: recipe.stateGap, paddingVertical: profileLayout?.gap ?? recipe.sectionGap, paddingHorizontal: stateInline }}>
    {/* Keep loading copy in Spinner's accessibility name rather than a visible
        second status, matching the shared spinner-only loading contract. */}
    {resolved.busy ? (loadingIndicator ? <View accessible accessibilityRole="progressbar" accessibilityLabel={[state.title, state.description].filter(Boolean).join(". ")} accessibilityState={{ busy: true }} accessibilityLiveRegion="polite" style={{ alignItems: "center" }}><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{loadingIndicator}</View></View> : <Spinner label={[state.title, state.description].filter(Boolean).join(". ")} />) : <ScreenStateCopy state={state} />}{stateAction}
  </View>);
  // The mark is decorative beside a visible title (hidden from assistive tech, as TopBar titleLeading); standing
  // alone it becomes the header, named by `title`.
  const mark = hasMark ? titleLeadingAction ? <IdentityAction action={titleLeadingAction}>{titleLeading}</IdentityAction> : <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexShrink: 0, alignItems: "center", justifyContent: "center" }}>{titleLeading}</View> : null;
  // A mark labels its title, so the two form one non-wrapping group whose heading shrinks and wraps beside the mark.
  // In the wrapping title row the heading kept its natural width and a long title dropped under a lone mark
  // (2026-10-23, same fault as StatisticGroup and CompositionLayout); the badge still wraps after the group.
  // The name opens what the picture beside it opens (2026-12-31: the 1:1 header name did nothing when tapped).
  const namedTitle = titleLeadingAction && hasMark ? <IdentityNameAction action={titleLeadingAction}>{title}</IdentityNameAction> : title;
  const markedTitle = (heading: ReactNode) => mark ? <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexShrink: 1, minWidth: 0, maxWidth: "100%"}}>{mark}<View style={{ flexShrink: 1, minWidth: 0 }}>{heading}</View></Stack> : heading;
  const badge = <TitleBadge>{titleBadge}</TitleBadge>;
  const standaloneMark = (centered: boolean) => mark ? <View accessible accessibilityRole="header" accessibilityLabel={title} style={{ alignItems: centered ? "center" : "flex-start" }}>{mark}</View> : null;
  const Root = pullToDismiss ? Animated.View : View;
  // Dragging the body puts a soft keyboard away (2026-12-16 Utilverse 점심 룰렛: after 넣기 the field keeps focus to add
  // the next one, and nothing but the return key closed the keyboard, which covered the list's end and the footer under
  // the preview). RN's default `none` never dismisses on a drag; iOS `interactive` (Sheet's body) waits for the finger to
  // reach the keyboard, so scrolling the list up still kept it. A tap on a non-interactive point of the body already
  // dismisses (`keyboardShouldPersistTaps="handled"`), and a press on a body or footer control keeps the keyboard.
  const keyboardDismissMode = scrollProps?.keyboardDismissMode ?? "on-drag";
  // The same tap on a `scroll="content"` body, which has no ScrollView of the screen's to dismiss it: the body takes a
  // touch only when nothing inside it did (a control, the host's own list, which keeps its own keyboardShouldPersistTaps,
  // claim it first) and only while a field holds the keyboard, and ends the typing on release. Until 2026-12-20 a body
  // with no scrolling (a Utilverse 3D draft under its 고치기 field) kept the keyboard whatever was tapped (QA round 35·36).
  const endsTypingOnTap = () => Keyboard.isVisible() && TextInput.State.currentlyFocusedInput() != null;
  return <Root ref={rootRef} onLayout={() => { keyboardHostLayout(); measureHeaderEdge(); measureWindowTop(); }} onAccessibilityEscape={pullToDismiss ? dismissal.close : undefined} testID={testID} accessibilityLabel={titleVisibility !== "visible" || header ? title : undefined} onTouchStart={focusScope.onTouchStart} style={[{ flex: 1, minHeight: 0, width: "100%", maxWidth: profileLayout?.maxWidth ?? recipe.maxWidth, alignSelf: "center", backgroundColor: canvas, ...(keyboardOverlap > 0 ? { paddingBottom: keyboardOverlap } : {}) }, layoutStyle, ...(pullToDismiss ? [{ transform: [{ translateY: dismissal.offset }] }] : [])]}>
    <ScreenRefreshContext.Provider value={refresh}><KeyboardGlideContext.Provider value={null}><KeyboardAvoidanceContext.Provider value={insideAvoidance || avoidKeyboard}><NestedKeyboardOwnersHost avoiding={avoidKeyboard} owners={nestedOwners}><InitialFocusProvider scope={focusScope}>
    {dismissal.handle}
    {scrollEdgeEffect ? <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", top: 0, start: 0, end: 0, height: (overlayHeader ? overlayHeaderHeight : safeAreaTop) + recipe.padding, zIndex: 1 }}>{scrollEdgeEffect}</View> : null}
    {/* Not TopBar: this is the page heading (titleLarge, actions wrap under the title at
        large text), while TopBar is a fixed-height app bar with a single-line title and safe-area top.
        Importing it would also pull navigation.js (tabs/gooey indicator) into every screens graph.
        Hosts that want the app bar pass <TopBar> through `header`. */}
    {overlayHeader ? <View ref={overlayHeaderRef} pointerEvents="box-none" onLayout={event => { const height = event.nativeEvent.layout.height; setOverlayHeaderHeight(height); if (height > 0) lastOverlayHeaderHeight = height; chromeHeight.current = height; measureHeaderEdge(); }} style={{ position: "absolute", top: 0, start: 0, end: 0, zIndex: 2 }}>{header}</View> : header ?? (!showHeader ? null : barCentered ? <View style={{ minHeight: compactHeader ? screenHeaderRecipe.compactMinHeight : screenHeaderRecipe.minHeight, ...(barTint ? { backgroundColor: barTint } : {}), paddingHorizontal: inline, paddingVertical: headerVerticalPadding, flexDirection: "row", alignItems: "flex-start", gap: recipe.itemGap }}>
      {/* Minimum side widths keep intrinsic control rows measurable. A fixed width re-constrained
          the caption to its previous measurement and wrapped the settings version inside 44pt.
          Equal side columns center the title; in-flow controls also contribute their height so
          wrapping a title/badge cannot shrink controls and start another Yoga layout cycle. */}
      <View style={{ minWidth: sideWidth, minHeight: headerBand, flexShrink: 0, alignItems: "flex-start", justifyContent: "center" }}>
        <View ref={leadingRef} onLayout={event => { const { width } = event.nativeEvent.layout; setLeadingWidth(held => steadySize(held, width)); }} style={{ alignSelf: "flex-start", flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{leading}</View>
      </View>
      <Animated.View testID="hjm-screen-title" pointerEvents={titleAway.gone ? "none" : "auto"} style={[{ flex: 1, minWidth: 0, minHeight: headerBand, alignItems: "center", justifyContent: "center", gap: 4 }, titleAway.style]}>
        {titleVisibility === "visible" ? <Stack axis="inline" gap="xs" align="center" justify="center" layoutStyle={{flexWrap: hjmSingleLineTitle ? "nowrap" : "wrap", maxWidth: "100%"}}>{markedTitle(<Heading level={screenHeaderRecipe.centeredTitleLevel} semanticLevel={1} align="center" {...(hjmSingleLineTitle ? { numberOfLines: 1 } : {})}>{namedTitle}</Heading>)}{badge}</Stack> : standaloneMark(true)}
      </Animated.View>
      <View style={{ minWidth: sideWidth, minHeight: headerBand, flexShrink: 0, alignItems: "flex-end", justifyContent: "center" }}>
        <View ref={actionsRef} onLayout={event => { const { width } = event.nativeEvent.layout; setActionsWidth(held => steadySize(held, width)); }} style={{ alignSelf: "flex-end", flexShrink: 0, flexDirection: "row", alignItems: "center", gap: topBarRecipe.gap }}>{actions}</View>
      </View>
    </View> : <View style={{ ...(barTint ? { backgroundColor: barTint } : {}), flexDirection: profileLayout?.headerAxis ?? "row", flexWrap: "wrap", alignItems: profileLayout ? (profileLayout.centered ? "center" : "flex-start") : "center", ...(profileLayout ? { paddingVertical: padding } : { minHeight: screenHeaderRecipe.startMinHeight, paddingVertical: screenHeaderRecipe.paddingVertical }), paddingHorizontal: inline, gap: recipe.itemGap }}>
      {/* Reserve a readable title column; wrapping moves actions below it at large text. */}
      {leading}<View style={{ flexGrow: 1, flexShrink: 1, ...(profileLayout?.headerAxis === "column" ? { width: "100%" as const } : { flexBasis: recipe.headerMinWidth * environment.textScale }) }}>
        {/* Same Heading level as Web (screenHeaderRecipe.titleLevel), with or without a design profile. */}
        {titleVisibility === "visible" ? <Stack axis="inline" gap="xs" align="center" justify={profileLayout?.centered ? "center" : "start"} wrap>{markedTitle(<Heading level={screenHeaderRecipe.titleLevel} semanticLevel={1} {...(profileLayout?.centered ? { align: "center" as const } : {})}>{namedTitle}</Heading>)}{badge}</Stack> : standaloneMark(!!profileLayout?.centered)}
      </View><Stack axis="inline" align="center" gap={topBarRecipe.gap}>{actions}</Stack>
    </View>)}
    {/* A bleeding body has no top gutter, so the notice keeps its own below it instead of touching the map or canvas
        (2026-12-18 Utilverse draft preview: the entry notice sat flush on the running mini-app). */}
    {notice ? <View style={{ paddingTop: topInset, paddingHorizontal: inline, paddingBottom: bleed ? padding : 0 }}>{notice}</View> : null}
    {/* Content passing under the bar dissolves into it instead of being cut by its lower edge (2027-01-01). */}
    {screenScrolls && !overlayHeader && !scrollEdgeEffect && (header != null || showHeader) && (barTint ?? ground) !== undefined
      ? <View pointerEvents="none" style={{ height: 0, zIndex: 1 }}><ScrollEdgeFade testID="hjm-screen-top-fade" edge="top" visible={scrollEdges.scrolled && !headerPinned} color={(barTint ?? ground)!} /></View> : null}
    <SurfaceFillContext.Provider value={null}><SurfaceFrameContext.Provider value={null}><ContentBelowReporterContext.Provider value={screenScrolls ? null : setContentBelow}><BodyOffsetReporterContext.Provider value={screenScrolls ? null : onTitleOffset}>
    <FollowingBody enabled={hjmBodyFollowsKeyboard} glide={following} bodyRef={followingBodyRef} onBodyLayout={onBodyLayout}>
    {screenScrolls ? <SheetScrollView {...scrollProps} {...(refresh ? { refreshControl: <HjmRefreshControl refresh={refresh} /> } : {})} onLayout={event => { const { y, height } = event.nativeEvent.layout; setBodyViewportHeight(height); belowTracker.onViewport(height); focusedInputReveal.onLayoutChange(); if (!hjmBodyFollowsKeyboard && (refresh || reportHeaderEdge)) onBodyLayout(y); }} ref={bodyScroll} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode={keyboardDismissMode} scrollEventThrottle={scrollProps?.scrollEventThrottle ?? 16} onContentSizeChange={(_width, height) => { belowTracker.onContent(height); focusedInputReveal.onLayoutChange(); scrollStage.remeasure(); }} onFocus={focusedInputReveal.focusProps.onFocus} {...cutInset} scrollToOverflowEnabled={glide.rising /* the field's place in the cut body can lie past the end of the taller one */} onScroll={event => { focusedInputReveal.onScroll(event); belowTracker.onOffset(event.nativeEvent.contentOffset.y); onTitleOffset(event.nativeEvent.contentOffset.y); scrollEdges.onOffset(event.nativeEvent.contentOffset.y); scrollStage.onOffset(event.nativeEvent.contentOffset.y); if (refresh?.productIndicator) trackPull(event.nativeEvent.contentOffset.y); scrollProps?.onScroll?.(event); }}
      alwaysBounceVertical={pullToDismiss || scrollProps?.alwaysBounceVertical}
      onScrollBeginDrag={event => { scrollStage.remeasure(); dismissal.onScrollBeginDrag(event); scrollProps?.onScrollBeginDrag?.(event); }}
      onScrollEndDrag={event => { dismissal.onScrollEndDrag(event); scrollProps?.onScrollEndDrag?.(event); }}
      contentContainerStyle={{ flexGrow: 1, padding, paddingTop: bodyPaddingTop + bodyTopInset, paddingBottom: bodyPaddingBottom, paddingHorizontal: bodyInline }} accessibilityState={{ busy: resolved.busy }}><ScreenScrollStageContext.Provider value={scrollStage}><ScreenBodyScrollContext.Provider value="screen"><ScreenBodyViewportContext.Provider value={bodyViewport}>{hasLead ? <View onLayout={scrollEdges.onLeadLayout} style={{ marginHorizontal: -bodyInline, marginBottom: screenLeadRecipe.gap,
          ...(leadTint ? { backgroundColor: leadTint, paddingBottom: screenLeadRecipe.paddingBlock.bottom } : {}) }}>
        {leadTint ? <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: -screenLeadRecipe.overscroll, height: screenLeadRecipe.overscroll, backgroundColor: leadTint }} /> : null}
        <View style={leadTint ? { paddingTop: screenLeadRecipe.paddingBlock.top, paddingHorizontal: inline } : null}>{lead}</View>
      </View> : null}{body}{placeholder.leaving}</ScreenBodyViewportContext.Provider></ScreenBodyScrollContext.Provider></ScreenScrollStageContext.Provider></SheetScrollView>
      : <View ref={contentBodyRef} collapsable={false} onLayout={!hjmBodyFollowsKeyboard && (refresh || reportHeaderEdge) ? event => onBodyLayout(event.nativeEvent.layout.y) : undefined} onStartShouldSetResponder={endsTypingOnTap} onResponderRelease={() => Keyboard.dismiss()} style={{ flex: 1, minHeight: 0, padding, paddingTop: bodyPaddingTop + bodyTopInset, paddingBottom: bodyPaddingBottom, paddingHorizontal: bodyInline }}><ScreenScrollStageContext.Provider value={null}><ScreenBodyScrollContext.Provider value="content"><KeyboardGlideContext.Provider value={bodyGlide}>{body}</KeyboardGlideContext.Provider>{placeholder.leaving}</ScreenBodyScrollContext.Provider></ScreenScrollStageContext.Provider></View>}
    </FollowingBody>
    </BodyOffsetReporterContext.Provider></ContentBelowReporterContext.Provider></SurfaceFrameContext.Provider></SurfaceFillContext.Provider>
    {/* Wherever the system spinner is transparent this stands in for it, except beside the body's own loading sign. */}
    {refresh && refresh.productIndicator && (refresh.refreshing || pulled) && !resolved.busy && !placeholder.held ? <View pointerEvents="none" {...(refresh.refreshing ? { accessible: true, accessibilityRole: "progressbar" as const, accessibilityLabel: refreshLabel, accessibilityState: { busy: true }, accessibilityLiveRegion: "polite" as const } : { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const })} testID="hjm-screen-refresh-indicator" style={{ position: "absolute", top: bodyTop + refresh.progressViewOffset + recipe.refresh.indicatorOffset, start: 0, end: 0, alignItems: "center", zIndex: 1 }}><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{loadingIndicator}</View></View> : null}
    {/* The footer owns the bar (fade, padding, surface) unless contentInset="none" hands every inset to the host;
        only then may BottomCTA render bare, otherwise it keeps its own bar (utilverse tool footers lost theirs, 2026-10-17). */}
    {footer ? <Animated.View pointerEvents="box-none" collapsable={false} onLayout={footerGlide.refresh} style={{ transform: [{ translateY: footerGlide.shift }] }}><View ref={footerRef} testID="hjm-screen-footer" collapsable={false} style={{ padding, paddingHorizontal: inline, paddingBottom: bottomPadding, ...footerGlide.fixedStyle }}>
      {/* On its way the footer passes over the body, which is cut only once it has arrived. A screen drawn over a
          wallpaper or a material has no colour to cover it with. */}
      {footerGlide.moving && ground !== undefined ? <View testID="hjm-screen-footer-cover" pointerEvents="none" style={{ position: "absolute", top: 0, bottom: -windowHeight, left: 0, right: 0, backgroundColor: ground }} /> : null}
      {contentInset === "none" ? null : <ScrollEdgeFade testID="hjm-screen-footer-fade" visible={contentBelow} color={ground ?? colors.bg} gap={screenScrolls ? 0 : bodyPaddingBottom} />}
      <ContentBelowContext.Provider value={contentBelow}><ScreenFooterContext.Provider value={contentInset === "none" ? null : { bottomPadding }}><BottomEntryFocusBoundary>{footer}</BottomEntryFocusBoundary></ScreenFooterContext.Provider></ContentBelowContext.Provider></View></Animated.View> : null}
    </InitialFocusProvider></NestedKeyboardOwnersHost></KeyboardAvoidanceContext.Provider></KeyboardGlideContext.Provider></ScreenRefreshContext.Provider>
  </Root>;
}

export type { ScreenHostEdge, ScreenHostSurface } from "@hjmds/design-contracts/screen-patterns";
export type ScreenHostProps = Readonly<{
  children?: ReactNode;
  /**
   * Window edges padded by HjmNativeProvider `safeAreaInsets` (default top, right, left). Leave `bottom` to the
   * screen's `safeAreaBottom`, which pads the last region max(gutter, inset) once; add it only around content that
   * has no ScreenLayout/footer of its own.
   */
  edges?: readonly ScreenHostEdge[];
  /** `default` paints the theme canvas behind the insets and beside the reading column; `transparent` keeps an outer wallpaper. */
  surface?: ScreenHostSurface;
  testID?: string;
}>;

/**
 * The outer host of routes (around a navigator or one screen): the full window, painted with the canvas, padded by
 * the provider's window insets for `edges`. Replaces product `SafeAreaView` + `colors.bg` wrappers (2026-10-23).
 */
export function ScreenHost({ children, edges = screenHostDefaults.edges, surface = screenHostDefaults.surface, testID }: ScreenHostProps) {
  const { colors } = useHjmNativeTheme();
  const { tint, report, forget } = useHostTopTint();
  const padding = resolveScreenHostInsets(edges, useHjmNativeSafeAreaInsets());
  if (surface !== "default" && surface !== "transparent") throw new TypeError(`Unsupported ScreenHost surface: ${String(surface)}`);
  return <View testID={testID} style={{ flex: 1, minHeight: 0, width: "100%", backgroundColor: surface === "transparent" ? "transparent" : colors.bg, paddingTop: padding.top, paddingRight: padding.right, paddingBottom: padding.bottom, paddingLeft: padding.left }}>
    {tint !== null && padding.top > 0 ? <View testID="hjm-screen-host-tint" pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: padding.top, backgroundColor: tint }} /> : null}
    <HostTopTintContext.Provider value={report}><HostTopForgetContext.Provider value={forget}>{children}</HostTopForgetContext.Provider></HostTopTintContext.Provider>
  </View>;
}

/**
 * Styles for a product scroller that owns the body with `scroll="content"` (FlatList, SectionList): `style` reaches
 * across the ScreenLayout body gutter and `contentContainerStyle` pads it back, so items stay on the gutter while the
 * clip moves to the screen edges. A bleeding CollectionRail inside then scrolls edge to edge instead of being cut by
 * the list (spint home re-added a gutter per section under `body-edge` to get one edge-to-edge rail, 2026-10-17).
 * Outside a ScreenLayout body it returns zero room.
 */
export function useScreenBodyScrollRoom() {
  const room = listRowScrollRoom(useContext(ScreenBodyInsetContext));
  return { style: room.viewport, contentContainerStyle: room.content };
}

/**
 * `rows`: the group's rows, drawn as one List card named by `title` (2026-12-31 user: the default settings page is laid out as
 * Diairy's). Every product wrapped its groups in List itself, and a one-row group left bare stood off the carded ones.
 * Pass a keyed array or siblings, not a fragment. `children` follow the card: a caption or a failure notice, or a group
 * the product draws whole.
 */
export type SettingsScreenSection = Readonly<{ id: string; title: string; description?: string; rows?: ReactNode; children?: ReactNode }>;
export type SettingsScreenProps = Omit<ScreenLayoutProps, "children" | "scroll"> & Readonly<{ profile?: ReactNode; sections: readonly SettingsScreenSection[];
  /** One quiet line that ends the page after every group: the app version. */
  footnote?: string }>;
export function SettingsScreen({ profile, sections, footnote, ...props }: SettingsScreenProps) {
  // Settings group labels are subordinate to the screen title. Generic Section uses
  // editorial headings, which overwhelmed ordinary rows in Spint (2026-10-08 QA).
  return <ScreenLayout surface={sections.some(section => section.rows) ? "grouped" : "default"} {...props}><Stack gap="md">{profile}{sections.map(section =>
    <Stack key={section.id} gap="xs">
      <Text variant="label" emphasis="strong" tone="muted" accessibilityRole="header">{section.title}</Text>
      {section.description ? <Text variant="caption" tone="muted">{section.description}</Text> : null}
      {section.rows ? <List label={section.title}>{section.rows}</List> : null}
      {section.children}
    </Stack>)}{footnote ? <Text variant="caption" tone="muted">{footnote}</Text> : null}</Stack></ScreenLayout>;
}

/** Conversation rows own their inset; products supply routing/data and the optional virtualized host.
 * Keep this composition shared with Showcase: rebuilding it in BurnTok doubled gutters (2026-10-25).
 */
export type ConversationListScreenProps = Omit<ScreenLayoutProps, "contentInset" | "notice"> & Readonly<{
  search?: ReactNode;
  notice?: ReactNode;
}>;
export function ConversationListScreen({ search, notice, initialFocus = "none", ...props }: ConversationListScreenProps) {
  // The list is what the reader came for; its search field is a tool. The screen default put the cursor there on every
  // visit, and the keyboard covered half the conversations (2027-01-01 Yajalal).
  return <ScreenLayout {...props} initialFocus={initialFocus} contentInset="body-edge"
    notice={search || notice ? <Stack gap="sm">{search}{notice}</Stack> : undefined} />;
}

export type NotificationInboxScreenProps = Omit<ScreenLayoutProps, "children"> & Readonly<{ filters?: ReactNode; rowPresentation?: "item" | "preview"; children: ReactNode }>;
export function NotificationInboxScreen({ filters, children, notice, rowPresentation = "item", ...props }: NotificationInboxScreenProps) {
  return <ScreenLayout {...props} {...(rowPresentation === "preview" ? { contentInset: "body-edge" as const } : {})}
    notice={notice || filters ? <Stack gap="sm">{notice}{filters}</Stack> : undefined}>{children}</ScreenLayout>;
}

/** Read/unread is a dot for the eye and localized copy for assistive technology; rendering never marks an item read. */
export type NotificationItemProps = Omit<ListRowProps, "description" | "selected" | "titleStyle"> & Readonly<{
  /** The member's name inside `title`, drawn strong. With `leadingAction`, pressing it opens the same profile as the picture (2026-12-31). */
  actorName?: string;
  read: boolean;
  /** Localized state, and the kind where the product adds it. Spoken with the row, not drawn (2027-01-01). */
  statusLabel: string;
  /** Drawn right after the title. */
  timestamp: string;
  description?: string;
  /** Localized name of the unread state, spoken with an unread row unless `statusLabel` already says it. */
  unreadLabel?: string;
  /** Kind of the notification on the corner of `leading`; same contract as NotificationRow `avatarBadge`. */
  avatarBadge?: NotificationBadgeContent;
}>;
export function NotificationItem({ actorName, read, statusLabel, timestamp, description, unreadLabel, avatarBadge, leading, ...props }: NotificationItemProps) {
  if (unreadLabel !== undefined && unreadLabel.trim().length === 0) throw new TypeError("NotificationItem unreadLabel must not be empty");
  const unreadName = spokenUnread(!read, unreadLabel, statusLabel);
  const privateProps: ListRowPrivateProps = { hjmUnread: !read, hjmSpokenMeta: `${statusLabel} · ${timestamp}`, hjmPortrait: Boolean(leading),
    hjmSentence: { content: actorSentence(props.title, actorName, props.leadingAction), time: timestamp },
    ...(unreadName === undefined ? {} : { hjmSpokenUnread: unreadName }) };
  return <ListRow {...props} {...(leading === undefined ? {} : { leading: leading ? <NotificationPortrait badge={avatarBadge} unread={!read}>{leading}</NotificationPortrait> : leading })}
    /* Renderer-private inputs, not deprecated titleStyle (list-row-private.ts). */ {...privateProps}
    {...(description === undefined ? {} : { description })} />;
}

export type ChatScreenProps = Omit<ScreenLayoutProps, "footer" | "titleLeading" | "titleLeadingAction"> & Readonly<{
  composer: ReactNode;
  /** Shown while the reader is away from the latest message; the host owns scroll position and visibility. */
  jumpToLatest?: Readonly<{ label: string; icon: ReactNode; onPress(): void }>;
  /** Peer or room photo beside the centered title; group rooms add the member count through `titleBadge`. */
  avatar?: ReactNode;
  /** Opens the peer profile (or group details); omit for a decorative avatar. */
  avatarAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
}>;
/** Wrap with existing KeyboardAvoiding (or the host's keyboard adapter), never both. */
export function ChatScreen({ composer, jumpToLatest, avatar, avatarAction, scroll = "content", ...props }: ChatScreenProps) {
  // An empty conversation must still allow its first message; unavailable states hide input.
  // A first load drawn as a loading placeholder keeps the composer bar where it will be, inert and out of the reader's
  // way: the timeline is anchored to the composer, so without the bar the placeholder bubbles sat a bar lower and the
  // real ones landed above them (2026-12-12 Utilverse DM skeleton). The busy region stays the one thing announced.
  const placeholderLoad = props.state?.kind === "loading" && props.loadingPlaceholder != null;
  const showComposer = !props.state || props.state.kind === "ready" || props.state.kind === "empty" || placeholderLoad;
  // Anchor the jump control to the composer edge so it floats over the timeline without measuring the footer.
  // Conversations center the peer between back and tools and use the measured 10pt timeline gutter (2026-10-16).
  // A room named after its people is longer than the row: it is cut, and the count stays beside it (2027-01-01 QA).
  return <ScreenLayout {...props} scroll={scroll} hjmSingleLineTitle hjmBodyFollowsKeyboard hjmBodyInlinePadding={chatMessageRecipe.timelineInset} titleLeading={avatar} {...(avatarAction ? { titleLeadingAction: avatarAction } : {})} footer={showComposer ? <View style={{ position: "relative" }} {...(placeholderLoad ? { pointerEvents: "none" as const, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const } : {})}>
    {jumpToLatest && !placeholderLoad ? <View style={{ position: "absolute", bottom: "100%", end: 0, marginBottom: chatMessageRecipe.jumpToLatestGap + screenPatternRecipe.padding }}><IconButton label={jumpToLatest.label} size="small" shape="circle" tone="secondary" onPress={jumpToLatest.onPress}>{jumpToLatest.icon}</IconButton></View> : null}
    {composer}</View> : null} />;
}

export type MessageComposerProps = Omit<MessageComposerDescriptor, "attachmentCount"> & Readonly<{
  maxLength?: number;
  /** Opt-in count/ring appears only near the actual maxLength; never trims drafts. */
  lengthFeedback?: ComposerLengthFeedback;
  sendDisabled?: boolean;
  additionalContent?: boolean;
  leadingAction?: ReactNode;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** Release typing presence when the host input loses focus. */
  onBlur?: () => void;
  onValueChange(value: string): void;
  onSend(value: string): void;
  /** Emoji row above the input; a tap appends the emoji to the draft (measured comment sheet, 2026-10-16). */
  /** Outside the field, beside the input row (e.g. the writer's avatar); the quick-insert row stays full width. */
  leading?: ReactNode;
  quickInserts?: Readonly<{ label: string; items: readonly Readonly<{ id: string; emoji: string; label: string }>[] }>;
  context?: ReactNode;
  replyTo?: Readonly<{ author: string; excerpt: string; cancelLabel: string; onCancel(): void }>;
  /** Editing keeps the same input mounted. The host owns the saved draft and server confirmation. */
  editTarget?: Readonly<{ label: string; excerpt: string; cancelLabel: string; onCancel(): void }>;
  /** Icon mode puts the send/attachment action inside the growing field. */
  sendIcon?: ReactNode;
  /** Reference comment layout: a filled circular send action inside the field. */
  sendPresentation?: "inline" | "circle";
  attachmentAction?: Readonly<{ label: string; icon: ReactNode; onPress(): void; disabled?: boolean;
    /**
     * Icon mode only: the button keeps its place in the field, before the send button, once there is something to send.
     * A reply that opens with "@name " otherwise never shows it (2026-12-31 Utilverse comment photos). Default false:
     * the send button takes its place.
     */
    persistent?: boolean }>;
  attachments?: readonly (MessageAttachmentDescriptor & Readonly<{ preview: ReactNode }>)[];
  onRemoveAttachment?: (id: string) => void;
}>;
export function MessageComposer({ leading, quickInserts, value, label, sendLabel, placeholder = label, description, descriptionAlign = "start", error, invalid = false, submitMode = "newline", onBlur, disabled = false, pending = false, onValueChange, onSend, maxLength, lengthFeedback, sendDisabled = false, additionalContent = false, leadingAction, inputRef, context, replyTo, editTarget, sendIcon, sendPresentation = "inline", attachmentAction, attachments = [], onRemoveAttachment }: MessageComposerProps) {
  if (replyTo && editTarget) throw new TypeError("A composer cannot reply and edit at the same time");
  const target = editTarget ? { ...editTarget, author: editTarget.label } : replyTo;
  validateMessageAttachments(attachments);
  if (attachments.length && !onRemoveAttachment) throw new TypeError("Attachments require a removal callback");
  if (lengthFeedback && maxLength === undefined) throw new TypeError("Composer length feedback requires maxLength");
  const limit = !lengthFeedback ? null : resolveComposerLimit(value, maxLength!, lengthFeedback.threshold);
  // The field's own maxLength stops typing only; text the product or a quick emoji adds is checked here, in the field's
  // UTF-16 units (an emoji is two or more).
  const exceeds = (text: string) => maxLength !== undefined && text.length > maxLength;
  const canSend = !sendDisabled && !exceeds(value) && canSubmitMessage({ value, label, sendLabel, disabled, pending, attachmentCount: attachments.length + (additionalContent ? 1 : 0) });
  const locked = disabled || pending;
  // Sending empties the field and the attach button takes the send button's place, so the second tap of a double tap
  // opened the photo picker (2027-01-01 Utilverse QA).
  const sentAt = useRef(0);
  const doublePressWindow = 800;
  const sendDiameter = iconButtonRecipe.sizes[sendPresentation === "circle" ? "small" : "medium"].diameter;
  // A bounded corner radius keeps multiline/large-text content inside the field instead of a tall pill.
  const hasContent = !!value.trim() || attachments.length > 0 || additionalContent;
  const { colors, tokens, environment } = useHjmNativeTheme();
  // The error is announced by TextArea's shared FieldMessage (internal/field-frame.tsx), on Android and iOS.
  const compactField: FieldPrivateProps = { hjmCompactMultiline: true, hjmHeld: pending, hjmDescriptionAlign: descriptionAlign };
  // Drawn once: a kept button is not repeated at the end of the attachment strip.
  const keepsAttach = !!sendIcon && !!attachmentAction?.persistent;
  const attach = attachmentAction ? <IconButton label={attachmentAction.label} tone="ghost" disabled={locked || (attachmentAction.disabled ?? false)} onPress={() => { if (Date.now() - sentAt.current > doublePressWindow) attachmentAction.onPress(); }}>{attachmentAction.icon}</IconButton> : null;
  const send = sendIcon ? <IconButton label={sendLabel} size={sendPresentation === "circle" ? "small" : "medium"} shape="circle" tone={sendPresentation === "circle" ? "primary" : "ghost"} disabled={!canSend} loading={pending} onPress={() => { if (canSend) { sentAt.current = Date.now(); onSend(value); } }}>{sendIcon}</IconButton> : <Button disabled={!canSend} loading={pending} onPress={() => { if (canSend) { sentAt.current = Date.now(); onSend(value); } }}>{sendLabel}</Button>;
  // The mark itself stands on the field's text inset: its blank target came on top of the inset and the + floated 25 in
  // (2026-12-31 Yajalal).
  const startAction = leadingAction ? <View style={{ marginStart: tokens.spacing.xxs - tokens.spacing.md }}>{leadingAction}</View> : undefined;
  const composerBody = <>{attachments.length ? <ScrollView horizontal style={{ direction: environment.direction }} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: tokens.spacing.sm, alignItems: "center" }}>
      {attachments.map(item => <View key={item.id} style={{ width: screenPatternRecipe.attachmentSize, height: screenPatternRecipe.attachmentSize }}>{/* Mask only the photo so the remove control is not clipped by rounded corners. */}<View style={{ width: "100%", height: "100%", overflow: "hidden", borderRadius: tokens.radius.md }}>{item.preview}</View>
        <View style={{ position: "absolute", top: 0, right: 0 }}><IconButton label={item.removeLabel} tone="ghost" size="small" disabled={locked || (item.disabled ?? false)} onPress={() => { if (!locked && !item.disabled) onRemoveAttachment?.(item.id); }}><View style={{ backgroundColor: colors.bg, borderRadius: tokens.radius.full, width: screenPatternRecipe.attachmentRemoveSize, height: screenPatternRecipe.attachmentRemoveSize, alignItems: "center", justifyContent: "center" }}><LucideGlyph icon={X} size={glyph.xs} color={colors.text} /></View></IconButton></View>
      </View>)}{keepsAttach ? null : attach}</ScrollView> : null}
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: screenPatternRecipe.itemGap }}>{leading ? <View style={{ alignSelf: "center", flexShrink: 0, marginEnd: commentThreadRecipe.avatarGap - screenPatternRecipe.itemGap /* the field starts on the comments' text column */ }}>{leading}</View> : null}{/* One-row start like Web; public minVisibleLines keeps the editor floor (field-private.ts). */}<TextArea {...compactField} ref={inputRef} maxLength={maxLength} leadingAction={startAction} shape="large" accessibilityLabel={label} placeholder={placeholder} {...(description === undefined ? {} : {description})} {...(error === undefined ? {} : {error})} invalid={invalid} onBlur={onBlur} value={value} disabled={disabled}
      submitBehavior={submitMode === "send" ? "submit" : "newline"} onSubmitEditing={() => { if (submitMode === "send" && canSend) onSend(value); }}
      layoutStyle={{ flex: 1 }} onValueChange={onValueChange} minVisibleLines={screenPatternRecipe.composerMinLines} maxVisibleLines={screenPatternRecipe.composerMaxLines}
      {...(sendIcon ? { trailing: <View style={{ alignSelf: "center", marginVertical: -fieldRecipe.borderWidth, marginStart: tokens.spacing.sm, marginEnd: sendPresentation === "circle" ? tokens.spacing.xs - tokens.spacing.md : 0 }}>
        {/* Reserve the send button's diameter so typing the first character never resizes the field.
            A hidden duplicate button made two "send" controls; size from the recipe instead. The attach
            action is 44, so it lies over the frame's border: inside it, the empty field was 46 (2026-12-24). */}
        <View style={{ minWidth: sendDiameter, minHeight: sendDiameter, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>{keepsAttach ? <>{attach}{hasContent || pending ? send : null}</> : hasContent || pending ? send : attach}</View>
      </View> } : {})} />
      {sendIcon ? null : send}
    </View></>;
  const quickRow = quickInserts?.items.length ? <View accessibilityLabel={quickInserts.label} style={{ flexDirection: "row", justifyContent: "space-between", gap: composerQuickInsertRecipe.gap }}>
    {quickInserts.items.map(item => { const blocked = locked || exceeds(value + item.emoji); return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ disabled: blocked }} disabled={blocked} onPress={() => onValueChange(value + item.emoji)}
      // Items share the composer width (max 44pt each) so eight emoji fit even beside a host avatar.
      style={({ pressed }) => ({ flexGrow: 1, flexShrink: 1, flexBasis: 0, maxWidth: composerQuickInsertRecipe.itemSize, height: composerQuickInsertRecipe.itemSize, borderRadius: composerQuickInsertRecipe.itemSize / 2, alignItems: "center", justifyContent: "center", opacity: blocked ? 0.5 : 1, backgroundColor: pressed ? colors.surface : "transparent" })}>
      <FixedGlyph fontSize={composerQuickInsertRecipe.emojiSize} lineHeight={composerQuickInsertRecipe.emojiSize + 6}>{item.emoji}</FixedGlyph>
    </Pressable>; })}
  </View> : null;
  return <Stack gap="sm">{context}{quickRow}{/* Replying wraps target, attachments and input in one card (2026-10-16 reference). */}{/* One stable wrapper whether or not replying, so the input is never remounted (focus stays). */}<View style={[{ gap: tokens.spacing.sm }, target ? { paddingVertical: tokens.spacing.sm } : null]}>{/* The card grows outward from the input, which keeps the width it had before the reply (2026-12-23). */}{target ? <View testID="hjm-composer-reply-card" pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, start: -tokens.spacing.sm, end: -tokens.spacing.sm, backgroundColor: colors.surface, borderRadius: tokens.radius.xl }} /> : null}{target ? <View style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.spacing.sm, paddingEnd: tokens.spacing.xxs /* the part of the small close button's 44 target that overhangs it */ }}><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text emphasis="strong">{target.author}</Text><Text variant="caption" tone="muted" numberOfLines={1}>{target.excerpt}</Text></View>{/* Plain small X like the other dismiss controls, not a ringed circle (2026-12-18 user direction). */}<IconButton label={target.cancelLabel} tone="ghost" size="small" disabled={locked} onPress={target.onCancel}><LucideGlyph icon={X} size={glyph.sm} color={colors.text} /></IconButton></View> : null}{composerBody}</View>{lengthFeedback && limit?.near ? <Progress shape="circular" label={lengthFeedback.label} value={Math.min(limit.used, limit.max)} max={limit.max} valueText={lengthFeedback.formatCount(limit.used, limit.max)}><Text variant="caption">{lengthFeedback.formatCount(limit.used, limit.max)}</Text></Progress> : null}</Stack>;
}

export type ChatMessageProps = ChatMessageDescriptor & Readonly<{ children: ReactNode; interactiveContent?: boolean; /**
   * `none` draws the content without the bubble plate, as a photo-only message already is: for a message that is
   * itself a card (a shared mini-app, a link preview). A card inside the grey received plate read as a grey block
   * around a card (2026-12-09 Utilverse DM QA, the no-grey-fill rule). Default `bubble`.
   */ contentSurface?: "bubble" | "none"; avatar?: ReactNode; avatarAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;  reply?: ReactNode; actions?: ReactNode; replyAction?: Readonly<{label:string; onPress():void; disabled?:boolean; icon?:ReactNode;
  /**
   * With `timestampPresentation="swipe"`, the two share the row by direction, as in Instagram DMs (2026-12-29 Utilverse
   * group chat): dragging right replies and dragging left shows the time, for received and own messages alike. Omitted,
   * the time owns the swipe and the reply stays in the hold menu.
   */
  swipeWithTimestamp?: boolean}>; replyLink?: Readonly<{label:string; onPress():void}>; /** HJM-drawn quote ("Replying to X" + one-line excerpt) heading the bubble; preferred over a custom `reply` node. */ replyQuote?: Readonly<{ title: string; excerpt: string }>; /** Photos sent in the message. Products own the image source, viewer and upload; HJM owns the layout. */ media?: readonly Readonly<{ id: string; label: string; preview: ReactNode; aspectRatio?: number; onPress?(): void }>[]; /**
   * Several `media` photos: `grid` (default) shows them all, `stack` as overlapping cards turned by a sideways drag
   * (Instagram, 2026-12-31). Every card has the same frame, so `aspectRatio` applies to a single photo only.
   */ mediaLayout?: ChatMediaLayout; reactions?: ReactionPickerProps & Readonly<{ closeLabel: string; menuAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; menuActions?: readonly MessageMenuAction[]; reportAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean; icon?: ReactNode }>; summary?: ChatMessageReactionSummary;
  /** The option two quick taps on the bubble give (Instagram's heart). It only adds: taking it back is in the hold menu. */
  doubleTapValue?: string;
  /**
   * Holding a `media` photo opens the menu and `doubleTapValue` works on it, as on a text bubble; its `onPress` then waits
   * out the double-tap window. The ⋮ button that otherwise stands beside pressable photos is not drawn. Default `false`.
   */
  mediaHold?: boolean }> }> & Readonly<{
  /**
   * Paged alternative to `media` (2026-10-18, Utilverse): HJM mounts only the shown photo, so a product that authorizes
   * each image fetches one page at a time. Exclusive with `media` (validated at render): one message has one photo set.
   */
  mediaAlbum?: MediaAlbum }>;
/**
 * Current reactions drawn beside the time as one button that opens the same hold menu (2026-10-18 BurnTok DM, which
 * showed counts as status tags because the menu could not be opened from outside). Counts and the localized
 * accessible name ("Reactions: heart 2. Open menu") come from the product; `items` in display order.
 */
export type ChatMessageReactionSummary = ChatReactionSummary & Readonly<{
  /** Opens something else than the hold menu, such as who reacted (Instagram). `label` names what it opens. */
  onPress?(): void;
  /** `attached` puts the reactions on the bubble's lower edge, at its start (Instagram); `beside` (default) next to its time. */
  placement?: "beside" | "attached";
}>;
export function ChatMessage({ direction, author, timestamp, timestampPresentation = "always", bubbleTail = true, groupPosition = "single", deliveryLabel, avatar, avatarAction, reply, replyQuote, media = [], mediaLayout = "grid", mediaAlbum, actions, replyAction, replyLink, reactions, children, interactiveContent=false, contentSurface = "bubble" }: ChatMessageProps) {
  const { colors, tokens, environment } = useHjmNativeTheme();
  const display = resolveChatMessageGroupDisplay(groupPosition);
  const revealTime = timestampPresentation === "swipe" && !!timestamp;
  const outgoing = direction === "outgoing";
  const offset = useRef(new Animated.Value(0)).current;
  const resetOffset = () => {
    offset.stopAnimation();
    if (environment.reducedMotion) offset.setValue(0);
    else Animated.timing(offset, { toValue: 0, duration: motion.normal, useNativeDriver: true }).start();
  };
  useEffect(() => () => offset.stopAnimation(), [offset]);
  // SwipeActions reveals row controls and requires an optional gesture peer; reply commits
  // on release and stays in the core timeline without capturing vertical scrolling.
  const sharedSwipe = revealTime && !!replyAction?.swipeWithTimestamp && !replyAction.disabled;
  // The side the time is dragged out from: toward the open space, or always from the end edge when a reply owns the other way.
  const timeFromEnd = outgoing || sharedSwipe;
  // A stack turns its photos with the same sideways drag; where it has no photo that way, the drag stays the row's.
  const mediaDrag = useRef<ChatMediaDragOwner | null>(null);
  const gesture = useMemo(() => {
    const timeOffset = (dx: number, dy: number) => (timeFromEnd ? -1 : 1) * timestampRevealOffset(timeFromEnd ? -dx : dx, dy);
    const replies = !!replyAction && !replyAction.disabled && (!revealTime || sharedSwipe);
    // Sharing the row, the reply is one way only and starts as late as the time does.
    const replyIntent = (dx: number, dy: number) => replies && (sharedSwipe ? timestampRevealOffset(dx, dy) > 0 : Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 2);
    return PanResponder.create({
      // Capture horizontal intent before nested message Pressables can retain the touch.
      onMoveShouldSetPanResponderCapture: (_, state) => !mediaDrag.current?.(state.dx) && revealTime && (timeOffset(state.dx, state.dy) !== 0 || (sharedSwipe && replyIntent(state.dx, state.dy))),
      onMoveShouldSetPanResponder: (_, state) => !mediaDrag.current?.(state.dx) && ((revealTime && timeOffset(state.dx, state.dy) !== 0) || replyIntent(state.dx, state.dy)),
      onPanResponderGrant: () => offset.stopAnimation(),
      onPanResponderMove: (_, state) => offset.setValue(!revealTime || (sharedSwipe && state.dx > 0) ? Math.max(-72, Math.min(72, state.dx)) : timeOffset(state.dx, state.dy)),
      onPanResponderRelease: (_, state) => { resetOffset(); if (replies && (!sharedSwipe || state.dx > 0) && isReplySwipe(state.dx, state.dy)) replyAction.onPress(); },
      onPanResponderTerminate: resetOffset,
      onPanResponderTerminationRequest: () => true,
    });
  }, [replyAction, revealTime, sharedSwipe, timeFromEnd, environment.reducedMotion, offset]);
  const canReply = !!replyAction && !replyAction.disabled;
  // The in-bubble quote link is merged into the bubble element, so expose it as a bubble action too.
  const quoteLink = replyLink && (replyQuote || reply) ? replyLink : undefined;
  const replyAccessibility = canReply || quoteLink ? {
    accessible: true,
    accessibilityActions: [...(canReply ? [{ name: "reply", label: replyAction!.label }] : []), ...(quoteLink ? [{ name: "openOriginal", label: quoteLink.label }] : [])],
    onAccessibilityAction: (event: AccessibilityActionEvent) => { if (event.nativeEvent.actionName === "reply" && canReply) replyAction!.onPress(); else if (event.nativeEvent.actionName === "openOriginal") quoteLink?.onPress(); },
  } : {};
  // Pressable photos and album page buttons keep their own targets, like any interactive bubble content.
  // A stack is turned through its own accessibility actions, so it keeps its place in the accessibility tree as well.
  const stacked = mediaLayout === "stack" && media.length > 1;
  const interactive = interactiveContent || media.some(item => !!item.onPress) || stacked || mediaAlbum !== undefined;
  const captionCarriesReply = interactive && !reactions;
  const menu = useRef<MessageReactionsHandle>(null);
  const summary = reactions?.summary;
  const reactionMenu = reactions ? omitReactionSummary(reactions) : undefined;
  const summaryItems = summary ? resolveChatReactionSummary(summary) : [];
  // Content with controls of its own keeps the ⋮ button: a hold on those controls cannot reach the menu.
  const mediaHold = !!reactions?.mediaHold && !reactions.disabled && media.length > 0 && !interactiveContent;
  const doubleTapValue = reactions?.doubleTapValue;
  const heldTap = useHeldTap(mediaHold && doubleTapValue !== undefined ? () => { if (reactions!.value !== doubleTapValue) reactions!.onValueChange(doubleTapValue); } : undefined);
  const openSummary = () => { if (summary?.onPress) summary.onPress(); else menu.current?.open(); };
  const attached = summary?.placement === "attached" && summaryItems.length > 0;
  const summaryButton = reactions && summary && summaryItems.length && !attached ? (summary.readOnly ? <ReactionSummaryText label={summary.label} items={summaryItems} /> : <ReactionSummaryButton label={summary.label} items={summaryItems} selected={reactions.value} disabled={reactions.disabled ?? false} onPress={openSummary} />) : null;
  // A run shows its time once, beside its last bubble; delivery state stays on every bubble.
  const visibleTime = revealTime || !display.showTimestamp ? "" : timestamp;
  const meta = [visibleTime, deliveryLabel].filter(Boolean).join(" · ");
  // Incoming bubbles need the alternate surface: surface and the light chat canvas are both white.
  // A received bubble takes the theme's light brand tone, not the neutral grey: the portfolio keeps grey fills off
  // content (2026-12-09 user decision on Utilverse DMs). The typing indicator below uses the same surface.
  const surface = outgoing ? colors.primary : colors.surfaceAccent;
  // Filled, borderless bubbles separate authors by surface and side (2026-10-16 timeline standard).
  const showTail = bubbleTail && contentSurface === "bubble" && display.showTail && !((media.length > 0 || mediaAlbum !== undefined) && !reply && !replyQuote && (children === null || children === undefined || children === false || children === ""));
  // Tighten the first corner to join the overlapping rounded tip.
  const bubbleStyle = { backgroundColor: surface, borderRadius: chatMessageRecipe.bubbleRadius, ...(showTail ? (outgoing ? { borderTopEndRadius: chatMessageRecipe.tailCornerRadius } : { borderTopStartRadius: chatMessageRecipe.tailCornerRadius }) : {}), paddingHorizontal: chatMessageRecipe.bubblePaddingInline, paddingVertical: chatMessageRecipe.bubblePaddingBlock, gap: tokens.spacing.xs, flexShrink: 1 };
  // The reference keeps the tip on the top edge and curves its underside into the bubble; overlap joins the rounded corner.
  const tail = showTail ? <View pointerEvents="none" accessible={false} style={{ position: "absolute", top: 0, ...(outgoing ? { end: -chatMessageRecipe.tailWidth + 1, borderTopEndRadius: 1, borderBottomEndRadius: chatMessageRecipe.tailHeight } : { start: -chatMessageRecipe.tailWidth + 1, borderTopStartRadius: 1, borderBottomStartRadius: chatMessageRecipe.tailHeight }), width: chatMessageRecipe.tailWidth + chatMessageRecipe.tailCornerRadius, height: chatMessageRecipe.tailHeight, backgroundColor: surface }} /> : null;
  // A quoted reply heads the bubble and is divided from the answer, as in the measured reference.
  const quote = replyQuote ? <View style={{ gap: 2 }}><Text emphasis="strong">{replyQuote.title}</Text><Text tone="muted" numberOfLines={1}>{replyQuote.excerpt}</Text></View> : reply;
  // The quote stays inside the bubble; with replyLink a tap on it jumps to the original (2026-10-16 reference).
  // The page index lives here so the hold-menu preview (a second render of the bubble) shows the same page.
  validateMediaSetChoice(media.length > 0, mediaAlbum !== undefined);
  const [albumIndex, setAlbumIndex] = useMediaAlbumIndex(mediaAlbum);
  const [stackIndex, setStackIndex] = useState(0);
  const mediaBlock = mediaAlbum ? <MediaAlbumView album={mediaAlbum} index={albumIndex} onIndexChange={setAlbumIndex} width={chatMessageRecipe.mediaWidth} radius={chatMessageRecipe.bubbleRadius} />
    : media.length ? <ChatMediaView media={media} layout={mediaLayout} index={Math.min(stackIndex, media.length - 1)} onIndexChange={setStackIndex} dragOwner={mediaDrag}
      {...(mediaHold ? { hold: { menuLabel: reactions!.label, openMenu: () => { heldTap.drop(); menu.current?.open(); }, press: heldTap.press, tap: heldTap.tap, ...(canReply ? { reply: { label: replyAction!.label, onPress: replyAction!.onPress } } : {}) } } : {})} /> : null;
  // A photo-only message drops the bubble surface so the photo itself is the message.
  const photoOnly = (media.length > 0 || mediaAlbum !== undefined) && !reply && !replyQuote && (children === null || children === undefined || children === false || children === "");
  const bare = photoOnly || contentSurface === "none";
  // An album ends in its page controls, so the time centres on that row instead of sitting at its bottom edge.
  const besideControls = photoOnly && mediaAlbum !== undefined && mediaAlbum.count > 1;
  const albumControlHeight = visibleControlHeight(iconButtonRecipe.sizes[mediaAlbumRecipe.controlSize].diameter, environment.minimumVisualTarget);
  // Web bubbles accept plain text children; RN needs a Text host, so the public children contract matches.
  const body = typeof children === "string" || typeof children === "number" ? <Text>{children}</Text> : children;
  // The rounded quote box clips a straight rail; borderStartWidth with a radius tapers at both ends.
  const quoteColor = outgoing && !bare ? colors.onPrimary : colors.contentBrand;
  const bubbleContent = <InheritedTextColorContext.Provider value={outgoing && !bare ? colors.onPrimary : undefined}>{tail}{quote ? <View style={{ overflow: "hidden", padding: chatMessageRecipe.quoteInset, paddingStart: chatMessageRecipe.quoteRailWidth + chatMessageRecipe.quoteInset, borderRadius: tokens.radius.sm, backgroundColor: withAlpha(quoteColor, chatMessageRecipe.quoteSurfaceOpacity) }}><View style={{ position: "absolute", top: 0, bottom: 0, start: 0, width: chatMessageRecipe.quoteRailWidth, backgroundColor: quoteColor }} />{replyLink ? <Pressable accessibilityRole="link" accessibilityLabel={replyLink.label} onPress={replyLink.onPress}>{quote}</Pressable> : quote}</View> : null}{mediaBlock}{photoOnly ? null : body}</InheritedTextColorContext.Provider>;
  // Later bubbles of a run keep the avatar column so their edges line up under the first bubble. The column is the
  // avatar's own size and its profile action reaches the 44 target by hitSlop: a 44 box made the run's first row taller
  // than its bubble, so the run's gap after it grew from runGap to about 20 (IdentityAction `visibleSize`).
  const avatarSlot = !avatar ? null : display.showAvatar ? <View style={{ width: chatMessageRecipe.avatarSize, alignItems: "center" }}>{avatarAction ? <IdentityAction action={avatarAction} visibleSize={chatMessageRecipe.avatarSize}>{avatar}</IdentityAction> : avatar}</View> : <View accessible={false} style={{ width: chatMessageRecipe.avatarSize }} />;
  return <View style={{ position: "relative", overflow: "hidden", marginTop: display.spacingBefore,
    // Reserve tip room only where it protrudes: the trailing edge of own messages, or the leading edge
    // when no avatar column hosts it. Symmetric 8pt padding narrowed every row (2026-10-16 review).
    ...(bubbleTail ? (outgoing ? { paddingEnd: chatMessageRecipe.tailWidth } : avatar ? {} : { paddingStart: chatMessageRecipe.tailWidth }) : {}) }}>
    {revealTime ? <Animated.View pointerEvents="none" style={{ position: "absolute", ...(timeFromEnd ? { right: 0, alignItems: "flex-end" as const } : { left: 0 }), top: 0, bottom: 0, width: 80, justifyContent: "center", opacity: offset.interpolate({ inputRange: [-16, 0, 16], outputRange: [1, 0, sharedSwipe ? 0 : 1], extrapolate: "clamp" }) }}><Text variant="caption" tone="muted">{timestamp}</Text></Animated.View> : null}
    <Animated.View style={{ transform:[{translateX:offset}], flexDirection: "row", justifyContent: outgoing ? "flex-end" : "flex-start", alignItems: "flex-start", gap: chatMessageRecipe.avatarGap }}>
    {!outgoing ? avatarSlot : null}
    {/* Accessibility (2026-10-06 review): a row-level accessible View named by `author`, and a reaction
        target named by `picker.label`, both replaced the body so screen readers never heard the message.
        The row stays a plain container; the bubble is one element whose name is its own text (iOS and
        Android derive it from children when no label is set), and reply/reaction are actions on it.
        Author and time remain separate text elements. Interactive content keeps its child controls, so
        the reply action moves to the time (or author) caption instead of a new visible button. */}
    {/* Bubble gestures stay on the content column so the avatar profile control owns its touch. */}
    {/* Leave a visible opposite edge so authorship survives monochrome themes; never truncate message text. */}
    <View {...gesture.panHandlers} style={{ maxWidth: screenPatternRecipe.messageMaxWidth, flexShrink: 1, gap: chatMessageRecipe.authorGap, alignItems: outgoing ? "flex-end" : "flex-start", ...(attached ? { paddingBottom: attachedReactionsReach(!bare) } : {}) }}>
      {author && display.showAuthor && !outgoing?<Text variant="caption" tone="muted" {...(captionCarriesReply && !meta ? replyAccessibility : {})}>{avatarAction ? <IdentityNameAction action={avatarAction}>{author}</IdentityNameAction> : author}</Text>:null}
      {/* Time and delivery sit beside the bubble's bottom edge, on the side facing the open space. */}
      {/* Stretch to the column's resolved width: a percentage max width here is unresolved while Yoga
          measures an auto-width column, so long bubbles pushed the time off screen. */}
      <View style={{ flexDirection: outgoing ? "row-reverse" : "row", alignItems: "flex-end", gap: chatMessageRecipe.metaGap, alignSelf: "stretch" }}>
      {reactionMenu ? <MessageReactions {...reactionMenu} mediaHold={mediaHold} menuRef={menu} {...(summary?.placement === "attached" ? { attachment: attached ? <AttachedReactions overText={!bare} label={summary.label} items={summaryItems} disabled={reactionMenu.disabled ?? false} {...(summary.readOnly ? {} : { onPress: openSummary })} /> : null } : {})} align={outgoing ? "end" : "start"} interactiveContent={interactive} {...(timestamp ? { menuTitle: timestamp } : {})} {...(replyAction && !replyAction.disabled ? {replyAction} : {})}>
        <View style={bare ? { flexShrink: 1 } : bubbleStyle}>{bubbleContent}</View>
      </MessageReactions> : <View style={bare ? { flexShrink: 1 } : bubbleStyle} accessible={!interactive} {...(interactive ? {} : replyAccessibility)}>{bubbleContent}</View>}
      {meta||actions||summaryButton?<View style={{ flexShrink: 0, ...(besideControls ? { minHeight: albumControlHeight, justifyContent: "center" } : {}) }}><Stack axis="inline" gap="xs" align="center" layoutStyle={{ flexShrink: 0 }}>{summaryButton}{meta?<Text variant="caption" tone="muted" {...(captionCarriesReply ? replyAccessibility : {})}>{meta}</Text>:null}{actions}</Stack></View>:null}
      </View>
    </View>
    {outgoing ? avatarSlot : null}
    </Animated.View>
  </View>;
}

/** Shared structure for embedded compositions. The parent supplies size; this never creates a second scroller. */
export type CompositionLayoutProps = Readonly<{
  title?: string;
  /** Compact labels inside sheets retain heading semantics without a large section title. */
  titleSize?: "default" | "compact";
  /** Document heading level; visual treatment remains the shared composition title. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  description?: string;
  badge?: ReactNode;
  leading?: ReactNode;
  actions?: ReactNode;
  notice?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Passive supporting artwork beside the heading and body; never a header action. */
  aside?: ReactNode;
  /** Secondary footer metadata; wraps rather than squeezing the main footer. */
  footerAside?: ReactNode;
  state?: ScreenContentState;
  stateAction?: ReactNode;
  /**
   * Room the loading/empty/error/restricted replacement keeps in place so it centers without a parent height
   * (`screenPatternRecipe.compositionState`: compact 96 · regular 160 · large 220; `fit` = its own height). `fill` grows into the height the column parent has left
   * (a ScreenLayout body, or a Stack in it with `layoutStyle={{ flexGrow: 1 }}`).
   * Ready content is not affected.
   */
  stateHeight?: CompositionStateHeight;
  /** Brand visual only; the shared state group owns copy, centering and announcement. */
  loadingIndicator?: ReactNode;
  /**
   * Shape of the arriving content (Skeleton, ListRow `loading`) drawn in the content's own place while
   * `state.kind === "loading"`, instead of the centered Spinner (2026-11-26, 오늘야구 스켈레톤). The region is announced once
   * as busy with `state.title`; the placeholder itself is hidden from assistive tech. Ignored for other states.
   */
  loadingPlaceholder?: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Empty, error and restricted copy, shared by ScreenLayout and CompositionLayout. `accessibilityLiveRegion` is Android-only,
 * so iOS is told the way Notice and EmptyState tell it (2026-12-23: a failed load was silent under VoiceOver). Loading does
 * not come here: its busy region or Spinner carries the name. A list behind its detail waits until it shows again.
 */
function ScreenStateCopy({ state }: Readonly<{ state: Exclude<ScreenContentState, { kind: "ready" }> }>) {
  const { announcement, titleVariant } = resolveScreenContentState(state);
  const spoken = [state.title, state.description].filter(Boolean).join(". ");
  const hidden = useContext(HiddenPaneContext);
  const lastSpoken = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (Platform.OS !== "ios" || hidden || lastSpoken.current === spoken) return;
    lastSpoken.current = spoken;
    AccessibilityInfo.announceForAccessibilityWithOptions(spoken, { queue: announcement === "polite" });
  }, [announcement, hidden, spoken]);
  return <View accessibilityRole={state.kind === "error" ? "alert" : "text"} accessibilityLiveRegion={announcement} style={{ alignItems: "center", gap: screenPatternRecipe.stateCopyGap }}>
    <Text variant={titleVariant} emphasis="strong" align="center">{state.title}</Text>
    {state.description ? <Text tone="muted" align="center">{state.description}</Text> : null}
  </View>;
}

/** Busy name of a loading region, from the state's own copy. */
const loadingLabel = (state: ScreenContentState) => "title" in state ? [state.title, "description" in state ? state.description : undefined].filter(Boolean).join(". ") : undefined;

export function CompositionLayout({title, titleSize = "default", headingLevel = 3, description, badge, leading, actions, notice, children, footer, aside, footerAside, state = {kind: "ready"}, stateAction, stateHeight = "fit", loadingIndicator, loadingPlaceholder, layoutStyle}: CompositionLayoutProps) {
  const resolved = resolveScreenContentState(state);
  const stateMinHeight = resolveCompositionStateMinHeight(stateHeight);
  const placeholder = useLoadingPlaceholder({ loading: resolved.busy && loadingPlaceholder != null, ready: state.kind === "ready", label: loadingLabel(state), children: loadingPlaceholder });
  // The floor sits on a host around the state group: layoutStyle is placement-only and excludes sizes.
  const stateGroup = state.kind === "ready" ? null : <Stack gap="md" align="center" justify="center" layoutStyle={{flex: 1}}>
      {resolved.busy ? (loadingIndicator ? <View accessible accessibilityRole="progressbar" accessibilityLabel={[state.title, state.description].filter(Boolean).join(". ")} accessibilityState={{ busy: true }} accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: screenPatternRecipe.itemGap }}><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{loadingIndicator}</View></View> : <Spinner label={[state.title, state.description].filter(Boolean).join(". ")} />) : <ScreenStateCopy state={state} />}
      {stateAction}
    </Stack>;
  // Compact section titles follow the 2026-10-19 mobile typography direction; headingLevel still owns document semantics.
  const content = <>
    {title || description || badge || leading || actions ? <Stack axis="inline" gap="sm" align="center" layoutStyle={{flexWrap: "wrap"}}>
      {/* Keep the copy’s natural width as its flex basis so actions wrap before squeezing a short title (Spint cell header). */}
      {/* A leading glyph and its copy are one group: when the title is long the copy wraps beside the glyph
          instead of the whole copy dropping under a lone glyph (2026-10-23, same fault as StatisticGroup). */}
      {leading ? <Stack axis="inline" gap="sm" align="center" layoutStyle={{flexGrow: 1, flexShrink: 0, flexBasis: "auto", maxWidth: "100%"}}>
        {leading}<Stack gap="xxs" layoutStyle={{flexShrink: 1, minWidth: 0}}>
        <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexWrap: "wrap"}}>{title ? (titleSize === "compact" ? <Text variant="body" fontRole="ui" accessibilityRole="header" aria-level={headingLevel} style={{fontWeight: "500"}}>{title}</Text> : <Heading level="level5" semanticLevel={headingLevel}>{title}</Heading>) : null}<TitleBadge>{badge}</TitleBadge></Stack>
        {description ? <Text tone="muted">{description}</Text> : null}
      </Stack>
      </Stack> : <Stack gap="xxs" layoutStyle={{flexGrow: 1, flexShrink: 0, flexBasis: "auto", maxWidth: "100%"}}>
        <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexWrap: "wrap"}}>{title ? (titleSize === "compact" ? <Text variant="body" fontRole="ui" accessibilityRole="header" aria-level={headingLevel} style={{fontWeight: "500"}}>{title}</Text> : <Heading level="level5" semanticLevel={headingLevel}>{title}</Heading>) : null}<TitleBadge>{badge}</TitleBadge></Stack>
        {description ? <Text tone="muted">{description}</Text> : null}
      </Stack>}
      {/* `auto` start margin: on their own line under a long title the actions stay at the end, where they sit beside a short one. */}
      {actions ? <View style={{marginStart: "auto", maxWidth: "100%"}}>{actions}</View> : null}
    </Stack> : null}
    {notice}
    {placeholder.held ?? (state.kind === "ready" ? children : stateMinHeight === null ? stateGroup : <View testID="hjm-composition-state-region" style={{...(stateHeight === "fill" ? {flexGrow: 1, flexShrink: 0} : {flex: 1}), minHeight: stateMinHeight}}>{stateGroup}</View>)}
    {placeholder.leaving}
  </>;
  // Supporting art spans the heading and body, so a long title cannot push it into a separate row.
  // Diairy postcard cards (2026-10-20) exposed the misuse of header actions for this passive content.
  const fills = stateGroup !== null && stateHeight === "fill";
  // An array, not a spread: `layoutStyle` may itself be an array, and spreading one drops it. The search inside a Sheet
  // passes one; its results stood in a body 0pt high (2026-12-23 Spint city sheet).
  return <Stack gap="md" {...(layoutStyle === undefined && !fills ? {} : {layoutStyle: [fills ? {flexGrow: 1} : undefined, layoutStyle]})}>
    {aside ? <Stack axis="inline" gap="md" align="start">
      <Stack gap="md" layoutStyle={{flex: 1, minWidth: 0}}>{content}</Stack>
      <Stack layoutStyle={{flexShrink: 0, maxWidth: "40%"}}>{aside}</Stack>
    </Stack> : content}
    {footerAside ? <Stack axis="inline" gap="xs" align="center" justify="between" wrap>
      {footer ? <Stack layoutStyle={{flexGrow: 1, minWidth: 0}}>{footer}</Stack> : null}
      {footerAside}
    </Stack> : footer}
  </Stack>;
}

export type NotificationRowProps = Readonly<{
  /** The member's name inside a string `preview`, drawn strong. With `avatarAction`, pressing it opens the same profile as the picture (2026-12-31). */
  actorName?: string;
  /** Text and inline emphasis only; interactive content belongs outside the row. */
  preview: ReactNode;
  /** Localized time, drawn right after the sentence; a long sentence is cut before it, never the time. */
  metadata: string;
  /** What the notification is about (the reply, the comment), on one line under the sentence. */
  detail?: string;
  avatar: ReactNode;
  avatarAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
  /** Kind of the notification: `{ render, tone }` for a Lucide glyph on a tone (a like is `danger`), or any node. HJM owns size, place and ring. */
  avatarBadge?: NotificationBadgeContent;
  thumbnail?: ReactNode;
  /** One control of its own, such as a small 팔로우 Button. It never activates the row. Use it with `action`, not inside an outer Pressable. */
  trailing?: ReactNode;
  unread?: boolean;
  /** Localized name of the unread state. The dot shows it; assistive technology hears this after `action.label`. */
  unreadLabel?: string;
  /** The section/list supplies the boundary; HJM aligns its divider with the preview column. */
  separator?: boolean;
  /** One optional command around the passive preview; the product retains routing/permission decisions. */
  action?: Readonly<{ label: string; onActivate(): void; disabled?: boolean }>;

}>;

/** Optional shared command host; passive previews remain compatible with existing router/gesture hosts. */
export function NotificationRow({ preview, actorName, metadata, detail, avatar, avatarAction, avatarBadge, thumbnail, trailing, unread = false, unreadLabel, separator = false, action }: NotificationRowProps) {
  const r = notificationRecipe, { colors, tokens } = useHjmNativeTheme();
  if (action && !action.label.trim()) throw new TypeError("NotificationRow action requires a localized label");
  if (unreadLabel !== undefined && !unreadLabel.trim()) throw new TypeError("NotificationRow unreadLabel must not be empty");
  const spoken = spokenUnread(unread, unreadLabel, action?.label ?? "");
  const portrait = <NotificationPortrait badge={avatarBadge} unread={unread}>{avatar}</NotificationPortrait>;
  const copy = <View style={{flex:1,minWidth:0,gap:r.contentGap}}>
    {/* The sentence fills a row's width; straight in this column its flexGrow would take height instead. */}
    <View style={{flexDirection:"row"}}><NotificationSentence sentence={typeof preview === "string" ? actorSentence(preview, actorName, avatarAction) : preview} time={metadata} lines={r.previewLines}
      spoken={action || !spoken || typeof preview !== "string" ? undefined : `${preview}, ${metadata}, ${spoken}`} /></View>
    {detail?<Text tone="muted" numberOfLines={r.detailLines}>{detail}</Text>:null}
  </View>;
  const image = thumbnail?<View style={{width:r.thumbnailSize,height:r.thumbnailSize,flexShrink:0,overflow:"hidden",borderRadius:tokens.radius.sm}}>{thumbnail}</View>:null;
  const divider = separator?<View testID="hjm-notification-separator" style={{position:"absolute",top:0,start:r.separatorInsetStart,end:0,borderTopWidth:1,borderColor:colors.border}}/>:null;
  const rowStyle = {flexDirection:"row" as const,alignItems:"center" as const,gap:r.gap,paddingVertical:r.paddingBlock,paddingHorizontal:r.paddingInline,width:"100%" as const,minWidth:0,};
  const activate = () => {if(action&&!action.disabled)action.onActivate();};
  const opacity = (pressed:boolean) => action?.disabled?r.interaction.disabledOpacity:pressed?r.interaction.pressedOpacity:1;
  const commandLabel = action && (spoken ? `${action.label}, ${spoken}` : action.label);
  // Separate destinations share the same visual parts, with sibling controls rather than nested Pressables.
  if (avatarAction || trailing) {
    const inner = <>{avatarAction?null:portrait}{copy}{image}</>;
    return <View style={rowStyle}>{divider}{avatarAction?<IdentityAction action={avatarAction}>{portrait}</IdentityAction>:null}
      {action?<Pressable accessibilityRole="button" accessibilityLabel={commandLabel} accessibilityState={{disabled:action.disabled===true}} disabled={action.disabled} onPress={activate} style={({pressed})=>({flex:1,minWidth:0,minHeight:r.avatarSize,opacity:opacity(pressed)})}><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{flex:1,flexDirection:"row",alignItems:"center",gap:r.gap}}>{inner}</View></Pressable>:<View style={{flex:1,flexDirection:"row",alignItems:"center",gap:r.gap}}>{inner}</View>}
      {trailing?<View testID="hjm-notification-trailing" style={{flexShrink:0,minHeight:r.avatarSize,justifyContent:"center"}}>{trailing}</View>:null}
    </View>;
  }
  const content = <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={rowStyle}>{divider}{portrait}{copy}{image}</View>;
  return action?<Pressable accessible accessibilityRole="button" accessibilityLabel={commandLabel} accessibilityState={{disabled:action.disabled===true}} disabled={action.disabled} onPress={activate} style={({pressed})=>({width:"100%",opacity:opacity(pressed)})}>{content}</Pressable>:content;
}

export type IconTileProps = Readonly<{
  /**
   * Icon artwork. A function receives the rendered edge (`IconTileArtwork`) so fixed-size artwork such as an image
   * sizes itself to a `size="fill"` icon without the product re-computing the cell clamp.
   */
  icon: ReactNode | ((artwork: IconTileArtwork) => ReactNode); label: string; overlay?: ReactNode; labelLines?: 1 | 2; ghost?: boolean;
  /**
   * `reserved` (default): a two-line label keeps the launcher's two-line height (multilineLabelMinHeight) so tiles in a
   * grid line up. `fit`: the label takes only the lines it uses, for a single row of tiles whose row already aligns
   * them (2026-12-07 Utilverse "more" sheet, where the reserved empty line opened a gap above the next block).
   */
  labelHeight?: "reserved" | "fit";
  /** `none`: the icon is complete product artwork, so no frame fill or hairline is drawn. */
  frame?: IconTileFrame;
  /** Frame (and ghost outline) corner shape from the product's icon theme. */
  shape?: IconTileShape;
  /** `fill`: the icon spans the grid cell between iconTileRecipe.fillMinSize and fillMaxSize. */
  size?: IconTileSize;
  /**
   * Native, `size="fill"` only: the width the tile's box is laid out at, when the product placing the grid already
   * knows it. The icon then has its edge on the first frame instead of fillMinSize until the box is measured; a launcher
   * whose rows are cut from its first measured tile drew every row short and then jumped (2026-12-18 Utilverse home on
   * every cold start). The measured width still rules once it arrives. Web needs no such value: CSS sizes the frame and
   * the edge is read before paint.
   */
  fillWidth?: number;
  /** Activation is HJM-owned; omit for product drag gesture hosts. */
  onActivate?: () => void;
  activationLabel?: string;
  activationHint?: string;
  /** Native secondary gesture; the product supplies its preview/menu without recreating the press host. */
  onLongPress?: () => void;
  disabled?: boolean;
  /** Pressable but dimmed (iconTileRecipe.locked) so `onActivate` can explain why. Requires `onActivate` and `lockedLabel`. */
  locked?: boolean;
  /** Localized lock reason appended to the accessible name ("Weather, sign-in required"). */
  lockedLabel?: string;
  /** Corner mark (lock, clock, count) on the icon frame, overhanging by iconTileRecipe.accessory.offset. */
  accessory?: ReactNode;
  accessoryPlacement?: CornerAccessoryPlacement;
  /**
   * Mark on the icon frame's top-start corner, with the same overhang as `accessory` (unreleased, 2026-12-08 Utilverse
   * HOME_FOLDERS_DESIGN H2: an edit-state remove disc next to the top-end update dot). On a static tile (no
   * `onActivate`) it stays visible to assistive tech and can take touches; on an activating tile it is decorative.
   */
  startAccessory?: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;
/** Shared launcher/profile tile; simple activation and gesture-only presentation reuse identical content. */
export function IconTile({icon, label, overlay, labelLines = 1, labelHeight = "reserved", ghost = false, frame = iconTileRecipe.defaults.frame, shape = iconTileRecipe.defaults.shape, size = iconTileRecipe.defaults.size, fillWidth, onActivate, activationLabel, activationHint, onLongPress, disabled = false, locked = false, lockedLabel, accessory, accessoryPlacement = iconTileRecipe.defaults.accessoryPlacement, startAccessory, layoutStyle}: IconTileProps) {
  const r = iconTileRecipe;
  if (onActivate && !(activationLabel ?? label).trim()) throw new TypeError("Interactive IconTile requires a label");
  if (locked && (!onActivate || !lockedLabel?.trim())) throw new TypeError("A locked IconTile needs onActivate and a lockedLabel");
  if (!(cornerAccessoryPlacements as readonly string[]).includes(accessoryPlacement)) throw new TypeError(`Unsupported IconTile accessoryPlacement: ${accessoryPlacement}`);
  const dim = ghost ? r.ghostOpacity : locked ? r.locked.opacity : 1;
  if (onLongPress && !onActivate) throw new TypeError("IconTile onLongPress requires onActivate");
  const {colors, palette} = useHjmNativeTheme();
  // A filling icon's edge comes from its box width: the product's `fillWidth` from the first frame, otherwise only once
  // the box is measured. The radius follows that edge so the shape holds at every cell width (percentage border radii
  // are not relied on across the supported RN versions).
  const [fillEdge, setFillEdge] = useState<number>(() => fillWidth === undefined ? r.fillMinSize : resolveIconTileFillEdge(fillWidth));
  const edge = size === "fill" ? fillEdge : r.iconSize;
  // Without `fillWidth` too the box is read before the first paint; from onLayout alone the icon grew after it (2026-12-23).
  const tileRef = useRef<ComponentRef<typeof View>>(null);
  const markTileLaidOut = useMeasureSlotBeforePaint(tileRef, size === "fill" && fillWidth === undefined, ({ width }) => setFillEdge(resolveIconTileFillEdge(width)));
  const framed = frame === "surface";
  // A filling icon is an explicit square sized from the measured cell width. Percent width + maxWidth + aspectRatio let
  // Yoga derive the height from the unclamped width (2026-12-07: a 68pt icon in an 84pt cell was 84pt tall), so every
  // launcher row carried ~16pt of empty frame and fewer rows fit.
  const dimensions = {width: edge, height: edge};
  const content = <View ref={tileRef} onLayout={size === "fill" ? ({nativeEvent: {layout}}) => { if (layout.width <= 0) return; markTileLaidOut(); setFillEdge(resolveIconTileFillEdge(layout.width)); } : undefined} style={[{position: "relative", alignItems: "center", gap: r.gap, minWidth: 0, width: "100%", overflow: "visible"}, onActivate ? undefined : layoutStyle]}>
    <View style={{position: "relative", alignItems: "center", justifyContent: "center", ...dimensions, borderRadius: edge * r.shapes[shape], backgroundColor: framed ? resolveColorReference(r.frameBackground, palette) : "transparent", borderWidth: framed || ghost ? 1 : 0, borderStyle: ghost ? "dashed" : "solid", opacity: dim, borderColor: colors.border}}>{typeof icon === "function" ? icon({edge}) : icon}{overlay}</View>
    {/* A box laid over the frame (centered, measured edge) holds the accessory so dimming the frame never dims it. */}
    {accessory ? <View pointerEvents="none" accessibilityElementsHidden={onActivate ? true : undefined} importantForAccessibility={onActivate ? "no-hide-descendants" : undefined}
      style={{position: "absolute", top: 0, left: "50%", marginLeft: -edge / 2, width: edge, height: edge}}>
      <View testID="hjm-icon-tile-accessory" style={[{position: "absolute", end: -r.accessory.offset}, accessoryPlacement === "top-end" ? {top: -r.accessory.offset} : {bottom: -r.accessory.offset}]}>{accessory}</View>
    </View> : null}
    {/* Same overlay box for the start mark; `box-none` lets a static tile's mark take its own touches. */}
    {startAccessory ? <View pointerEvents={onActivate ? "none" : "box-none"} accessibilityElementsHidden={onActivate ? true : undefined} importantForAccessibility={onActivate ? "no-hide-descendants" : undefined}
      style={{position: "absolute", top: 0, left: "50%", marginLeft: -edge / 2, width: edge, height: edge}}>
      <View testID="hjm-icon-tile-start-accessory" style={{position: "absolute", start: -r.accessory.offset, top: -r.accessory.offset}}>{startAccessory}</View>
    </View> : null}
    <Text variant="caption" numberOfLines={labelLines} style={{opacity: locked ? r.locked.opacity : undefined, width: "100%", minHeight: labelLines === 2 && labelHeight === "reserved" ? r.multilineLabelMinHeight : undefined, maxWidth: labelLines === 2 ? r.multilineLabelMaxWidth : r.labelMaxWidth, textAlign: "center", fontWeight: "500"}}>{label}</Text>
  </View>;
  if (!onActivate) return content;
  return <PressableSurface press="surface" accessibilityRole="button" accessibilityLabel={locked ? `${activationLabel ?? label}, ${lockedLabel}` : activationLabel ?? label} accessibilityHint={activationHint} accessibilityState={{ disabled }} disabled={disabled}
    onPress={() => { if (!disabled) onActivate(); }}
    onLongPress={onLongPress ? () => { if (!disabled) onLongPress(); } : undefined}
    style={({ pressed }) => [{ minWidth: r.activation.minimumTarget, minHeight: r.activation.minimumTarget, width: "100%", opacity: disabled ? r.activation.disabledOpacity : pressed ? r.activation.pressedOpacity : 1 }]} layoutStyle={layoutStyle}>{content}</PressableSurface>;
}

export type TypingIndicatorProps = Readonly<{
  /** Localized status read by assistive tech ("Seoyeon is typing"); the visible row shows only the dots. */
  label: string;
  /** Typer's photo in a group room, sized like ChatMessage avatars (`chatMessageRecipe.avatarSize`). */
  avatar?: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Incoming "is typing" row for a ChatScreen timeline (2026-10-18 BurnTok DM drew its own). The host shows it only while
 * presence says someone is typing and places it after the last message; HJM owns the bubble, dots and announcement.
 */
export function TypingIndicator({ label, avatar, layoutStyle }: TypingIndicatorProps) {
  if (!label.trim()) throw new TypeError("TypingIndicator requires a localized label");
  const { colors, tokens, environment } = useHjmNativeTheme();
  const r = typingIndicatorRecipe, m = chatMessageRecipe;
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(environment.reducedMotion ? 1 : r.restOpacity)));
  useEffect(() => {
    if (environment.reducedMotion) { dots.forEach(dot => settleValue(dot, 1)); return; }
    const half = r.cycleMs / 2;
    const pulses = dots.map((dot, index) => { settleValue(dot, r.restOpacity); return Animated.sequence([Animated.delay(index * r.staggerMs), Animated.loop(Animated.sequence([
      Animated.timing(dot, { toValue: 1, duration: half, useNativeDriver: true }),
      Animated.timing(dot, { toValue: r.restOpacity, duration: half, useNativeDriver: true }),
    ]))]); });
    pulses.forEach(pulse => pulse.start());
    return () => pulses.forEach(pulse => pulse.stop());
  }, [dots, environment.reducedMotion]);
  // A polite status, as Web role="status": Android hears it through the live region; iOS ignores live regions, so it is
  // queued once behind the current speech when the row appears.
  useEffect(() => { if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibilityWithOptions(label, { queue: true }); }, [label]);
  return <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" style={[{ flexDirection: "row", alignItems: "flex-start", gap: m.avatarGap, marginTop: m.groupGap, paddingStart: avatar ? 0 : m.tailWidth }, layoutStyle]}>
    {avatar ? <View style={{ width: m.avatarSize, alignItems: "center" }}>{avatar}</View> : null}
    <View style={{ flexDirection: "row", alignItems: "center", gap: r.dotGap, minHeight: tokens.typography.body.lineHeight + m.bubblePaddingBlock * 2, paddingVertical: m.bubblePaddingBlock, paddingHorizontal: m.bubblePaddingInline, borderRadius: m.bubbleRadius, backgroundColor: colors.surfaceAccent }}>
      {dots.map((opacity, index) => <Animated.View key={index} style={{ width: r.dotSize, height: r.dotSize, borderRadius: r.dotSize / 2, backgroundColor: colors.textMuted, opacity }} />)}
    </View>
  </View>;
}

export type ChatDateSeparatorProps = Readonly<{
  /** Product-formatted date or time ("Today", "Oct 18", "3:04 PM"). */
  label: string;
  /** Machine-readable value for the Web `<time>` element; Native ignores it. */
  dateTime?: string;
  /**
   * Members named in a system line ("A invited B"), each opening their profile (2026-12-31, Instagram). List them in the
   * order the label names them; a name the label does not carry is left out.
   */
  links?: readonly Readonly<{ text: string; label: string; onPress(): void }>[];
  layoutStyle?: HjmCompositionStyleProp;
}>;
/** The label cut at each linked name, searched from where the previous one ended so equal names keep their own link. */
function linkedLabel(label: string, links: NonNullable<ChatDateSeparatorProps["links"]>) {
  const parts: { text: string; link?: (typeof links)[number] }[] = [];
  let from = 0;
  for (const link of links) {
    const at = link.text ? label.indexOf(link.text, from) : -1;
    if (at < 0) continue;
    if (at > from) parts.push({ text: label.slice(from, at) });
    parts.push({ text: link.text, link });
    from = at + link.text.length;
  }
  if (from < label.length) parts.push({ text: label.slice(from) });
  return parts;
}
/**
 * Centered date (or time) row between ChatScreen timeline groups (2026-10-18 Utilverse chat drew a caption). Grouping
 * rules stay with the product; the next message keeps its own group gap, so this row adds only the space before it.
 */
export function ChatDateSeparator({ label, links = [], layoutStyle }: ChatDateSeparatorProps) {
  if (!label.trim()) throw new TypeError("ChatDateSeparator requires a localized label");
  const r = chatDateSeparatorRecipe;
  return <View style={[{ alignItems: "center", paddingTop: r.paddingTop, paddingBottom: r.paddingBottom }, layoutStyle]}>
    <Text variant={r.textVariant} tone={r.tone} align="center">{links.length ? linkedLabel(label, links).map(({ text, link }, index) => link ? <IdentityNameAction key={index} action={link}>{text}</IdentityNameAction> : text) : label}</Text>
  </View>;
}

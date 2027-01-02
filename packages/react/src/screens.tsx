"use client";
import { revealFocused } from "./internal/reveal-focused.js";
import { useLoadingPlaceholder } from "./internal/loading-placeholder.js";
import { IdentityAction, IdentityNameAction } from "./internal/identity-action.js";

import { cornerAccessoryPlacements, type CornerAccessoryPlacement } from "@hjmds/design-contracts/recipes";
import { iconTileRecipe, notificationRowRecipe as notificationRecipe, initialFocusDefaults, type ScreenInitialFocus, type IconTileArtwork, type IconTileFrame, type IconTileShape, type IconTileSize } from "@hjmds/design-contracts/screen-patterns";
import { BottomEntryFocusBoundary, InitialFocusScope } from "./internal/initial-focus.js";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { NotificationPortrait, NotificationSentence, actorSentence, spokenUnread, type NotificationBadgeContent } from "./internal/notification-parts.js";
import { resolveComposerLimit, type ComposerLengthFeedback } from "@hjmds/design-contracts/communication";
import { Progress } from "./feedback.js";
import { resolveDesignProfileScreen, type DesignProfileScreenPresentation } from "@hjmds/design-contracts/design-profile-layout";
import { MessageReactions, ReactionSummaryButton, ReactionSummaryText, omitReactionSummary, useHeldTap, type MessageMenuAction, type MessageReactionsHandle } from "./internal/message-reactions.js";
import { MediaAlbumView, useMediaAlbumIndex, type MediaAlbum } from "./internal/media-album.js";
import { ChatMediaView } from "./internal/chat-media.js";
import { commentThreadRecipe, validateMediaSetChoice } from "@hjmds/design-contracts/screen-patterns";
import { X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
export type { MediaAlbum, MediaAlbumPageStatusProps } from "./internal/media-album.js";
// Loading/failed page rendered inside `mediaAlbum.renderPage` (2026-10-18); comment rows use the same component.
export { MediaAlbumPageStatus } from "./internal/media-album.js";
import type { ReactionPickerProps } from "./reaction-picker.js";
import { Button, IconButton } from "./actions.js";
import { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
import { useOptionalHjmTheme } from "./provider.js";
import { TextArea } from "./forms.js";
import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref, type ReactNode } from "react";
import { isReplySwipe, timestampRevealOffset, shouldSubmitMessageKey, canSubmitMessage, validateMessageAttachments, type MessageAttachmentDescriptor, resolveScreenContentState, resolveCompositionStateMinHeight, type CompositionStateHeight, screenPatternRecipe, chatMessageRecipe, composerQuickInsertRecipe, resolveChatMessageGroupDisplay, type ChatMediaLayout, resolveChatReactionSummary, type ChatReactionSummary, typingIndicatorRecipe, chatDateSeparatorRecipe, screenHeaderRecipe, screenLeadRecipe, type ScreenLeadTone, validateScreenExit, type ChatMessageDescriptor, type MessageComposerDescriptor, type ScreenContentState, type ScreenContentInset } from "@hjmds/design-contracts/screen-patterns";
import { Heading } from "./heading.js";
import { Spinner } from "./internal/spinner.js";
import { bottomCtaRecipe, topBarRecipe } from "@hjmds/design-contracts/recipes";
import { ScreenExitButton, type ScreenExit } from "./internal/screen-exit.js";
import { useContentBelow } from "./internal/content-below.js";
import { ScreenFooterContext } from "./internal/screen-footer.js";
import { SurfaceFrameContext } from "./internal/surface-frame.js";
import { Section, Stack, Text, VisuallyHidden } from "./layout.js";
import { List } from "./advanced-display.js";
import { ListRow, type ListRowProps } from "./display.js";
import { classNames, useDesignProfileDefaults } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

/**
 * Content embedded in a page rather than being the page, such as a running mini-app preview under a page header and
 * above its composer (Utilverse draft page, 2026-12-07): screens and fields inside take no entry focus, so the embedded
 * screen's first field does not take focus from the host page. The same boundary page footers already use; as Native.
 */
export function EntryFocusBoundary({ children }: Readonly<{ children: ReactNode }>) {
  return <BottomEntryFocusBoundary>{children}</BottomEntryFocusBoundary>;
}

export type ScreenLayoutProps = Readonly<{
  title: string;
  /** The shared header owns badge placement; the product supplies its meaning and label. */
  titleBadge?: ReactNode;
  /**
   * Identity mark or artwork before the title (team logo, tool artwork). Decorative: the title stays the heading and
   * the accessible name. With `titleVisibility="hidden"` the mark stands alone in the title slot as the heading,
   * named by `title` (2026-10-18: yajalal team detail and Utilverse tool headers rebuilt the header to get this).
   */
  titleLeading?: ReactNode;
  /** Optional navigation for the identity mark; the product owns the destination and translated label. */
  titleLeadingAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
  /**
   * Hide names the bottom or top navigation already shows; retain titles that identify a subject or a task.
   */
  titleVisibility?: "visible" | "hidden";
  /** The BottomNavigation destination this screen is: pressing it again while selected scrolls the body to the top. Needs BottomNavigationInsetProvider. */
  navigationKey?: string;
  /**
   * `center` (default, 2027-01-01 user decision): small in the middle of the bar, leaving with the content as the body scrolls
   * (`screenHeaderRecipe.titleAway`). `start`: 24 at the bar's start, for a pane of a wide desktop page.
   */
  headerAlignment?: "start" | "center";
  /** Preserve host navigation while the shared shell owns content and state. */
  header?: ReactNode;
  /**
   * `none`: host owns every inset. `body-edge`: only the body drops its inline padding so list rows own their inset.
   * `body-bleed`: the body drops every padding (header, notice and footer keep theirs) for an edge-to-edge map or canvas.
   */
  contentInset?: ScreenContentInset;
  /** Center a product prompt in the available body without inventing a query state. */
  contentAlignment?: "start" | "center";
  /** Keep a product wallpaper supplied by the outer host visible. */
  /** `grouped` sets carded groups off the page (groupedCanvas). */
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
  /** Shape of the arriving content drawn in its own place while loading, instead of the centered Spinner (2026-11-26). */
  loadingPlaceholder?: ReactNode;
  children?: ReactNode;
  /** A virtualized list must own scrolling; never nest it inside a second scroll container. */
  scroll?: "screen" | "content";
  as?: "main" | "section";
  className?: string;
  /**
   * Canonical layout-only placement on the screen root (for example `flex` or `width` in a split
   * view), matching Native ScreenLayout. Every screen built on ScreenLayout forwards it.
   */
  layoutStyle?: HjmCompositionStyleProp;
  /**
   * Focus the marked, else first enabled input once on page entry (default `first-input`). Never steals an existing
   * input's focus or focuses below an overlay. A pending entry can wait for data; after user interaction it ends.
   * Bottom sheets disable automatic focus for this screen and all nested inputs, regardless of this prop.
   */
  initialFocus?: ScreenInitialFocus;
}>;

function placeholderOptions(state: ScreenContentState, children: ReactNode) {
  return {
    loading: resolveScreenContentState(state).busy && children != null,
    ready: state.kind === "ready",
    label: state.kind === "ready" ? "" : [state.title, state.description].filter(Boolean).join(". "),
    children,
  };
}

/** Marks the screen node when content has gone under its bar and when the lead has left, so scrolling re-renders nothing. */
function useTopEdge(body: React.RefObject<HTMLDivElement | null>, lead: React.RefObject<HTMLDivElement | null>, enabled: boolean): void {
  useEffect(() => {
    const scroller = body.current, screen = scroller?.parentElement;
    if (!enabled || !scroller || !screen) return undefined;
    const measure = () => {
      screen.toggleAttribute("data-scrolled", scroller.scrollTop > 1);
      const end = lead.current;
      screen.toggleAttribute("data-lead-passed", end !== null && scroller.scrollTop >= end.offsetTop + end.offsetHeight);
    };
    measure();
    scroller.addEventListener("scroll", measure, { passive: true });
    return () => scroller.removeEventListener("scroll", measure);
  }, [body, enabled, lead]);
}

/**
 * The centred title leaves with the content (screenHeaderRecipe.titleAway). Scroll events do not bubble, so the body listens
 * in the capture phase and hears a `scroll="content"` list too; a small scroller inside (a rail, a text field) is not the page.
 */
function useTitleAway(body: React.RefObject<HTMLDivElement | null>, enabled: boolean): void {
  useEffect(() => {
    const host = body.current, screen = host?.parentElement;
    if (!enabled || !host || !screen) return undefined;
    const put = (top: number) => {
      const away = Math.min(1, Math.max(0, top / screenHeaderRecipe.titleAway.distance));
      screen.style.setProperty("--hjm-screen-title-away", String(away));
      screen.toggleAttribute("data-title-away", away === 1);
    };
    const follow = (event: Event) => {
      const scroller = event.target;
      if (scroller instanceof HTMLElement && (scroller === host || (scroller.scrollHeight > scroller.clientHeight && scroller.clientHeight > host.clientHeight / 2))) put(scroller.scrollTop);
    };
    put(host.scrollTop);
    host.addEventListener("scroll", follow, { passive: true, capture: true });
    return () => { host.removeEventListener("scroll", follow, { capture: true }); screen.style.removeProperty("--hjm-screen-title-away"); screen.removeAttribute("data-title-away"); };
  }, [body, enabled]);
}

/** Shared screen shell. Routing, data, permission checks and mutation state remain product-owned. */
export function ScreenLayout({ title, titleBadge, titleLeading, titleLeadingAction, titleVisibility = "visible", headerAlignment = "center", header, contentInset = "default", contentAlignment = "start", surface = "default", presentation: suppliedPresentation, exit, lead, leadTone = screenLeadRecipe.defaults.tone, actions, notice, footer, state = { kind: "ready" }, stateAction, loadingIndicator, loadingPlaceholder, children, navigationKey, scroll = "screen", as: Element = "main", className, layoutStyle, initialFocus = initialFocusDefaults.screen }: ScreenLayoutProps) {
  const id = useId();
  const placeholder = useLoadingPlaceholder(placeholderOptions(state, loadingPlaceholder));
  if (exit) validateScreenExit(exit, false);
  if (lead != null && scroll !== "screen") throw new TypeError('ScreenLayout lead requires scroll="screen"');
  const leading = exit ? <ScreenExitButton {...exit} /> : null;
  const hasMark = titleLeading !== undefined && titleLeading !== null && titleLeading !== false;
  const showHeader = titleVisibility === "visible" || hasMark || !!leading || !!actions;
  // Same header band as Native (screenHeaderRecipe): a fixed 52 band (48 icon-only) so the title sits at the same
  // height with or without exit/actions buttons (2026-10-17: Web grew 58→76 when a 44 button was present).
  const barCentered = headerAlignment === "center";
  const compactHeader = header == null && barCentered && titleVisibility !== "visible" && !hasMark;
  // The one-line band inside that header (44 in both sizes), as Native: each column centres in it, so a wrapped title
  // grows downward while exit and actions keep their one-line place (2026-12-12 Utilverse device QA).
  const headerBand = compactHeader ? screenHeaderRecipe.compactMinHeight - screenHeaderRecipe.compactPaddingVertical * 2 : screenHeaderRecipe.minHeight - screenHeaderRecipe.paddingVertical * 2;
  // Screens historically work with the stylesheet alone. Optional context keeps
  // that path while inheriting profiles from an enclosing Provider when present.
  const designProfile = useDesignProfileDefaults();
  const presentation = suppliedPresentation ?? designProfile?.screens.overview;
  const profileLayout = presentation === undefined ? undefined : resolveDesignProfileScreen(presentation);
  const resolved = resolveScreenContentState(state);
  // Replacement text owns scrolling even when the ready state delegates it to
  // a virtual list. Use the rendered mode for keyboard access as well as CSS.
  const bodyScroll = resolved.replacesContent ? "screen" : scroll;
  const bodyRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const stillMotion = useOptionalHjmTheme()?.environment.reducedMotion;
  useBottomNavigationReselect(navigationKey, () => {
    const body = bodyRef.current;
    // A bounded shell scrolls its body; an unbounded one lets the document scroll.
    const target = body && body.scrollTop > 0 ? body : window;
    target.scrollTo({ top: 0, behavior: stillMotion ? "auto" : "smooth" });
  });
  // A transparent screen shows the host's wallpaper, which a fade to the page colour would smear.
  useContentBelow(bodyRef, footerRef, Boolean(footer) && surface !== "transparent" && !designProfile?.material.canvas);
  const hasLead = lead != null && !resolved.replacesContent;
  const leadRef = useRef<HTMLDivElement>(null);
  useTopEdge(bodyRef, leadRef, bodyScroll === "screen");
  useTitleAway(bodyRef, header == null && barCentered);
  const lastBodyFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    // Replacing a focused retry/input removes its DOM node. Keep keyboard users
    // in the same content region without stealing focus moved to another control.
    // The body is a landing target here, not a control the user moved to, so it is marked to draw no ring while it
    // holds this recovered focus (as the search results landing). The mark clears on blur: a later Tab to the region
    // shows the HJM focus ring (2026-10-23 web check: the browser's default ring outlined the whole body).
    const previous = lastBodyFocus.current;
    const body = bodyRef.current;
    if (body && previous && !previous.isConnected && document.activeElement === document.body) {
      body.setAttribute("data-focus-landing", "");
      body.focus({ preventScroll: true });
    }
    if (previous && !previous.isConnected) lastBodyFocus.current = null;
  });
  const recipe = screenPatternRecipe;
  // The mark is decorative beside a visible title; standing alone it becomes the heading, named by `title`.
  const mark = hasMark ? titleLeadingAction ? <IdentityAction action={titleLeadingAction}>{titleLeading}</IdentityAction> : <span className="hjm-screen__title-leading" aria-hidden="true">{titleLeading}</span> : null;
  const titleRow = (level: typeof screenHeaderRecipe.titleLevel | typeof screenHeaderRecipe.centeredTitleLevel, justify: "center" | "start") => titleVisibility === "visible"
    ? <Stack axis="inline" gap="xs" align="center" justify={justify} wrap>{mark
      // A mark labels its title: one non-wrapping group whose heading shrinks and wraps beside the mark. In the wrapping
      // row the heading's max-content basis dropped a long title under a lone mark (2026-10-23, as CompositionLayout).
      ? <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexShrink: 1, minWidth: 0, maxWidth: "100%"}}>{mark}<Heading level={level} semanticLevel={1} id={id} layoutStyle={{minWidth: 0}}>{/* The name opens what the picture beside it opens (2026-12-31). */}{titleLeadingAction ? <IdentityNameAction action={titleLeadingAction}>{title}</IdentityNameAction> : title}</Heading></Stack>
      : <Heading level={level} semanticLevel={1} id={id}>{title}</Heading>}{titleBadge}</Stack>
    : mark ? <div role="heading" aria-level={1} aria-label={title} style={{ display: "flex", justifyContent: justify === "center" ? "center" : "flex-start" }}>{mark}</div> : null;
  return <Element aria-labelledby={header || titleVisibility !== "visible" ? undefined : id} aria-label={header || titleVisibility !== "visible" ? title : undefined} data-content-inset={contentInset} data-ground={surface === "transparent" || designProfile?.material.canvas ? "none" : undefined} data-lead-tone={hasLead ? leadTone : undefined} data-presentation={presentation} className={classNames("hjm-screen", className)}
    style={{ backgroundColor: surface === "transparent" || designProfile?.material.canvas ? "transparent" : surface === "grouped" ? "var(--hjm-canvas-grouped, var(--hjm-color-bg))" : undefined, ...(surface === "grouped" ? { "--hjm-screen-ground": "var(--hjm-canvas-grouped, var(--hjm-color-bg))" } : {}), "--hjm-screen-width": `${profileLayout?.maxWidth ?? recipe.maxWidth}px`, "--hjm-screen-padding": `${contentInset === "none" ? 0 : recipe.padding}px`, "--hjm-screen-gap": `${profileLayout?.gap ?? recipe.sectionGap}px`, "--hjm-screen-item-gap": `${recipe.itemGap}px`, "--hjm-screen-state-gap": `${recipe.stateGap}px`, "--hjm-screen-header-min": `${recipe.headerMinWidth}px`, ...layoutStyle } as React.CSSProperties}><SurfaceFrameContext.Provider value={null}><InitialFocusScope mode={initialFocus}>
    {header ?? (showHeader ? barCentered ? <header className="hjm-screen__header" data-title="center" style={{ display: "grid", gridTemplateColumns: "minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)", alignItems: "start", boxSizing: "border-box", minBlockSize: compactHeader ? screenHeaderRecipe.compactMinHeight : screenHeaderRecipe.minHeight, paddingBlock: compactHeader ? screenHeaderRecipe.compactPaddingVertical : screenHeaderRecipe.paddingVertical }}>
      {/* Equal side columns sized by their controls and a title-size (18) heading, matching Native's measured
          centered header (2026-10-17: the fixed 1:2:1 split with a level3 heading wrapped short titles). Controls keep
          their full width and the title wraps: a long title used to squeeze a "Skip" label onto two lines (2026-12-23). */}
      <div style={{ display: "flex", alignItems: "center", minBlockSize: headerBand }}>{leading}</div><div className="hjm-screen__heading" style={{ display: "flex", flexDirection: "column", justifyContent: "center", minBlockSize: headerBand, textAlign: "center", minWidth: 0 }}>
        {titleRow(screenHeaderRecipe.centeredTitleLevel, "center")}
        </div><div style={{ justifySelf: "end", display: "flex", alignItems: "center", minBlockSize: headerBand, gap: topBarRecipe.gap }}>{actions}</div>
    </header> : <header className="hjm-screen__header" data-title={profileLayout ? undefined : "start"} style={profileLayout ? { flexDirection: profileLayout.headerAxis, alignItems: profileLayout.centered ? "center" : undefined, textAlign: profileLayout.centered ? "center" : undefined } : undefined}>
      {leading}<div className="hjm-screen__heading">{titleRow(screenHeaderRecipe.titleLevel, profileLayout?.centered ? "center" : "start")}
        </div><div style={{ display: "flex", alignItems: "center", gap: topBarRecipe.gap }}>{actions}</div>
    </header> : null)}
    {notice ? <div className="hjm-screen__notice">{notice}</div> : null}
    {/* Scrollable read-only screens need a named keyboard entry point, including hidden/custom headers: tabIndex 0
        keeps a screen-scrolled body reachable by Tab (Safari does not make scrollers focusable). */}
    <div ref={bodyRef} role="region" aria-label={title} tabIndex={bodyScroll === "content" ? -1 : 0}
      onFocusCapture={event => { lastBodyFocus.current = event.target as HTMLElement; }}
      onBlurCapture={event => {
        if (event.target === event.currentTarget) event.currentTarget.removeAttribute("data-focus-landing");
        // A connected input blurred to the document intentionally relinquishes
        // focus too; only removal of the currently focused node needs recovery.
        if (event.relatedTarget ? !event.currentTarget.contains(event.relatedTarget as Node) : (event.target as HTMLElement).isConnected) {
          lastBodyFocus.current = null;
        }
      }}
      className="hjm-screen__body" data-content-alignment={contentAlignment} data-scroll={bodyScroll} data-replacement={resolved.replacesContent || undefined} aria-busy={resolved.busy || undefined}>
      {hasLead ? <div ref={leadRef} className="hjm-screen__lead" data-tone={leadTone}>
        <div className="hjm-screen__lead-content">{lead}</div>
      </div> : null}
      {placeholder.held ?? (state.kind === "ready" ? (contentAlignment === "center" ? <div className="hjm-screen__centered-content">{children}</div> : children) : <div className="hjm-screen__state">
        {/* Loading copy is an accessible name; visible copy beside the spinner
            contradicts the shared spinner-only loading contract. */}
        {resolved.busy ? (loadingIndicator ? <div role="status" aria-busy="true" aria-label={[state.title, state.description].filter(Boolean).join(". ")}><div aria-hidden="true">{loadingIndicator}</div></div> : <Spinner label={[state.title, state.description].filter(Boolean).join(". ")} />) : <ScreenStateCopy state={state} />}
        {stateAction}
      </div>)}
      {placeholder.leaving}
    </div>
    {/* Same rule as Native: with contentInset="none" the host owns the insets, so BottomCTA keeps its own bar. */}
    {footer ? <footer ref={footerRef} className="hjm-screen__footer" style={{ "--hjm-bottom-cta-fade": `${bottomCtaRecipe.fade.height}px` } as React.CSSProperties}><ScreenFooterContext.Provider value={contentInset === "none" ? null : { bottomPadding: "max(var(--hjm-screen-padding), env(safe-area-inset-bottom, 0px))" }}><BottomEntryFocusBoundary>{footer}</BottomEntryFocusBoundary></ScreenFooterContext.Provider></footer> : null}
    </InitialFocusScope></SurfaceFrameContext.Provider>
  </Element>;
}

/**
 * Style for a product scroller that owns the body with `scroll="content"`: it reaches across the body gutter
 * (`--hjm-screen-body-inline`) and pads it back, so items stay on the gutter while the clip moves to the screen edges and
 * a bleeding CollectionRail inside scrolls edge to edge (same name and shape as Native; spint home 2026-10-17).
 * Outside a screen body the variable is unset and the room is 0; CSS resolves the distance, so no context is read.
 */
export function useScreenBodyScrollRoom(): Readonly<{ style: React.CSSProperties }> {
  return { style: { marginInline: "calc(-1 * var(--hjm-screen-body-inline, 0px))", paddingInline: "var(--hjm-screen-body-inline, 0px)" } };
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
  // Keep semantic section headings while using the smaller settings label role.
  return <ScreenLayout surface={sections.some(section => section.rows) ? "grouped" : "default"} {...props}><Stack gap="md">{profile}{sections.map(section =>
    <Section className="hjm-settings-section" key={section.id} title={<Text variant="label" emphasis="strong" tone="muted">{section.title}</Text>} description={section.description}>{section.rows ? <Stack gap="xs"><List label={section.title}>{section.rows}</List>{section.children}</Stack> : section.children}</Section>)}{footnote ? <Text variant="caption" tone="muted">{footnote}</Text> : null}</Stack></ScreenLayout>;
}

/** Conversation rows own their inset; products supply routing/data and the optional virtualized host.
 * Keep this composition shared with Showcase: rebuilding it in BurnTok doubled gutters (2026-10-25).
 */
export type ConversationListScreenProps = Omit<ScreenLayoutProps, "contentInset" | "notice"> & Readonly<{
  search?: ReactNode;
  notice?: ReactNode;
}>;
export function ConversationListScreen({ search, notice, initialFocus = "none", ...props }: ConversationListScreenProps) {
  // The list is what the reader came for; entry must not open the search field (2027-01-01 Yajalal).
  return <ScreenLayout {...props} initialFocus={initialFocus} contentInset="body-edge"
    notice={search || notice ? <Stack gap="sm">{search}{notice}</Stack> : undefined} />;
}

export type NotificationInboxScreenProps = Omit<ScreenLayoutProps, "children"> & Readonly<{
  filters?: ReactNode;
  /** NotificationRow owns its gutter; NotificationItem uses the screen gutter. */
  rowPresentation?: "item" | "preview";
  children: ReactNode;
}>;
export function NotificationInboxScreen({ filters, children, notice, rowPresentation = "item", ...props }: NotificationInboxScreenProps) {
  return <ScreenLayout {...props} {...(rowPresentation === "preview" ? { contentInset: "body-edge" as const } : {})}
    notice={notice || filters ? <Stack gap="sm">{notice}{filters}</Stack> : undefined}>{children}</ScreenLayout>;
}

/** Read/unread is a dot for the eye and localized copy for assistive technology; rendering never marks an item read. */
export type NotificationItemProps = Omit<ListRowProps, "description" | "selected"> & Readonly<{
  /** The member's name inside a string `title`, drawn strong. With `leadingAction`, pressing it opens the same profile as the picture (2026-12-31). */
  actorName?: string;
  read: boolean;
  /** Localized state, and the kind where the product adds it. Spoken with the row, not drawn (2027-01-01). */
  statusLabel: string;
  /** Drawn right after the title. */
  timestamp: string;
  description?: ReactNode;
  /** Localized name of the unread state, spoken with an unread row unless `statusLabel` already says it. */
  unreadLabel?: string;
  /** Kind of the notification on the corner of `leading`; same contract as NotificationRow `avatarBadge`. */
  avatarBadge?: NotificationBadgeContent;
}>;
export function NotificationItem({ actorName, read, statusLabel, timestamp, description, unreadLabel, avatarBadge, title, titleLines, leading, className, ...props }: NotificationItemProps) {
  if (unreadLabel !== undefined && unreadLabel.trim().length === 0) throw new TypeError("NotificationItem unreadLabel must not be empty");
  const spoken = [spokenUnread(!read, unreadLabel, statusLabel), statusLabel].filter(Boolean).join(", ");
  return <ListRow {...props} className={classNames("hjm-notification-item", className)} data-unread={!read || undefined} data-unread-dot={!read && !leading ? "" : undefined}
    leading={leading ? <NotificationPortrait badge={avatarBadge} unread={!read}>{leading}</NotificationPortrait> : leading}
    title={<><NotificationSentence time={timestamp} lines={titleLines}>{typeof title === "string" ? actorSentence(title, actorName, props.leadingAction) : title}</NotificationSentence><VisuallyHidden>{`, ${spoken}`}</VisuallyHidden></>}
    description={description} />;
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
/** Caller supplies a virtualized timeline and keyboard-aware composer; no implicit auto-scroll or send. */
export function ChatScreen({ composer, jumpToLatest, avatar, avatarAction, scroll = "content", ...props }: ChatScreenProps) {
  // An empty conversation must still allow its first message; unavailable states hide input.
  const showComposer = !props.state || props.state.kind === "ready" || props.state.kind === "empty";
  // Anchor the jump control to the composer edge so it floats over the timeline without measuring the footer.
  // Conversations center the peer between back and tools and use the measured 10px timeline gutter (2026-10-16).
  return <ScreenLayout {...props} className={classNames("hjm-chat-screen", props.className) ?? "hjm-chat-screen"} titleLeading={avatar} {...(avatarAction ? { titleLeadingAction: avatarAction } : {})} scroll={scroll} footer={showComposer ? <div className="hjm-chat-screen__footer">
    {jumpToLatest ? <div className="hjm-chat-screen__jump"><IconButton label={jumpToLatest.label} size="small" shape="circle" tone="secondary" onClick={jumpToLatest.onPress}>{jumpToLatest.icon}</IconButton></div> : null}
    {composer}</div> : null} />;
}

export type MessageComposerProps = Omit<MessageComposerDescriptor, "attachmentCount"> & Readonly<{
  maxLength?: number;
  /** Opt-in count/ring appears only near the actual maxLength; never trims drafts. */
  lengthFeedback?: ComposerLengthFeedback;
  sendDisabled?: boolean;
  additionalContent?: boolean;
  leadingAction?: ReactNode;
  inputRef?: Ref<HTMLTextAreaElement>;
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
  /** Canonical layout-only placement on the composer root. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
export function MessageComposer({ leading, quickInserts, value, label, sendLabel, placeholder = label, description, descriptionAlign = "start", error, invalid = false, submitMode = "newline", onBlur, disabled = false, pending = false, onValueChange, onSend, maxLength, lengthFeedback, sendDisabled = false, additionalContent = false, leadingAction, inputRef, context, replyTo, editTarget, sendIcon, sendPresentation = "inline", attachmentAction, attachments = [], onRemoveAttachment, layoutStyle }: MessageComposerProps) {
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
  // Drawn once: a kept button is not repeated at the end of the attachment strip.
  const keepsAttach = !!sendIcon && !!attachmentAction?.persistent;
  const attach = attachmentAction ? <IconButton label={attachmentAction.label} tone="ghost" disabled={locked || attachmentAction.disabled} onClick={() => { if (Date.now() - sentAt.current > doublePressWindow) attachmentAction.onPress(); }}>{attachmentAction.icon}</IconButton> : null;
  const send = sendIcon ? <IconButton label={sendLabel} size={sendPresentation === "circle" ? "small" : "medium"} shape="circle" tone={sendPresentation === "circle" ? "primary" : "ghost"} disabled={!canSend} loading={pending} onClick={() => { if (canSend) { sentAt.current = Date.now(); onSend(value); } }}>{sendIcon}</IconButton> : <Button disabled={!canSend} loading={pending} onClick={() => { if (canSend) { sentAt.current = Date.now(); onSend(value); } }}>{sendLabel}</Button>;
  // Readonly pending input preserves the keyboard/focus for receipt failure recovery; disabling it would blur desktop chat.
  // Enter is opt-in and IME-safe; receipt-driven clearing and failed-send recovery belong to the host.
  const composerBody = <>{attachments.length ? <div className="hjm-message-composer__attachments" onFocus={revealFocused}>{attachments.map(item => <div key={item.id} className="hjm-message-composer__attachment"><div className="hjm-message-composer__preview">{item.preview}</div><span className="hjm-message-composer__remove"><IconButton label={item.removeLabel} tone="ghost" size="small" disabled={locked || item.disabled} onClick={() => { if (!locked && !item.disabled) onRemoveAttachment?.(item.id); }}><span className="hjm-message-composer__remove-glyph" aria-hidden="true"><LucideGlyph node={X} /></span></IconButton></span></div>)}{keepsAttach ? null : attach}</div> : null}
    <div className="hjm-message-composer__row">{leading ? <span className="hjm-message-composer__leading">{leading}</span> : null}<TextArea ref={inputRef} maxLength={maxLength} leadingAction={leadingAction} shape="large" rows={screenPatternRecipe.composerMinLines} aria-label={label} placeholder={placeholder} description={description} error={error} aria-invalid={invalid || undefined} onBlur={onBlur} value={value} disabled={disabled} readOnly={pending} aria-busy={pending || undefined}
      onKeyDown={event => { if (shouldSubmitMessageKey({key:event.key, shiftKey:event.shiftKey, isComposing:event.nativeEvent.isComposing, keyCode:event.nativeEvent.keyCode}, submitMode)) { event.preventDefault(); if (canSend) onSend(value); } }}
      onChange={event => { if (!locked) onValueChange(event.currentTarget.value); }} minVisibleLines={screenPatternRecipe.composerMinLines} maxVisibleLines={screenPatternRecipe.composerMaxLines}
      {...(sendIcon ? { trailing: <span className="hjm-message-composer__trailing" style={{ minInlineSize: sendDiameter, minBlockSize: sendDiameter }}>{/* Reserve the send diameter so typing never resizes the field; a hidden duplicate made two "send" buttons. */}<span className="hjm-message-composer__visible" data-persistent={keepsAttach || undefined}>{keepsAttach ? <>{attach}{hasContent || pending ? send : null}</> : hasContent || pending ? send : attach}</span></span> } : {})} />
      {sendIcon ? null : send}
    </div></>;
  const quickRow = quickInserts?.items.length ? <div className="hjm-message-composer__quick" role="group" aria-label={quickInserts.label} style={{ "--hjm-quick-size": `${composerQuickInsertRecipe.itemSize}px`, "--hjm-quick-emoji": `${composerQuickInsertRecipe.emojiSize}px` } as React.CSSProperties}>
    {quickInserts.items.map(item => <button key={item.id} type="button" className="hjm-message-composer__quick-item" aria-label={item.label} disabled={locked || exceeds(value + item.emoji)} onClick={() => onValueChange(value + item.emoji)}>{item.emoji}</button>)}
  </div> : null;
  // The error is announced by TextArea's shared Field error region (internal/field-error.tsx); no composer-only copy.
  return <div className="hjm-message-composer" data-send-presentation={sendPresentation} data-description-align={descriptionAlign} style={{"--hjm-message-composer-gap": `${screenPatternRecipe.itemGap}px`, "--hjm-message-composer-leading-gap": `${commentThreadRecipe.avatarGap}px`, "--hjm-attachment-size": `${screenPatternRecipe.attachmentSize}px`, "--hjm-attachment-remove-size": `${screenPatternRecipe.attachmentRemoveSize}px`, ...layoutStyle} as React.CSSProperties}>{context}{quickRow}{/* Replying wraps target, attachments and input in one card (2026-10-16 reference). */}{/* One stable wrapper whether or not replying, so the textarea is never remounted (focus stays). */}<div className="hjm-message-composer__reply-card" data-replying={target ? true : undefined}>{target ? <div className="hjm-message-composer__reply"><div className="hjm-message-composer__reply-text"><Text emphasis="strong">{target.author}</Text><Text variant="caption" tone="muted" className="hjm-message-composer__reply-excerpt">{target.excerpt}</Text></div>{/* Plain small X like the other dismiss controls, not a ringed circle (2026-12-18 user direction). */}<IconButton label={target.cancelLabel} tone="ghost" size="small" disabled={locked} onClick={target.onCancel}><LucideGlyph node={X} /></IconButton></div> : null}{composerBody}</div>{lengthFeedback && limit?.near ? <Progress shape="circular" label={lengthFeedback.label} value={Math.min(limit.used, limit.max)} max={limit.max} valueText={lengthFeedback.formatCount(limit.used, limit.max)}><Text variant="caption">{lengthFeedback.formatCount(limit.used, limit.max)}</Text></Progress> : null}</div>;
}

export type ChatMessageProps = ChatMessageDescriptor & Readonly<{ children: ReactNode; interactiveContent?: boolean; /**
   * `none` draws the content without the bubble plate, as a photo-only message already is: for a message that is
   * itself a card (a shared mini-app, a link preview). A card inside the grey received plate read as a grey block
   * around a card (2026-12-09 Utilverse DM QA, the no-grey-fill rule). Default `bubble`.
   */ contentSurface?: "bubble" | "none"; avatar?: ReactNode; avatarAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;  reply?: ReactNode; actions?: ReactNode; replyAction?: Readonly<{label:string; onPress():void; disabled?:boolean; icon?:ReactNode}>; replyLink?: Readonly<{label:string; onPress():void}>; /** HJM-drawn quote ("Replying to X" + one-line excerpt) heading the bubble; preferred over a custom `reply` node. */ replyQuote?: Readonly<{ title: string; excerpt: string }>; /** Photos sent in the message. Products own the image source, viewer and upload; HJM owns the layout. */ media?: readonly Readonly<{ id: string; label: string; preview: ReactNode; aspectRatio?: number; onPress?(): void }>[]; /**
   * Several `media` photos: `grid` (default) shows them all, `stack` as overlapping cards turned by a sideways drag or the
   * arrow keys (Instagram, 2026-12-31). Every card has the same frame, so `aspectRatio` applies to a single photo only.
   */ mediaLayout?: ChatMediaLayout; reactions?: ReactionPickerProps & Readonly<{ closeLabel: string; menuAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; menuActions?: readonly MessageMenuAction[]; reportAction?: Readonly<{ label: string; onPress(): void; disabled?: boolean; icon?: ReactNode }>; summary?: ChatMessageReactionSummary;
  /** The option a double click or tap on the bubble gives (Instagram's heart). It only adds: taking it back is in the hold menu. */
  doubleTapValue?: string;
  /**
   * Holding a `media` photo opens the menu and `doubleTapValue` works on it, as on a text bubble; its `onPress` then waits
   * out the double-tap window. Default `false`.
   */
  mediaHold?: boolean }>;
  /** Canonical layout-only placement on the message row. The swipe offset still owns `transform`. */
  layoutStyle?: HjmCompositionStyleProp }> & Readonly<{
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
export type ChatMessageReactionSummary = ChatReactionSummary;
export function ChatMessage({ direction, author, timestamp, timestampPresentation = "always", bubbleTail = true, groupPosition = "single", deliveryLabel, avatar, avatarAction, reply, replyQuote, media = [], mediaLayout = "grid", mediaAlbum, actions, replyAction, replyLink, reactions, children, interactiveContent=false, contentSurface = "bubble", layoutStyle }: ChatMessageProps) {
  const theme = useOptionalHjmTheme();
  const display = resolveChatMessageGroupDisplay(groupPosition);
  // A run shows its time once, beside its last bubble; delivery state stays on every bubble.
  const visibleTime = display.showTimestamp ? timestamp : "";
  const quote = replyQuote ? <><Text emphasis="strong">{replyQuote.title}</Text><Text tone="muted" className="hjm-chat-message__quote-excerpt">{replyQuote.excerpt}</Text></> : reply;
  // The quote stays inside the bubble; with replyLink a click on it jumps to the original (2026-10-16 reference).
  validateMediaSetChoice(media.length > 0, mediaAlbum !== undefined);
  const [albumIndex, setAlbumIndex] = useMediaAlbumIndex(mediaAlbum);
  const [stackIndex, setStackIndex] = useState(0);
  const mediaHold = !!reactions?.mediaHold && !reactions.disabled && media.length > 0;
  const doubleTapValue = reactions?.doubleTapValue;
  const tapPhoto = useHeldTap(() => { if (reactions && doubleTapValue !== undefined && reactions.value !== doubleTapValue) reactions.onValueChange(doubleTapValue); });
  const mediaBlock = mediaAlbum ? <MediaAlbumView album={mediaAlbum} index={albumIndex} onIndexChange={setAlbumIndex} width={chatMessageRecipe.mediaWidth} radius={chatMessageRecipe.bubbleRadius} />
    : media.length ? <ChatMediaView media={media} layout={mediaLayout} index={Math.min(stackIndex, media.length - 1)} onIndexChange={setStackIndex} {...(mediaHold && doubleTapValue !== undefined ? { tap: tapPhoto } : {})} /> : null;
  // A photo-only message drops the bubble surface so the photo itself is the message.
  const photoOnly = (media.length > 0 || mediaAlbum !== undefined) && !reply && !replyQuote && (children === null || children === undefined || children === false || children === "");
  const quoteBlock = quote ? (replyLink ? <button type="button" className="hjm-chat-message__reply hjm-chat-message__quote" aria-label={replyLink.label} onClick={replyLink.onPress}>{quote}</button> : <div className="hjm-chat-message__reply">{quote}</div>) : null;
  const revealTime = timestampPresentation === "swipe" && !!timestamp;
  // Only the pointer that began a drag can finish it; another touch must not reply or cancel it.
  const start = useRef<{x:number;y:number;pointerId:number} | null>(null);
  const [offset, setOffset] = useState(0);
  const finish = () => { start.current = null; setOffset(0); };
  const menu = useRef<MessageReactionsHandle>(null);
  const summary = reactions?.summary;
  const reactionMenu = reactions ? omitReactionSummary(reactions) : undefined;
  const summaryItems = summary ? resolveChatReactionSummary(summary) : [];
  const summaryButton = reactions && summary && summaryItems.length ? (summary.readOnly ? <ReactionSummaryText label={summary.label} items={summaryItems} /> : <ReactionSummaryButton label={summary.label} items={summaryItems} selected={reactions.value} disabled={reactions.disabled ?? false} onPress={() => menu.current?.open()} />) : null;
  return <article className="hjm-chat-message__row" tabIndex={replyAction && !replyAction.disabled ? 0 : undefined}
    aria-keyshortcuts={replyAction ? "Alt+ArrowLeft Alt+ArrowRight" : undefined} aria-description={replyAction?.label}
    onKeyDown={event => { if (event.target === event.currentTarget && event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight") && replyAction && !replyAction.disabled) { event.preventDefault(); replyAction.onPress(); } }}
    onPointerDown={event => { if (start.current || (!revealTime && (!replyAction || replyAction.disabled)) || event.button !== 0 || (event.target as HTMLElement).closest("button,a,input,textarea,.hjm-chat-message__stack")) return; start.current = {x:event.clientX,y:event.clientY,pointerId:event.pointerId}; }}
    onPointerMove={event => { if (!start.current || start.current.pointerId !== event.pointerId) return; const dx=event.clientX-start.current.x,dy=event.clientY-start.current.y; if (Math.abs(dy)>10 && Math.abs(dy)>Math.abs(dx)) {finish();return;} if (revealTime) setOffset((direction === "outgoing" ? -1 : 1) * timestampRevealOffset(direction === "outgoing" ? -dx : dx,dy)); else if (Math.abs(dx)>Math.abs(dy)*2) setOffset(Math.max(-72,Math.min(72,dx))); }}
    onPointerUp={event => { if (start.current?.pointerId !== event.pointerId) return; if (!revealTime && start.current && replyAction && !replyAction.disabled && isReplySwipe(event.clientX-start.current.x,event.clientY-start.current.y)) replyAction.onPress(); finish(); }} onPointerCancel={event => { if (start.current?.pointerId === event.pointerId) finish(); }} onPointerLeave={event => { if (start.current?.pointerId === event.pointerId) finish(); }}
    // Clip the swiped row and its hidden time, but leave the portrait's 44 target (6px around the drawn 32) reachable.
    style={{ ...layoutStyle, position: "relative", overflow: "clip", overflowClipMargin: (iconButtonRecipe.sizes.medium.diameter - chatMessageRecipe.avatarSize) / 2, marginBlockStart: display.spacingBefore,
    // Reserve tip room only where it protrudes (own trailing edge, or leading edge without an avatar column).
    ...(bubbleTail ? (direction === "outgoing" ? { paddingInlineEnd: chatMessageRecipe.tailWidth } : avatar ? {} : { paddingInlineStart: chatMessageRecipe.tailWidth }) : {}), touchAction: revealTime || replyAction ? "pan-y" : undefined }} aria-label={author}>
    {revealTime ? <time style={{ position: "absolute", ...(direction === "outgoing" ? { right: 0, justifyContent: "flex-end" } : { left: 0 }), top: 0, bottom: 0, width: 80, display: "flex", alignItems: "center", opacity: offset !== 0 ? 1 : 0, pointerEvents: "none" }}><Text variant="caption" tone="muted">{timestamp}</Text></time> : null}
    <div className="hjm-chat-message" style={{ transform: `translateX(${offset}px)`, transition: start.current || theme?.environment.reducedMotion ? "none" : "transform var(--hjm-motion-normal, 200ms) ease-out", "--hjm-message-max-width": screenPatternRecipe.messageMaxWidth, "--hjm-chat-avatar-size": `${chatMessageRecipe.avatarSize}px` } as React.CSSProperties} data-direction={direction} data-tail={(bubbleTail && contentSurface === "bubble" && display.showTail) || undefined} data-content-surface={contentSurface === "none" || photoOnly ? "none" : undefined}>
    {/* Later bubbles of a run keep the avatar column so their edges line up under the first bubble. */}
    {avatar ? <div className="hjm-chat-message__avatar" aria-hidden={display.showAvatar ? undefined : true}>{display.showAvatar ? avatarAction ? <IdentityAction action={avatarAction} visibleSize={chatMessageRecipe.avatarSize}>{avatar}</IdentityAction> : avatar : null}</div> : null}
    <div className="hjm-chat-message__content">{author && display.showAuthor && direction !== "outgoing"?<Text variant="caption" tone="muted">{avatarAction ? <IdentityNameAction action={avatarAction}>{author}</IdentityNameAction> : author}</Text>:null}
      {/* Time and delivery sit beside the bubble's bottom edge, on the side facing the open space. */}
      <div className="hjm-chat-message__body">
      {reactionMenu ? <MessageReactions {...reactionMenu} mediaHold={mediaHold} menuRef={menu} interactiveContent={interactiveContent || mediaAlbum !== undefined || (mediaLayout === "stack" && media.length > 1)} {...(timestamp ? { menuTitle: timestamp } : {})} {...(replyAction && !replyAction.disabled ? {replyAction} : {})}>{quoteBlock}{mediaBlock}{photoOnly ? null : children}</MessageReactions> : <div className="hjm-chat-message__bubble" data-photo-only={photoOnly || undefined}>{quoteBlock}{mediaBlock}{photoOnly ? null : children}</div>}
      {(!revealTime && visibleTime)||deliveryLabel||actions||summaryButton?<div className="hjm-chat-message__meta" data-beside-controls={(photoOnly && mediaAlbum !== undefined && mediaAlbum.count > 1) || undefined}>{summaryButton}{(!revealTime && visibleTime)||deliveryLabel?<Text variant="caption" tone="muted">{[revealTime ? "" : visibleTime, deliveryLabel].filter(Boolean).join(" · ")}</Text>:null}{actions}</div>:null}
      </div>
    </div>
    </div>
  </article>;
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
  /** Shape of the arriving content drawn in its own place while loading, instead of the centered Spinner (2026-11-26). */
  loadingPlaceholder?: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Empty, error and restricted copy, shared by ScreenLayout and CompositionLayout (as Native; screenPatternRecipe.stateCopyGap).
 * The live role wraps only the copy: an alert around the retry action announced the button too (2026-10-17).
 */
function ScreenStateCopy({ state }: Readonly<{ state: Exclude<ScreenContentState, { kind: "ready" }> }>) {
  return <div role={state.kind === "error" ? "alert" : "status"} style={{ textAlign: "center" }}><Stack gap="xs" align="center">
    <Text as="p" variant={resolveScreenContentState(state).titleVariant} emphasis="strong">{state.title}</Text>
    {state.description ? <Text as="p" tone="muted">{state.description}</Text> : null}</Stack></div>;
}

export function CompositionLayout({title, titleSize = "default", headingLevel = 3, description, badge, leading, actions, notice, children, footer, aside, footerAside, state = {kind: "ready"}, stateAction, stateHeight = "fit", loadingIndicator, loadingPlaceholder, layoutStyle}: CompositionLayoutProps) {
  const resolved = resolveScreenContentState(state);
  const placeholder = useLoadingPlaceholder(placeholderOptions(state, loadingPlaceholder));
  const stateMinHeight = resolveCompositionStateMinHeight(stateHeight);
  // The floor sits on a host around the state group: layoutStyle is placement-only and excludes sizes.
  const stateGroup = state.kind === "ready" ? null : <Stack gap="md" align="center" justify="center" layoutStyle={{flex: 1}}>
      {resolved.busy ? (loadingIndicator ? <div role="status" aria-busy="true" aria-label={[state.title, state.description].filter(Boolean).join(". ")}><div aria-hidden="true">{loadingIndicator}</div></div> : <Spinner label={[state.title, state.description].filter(Boolean).join(". ")} />) : <ScreenStateCopy state={state} />}
      {stateAction}
    </Stack>;
  const content = <>
    {title || description || badge || leading || actions ? <Stack axis="inline" gap="sm" align="center" layoutStyle={{flexWrap: "wrap"}}>
      {/* Keep the copy’s natural width as its flex basis so actions wrap before squeezing a short title (Spint cell header). */}
      {/* A leading glyph and its copy are one group: when the title is long the copy wraps beside the glyph
          instead of the whole copy dropping under a lone glyph (2026-10-23, same fault as StatisticGroup). */}
      {leading ? <Stack axis="inline" gap="sm" align="center" layoutStyle={{flexGrow: 1, flexShrink: 0, flexBasis: "auto", maxWidth: "100%"}}>
        {leading}<Stack gap="xxs" layoutStyle={{flexShrink: 1, minWidth: 0}}>
        <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexWrap: "wrap"}}>{title ? (titleSize === "compact" ? <Text variant="body" role="heading" aria-level={headingLevel} style={{fontWeight: 500}}>{title}</Text> : <Heading level="level5" semanticLevel={headingLevel}>{title}</Heading>) : null}{badge}</Stack>
        {description ? <Text tone="muted">{description}</Text> : null}
      </Stack>
      </Stack> : <Stack gap="xxs" layoutStyle={{flexGrow: 1, flexShrink: 0, flexBasis: "auto", maxWidth: "100%"}}>
        <Stack axis="inline" gap="xs" align="center" layoutStyle={{flexWrap: "wrap"}}>{title ? (titleSize === "compact" ? <Text variant="body" role="heading" aria-level={headingLevel} style={{fontWeight: 500}}>{title}</Text> : <Heading level="level5" semanticLevel={headingLevel}>{title}</Heading>) : null}{badge}</Stack>
        {description ? <Text tone="muted">{description}</Text> : null}
      </Stack>}
      {/* `auto` start margin: on their own line under a long title the actions stay at the end, where they sit beside a short one. */}
      {actions ? <div style={{marginInlineStart: "auto", maxInlineSize: "100%"}}>{actions}</div> : null}
    </Stack> : null}
    {notice}
    {placeholder.held ?? (state.kind === "ready" ? children : stateMinHeight === null ? stateGroup : <div data-hjm-state-height={stateHeight} style={{display: "flex", flexDirection: "column", flex: stateHeight === "fill" ? "1 0 auto" : 1, minHeight: stateMinHeight}}>{stateGroup}</div>)}
    {placeholder.leaving}
  </>;
  // Supporting art spans the heading and body, so a long title cannot push it into a separate row.
  // Diairy postcard cards (2026-10-20) exposed the misuse of header actions for this passive content.
  const fills = stateGroup !== null && stateHeight === "fill";
  return <Stack gap="md" {...(layoutStyle === undefined && !fills ? {} : {layoutStyle: {...(fills ? {flexGrow: 1} : {}), ...layoutStyle}})}>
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
  /** One control of its own, such as a small 팔로우 Button. It never activates the row. Use it with `action`, not inside an outer link. */
  trailing?: ReactNode;
  unread?: boolean;
  /** Localized name of the unread state. The dot shows it; assistive technology hears this after `action.label`. */
  unreadLabel?: string;
  /** The section/list supplies the boundary; HJM aligns its divider with the preview column. */
  separator?: boolean;
  /** One optional command around the passive preview; the product retains routing/permission decisions. */
  action?: Readonly<{ label: string; onActivate(): void; disabled?: boolean }>;
  /** Placement of the outermost element (the command button when `action` is set). */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Optional shared command host; passive previews remain compatible with existing router/gesture hosts. */
export function NotificationRow({ preview, actorName, metadata, detail, avatar, avatarAction, avatarBadge, thumbnail, trailing, unread = false, unreadLabel, separator = false, action, layoutStyle }: NotificationRowProps) {
  const r = notificationRecipe;
  if (action && !action.label.trim()) throw new TypeError("NotificationRow action requires a localized label");
  if (unreadLabel !== undefined && !unreadLabel.trim()) throw new TypeError("NotificationRow unreadLabel must not be empty");
  const spoken = spokenUnread(unread, unreadLabel, action?.label ?? "");
  const portrait = <NotificationPortrait badge={avatarBadge} unread={unread}>{avatar}</NotificationPortrait>;
  const copy = <span data-hjm-notification-copy="true" style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:r.contentGap}}>
    <Text><NotificationSentence time={metadata} lines={r.previewLines}>{typeof preview === "string" ? actorSentence(preview, actorName, avatarAction) : preview}</NotificationSentence>{spoken?<VisuallyHidden>{`, ${spoken}`}</VisuallyHidden>:null}</Text>
    {detail?<Text tone="muted" style={{display:"-webkit-box",WebkitBoxOrient:"vertical",WebkitLineClamp:r.detailLines,overflow:"hidden"}}>{detail}</Text>:null}
  </span>;
  const image = thumbnail?<span style={{width:r.thumbnailSize,height:r.thumbnailSize,flexShrink:0,overflow:"hidden",borderRadius:"var(--hjm-radius-sm)"}}>{thumbnail}</span>:null;
  const divider = separator?<span data-hjm-notification-separator="true" style={{position:"absolute",insetBlockStart:0,insetInlineStart:r.separatorInsetStart,insetInlineEnd:0,borderBlockStart:"1px solid var(--hjm-color-border)"}}/>:null;
  const rowStyle: React.CSSProperties = {position:"relative",display:"flex",alignItems:"center",gap:r.gap,padding:`${r.paddingBlock}px ${r.paddingInline}px`,width:"100%",minWidth:0,boxSizing:"border-box"};
  const commandStyle = {"--hjm-notification-disabled-opacity":r.interaction.disabledOpacity,"--hjm-notification-pressed-opacity":r.interaction.pressedOpacity} as React.CSSProperties;
  const activate = () => {if(action&&!action.disabled)action.onActivate();};
  const command = action && { type: "button" as const, className: "hjm-notification-row-action", "aria-label": spoken ? `${action.label}, ${spoken}` : action.label, disabled: action.disabled, onClick: activate };
  // Separate destinations share the same visual parts, with sibling controls rather than nested buttons.
  if (avatarAction || trailing) {
    const inner = <>{avatarAction?null:portrait}{copy}{image}</>;
    return <div data-hjm-notification-row="true" data-unread={unread || undefined} style={{...rowStyle,...layoutStyle}}>{divider}{avatarAction?<IdentityAction action={avatarAction}>{portrait}</IdentityAction>:null}
      {command?<button {...command} style={{...commandStyle,flex:1,minWidth:0,minHeight:r.avatarSize}}><span aria-hidden="true" style={{display:"flex",alignItems:"center",gap:r.gap,width:"100%"}}>{inner}</span></button>:<span style={{display:"flex",alignItems:"center",gap:r.gap,flex:1,minWidth:0}}>{inner}</span>}
      {trailing?<span data-hjm-notification-trailing="true" style={{display:"flex",alignItems:"center",flexShrink:0,minHeight:r.avatarSize}}>{trailing}</span>:null}
    </div>;
  }
  const content = <span aria-hidden="true" data-hjm-notification-row="true" data-unread={unread || undefined} style={action?rowStyle:{...rowStyle,...layoutStyle}}>{divider}{portrait}{copy}{image}</span>;
  return command?<button {...command} style={{...commandStyle,...layoutStyle}}>{content}</button>:content;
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
  /** Simple activation is HJM-owned; omit for product drag/long-press gesture hosts. */
  onActivate?: () => void;
  activationLabel?: string;
  disabled?: boolean;
  /** Pressable but dimmed (iconTileRecipe.locked) so `onActivate` can explain why. Requires `onActivate` and `lockedLabel`. */
  locked?: boolean;
  /** Localized lock reason appended to the accessible name ("Weather, sign-in required"). */
  lockedLabel?: string;
  /** Corner mark (lock, clock, count) on the icon frame, overhanging by iconTileRecipe.accessory.offset. */
  accessory?: ReactNode;
  accessoryPlacement?: CornerAccessoryPlacement;
  layoutStyle?: HjmCompositionStyleProp;
}>;
/** Shared launcher/profile tile; simple activation and gesture-only presentation reuse identical content. */
export function IconTile({icon, label, overlay, labelLines = 1, labelHeight = "reserved", ghost = false, frame = iconTileRecipe.defaults.frame, shape = iconTileRecipe.defaults.shape, size = iconTileRecipe.defaults.size, onActivate, activationLabel, disabled = false, locked = false, lockedLabel, accessory, accessoryPlacement = iconTileRecipe.defaults.accessoryPlacement, layoutStyle}: IconTileProps) {
  const r = iconTileRecipe;
  if (onActivate && !(activationLabel ?? label).trim()) throw new TypeError("Interactive IconTile requires a label");
  if (locked && (!onActivate || !lockedLabel?.trim())) throw new TypeError("A locked IconTile needs onActivate and a lockedLabel");
  if (!(cornerAccessoryPlacements as readonly string[]).includes(accessoryPlacement)) throw new TypeError(`Unsupported IconTile accessoryPlacement: ${accessoryPlacement}`);
  const dim = ghost ? r.ghostOpacity : locked ? r.locked.opacity : 1;
  const framed = frame === "surface";
  // Percent radius follows the rendered size, so a filling icon keeps its shape at every cell width.
  const dimensions = size === "fill" ? {width: "100%", minWidth: r.fillMinSize, maxWidth: r.fillMaxSize, aspectRatio: "1"} : {width: r.iconSize, height: r.iconSize};
  // A render-function icon needs the filling edge as a number. It is read before paint and on every resize; the
  // computed width ignores transforms (a host's press scale) and keeps fractional cell widths.
  const frameRef = useRef<HTMLSpanElement>(null);
  const measureEdge = size === "fill" && typeof icon === "function";
  const [fillEdge, setFillEdge] = useState<number>(r.fillMinSize);
  useLayoutEffect(() => {
    const element = frameRef.current;
    if (!measureEdge || !element) return;
    setFillEdge(Number.parseFloat(getComputedStyle(element).width) || r.fillMinSize);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => { const width = entry?.borderBoxSize?.[0]?.inlineSize; if (width) setFillEdge(width); });
    observer.observe(element);
    return () => observer.disconnect();
  }, [measureEdge, r.fillMinSize]);
  const edge = size === "fill" ? fillEdge : r.iconSize;
  const content = <span data-hjm-icon-tile="true" data-frame={frame} data-shape={shape} data-size={size} data-locked={locked || undefined} style={{position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: r.gap, minWidth: 0, width: "100%", overflow: "visible", ...(onActivate ? {} : layoutStyle)}}>
    <span ref={frameRef} style={{position: "relative", display: "flex", alignItems: "center", justifyContent: "center", ...dimensions, boxSizing: "border-box", flexShrink: 0, borderRadius: `${Math.round(r.shapes[shape] * 100)}%`, background: framed ? "var(--hjm-color-surface-accent)" : undefined, color: "var(--hjm-color-text)", boxShadow: ghost || !framed ? undefined : "0 0 0 1px var(--hjm-color-border)", outline: ghost ? "1px dashed var(--hjm-color-text-muted)" : undefined, opacity: dim, fontSize: 32}}>{typeof icon === "function" ? icon({edge}) : icon}{overlay}</span>
    {/* The accessory sits in a box laid over the frame (same size rules, centered) so dimming the frame never dims it. */}
    {accessory ? <span aria-hidden={onActivate ? true : undefined} style={{position: "absolute", insetBlockStart: 0, left: "50%", transform: "translateX(-50%)", ...dimensions, boxSizing: "border-box", pointerEvents: "none"}}>
      <span data-hjm-icon-tile-accessory={accessoryPlacement} style={{position: "absolute", display: "inline-flex", insetInlineEnd: -r.accessory.offset, ...(accessoryPlacement === "top-end" ? {insetBlockStart: -r.accessory.offset} : {insetBlockEnd: -r.accessory.offset})}}>{accessory}</span>
    </span> : null}
    <Text variant="caption" style={{opacity: locked ? r.locked.opacity : undefined, display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: labelLines, width: "100%", maxWidth: labelLines === 2 ? r.multilineLabelMaxWidth : r.labelMaxWidth, minHeight: labelLines === 2 && labelHeight === "reserved" ? r.multilineLabelMinHeight : undefined, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "normal", overflowWrap: "anywhere", textAlign: "center", fontWeight: 500}}>{label}</Text>
  </span>;
  if (!onActivate) return content;
  return <button type="button" className="hjm-icon-tile-action" aria-label={locked ? `${activationLabel ?? label}, ${lockedLabel}` : activationLabel ?? label} disabled={disabled}
    style={{ "--hjm-icon-tile-pressed-opacity": r.activation.pressedOpacity, "--hjm-icon-tile-disabled-opacity": r.activation.disabledOpacity,
      minWidth: r.activation.minimumTarget, minHeight: r.activation.minimumTarget, ...layoutStyle } as React.CSSProperties}
    onClick={() => { if (!disabled) onActivate(); }}>{content}</button>;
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
  const theme = useOptionalHjmTheme();
  const r = typingIndicatorRecipe, m = chatMessageRecipe;
  // A polite status: appearing is announced once without interrupting, and the dots stay hidden from assistive tech.
  return <div role="status" className="hjm-typing-indicator" data-reduced-motion={theme?.environment.reducedMotion || undefined}
    style={{ display: "flex", alignItems: "flex-start", gap: m.avatarGap, marginBlockStart: m.groupGap, paddingInlineStart: avatar ? 0 : m.tailWidth, ...layoutStyle, "--hjm-typing-dot": `${r.dotSize}px`, "--hjm-typing-cycle": `${r.cycleMs}ms`, "--hjm-typing-rest": r.restOpacity } as React.CSSProperties}>
    {avatar ? <span aria-hidden="true" style={{ display: "flex", justifyContent: "center", flex: `0 0 ${m.avatarSize}px`, inlineSize: m.avatarSize }}>{avatar}</span> : null}
    <span aria-hidden="true" className="hjm-typing-indicator__bubble" style={{ display: "inline-flex", alignItems: "center", gap: r.dotGap, boxSizing: "border-box", minBlockSize: `calc(var(--hjm-type-body-line-height) + ${m.bubblePaddingBlock * 2}px)`, paddingBlock: m.bubblePaddingBlock, paddingInline: m.bubblePaddingInline, borderRadius: m.bubbleRadius, background: "var(--hjm-color-surface-accent)" }}>
      {[0, 1, 2].map(index => <span key={index} className="hjm-typing-indicator__dot" style={{ animationDelay: `${index * r.staggerMs}ms` }} />)}
    </span>
    <VisuallyHidden>{label}</VisuallyHidden>
  </div>;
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
export function ChatDateSeparator({ label, dateTime, links = [], layoutStyle }: ChatDateSeparatorProps) {
  if (!label.trim()) throw new TypeError("ChatDateSeparator requires a localized label");
  const r = chatDateSeparatorRecipe;
  return <div className="hjm-chat-date-separator" style={{ display: "flex", justifyContent: "center", textAlign: "center", paddingBlockStart: r.paddingTop, paddingBlockEnd: r.paddingBottom, ...layoutStyle }}>
    <Text variant={r.textVariant} tone={r.tone}>{dateTime ? <time dateTime={dateTime}>{label}</time> : links.length ? linkedLabel(label, links).map(({ text, link }, index) => link ? <IdentityNameAction key={index} action={link}>{text}</IdentityNameAction> : text) : label}</Text>
  </div>;
}

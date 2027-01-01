import type { ComponentRef } from "react";
import { type IconTileArtwork, type IconTileFrame, type IconTileShape, type IconTileSize } from "@hjmds/design-contracts/screen-patterns";
import { type CornerAccessoryPlacement } from "@hjmds/design-contracts/recipes";
import { type ComposerLengthFeedback } from "@hjmds/design-contracts/communication";
import { type DesignProfileScreenPresentation } from "@hjmds/design-contracts/design-profile-layout";
import { type MessageMenuAction } from "./internal/message-reactions.js";
import { type MediaAlbum } from "./internal/media-album.js";
export type { MediaAlbum, MediaAlbumPageStatusProps } from "./internal/media-album.js";
export { MediaAlbumPageStatus } from "./internal/media-album.js";
/**
 * Content embedded in a page rather than being the page, such as a running mini-app preview under a page header and
 * above its composer (Utilverse draft page, 2026-12-07): screens and fields inside take no entry focus, so the embedded
 * screen's first field does not open the keyboard over the host page. The same boundary page footers already use.
 */
export declare function EntryFocusBoundary({ children }: Readonly<{
    children: ReactNode;
}>): import("react").JSX.Element;
import type { ReactionPickerProps } from "./reaction-picker.js";
import { type Ref, type ReactNode } from "react";
import { Animated, ScrollView, TextInput, type RefreshControlProps, type ScrollViewProps } from "react-native";
import { type ScreenExit } from "./internal/screen-exit.js";
import { type MessageAttachmentDescriptor, type CompositionStateHeight, type ChatMediaLayout, type ChatReactionSummary, type ScreenLeadTone, type ScreenHostEdge, type ScreenHostSurface, type ChatMessageDescriptor, type MessageComposerDescriptor, type ScreenContentState, type ScreenContentInset, type ScreenInitialFocus } from "@hjmds/design-contracts/screen-patterns";
import { type ListRowProps } from "./data-display.js";
import { type NotificationBadgeContent } from "./internal/notification-parts.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/** Internal: lets ChatScreen narrow only the timeline gutter without a public spacing escape hatch. */
/**
 * `hjmExitSlot`: lay the compact header out as if an exit were there, without one. A flow whose later steps put "back"
 * in the header (OnboardingScreen backPlacement="header") keeps the first step's heading at the same height
 * (2026-12-09, Diairy onboarding: step 1 had no header row, so its title sat higher and jumped on the next step).
 * `hjmBodyFollowsKeyboard`: the ready body stands on the footer (a timeline that starts at its end), so it goes up with it.
 */
type ScreenLayoutPrivateProps = Readonly<{
    hjmBodyInlinePadding?: number;
    hjmExitSlot?: boolean;
    hjmBodyFollowsKeyboard?: boolean;
    hjmSingleLineTitle?: boolean;
}>;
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
export declare function useScreenRefreshPull(): ScreenRefreshPull;
/**
 * The scroll report a `scroll="content"` list owes its ScreenLayout, beside `<ScreenRefreshControl />`: call it from the
 * list's `onScroll`. The layout owns no scroll view there, so without it the product indicator shows only while refreshing.
 */
export declare function useScreenRefreshScroll(): (event: Readonly<{
    nativeEvent: Readonly<{
        contentOffset: Readonly<{
            y: number;
        }>;
    }>;
}>) => void;
export type ScreenRefreshControlProps = Omit<RefreshControlProps, "refreshing" | "onRefresh" | "tintColor" | "colors" | "progressBackgroundColor" | "progressViewOffset">;
/**
 * The enclosing ScreenLayout's pull to refresh for a `scroll="content"` list: `<FlatList refreshControl={<ScreenRefreshControl />} />`.
 * State, colors and the product indicator come from that ScreenLayout's `onRefresh`/`refreshing`/`loadingIndicator`.
 */
export declare function ScreenRefreshControl(props: ScreenRefreshControlProps): import("react").JSX.Element;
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
    titleLeadingAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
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
 * For a product's own list in a `scroll="content"` ScreenLayout, so that the title leaves with the content:
 * `<FlatList renderScrollComponent={renderScreenBodyScroll} />`. VirtualList and a screen-scrolled body need nothing.
 */
export declare function renderScreenBodyScroll(props: ScrollViewProps): import("react").JSX.Element;
export declare function ScreenLayout({ title, titleBadge, titleLeading, titleLeadingAction, titleVisibility, headerAlignment, header, headerPosition, scrollEdgeEffect, contentInset, contentAlignment, surface, presentation: suppliedPresentation, exit, lead, leadTone, actions, notice, footer, state, stateAction, loadingIndicator, loadingPlaceholder, children, scroll, layoutStyle, testID, scrollRef, navigationKey, scrollProps, pullToDismiss, keyboardAvoidance, safeAreaBottom, safeAreaTop, initialFocus, onRefresh, refreshing, refreshLabel, hjmBodyInlinePadding, hjmExitSlot, hjmBodyFollowsKeyboard, hjmSingleLineTitle }: ScreenLayoutProps & ScreenLayoutPrivateProps): import("react").JSX.Element;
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
export declare function ScreenHost({ children, edges, surface, testID }: ScreenHostProps): import("react").JSX.Element;
/**
 * Styles for a product scroller that owns the body with `scroll="content"` (FlatList, SectionList): `style` reaches
 * across the ScreenLayout body gutter and `contentContainerStyle` pads it back, so items stay on the gutter while the
 * clip moves to the screen edges. A bleeding CollectionRail inside then scrolls edge to edge instead of being cut by
 * the list (spint home re-added a gutter per section under `body-edge` to get one edge-to-edge rail, 2026-10-17).
 * Outside a ScreenLayout body it returns zero room.
 */
export declare function useScreenBodyScrollRoom(): {
    style: {
        marginHorizontal: number;
    };
    contentContainerStyle: {
        paddingHorizontal: number;
    };
};
/**
 * `rows`: the group's rows, drawn as one List card named by `title` (2026-12-31 user: the default settings page is laid out as
 * Diairy's). Every product wrapped its groups in List itself, and a one-row group left bare stood off the carded ones.
 * Pass a keyed array or siblings, not a fragment. `children` follow the card: a caption or a failure notice, or a group
 * the product draws whole.
 */
export type SettingsScreenSection = Readonly<{
    id: string;
    title: string;
    description?: string;
    rows?: ReactNode;
    children?: ReactNode;
}>;
export type SettingsScreenProps = Omit<ScreenLayoutProps, "children" | "scroll"> & Readonly<{
    profile?: ReactNode;
    sections: readonly SettingsScreenSection[];
    /** One quiet line that ends the page after every group: the app version. */
    footnote?: string;
}>;
export declare function SettingsScreen({ profile, sections, footnote, ...props }: SettingsScreenProps): import("react").JSX.Element;
/** Conversation rows own their inset; products supply routing/data and the optional virtualized host.
 * Keep this composition shared with Showcase: rebuilding it in BurnTok doubled gutters (2026-10-25).
 */
export type ConversationListScreenProps = Omit<ScreenLayoutProps, "contentInset" | "notice"> & Readonly<{
    search?: ReactNode;
    notice?: ReactNode;
}>;
export declare function ConversationListScreen({ search, notice, initialFocus, ...props }: ConversationListScreenProps): import("react").JSX.Element;
export type NotificationInboxScreenProps = Omit<ScreenLayoutProps, "children"> & Readonly<{
    filters?: ReactNode;
    rowPresentation?: "item" | "preview";
    children: ReactNode;
}>;
export declare function NotificationInboxScreen({ filters, children, notice, rowPresentation, ...props }: NotificationInboxScreenProps): import("react").JSX.Element;
/** Read/unread is the ground for the eye and localized copy for assistive technology; rendering never marks an item read. */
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
export declare function NotificationItem({ actorName, read, statusLabel, timestamp, description, unreadLabel, avatarBadge, leading, ...props }: NotificationItemProps): import("react").JSX.Element;
export type ChatScreenProps = Omit<ScreenLayoutProps, "footer" | "titleLeading" | "titleLeadingAction"> & Readonly<{
    composer: ReactNode;
    /** Shown while the reader is away from the latest message; the host owns scroll position and visibility. */
    jumpToLatest?: Readonly<{
        label: string;
        icon: ReactNode;
        onPress(): void;
    }>;
    /** Peer or room photo beside the centered title; group rooms add the member count through `titleBadge`. */
    avatar?: ReactNode;
    /** Opens the peer profile (or group details); omit for a decorative avatar. */
    avatarAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
}>;
/** Wrap with existing KeyboardAvoiding (or the host's keyboard adapter), never both. */
export declare function ChatScreen({ composer, jumpToLatest, avatar, avatarAction, scroll, ...props }: ChatScreenProps): import("react").JSX.Element;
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
    quickInserts?: Readonly<{
        label: string;
        items: readonly Readonly<{
            id: string;
            emoji: string;
            label: string;
        }>[];
    }>;
    context?: ReactNode;
    replyTo?: Readonly<{
        author: string;
        excerpt: string;
        cancelLabel: string;
        onCancel(): void;
    }>;
    /** Editing keeps the same input mounted. The host owns the saved draft and server confirmation. */
    editTarget?: Readonly<{
        label: string;
        excerpt: string;
        cancelLabel: string;
        onCancel(): void;
    }>;
    /** Icon mode puts the send/attachment action inside the growing field. */
    sendIcon?: ReactNode;
    /** Reference comment layout: a filled circular send action inside the field. */
    sendPresentation?: "inline" | "circle";
    attachmentAction?: Readonly<{
        label: string;
        icon: ReactNode;
        onPress(): void;
        disabled?: boolean;
        /**
         * Icon mode only: the button keeps its place in the field, before the send button, once there is something to send.
         * A reply that opens with "@name " otherwise never shows it (2026-12-31 Utilverse comment photos). Default false:
         * the send button takes its place.
         */
        persistent?: boolean;
    }>;
    attachments?: readonly (MessageAttachmentDescriptor & Readonly<{
        preview: ReactNode;
    }>)[];
    onRemoveAttachment?: (id: string) => void;
}>;
export declare function MessageComposer({ leading, quickInserts, value, label, sendLabel, placeholder, description, descriptionAlign, error, invalid, submitMode, onBlur, disabled, pending, onValueChange, onSend, maxLength, lengthFeedback, sendDisabled, additionalContent, leadingAction, inputRef, context, replyTo, editTarget, sendIcon, sendPresentation, attachmentAction, attachments, onRemoveAttachment }: MessageComposerProps): import("react").JSX.Element;
export type ChatMessageProps = ChatMessageDescriptor & Readonly<{
    children: ReactNode;
    interactiveContent?: boolean; /**
       * `none` draws the content without the bubble plate, as a photo-only message already is: for a message that is
       * itself a card (a shared mini-app, a link preview). A card inside the grey received plate read as a grey block
       * around a card (2026-12-09 Utilverse DM QA, the no-grey-fill rule). Default `bubble`.
       */
    contentSurface?: "bubble" | "none";
    avatar?: ReactNode;
    avatarAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    reply?: ReactNode;
    actions?: ReactNode;
    replyAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
        icon?: ReactNode;
        /**
         * With `timestampPresentation="swipe"`, the two share the row by direction, as in Instagram DMs (2026-12-29 Utilverse
         * group chat): dragging right replies and dragging left shows the time, for received and own messages alike. Omitted,
         * the time owns the swipe and the reply stays in the hold menu.
         */
        swipeWithTimestamp?: boolean;
    }>;
    replyLink?: Readonly<{
        label: string;
        onPress(): void;
    }>; /** HJM-drawn quote ("Replying to X" + one-line excerpt) heading the bubble; preferred over a custom `reply` node. */
    replyQuote?: Readonly<{
        title: string;
        excerpt: string;
    }>; /** Photos sent in the message. Products own the image source, viewer and upload; HJM owns the layout. */
    media?: readonly Readonly<{
        id: string;
        label: string;
        preview: ReactNode;
        aspectRatio?: number;
        onPress?(): void;
    }>[]; /**
     * Several `media` photos: `grid` (default) shows them all, `stack` as overlapping cards turned by a sideways drag
     * (Instagram, 2026-12-31). Every card has the same frame, so `aspectRatio` applies to a single photo only.
     */
    mediaLayout?: ChatMediaLayout;
    reactions?: ReactionPickerProps & Readonly<{
        closeLabel: string;
        menuAction?: Readonly<{
            label: string;
            onPress(): void;
            disabled?: boolean;
        }>;
        menuActions?: readonly MessageMenuAction[];
        reportAction?: Readonly<{
            label: string;
            onPress(): void;
            disabled?: boolean;
            icon?: ReactNode;
        }>;
        summary?: ChatMessageReactionSummary;
        /** The option two quick taps on the bubble give (Instagram's heart). It only adds: taking it back is in the hold menu. */
        doubleTapValue?: string;
        /**
         * Holding a `media` photo opens the menu and `doubleTapValue` works on it, as on a text bubble; its `onPress` then waits
         * out the double-tap window. The ⋮ button that otherwise stands beside pressable photos is not drawn. Default `false`.
         */
        mediaHold?: boolean;
    }>;
}> & Readonly<{
    /**
     * Paged alternative to `media` (2026-10-18, Utilverse): HJM mounts only the shown photo, so a product that authorizes
     * each image fetches one page at a time. Exclusive with `media` (validated at render): one message has one photo set.
     */
    mediaAlbum?: MediaAlbum;
}>;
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
export declare function ChatMessage({ direction, author, timestamp, timestampPresentation, bubbleTail, groupPosition, deliveryLabel, avatar, avatarAction, reply, replyQuote, media, mediaLayout, mediaAlbum, actions, replyAction, replyLink, reactions, children, interactiveContent, contentSurface }: ChatMessageProps): import("react").JSX.Element;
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
export declare function CompositionLayout({ title, titleSize, headingLevel, description, badge, leading, actions, notice, children, footer, aside, footerAside, state, stateAction, stateHeight, loadingIndicator, loadingPlaceholder, layoutStyle }: CompositionLayoutProps): import("react").JSX.Element;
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
    avatarAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    /** Kind of the notification: `{ render, tone }` for a Lucide glyph on a tone (a like is `danger`), or any node. HJM owns size, place and ring. */
    avatarBadge?: NotificationBadgeContent;
    thumbnail?: ReactNode;
    /** One control of its own, such as a small 팔로우 Button. It never activates the row. Use it with `action`, not inside an outer Pressable. */
    trailing?: ReactNode;
    unread?: boolean;
    /** Localized name of the unread state. The ground shows it; assistive technology hears this after `action.label`. */
    unreadLabel?: string;
    /** The section/list supplies the boundary; HJM aligns its divider with the preview column. */
    separator?: boolean;
    /** One optional command around the passive preview; the product retains routing/permission decisions. */
    action?: Readonly<{
        label: string;
        onActivate(): void;
        disabled?: boolean;
    }>;
}>;
/** Optional shared command host; passive previews remain compatible with existing router/gesture hosts. */
export declare function NotificationRow({ preview, actorName, metadata, detail, avatar, avatarAction, avatarBadge, thumbnail, trailing, unread, unreadLabel, separator, action }: NotificationRowProps): import("react").JSX.Element;
export type IconTileProps = Readonly<{
    /**
     * Icon artwork. A function receives the rendered edge (`IconTileArtwork`) so fixed-size artwork such as an image
     * sizes itself to a `size="fill"` icon without the product re-computing the cell clamp.
     */
    icon: ReactNode | ((artwork: IconTileArtwork) => ReactNode);
    label: string;
    overlay?: ReactNode;
    labelLines?: 1 | 2;
    ghost?: boolean;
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
export declare function IconTile({ icon, label, overlay, labelLines, labelHeight, ghost, frame, shape, size, fillWidth, onActivate, activationLabel, activationHint, onLongPress, disabled, locked, lockedLabel, accessory, accessoryPlacement, startAccessory, layoutStyle }: IconTileProps): import("react").JSX.Element;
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
export declare function TypingIndicator({ label, avatar, layoutStyle }: TypingIndicatorProps): import("react").JSX.Element;
export type ChatDateSeparatorProps = Readonly<{
    /** Product-formatted date or time ("Today", "Oct 18", "3:04 PM"). */
    label: string;
    /** Machine-readable value for the Web `<time>` element; Native ignores it. */
    dateTime?: string;
    /**
     * Members named in a system line ("A invited B"), each opening their profile (2026-12-31, Instagram). List them in the
     * order the label names them; a name the label does not carry is left out.
     */
    links?: readonly Readonly<{
        text: string;
        label: string;
        onPress(): void;
    }>[];
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Centered date (or time) row between ChatScreen timeline groups (2026-10-18 Utilverse chat drew a caption). Grouping
 * rules stay with the product; the next message keeps its own group gap, so this row adds only the space before it.
 */
export declare function ChatDateSeparator({ label, links, layoutStyle }: ChatDateSeparatorProps): import("react").JSX.Element;
//# sourceMappingURL=screens.d.ts.map
import { type CornerAccessoryPlacement } from "@hjmds/design-contracts/recipes";
import { type ScreenInitialFocus, type IconTileArtwork, type IconTileFrame, type IconTileShape, type IconTileSize } from "@hjmds/design-contracts/screen-patterns";
import { type NotificationBadgeContent } from "./internal/notification-parts.js";
import { type ComposerLengthFeedback } from "@hjmds/design-contracts/communication";
import { type DesignProfileScreenPresentation } from "@hjmds/design-contracts/design-profile-layout";
import { type MessageMenuAction } from "./internal/message-reactions.js";
import { type MediaAlbum } from "./internal/media-album.js";
export type { MediaAlbum, MediaAlbumPageStatusProps } from "./internal/media-album.js";
export { MediaAlbumPageStatus } from "./internal/media-album.js";
import type { ReactionPickerProps } from "./reaction-picker.js";
import { type Ref, type ReactNode } from "react";
import { type MessageAttachmentDescriptor, type CompositionStateHeight, type ChatMediaLayout, type ChatReactionSummary, type ScreenLeadTone, type ChatMessageDescriptor, type MessageComposerDescriptor, type ScreenContentState, type ScreenContentInset } from "@hjmds/design-contracts/screen-patterns";
import { type ScreenExit } from "./internal/screen-exit.js";
import { type ListRowProps } from "./display.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/**
 * Content embedded in a page rather than being the page, such as a running mini-app preview under a page header and
 * above its composer (Utilverse draft page, 2026-12-07): screens and fields inside take no entry focus, so the embedded
 * screen's first field does not take focus from the host page. The same boundary page footers already use; as Native.
 */
export declare function EntryFocusBoundary({ children }: Readonly<{
    children: ReactNode;
}>): import("react").JSX.Element;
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
    titleLeadingAction?: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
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
/** Shared screen shell. Routing, data, permission checks and mutation state remain product-owned. */
export declare function ScreenLayout({ title, titleBadge, titleLeading, titleLeadingAction, titleVisibility, headerAlignment, header, contentInset, contentAlignment, surface, presentation: suppliedPresentation, exit, lead, leadTone, actions, notice, footer, state, stateAction, loadingIndicator, loadingPlaceholder, children, navigationKey, scroll, as: Element, className, layoutStyle, initialFocus }: ScreenLayoutProps): import("react").JSX.Element;
/**
 * Style for a product scroller that owns the body with `scroll="content"`: it reaches across the body gutter
 * (`--hjm-screen-body-inline`) and pads it back, so items stay on the gutter while the clip moves to the screen edges and
 * a bleeding CollectionRail inside scrolls edge to edge (same name and shape as Native; spint home 2026-10-17).
 * Outside a screen body the variable is unset and the room is 0; CSS resolves the distance, so no context is read.
 */
export declare function useScreenBodyScrollRoom(): Readonly<{
    style: React.CSSProperties;
}>;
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
    /** NotificationRow owns its gutter; NotificationItem uses the screen gutter. */
    rowPresentation?: "item" | "preview";
    children: ReactNode;
}>;
export declare function NotificationInboxScreen({ filters, children, notice, rowPresentation, ...props }: NotificationInboxScreenProps): import("react").JSX.Element;
/** Read/unread is the ground for the eye and localized copy for assistive technology; rendering never marks an item read. */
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
export declare function NotificationItem({ actorName, read, statusLabel, timestamp, description, unreadLabel, avatarBadge, title, titleLines, leading, className, ...props }: NotificationItemProps): import("react").JSX.Element;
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
/** Caller supplies a virtualized timeline and keyboard-aware composer; no implicit auto-scroll or send. */
export declare function ChatScreen({ composer, jumpToLatest, avatar, avatarAction, scroll, ...props }: ChatScreenProps): import("react").JSX.Element;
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
    /** Canonical layout-only placement on the composer root. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function MessageComposer({ leading, quickInserts, value, label, sendLabel, placeholder, description, descriptionAlign, error, invalid, submitMode, onBlur, disabled, pending, onValueChange, onSend, maxLength, lengthFeedback, sendDisabled, additionalContent, leadingAction, inputRef, context, replyTo, editTarget, sendIcon, sendPresentation, attachmentAction, attachments, onRemoveAttachment, layoutStyle }: MessageComposerProps): import("react").JSX.Element;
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
    * Several `media` photos: `grid` (default) shows them all, `stack` as overlapping cards turned by a sideways drag or the
    * arrow keys (Instagram, 2026-12-31). Every card has the same frame, so `aspectRatio` applies to a single photo only.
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
        /** The option a double click or tap on the bubble gives (Instagram's heart). It only adds: taking it back is in the hold menu. */
        doubleTapValue?: string;
        /**
         * Holding a `media` photo opens the menu and `doubleTapValue` works on it, as on a text bubble; its `onPress` then waits
         * out the double-tap window. Default `false`.
         */
        mediaHold?: boolean;
    }>;
    /** Canonical layout-only placement on the message row. The swipe offset still owns `transform`. */
    layoutStyle?: HjmCompositionStyleProp;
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
export type ChatMessageReactionSummary = ChatReactionSummary;
export declare function ChatMessage({ direction, author, timestamp, timestampPresentation, bubbleTail, groupPosition, deliveryLabel, avatar, avatarAction, reply, replyQuote, media, mediaLayout, mediaAlbum, actions, replyAction, replyLink, reactions, children, interactiveContent, contentSurface, layoutStyle }: ChatMessageProps): import("react").JSX.Element;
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
    /** One control of its own, such as a small 팔로우 Button. It never activates the row. Use it with `action`, not inside an outer link. */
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
    /** Placement of the outermost element (the command button when `action` is set). */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Optional shared command host; passive previews remain compatible with existing router/gesture hosts. */
export declare function NotificationRow({ preview, actorName, metadata, detail, avatar, avatarAction, avatarBadge, thumbnail, trailing, unread, unreadLabel, separator, action, layoutStyle }: NotificationRowProps): import("react").JSX.Element;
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
export declare function IconTile({ icon, label, overlay, labelLines, labelHeight, ghost, frame, shape, size, onActivate, activationLabel, disabled, locked, lockedLabel, accessory, accessoryPlacement, layoutStyle }: IconTileProps): import("react").JSX.Element;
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
export declare function ChatDateSeparator({ label, dateTime, links, layoutStyle }: ChatDateSeparatorProps): import("react").JSX.Element;
//# sourceMappingURL=screens.d.ts.map
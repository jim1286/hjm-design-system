import type { ReactNode } from "react";
/**
 * Renderer-private ListRow input. It is not part of the public `ListRowProps`, so products keep using
 * `density`/`selected` and cannot restyle the title. Only NotificationItem needs these: routing them through the
 * deprecated public `titleStyle` warned in every consuming app (2026-10-06 review), and a public prop was rejected
 * because no other caller needs the axis.
 */
export type ListRowPrivateProps = Readonly<{
    /** The drawn title: a regular sentence with the time after it (internal/notification-parts.tsx). `title` stays the spoken name. */
    hjmSentence?: Readonly<{
        content: ReactNode;
        time: string;
    }>;
    /** Spoken right after the title: the unread name, which the row draws only as its ground. */
    hjmSpokenUnread?: string;
    /** Spoken last: state and time. */
    hjmSpokenMeta?: string;
    /** The row stands on notificationRowRecipe.unreadBackground. */
    hjmUnread?: boolean;
    /** `leading` is a NotificationPortrait: the frame takes its size, and does not clip the badge that stands past it. */
    hjmPortrait?: boolean;
}>;
//# sourceMappingURL=list-row-private.d.ts.map
import type { ReactNode } from "react";
export type ConversationRowProps = Readonly<{
    title: string;
    preview: string;
    metadata: string;
    avatar: ReactNode;
    unread?: boolean;
    /** The viewer turned this conversation's notifications off: a crossed bell after the title. The host's name says it too. */
    muted?: boolean;
    /** Short count after the title ("3"): an unnamed group left with one other member reads exactly like the 1:1 with them. */
    titleBadge?: string;
    avatarAction?: Readonly<{
        label: string;
        onPress(): void;
    }>;
    /** Router host for the body, separate from the member avatar destination. */
    renderBody?: (body: ReactNode) => ReactNode;
}>;
/** Presentation inside a router-owned pressable: the host supplies its full accessible name. */
export declare function ConversationRow({ title, preview, metadata, avatar, avatarAction, renderBody, unread, muted, titleBadge }: ConversationRowProps): import("react").JSX.Element;
//# sourceMappingURL=conversation-row.d.ts.map
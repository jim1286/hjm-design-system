import { type ReactNode, type RefObject } from "react";
import { type ChatMediaLayout } from "@hjmds/design-contracts/screen-patterns";
type ChatMediaItem = Readonly<{
    id: string;
    label: string;
    preview: ReactNode;
    aspectRatio?: number;
    onPress?(): void;
}>;
/** What a photo does besides opening once the message hands its hold menu to its photos (`reactions.mediaHold`). */
type ChatMediaHold = Readonly<{
    menuLabel: string;
    openMenu(): void;
    press(): void;
    tap(open: (() => void) | undefined): void;
    reply?: Readonly<{
        label: string;
        onPress(): void;
    }>;
}>;
/** Set while a finger is on the stack: whether a drag of `dx` is the stack's and not the message row's. */
export type ChatMediaDragOwner = (dx: number) => boolean;
type ChatMediaProps = Readonly<{
    media: readonly ChatMediaItem[];
    hold?: ChatMediaHold;
}>;
type ChatMediaStackProps = ChatMediaProps & Readonly<{
    index: number;
    onIndexChange(index: number): void;
    dragOwner: RefObject<ChatMediaDragOwner | null>;
}>;
/** The photos of one message. `index` lives in the message, so the hold menu's preview shows the photo that was held. */
export declare function ChatMediaView({ layout, index, onIndexChange, dragOwner, ...props }: ChatMediaStackProps & Readonly<{
    layout: ChatMediaLayout;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=chat-media.d.ts.map
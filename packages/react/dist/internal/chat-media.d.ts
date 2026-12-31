import { type ReactNode } from "react";
import { type ChatMediaLayout } from "@hjmds/design-contracts/screen-patterns";
type ChatMediaItem = Readonly<{
    id: string;
    label: string;
    preview: ReactNode;
    aspectRatio?: number;
    onPress?(): void;
}>;
type ChatMediaProps = Readonly<{
    media: readonly ChatMediaItem[];
    /** Present once the message hands its double tap to its photos (`reactions.mediaHold`): opening waits for a second click. */
    tap?: (open: () => void) => void;
}>;
type ChatMediaStackProps = ChatMediaProps & Readonly<{
    index: number;
    onIndexChange(index: number): void;
}>;
export declare function ChatMediaView({ layout, index, onIndexChange, ...props }: ChatMediaStackProps & Readonly<{
    layout: ChatMediaLayout;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=chat-media.d.ts.map
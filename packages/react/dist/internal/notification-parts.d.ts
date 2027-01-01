import { type ReactNode } from "react";
import { badgeRecipe } from "@hjmds/design-contracts/recipes";
import type { ListRowLeadingIconRenderProps } from "../display.js";
/** The kind of a notification as one Lucide glyph on a tone's solid fill; HJM draws the disc and its ring. */
export type NotificationKindBadge = Readonly<{
    render: (props: ListRowLeadingIconRenderProps) => ReactNode;
    /** Badge tones; default `brand`. A like is `danger`, the red LikeButton draws. */
    tone?: keyof typeof badgeRecipe.tones;
}>;
export type NotificationBadgeContent = ReactNode | NotificationKindBadge;
/**
 * The actor's picture with the kind on its bottom-end corner. The ring is a hole in the picture, not a painted line, so
 * it is always the ground below it: hover, dark or a card. The unread dot
 * stands before it, in the row's gutter. The slot owns the size, so no product sets it.
 */
export declare function NotificationPortrait({ children, badge, unread }: Readonly<{
    children: ReactNode;
    badge?: NotificationBadgeContent;
    unread: boolean;
}>): import("react").JSX.Element;
/**
 * The sentence with its time right after it. `lines` cuts the sentence, never the time: when the two do not fit in that
 * many lines the time takes a line of its own. CSS cannot ask whether a clamp cut something, so this measures before
 * paint. Until then (server markup) the run is allowed one more line, which is the height it ends at.
 */
export declare function NotificationSentence({ children, time, lines }: Readonly<{
    children: ReactNode;
    time: string;
    lines?: number | undefined;
}>): import("react").JSX.Element;
type ActorAction = Readonly<{
    onPress(): void;
    disabled?: boolean;
}>;
/**
 * The sentence with the actor's name as its one strong run. With a profile action the name is a second place to press
 * for it. The row is one control, so the name adds none of its own: the picture beside it already names the same action
 * for assistive technology.
 */
export declare function actorSentence(sentence: string, actorName: string | undefined, action: ActorAction | undefined): ReactNode;
/** What assistive technology hears for the unread ground, unless the product's own words already say it. */
export declare function spokenUnread(unread: boolean, unreadLabel: string | undefined, said: string): string | undefined;
export {};
//# sourceMappingURL=notification-parts.d.ts.map
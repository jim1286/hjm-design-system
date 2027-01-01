import { type ReactNode } from "react";
import { type TextStyle } from "react-native";
import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { badgeRecipe } from "@hjmds/design-contracts/recipes";
import type { ListRowLeadingIconRenderProps } from "../data-display.js";
/** The kind of a notification as one Lucide glyph on a tone's solid fill; HJM draws the disc and its ring. */
export type NotificationKindBadge = Readonly<{
    render: (props: ListRowLeadingIconRenderProps) => ReactNode;
    /** Badge tones; default `brand`. A like is `danger`, the red LikeButton draws. */
    tone?: keyof typeof badgeRecipe.tones;
}>;
export type NotificationBadgeContent = ReactNode | NotificationKindBadge;
/**
 * The actor's picture with the kind on its bottom-end corner. RN has no mask to cut the ring out of the picture as Web
 * does, so the ring is painted in the row's own ground: the page (or the card/sheet around it), under the unread tint.
 * The slot owns the size, so no product sets it.
 */
export declare function NotificationPortrait({ children, badge, unread }: Readonly<{
    children: ReactNode;
    badge?: NotificationBadgeContent;
    unread: boolean;
}>): import("react").JSX.Element;
/**
 * The sentence with its time right after it. `lines` cuts the sentence, never the time: when the two do not fit in that
 * many lines the time takes a line of its own. Only the laid-out text can tell, so the run is first allowed one more
 * line, which is the height it ends at, and nothing below it moves when the time drops.
 * `spoken` names the sentence where no row command does.
 */
export declare function NotificationSentence({ sentence, time, lines, variant, style, spoken }: Readonly<{
    sentence: ReactNode;
    time: string;
    lines?: number | undefined;
    variant?: TextVariant;
    style?: TextStyle;
    spoken?: string | undefined;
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
/**
 * NotificationItem's unread ground. `bleed` is the gutter left beyond the row: past it the ground meets the screen edges.
 * No corner: rounded, three unread rows in a row read as three separate plates (2027-01-01).
 */
export declare function NotificationGround({ bleed }: Readonly<{
    bleed: number;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=notification-parts.d.ts.map
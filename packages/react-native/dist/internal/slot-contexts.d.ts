import type { Animated } from "react-native";
import type { AuthScreenArrangement, AuthScreenDensity } from "@hjmds/design-contracts/components/auth-screen";
/**
 * Lets a ListRow tell its List item where the row's text column starts, for the indented separator after it: the measured
 * leading width + gap when the row has a leading frame, the content edge when it has none (2026-10-17 user report: a fixed
 * 52 cut the line off midway under rows without leading). Web reads the same fact from the ListRow root's `data-leading`
 * attribute in CSS.
 */
export declare const ListItemLeadingContext: import("react").Context<((contentInset: number) => void) | null>;
/**
 * What ListMotion asks of the items of the List inside it, by row index: the item owns the line after the row and the paint
 * order among rows, and both are outside what ListMotionRow can move. Null outside a ListMotion and inside its rows.
 */
export type ListItemMotion = Readonly<{
    raised: boolean;
    line: Readonly<{
        opacity: Animated.WithAnimatedValue<number>;
        transform: {
            translateY: Animated.AnimatedInterpolation<number>;
        }[];
    }> | null;
}>;
export declare const ListItemMotionContext: import("react").Context<readonly Readonly<{
    raised: boolean;
    line: Readonly<{
        opacity: Animated.WithAnimatedValue<number>;
        transform: {
            translateY: Animated.AnimatedInterpolation<number>;
        }[];
    }> | null;
}>[] | null>;
/** `Field` with an `error` marks the HJM control it wraps, so message and border never disagree. */
export declare const FieldInvalidContext: import("react").Context<boolean>;
/** The action slot of a danger Notice: a quiet Button in it takes the danger ink. */
export declare const DangerActionContext: import("react").Context<boolean>;
/** A scrollable Sheet body: takes the line of an error that has just come up, to show it (FocusedInputRevealHost.onError). */
export declare const FieldErrorRevealContext: import("react").Context<((line: unknown) => void) | null>;
/** Lets a page's status tell its media album frame that the page is not an image yet. */
export declare const MediaAlbumPageContext: import("react").Context<((shown: boolean) => void) | null>;
/**
 * Opens the menu of the message around it. A Card that opens something takes the whole touch, so the bubble never saw a
 * hold that started on the card and the card opened instead of the menu (2027-01-02 Yajalal chat QA).
 */
export declare const MessageHoldContext: import("react").Context<Readonly<{
    open: (pageY: number) => void;
}> | null>;
/** The hero follows the auth layout's density and arrangement without the product passing them twice (same as Web). */
export declare const AuthScreenHeroContext: import("react").Context<Readonly<{
    density?: AuthScreenDensity;
    arrangement?: AuthScreenArrangement;
}>>;
/** Hands ProfileScreen's edit action to the ProfileSummary inside its summary slot, wherever the product nests it. */
export declare const ProfileEditContext: import("react").Context<Readonly<{
    label: string;
    onAction(): void;
    disabled?: boolean;
    pending?: boolean;
    icon?: import("react").ReactNode;
}> | undefined>;
export type ScreenRefreshState = Readonly<{
    refreshing: boolean;
    onRefresh: () => void;
    productIndicator: boolean;
    progressViewOffset: number;
    pull: Animated.Value;
    trackPull: (offsetY: number) => void;
}>;
/** The pull-to-refresh of the nearest ScreenLayout, for the scroller that owns its body. */
export declare const ScreenRefreshContext: import("react").Context<Readonly<{
    refreshing: boolean;
    onRefresh: () => void;
    productIndicator: boolean;
    progressViewOffset: number;
    pull: Animated.Value;
    trackPull: (offsetY: number) => void;
}> | null>;
//# sourceMappingURL=slot-contexts.d.ts.map
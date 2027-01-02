import { createContext } from "react";
import type { Animated } from "react-native";
import type { AuthScreenArrangement, AuthScreenDensity } from "@hjmds/design-contracts/components/auth-screen";
import type { ScreenFlowAction } from "../screen-flows.js";

// What one component tells the content of its own slot. They live here, apart from the components, so that OverlayGround
// can end them all without importing the component graph.

/**
 * Lets a ListRow tell its List item where the row's text column starts, for the indented separator after it: the measured
 * leading width + gap when the row has a leading frame, the content edge when it has none (2026-10-17 user report: a fixed
 * 52 cut the line off midway under rows without leading). Web reads the same fact from the ListRow root's `data-leading`
 * attribute in CSS.
 */
export const ListItemLeadingContext = createContext<((contentInset: number) => void) | null>(null);

/**
 * What ListMotion asks of the items of the List inside it, by row index: the item owns the line after the row and the paint
 * order among rows, and both are outside what ListMotionRow can move. Null outside a ListMotion and inside its rows.
 */
export type ListItemMotion = Readonly<{
  raised: boolean;
  line: Readonly<{ opacity: Animated.WithAnimatedValue<number>; transform: { translateY: Animated.AnimatedInterpolation<number> }[] }> | null;
}>;
export const ListItemMotionContext = createContext<readonly ListItemMotion[] | null>(null);

/** `Field` with an `error` marks the HJM control it wraps, so message and border never disagree. */
export const FieldInvalidContext = createContext(false);

/** The action slot of a danger Notice: a quiet Button in it takes the danger ink. */
export const DangerActionContext = createContext(false);

/** A scrollable Sheet body: takes the line of an error that has just come up, to show it (FocusedInputRevealHost.onError). */
export const FieldErrorRevealContext = createContext<((line: unknown) => void) | null>(null);

/** Lets a page's status tell its media album frame that the page is not an image yet. */
export const MediaAlbumPageContext = createContext<((shown: boolean) => void) | null>(null);

/**
 * Opens the menu of the message around it. A Card that opens something takes the whole touch, so the bubble never saw a
 * hold that started on the card and the card opened instead of the menu (2027-01-02 Yajalal chat QA).
 */
export const MessageHoldContext = createContext<Readonly<{ open: (pageY: number) => void }> | null>(null);

/** The hero follows the auth layout's density and arrangement without the product passing them twice (same as Web). */
export const AuthScreenHeroContext = createContext<Readonly<{ density?: AuthScreenDensity; arrangement?: AuthScreenArrangement }>>({});

/** Hands ProfileScreen's edit action to the ProfileSummary inside its summary slot, wherever the product nests it. */
export const ProfileEditContext = createContext<ScreenFlowAction | undefined>(undefined);

export type ScreenRefreshState = Readonly<{ refreshing: boolean; onRefresh: () => void; productIndicator: boolean; progressViewOffset: number; pull: Animated.Value; trackPull: (offsetY: number) => void }>;
/** The pull-to-refresh of the nearest ScreenLayout, for the scroller that owns its body. */
export const ScreenRefreshContext = createContext<ScreenRefreshState | null>(null);

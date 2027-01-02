import { createContext } from "react";
// What one component tells the content of its own slot. They live here, apart from the components, so that OverlayGround
// can end them all without importing the component graph.
/**
 * Lets a ListRow tell its List item where the row's text column starts, for the indented separator after it: the measured
 * leading width + gap when the row has a leading frame, the content edge when it has none (2026-10-17 user report: a fixed
 * 52 cut the line off midway under rows without leading). Web reads the same fact from the ListRow root's `data-leading`
 * attribute in CSS.
 */
export const ListItemLeadingContext = createContext(null);
export const ListItemMotionContext = createContext(null);
/** `Field` with an `error` marks the HJM control it wraps, so message and border never disagree. */
export const FieldInvalidContext = createContext(false);
/** The action slot of a danger Notice: a quiet Button in it takes the danger ink. */
export const DangerActionContext = createContext(false);
/** A scrollable Sheet body: takes the line of an error that has just come up, to show it (FocusedInputRevealHost.onError). */
export const FieldErrorRevealContext = createContext(null);
/** Lets a page's status tell its media album frame that the page is not an image yet. */
export const MediaAlbumPageContext = createContext(null);
/**
 * Opens the menu of the message around it. A Card that opens something takes the whole touch, so the bubble never saw a
 * hold that started on the card and the card opened instead of the menu (2027-01-02 Yajalal chat QA).
 */
export const MessageHoldContext = createContext(null);
/** The hero follows the auth layout's density and arrangement without the product passing them twice (same as Web). */
export const AuthScreenHeroContext = createContext({});
/** Hands ProfileScreen's edit action to the ProfileSummary inside its summary slot, wherever the product nests it. */
export const ProfileEditContext = createContext(undefined);
/** The pull-to-refresh of the nearest ScreenLayout, for the scroller that owns its body. */
export const ScreenRefreshContext = createContext(null);
//# sourceMappingURL=slot-contexts.js.map
"use client";
import { createContext } from "react";
// What one component tells the content of its own slot. They live here, apart from the components, so that PortalGround
// can end them all without importing the component graph.
/** The hero follows the auth layout's density and arrangement without the product passing them twice. */
export const AuthScreenHeroContext = createContext({});
/** With a header title the route name is the page heading (h1), so the hero tagline steps down to h2 by default. */
export const AuthScreenTitledContext = createContext(false);
/** Hands ProfileScreen's edit action to the ProfileSummary inside its summary slot, wherever the product nests it. */
export const ProfileEditContext = createContext(undefined);
/**
 * Diameter a notification row gives its member picture. An Avatar inside is drawn at it whatever size the product passed
 * (2027-01-01: small portraits left their initials under the kind badge).
 */
export const PortraitSizeContext = createContext(null);
/** Lets a page's status tell its media album frame that the page is not an image yet. */
export const MediaAlbumPageContext = createContext(null);
/**
 * How far a disabled field fades its label and control (fieldRecipe.disabledScope). The frame defaults to
 * fieldRecipe.disabledOpacity; SearchField and PasswordField render through the public TextField, so they hand their own
 * recipe value down this context instead of widening TextField's public props.
 */
export const FieldDisabledOpacityContext = createContext(undefined);
/**
 * Where the field frame puts a visible label when it is not the frame's own default. SearchField renders through the
 * public TextField and keeps its label above; Combobox and NativeSelect render through the public Field and draw the
 * label inside their own frame (fieldRecipe.inside). `undefined` leaves each to its default.
 */
export const FieldLabelPlacementContext = createContext(undefined);
/**
 * Height of the viewport bottom covered by the fixed bar (safe area and a raised center circle included); 0 when
 * there is no bar or it is hidden for the keyboard. The provider also exposes it as `--hjm-bottom-navigation-inset`,
 * which ScreenLayout's last region adds to its bottom padding, so products stop hand-keeping a bottom spacer
 * (2026-10-18; Native shares the same API for its `placement="overlay"` bar).
 */
export const BottomNavigationInsetContext = createContext(0);
export const BottomNavigationInsetReporterContext = createContext(null);
//# sourceMappingURL=slot-contexts.js.map
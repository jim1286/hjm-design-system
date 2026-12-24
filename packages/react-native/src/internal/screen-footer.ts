import { createContext } from "react";
import { Platform } from "react-native";

/**
 * Set inside a padded ScreenLayout or Sheet footer. The parent already owns the bar chrome and safe area, so
 * BottomCTA placed there renders only its copy and actions; drawing its own bar too doubled the border, inset the
 * buttons twice and (Native) added a shadowed surface inside the footer (2026-10-17 screen review, common-screen-shell).
 * `bottomPadding` is the footer's resolved bottom padding, so a BottomCTA `safeAreaBottom` only adds what the footer
 * does not already cover (max, not sum — 2026-10-17 user report: too much space below buttons). `null` outside a bare-capable footer.
 */
export type ScreenFooterPlacement = Readonly<{ bottomPadding: number }>;
export const ScreenFooterContext = createContext<ScreenFooterPlacement | null>(null);

/**
 * Bottom padding of a screen's last region: the screen gutter, or the safe-area inset when larger — never their sum,
 * which left 16 + 34pt under footer buttons on home-indicator devices. While the keyboard covers the screen bottom,
 * the keyboard overlap already clears the home indicator, so only the gutter remains (Web: max(padding, env())).
 *
 * The larger of the two is enough because a home indicator or gesture handle leaves its strip almost empty. Android's
 * navigation buttons fill theirs, and a footer button stood flush on them (2026-12-25 Spint, three-button navigation), so
 * there the gutter goes above the bar. React Native has only the inset's height to tell them apart: a gesture strip is at
 * most 32dp, a button bar 48dp or more.
 */
export function resolveScreenBottomPadding(padding: number, safeAreaBottom: number, keyboardOpen: boolean): number {
  if (keyboardOpen) return padding;
  return Platform.OS === "android" && safeAreaBottom >= BUTTON_BAR_MIN ? padding + safeAreaBottom : Math.max(padding, safeAreaBottom);
}
const BUTTON_BAR_MIN = 40;

/**
 * Set by a top-placed ToastRegion for the screens inside it: a ScreenLayout reports the window-space bottom edge of
 * its header and notice (0 when it has none or unmounts) under its own key, and the region starts its toasts below the
 * lowest one. A top toast otherwise covered the header's back, close and action buttons, and a product could only pass
 * a fixed `topOffset` that is wrong for compact headers, notices with tabs and screens nested under a host bar
 * (2026-12-08 Utilverse: toasts back at the top, under each screen's header). Window space, not a height, because a
 * header can sit under host chrome inside the region (a mini-app's screen under the run screen's bar), where heights
 * of stacked headers would have to be summed but those of sibling screens must not. Overlays and bottom regions set
 * `null`, so a header inside a sheet or under another region never moves the page's toasts.
 */
export type ScreenHeaderEdgeReporter = (key: object, windowBottom: number) => void;
export const ScreenHeaderEdgeReporterContext = createContext<ScreenHeaderEdgeReporter | null>(null);

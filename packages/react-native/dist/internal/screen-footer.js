import { createContext } from "react";
import { Platform } from "react-native";
export const ScreenFooterContext = createContext(null);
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
export function resolveScreenBottomPadding(padding, safeAreaBottom, keyboardOpen) {
    if (keyboardOpen)
        return padding;
    return Platform.OS === "android" && safeAreaBottom >= BUTTON_BAR_MIN ? padding + safeAreaBottom : Math.max(padding, safeAreaBottom);
}
const BUTTON_BAR_MIN = 40;
export const ScreenHeaderEdgeReporterContext = createContext(null);
//# sourceMappingURL=screen-footer.js.map
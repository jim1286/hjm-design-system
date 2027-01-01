import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { completionScreenRecipe, validateCompletionScreen } from "@hjmds/design-contracts/components/completion-screen";
import { Children } from "react";
import { StyleSheet, View } from "react-native";
import { BottomCTA } from "./actions.js";
import { Result } from "./feedback.js";
import { EnterRise, ResultEntranceContext, useResultEntrance } from "./internal/result-entrance.js";
import { Stack } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { ScreenLayout } from "./screens.js";
/**
 * The end of a flow: one outcome in the middle, the next action fixed at the bottom. The outcome enters once, when the
 * screen mounts; the actions stand from the first frame.
 */
export function CompletionScreen({ screenTitle, status = completionScreenRecipe.defaults.status, title, description, renderIcon, children, primaryAction, secondaryAction, exit, celebration, safeAreaTop, safeAreaBottom, layoutStyle }) {
    const outcome = { status, title, ...(description === undefined ? {} : { description }) };
    validateCompletionScreen(outcome);
    const entrance = useResultEntrance(useHjmNativeTheme().environment.reducedMotion);
    return (_jsxs(View, { style: [{ flex: 1, minHeight: 0 }, layoutStyle], children: [_jsx(ScreenLayout, { title: screenTitle, titleVisibility: "hidden", contentAlignment: "center", ...(exit === undefined ? {} : { exit }), ...(safeAreaTop === undefined ? {} : { safeAreaTop }), ...(safeAreaBottom === undefined ? {} : { safeAreaBottom }), footer: _jsx(BottomCTA, { primaryAction: primaryAction, ...(secondaryAction === undefined ? {} : { secondaryAction }) }), children: _jsxs(Stack, { gap: completionScreenRecipe.gap, children: [_jsx(ResultEntranceContext.Provider, { value: entrance, children: _jsx(Result, { ...outcome, ...(renderIcon === undefined ? {} : { renderIcon }) }) }), Children.toArray(children).length === 0 ? null : (_jsx(EnterRise, { progress: entrance.content, distance: entrance.distance, children: _jsx(Stack, { gap: completionScreenRecipe.gap, children: children }) }))] }) }), celebration === undefined ? null : (_jsx(View, { testID: "hjm-completion-celebration", pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: StyleSheet.absoluteFill, children: celebration }))] }));
}
//# sourceMappingURL=completion-screen.js.map
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { bottomCtaRecipe, actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { isValidElement, useContext } from "react";
import { View } from "react-native";
import { Button } from "./actions.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { ScreenFooterContext, resolveScreenBottomPadding } from "./internal/screen-footer.js";
import { ContentBelowContext, ScrollEdgeFade } from "./internal/scroll-edge-fade.js";
import { ScreenBodyInsetContext } from "./internal/screen-body-inset.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
function BottomCTAButton({ action, fallbackTone }) {
    return (_jsx(Button, { ref: action.buttonRef, ...(action.accessibilityLabel === undefined ? {} : { accessibilityLabel: action.accessibilityLabel }), ...(action.accessibilityHint === undefined ? {} : { accessibilityHint: action.accessibilityHint }), ...(action.disabled === undefined ? {} : { disabled: action.disabled }), ...(action.loading === undefined ? {} : { loading: action.loading }), ...(action.loadingLabel === undefined ? {} : { loadingLabel: action.loadingLabel }), leading: action.leading, trailing: action.trailing, fullWidth: true, onPress: action.onPress, size: action.size ?? bottomCtaRecipe.button.size, tone: action.tone ?? fallbackTone, children: action.label }));
}
export function isBottomCTAAction(value) {
    return typeof value === "object"
        && value !== null
        && !isValidElement(value)
        && "label" in value
        && typeof value.label === "string"
        && "onPress" in value
        && typeof value.onPress === "function";
}
/** Native sticky-action content; products own its screen-edge positioning. */
export function BottomCTA({ primaryAction, secondaryAction, description, topAccessory, bottomAccessory, contentBelow, accessibilityLabel, safeAreaBottom = 0, layoutStyle, testID, ...removedProps }) {
    assertNoRemovedStyleProps("BottomCTA", removedProps, ["style"]);
    if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) {
        throw new RangeError("BottomCTA safeAreaBottom must be non-negative");
    }
    const { colors, environment } = useHjmNativeTheme();
    const screenFooter = useContext(ScreenFooterContext);
    // A ScreenLayout with contentInset="none" leaves the bar to BottomCTA but still knows what its body holds.
    const screenContentBelow = useContext(ContentBelowContext);
    // A padded ScreenLayout body already holds the gutter; a second one pushed the actions off the content edge (2027-01-02).
    const bodyInset = useContext(ScreenBodyInsetContext);
    const stackActions = environment.textScale >= 1.6;
    const renderedSecondary = secondaryAction === undefined || secondaryAction === null
        ? null
        : isBottomCTAAction(secondaryAction)
            ? _jsx(BottomCTAButton, { action: secondaryAction, fallbackTone: "secondary" })
            : secondaryAction;
    // bottomCtaRecipe.contentMaxWidth: accessories, copy and actions stop at the reading width on tablets, as on Web.
    const column = { alignSelf: "center", maxWidth: bottomCtaRecipe.contentMaxWidth, width: "100%" };
    return (_jsxs(View, { accessibilityLabel: accessibilityLabel, accessibilityRole: "toolbar", testID: testID, style: [
            // Inside ScreenLayout's footer the footer owns padding, surface, fade and the bottom inset; an explicit
            // safeAreaBottom adds only what the footer padding does not already cover, so the gap is the one ScreenLayout
            // gives (resolveScreenBottomPadding) rather than their sum (2026-10-17 user report: too much space below buttons; Web data-placement="screen-footer").
            screenFooter ? { gap: bottomCtaRecipe.gap, paddingBottom: screenFooter.bottomPadding >= safeAreaBottom ? 0 : resolveScreenBottomPadding(screenFooter.bottomPadding, safeAreaBottom, false) - screenFooter.bottomPadding } : {
                backgroundColor: colors.bg,
                gap: bottomCtaRecipe.gap,
                minHeight: bottomCtaRecipe.minHeight + safeAreaBottom,
                paddingBottom: resolveScreenBottomPadding(bottomCtaRecipe.paddingBottom, safeAreaBottom, false),
                paddingHorizontal: Math.max(0, bottomCtaRecipe.paddingHorizontal - bodyInset),
                paddingTop: bottomCtaRecipe.paddingTop,
            },
            layoutStyle,
        ], children: [screenFooter ? null : _jsx(ScrollEdgeFade, { testID: "hjm-bottom-cta-fade", visible: contentBelow ?? screenContentBelow ?? true, color: colors.bg }), topAccessory == null || topAccessory === false ? null : _jsx(View, { style: column, children: topAccessory }), description ? _jsx(View, { style: column, children: _jsx(Text, { tone: "muted", variant: "caption", children: description }) }) : null, _jsxs(View, { style: {
                    ...column,
                    direction: environment.direction,
                    flexDirection: stackActions ? "column-reverse" : "row",
                    gap: actionGroupRecipe.inlineGap,
                }, children: [renderedSecondary !== null ? (_jsx(View, { style: { flex: stackActions ? undefined : 1 }, children: renderedSecondary })) : null, _jsx(View, { style: { flex: stackActions ? undefined : 1 }, children: _jsx(BottomCTAButton, { action: primaryAction, fallbackTone: "primary" }) })] }), bottomAccessory == null || bottomAccessory === false ? null : _jsx(View, { style: { ...column, alignItems: "center" }, children: bottomAccessory })] }));
}
//# sourceMappingURL=bottom-cta.js.map
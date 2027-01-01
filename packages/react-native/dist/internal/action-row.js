import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, cloneElement, Fragment, isValidElement } from "react";
import { View } from "react-native";
import { actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { useHjmNativeTheme } from "../provider.js";
/** Children with Fragments opened. Each keeps a key that is unique in the whole list, not only in its own Fragment. */
export function flattenActions(children, path = "") {
    return Children.toArray(children).flatMap(child => {
        if (!isValidElement(child))
            return [child];
        const key = `${path}${child.key}`;
        if (child.type === Fragment)
            return flattenActions(child.props.children, key);
        return [path ? cloneElement(child, { key }) : child];
    });
}
const shared = actionGroupRecipe.sideBySide;
// A base of 0 makes the widths equal whatever the labels are; where two minimums do not fit, the row wraps.
const shareStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: shared.minWidth };
/**
 * Buttons listed side by side (`actionGroupRecipe.sideBySide`), as Web's `.hjm-action-row`: two share the row in equal
 * widths, three or more and large text stack.
 */
export function ActionRow({ size, capped = false, lone = "fill", confirmFirst = false, children }) {
    const { environment } = useHjmNativeTheme();
    const buttons = flattenActions(children).filter((item) => isValidElement(item));
    if (buttons.length === 0)
        return null;
    const stacked = environment.textScale >= shared.stackAtFontScale || buttons.length > 2;
    const ordered = stacked && confirmFirst ? [...buttons].reverse() : buttons;
    const alone = buttons.length === 1;
    return (_jsxs(View, { style: {
            direction: environment.direction,
            flexDirection: stacked ? "column" : "row",
            flexWrap: stacked ? "nowrap" : "wrap",
            gap: stacked ? actionGroupRecipe.stackedGap : actionGroupRecipe.inlineGap,
            ...(alone && lone === "own" ? { justifyContent: "center" } : {}),
            ...(capped ? { width: "100%", maxWidth: shared.maxWidth } : {}),
        }, children: [ordered.map(button => {
                const own = button.props.size ?? size;
                const fullWidth = stacked || (alone && lone === "fill");
                const placed = fullWidth || (alone && lone === "own") ? button.props.layoutStyle : [button.props.layoutStyle, shareStyle];
                return cloneElement(button, {
                    fullWidth,
                    ...(own === undefined ? {} : { size: own }),
                    ...(placed === undefined ? {} : { layoutStyle: placed }),
                });
            }), alone && !stacked && lone === "half" ? _jsx(View, { style: shareStyle }) : null] }));
}
//# sourceMappingURL=action-row.js.map
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useContext } from "react";
import { stroke } from "@hjmds/design-contracts/foundations";
import { Pressable, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { cardEdge, quickActionsRecipe } from "@hjmds/design-contracts/recipes";
import { validateQuickActions } from "@hjmds/design-contracts/screen-patterns";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
export function QuickActions({ label, actions, layoutStyle }) {
    validateQuickActions(actions, label);
    const { colors, environment, palette, tokens } = useHjmNativeTheme();
    const raised = useContext(RaisedSurfaceContext);
    const { tile, icon } = quickActionsRecipe;
    const background = resolveColorReference(tile.background, palette);
    // A tile of its ground's colour (a sheet's `surface`, or a canvas equal to it) is set off by a hairline
    // (quickActionsRecipe.tile.edge, cardEdge).
    const edge = cardEdge(background, raised ? colors.surface : colors.bg, resolveColorReference(tile.edge, palette));
    const borderStyle = edge ? { borderColor: edge, borderWidth: stroke.subtle } : {};
    const iconColor = resolveColorReference(icon.color, palette);
    return (_jsx(View, { accessibilityLabel: label, accessibilityRole: "toolbar", style: [{ direction: environment.direction, flexDirection: "row", gap: quickActionsRecipe.gap }, layoutStyle], children: actions.map((action) => {
            const busy = action.loading === true;
            const disabled = action.disabled === true;
            return (_jsx(View, { style: { flex: 1, minWidth: 0 }, children: _jsxs(Pressable, { accessibilityLabel: action.accessibilityLabel ?? action.label, accessibilityRole: "button", accessibilityState: { busy, disabled, ...(action.selected === undefined ? {} : { selected: action.selected }) }, disabled: disabled || busy, onPress: action.onPress, style: ({ pressed }) => ({
                        alignItems: "center",
                        backgroundColor: background,
                        ...borderStyle,
                        borderCurve: "continuous",
                        borderRadius: tokens.radius[tile.radius],
                        gap: tile.gap,
                        justifyContent: "center",
                        minHeight: tile.minHeight,
                        opacity: disabled ? tile.disabledOpacity : pressed ? tile.pressedOpacity : 1,
                        paddingHorizontal: tile.paddingInline,
                        paddingVertical: tile.paddingBlock,
                    }), children: [_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", children: action.renderIcon({ size: icon.size, strokeWidth: icon.strokeWidth, color: iconColor }) }), _jsx(Text, { accessible: false, align: "center", emphasis: quickActionsRecipe.label.emphasis, numberOfLines: quickActionsRecipe.label.lines, variant: quickActionsRecipe.label.textVariant, children: action.label })] }) }, action.id));
        }) }));
}
//# sourceMappingURL=quick-actions.js.map
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, View } from "react-native";
import { identityLinkRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { validateIdentityLink } from "@hjmds/design-contracts/screen-patterns";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
export function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }) {
    validateIdentityLink({ name, accessibilityLabel: action.label, ...(suffix === undefined ? {} : { suffix }) });
    const { environment, palette } = useHjmNativeTheme();
    const disabled = action.disabled === true;
    return (_jsxs(View, { style: [{ alignItems: "center", direction: environment.direction, flexDirection: "row", flexShrink: 1, gap: identityLinkRecipe.suffixGap }, layoutStyle], children: [_jsxs(Pressable, { accessibilityLabel: action.label, accessibilityRole: "button", accessibilityState: { disabled }, disabled: disabled, 
                // The visible chip is avatar-tall (22); the block slop keeps the 44 touch target without spacing the line apart.
                hitSlop: { top: identityLinkRecipe.hitSlopBlock, bottom: identityLinkRecipe.hitSlopBlock }, onPress: (event) => { event.stopPropagation(); if (!disabled)
                    action.onPress(); }, style: ({ pressed }) => ({
                    alignItems: "center",
                    flexDirection: "row",
                    flexShrink: 1,
                    gap: identityLinkRecipe.gap,
                    opacity: pressed ? identityLinkRecipe.pressedOpacity : 1,
                }), children: [_jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: renderAvatar({ size: identityLinkRecipe.avatarSize }) }), _jsx(Text, { accessible: false, emphasis: identityLinkRecipe.name.emphasis, numberOfLines: 1, variant: identityLinkRecipe.name.textVariant, layoutStyle: { flexShrink: 1 }, children: name })] }), suffix === undefined ? null : (_jsx(Text, { color: resolveColorReference(identityLinkRecipe.suffix.color, palette), numberOfLines: 1, variant: identityLinkRecipe.suffix.textVariant, layoutStyle: { flexShrink: 1 }, children: `${identityLinkRecipe.suffix.separator} ${suffix}` }))] }));
}
//# sourceMappingURL=identity-link.js.map
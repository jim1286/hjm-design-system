import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { opacity as opacityToken } from "@hjmds/design-contracts/foundations";
import { authProviderButtonRecipe, resolveAuthProviderSurface, validateAuthProviderButtonDescriptor, } from "@hjmds/design-contracts/components/provider-button";
import { ActivityIndicator, View, } from "react-native";
import { Text } from "./primitives.js";
import { PressableSurface } from "./internal/pressable-surface.js";
import { useHjmNativeTheme } from "./provider.js";
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function AuthProviderButton({ descriptor, logo, onPress, layoutStyle }) {
    validateAuthProviderButtonDescriptor(descriptor);
    const theme = useHjmNativeTheme();
    // The theme picks between the provider's own variants and nothing else.
    const surface = resolveAuthProviderSurface(descriptor.provider, theme.environment.theme === "dark" ? "dark" : "light");
    const size = authProviderButtonRecipe.sizes[descriptor.size ?? "medium"];
    const busy = descriptor.busy === true;
    const disabled = descriptor.disabled === true || busy;
    return (_jsxs(PressableSurface, { press: "wide", layoutStyle: layoutStyle, accessibilityRole: "button", accessibilityLabel: descriptor.label, accessibilityState: { busy, disabled }, disabled: disabled, onPress: onPress, style: ({ pressed }) => ({
            position: "relative",
            alignItems: "center",
            backgroundColor: surface.background,
            borderColor: surface.border ?? "transparent",
            borderRadius: authProviderButtonRecipe.radius,
            borderWidth: surface.border === null ? 0 : authProviderButtonRecipe.borderWidth,
            flexDirection: "row",
            gap: authProviderButtonRecipe.gap,
            justifyContent: "center",
            minHeight: Math.max(size.minHeight, authProviderButtonRecipe.minTouchTarget),
            opacity: disabled && !busy ? opacityToken.disabled : pressed ? opacityToken.pressed : 1,
            paddingHorizontal: authProviderButtonRecipe.paddingHorizontal,
        }), children: [_jsx(View, { style: {
                    alignItems: "center",
                    height: authProviderButtonRecipe.logoSize,
                    justifyContent: "center",
                    width: authProviderButtonRecipe.logoSize,
                    opacity: busy ? 0 : 1,
                }, children: logo }), _jsx(Text, { fontRole: "ui", style: { color: surface.content, flexShrink: 1, fontWeight: size.fontWeight, opacity: busy ? 0 : 1 }, variant: size.textVariant, children: descriptor.label }), busy ? _jsx(View, { pointerEvents: "none", style: { alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }, children: _jsx(ActivityIndicator, { color: surface.content }) }) : null] }));
}
//# sourceMappingURL=provider-button.js.map
import { opacity as opacityToken } from "@hjmds/design-contracts/foundations";
import {
  authProviderButtonRecipe,
  resolveAuthProviderSurface,
  validateAuthProviderButtonDescriptor,
  type AuthProviderButtonDescriptor,
} from "@hjmds/design-contracts/components/provider-button";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  View,
} from "react-native";
import { Text } from "./primitives.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { PressableSurface } from "./internal/pressable-surface.js";
import { useHjmNativeTheme } from "./provider.js";

export type AuthProviderButtonProps = Readonly<{
  descriptor: AuthProviderButtonDescriptor;
  /** The provider's own mark, supplied by the product — never bundled here. */
  logo: ReactNode;
  onPress: () => void;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;


// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function AuthProviderButton({ descriptor, logo, onPress, layoutStyle }: AuthProviderButtonProps) {
  validateAuthProviderButtonDescriptor(descriptor);
  const theme = useHjmNativeTheme();
  // The theme picks between the provider's own variants and nothing else.
  const surface = resolveAuthProviderSurface(
    descriptor.provider,
    theme.environment.theme === "dark" ? "dark" : "light",
  );
  const size = authProviderButtonRecipe.sizes[descriptor.size ?? "medium"];
  const busy = descriptor.busy === true;
  const disabled = descriptor.disabled === true || busy;
  return (
    <PressableSurface
      press="wide"
      layoutStyle={layoutStyle}
      accessibilityRole="button"
      accessibilityLabel={descriptor.label}
      accessibilityState={{ busy, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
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
      })}
    >
      <View
        style={{
          alignItems: "center",
          height: authProviderButtonRecipe.logoSize,
          justifyContent: "center",
          width: authProviderButtonRecipe.logoSize,
          opacity: busy ? 0 : 1,
        }}
      >
        {logo}
      </View>
      {/* Keep the measured label in place so the busy frame never shrinks. */}
      <Text
              fontRole="ui" style={{ color: surface.content, flexShrink: 1, fontWeight: size.fontWeight, opacity: busy ? 0 : 1 }} variant={size.textVariant}>
        {descriptor.label}
      </Text>
      {busy ? <View pointerEvents="none" style={{ alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }}><ActivityIndicator color={surface.content} /></View> : null}
    </PressableSurface>
  );
}

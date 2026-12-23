import { Image } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { Text } from "@hjmds/react-native/primitives";
import { authProviderButtonRecipe, resolveAuthProviderSurface, type AuthProviderId } from "@hjmds/design-contracts/components/provider-button";

// Injected by the private portfolio sync tool; trademark bytes never enter the public package.
export function ProviderLogo({ provider }: { provider: "google" | "apple" }) {
  const { environment } = useHjmNativeTheme();
  const uri = provider === "google" ? process.env.EXPO_PUBLIC_HJM_AUTH_GOOGLE : environment.theme === "dark" ? process.env.EXPO_PUBLIC_HJM_AUTH_APPLE_BLACK : process.env.EXPO_PUBLIC_HJM_AUTH_APPLE_WHITE;
  return uri ? <Image source={{ uri }} style={{ width: authProviderButtonRecipe.logoSize, height: authProviderButtonRecipe.logoSize }} resizeMode="contain" accessible={false} /> : null;
}

/** A letter standing in for the logo, in the provider's own content colour: the page's text colour vanishes on a brand fill. */
export function ProviderMark({ provider, children }: { provider: AuthProviderId; children: string }) {
  const { environment } = useHjmNativeTheme();
  return <Text style={{ color: resolveAuthProviderSurface(provider, environment.theme).content }}>{children}</Text>;
}

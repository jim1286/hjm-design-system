import { cardRecipe, resolveCardLift } from "@hjmds/design-contracts/components/card";
import { nativeElevationFallback } from "@hjmds/design-contracts/foundations";
import type { HjmNativeTheme } from "../provider.js";
import { resolveNativeShadowElevation } from "./styles.js";

/**
 * A toast leaves the page by the Card's brand lift on a light theme (2027-01-01). A dark theme or a profile's own shadow
 * keeps the `raised` step, where the caller's edge rule decides the line. Both presentations read this.
 */
export function resolveToastLift({ colors, designProfile, environment, tokens }: HjmNativeTheme) {
  const { raised } = tokens.shadow;
  const lifted = resolveCardLift({ raised, theme: environment.theme, palette: colors }) === "shadow";
  return lifted
    ? { lifted, shadow: { color: colors[cardRecipe.lift.color], ...cardRecipe.lift.native } }
    : { lifted, shadow: { ...raised, elevation: resolveNativeShadowElevation(raised, designProfile !== undefined, nativeElevationFallback.raised).elevation } };
}

import X from "lucide-react-native/icons/x";
import { View } from "react-native";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { resolveScreenExitOverhang, screenExitRecipe, type ScreenExitKind } from "@hjmds/design-contracts/screen-patterns";
import { IconButton } from "../actions.js";
import { useHjmNativeTheme } from "../provider.js";
import { ChevronGlyph, LucideGlyph } from "./lucide-glyph.js";

/** Leaving a screen: icon-only, fixed at the header's leading edge (ScreenLayout and TopBar `exit`). */
export type ScreenExit = Readonly<{ kind: ScreenExitKind; label: string; onPress(): void; disabled?: boolean }>;

/** Lucide chevron/X so back and close look identical on every platform and font; back mirrors with the reading direction. */
export function ScreenExitButton({ kind, label, onPress, disabled = false }: ScreenExit) {
  const { colors, designProfile, environment } = useHjmNativeTheme();
  const { chevronSize, closeSize, stroke } = screenExitRecipe;
  // The product's design profile picks the bare glyph or the hairline plate (screenExitRecipe.appearances).
  const look = designProfile?.controls?.screenExit?.appearance ?? screenExitRecipe.defaultAppearance;
  const appearance = screenExitRecipe.appearances[look];
  // Lucide draws both marks across half of its 24-unit grid, so a frame of twice the recipe's close arm keeps the
  // ink at the recipe extent, and the recipe stroke stays in points at that frame.
  const size = Math.max(chevronSize, closeSize) * 2;
  const glyph = { size, color: colors.text, strokeWidth: stroke * 24 / size };
  const overhang = resolveScreenExitOverhang(kind, look, visibleControlHeight(iconButtonRecipe.sizes.small.diameter, environment.minimumVisualTarget), size);
  return <View style={{ marginStart: -overhang }}><IconButton label={label} tone={appearance.tone} shape={appearance.shape} size="small" hitSlop={0} disabled={disabled} onPress={onPress}>
    {kind === "back" ? <ChevronGlyph direction="start" {...glyph} /> : <LucideGlyph icon={X} {...glyph} />}
  </IconButton></View>;
}

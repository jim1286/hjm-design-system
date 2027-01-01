import { jsx as _jsx } from "react/jsx-runtime";
import X from "lucide-react-native/icons/x";
import { View } from "react-native";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { resolveScreenExitOverhang, screenExitRecipe } from "@hjmds/design-contracts/screen-patterns";
import { IconButton } from "../actions.js";
import { useHjmNativeTheme } from "../provider.js";
import { ChevronGlyph, LucideGlyph } from "./lucide-glyph.js";
/** Lucide chevron/X so back and close look identical on every platform and font; back mirrors with the reading direction. */
export function ScreenExitButton({ kind, label, onPress, disabled = false }) {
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
    return _jsx(View, { style: { marginStart: -overhang }, children: _jsx(IconButton, { label: label, tone: appearance.tone, shape: appearance.shape, size: "small", hitSlop: 0, disabled: disabled, onPress: onPress, children: kind === "back" ? _jsx(ChevronGlyph, { direction: "start", ...glyph }) : _jsx(LucideGlyph, { icon: X, ...glyph }) }) });
}
//# sourceMappingURL=screen-exit.js.map
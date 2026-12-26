import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { itemSummaryRecipe } from "@hjmds/design-contracts/recipes";
import { validateItemSummary } from "@hjmds/design-contracts/screen-patterns";
import { Text } from "./primitives.js";
import { TitleBadge } from "./internal/title-badge.js";
import { useHjmNativeTheme } from "./provider.js";
export function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, layoutStyle }) {
    validateItemSummary(title, origin);
    const { environment, palette } = useHjmNativeTheme();
    const muted = resolveColorReference(itemSummaryRecipe.description.color, palette);
    const row = { direction: environment.direction, flexDirection: "row", alignItems: "center" };
    return (_jsxs(View, { style: [{ gap: itemSummaryRecipe.gap }, layoutStyle], children: [_jsxs(View, { style: [row, { gap: itemSummaryRecipe.headGap }], children: [_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", children: renderArtwork({ size: itemSummaryRecipe.artworkSize }) }), _jsxs(View, { style: { flex: 1, gap: itemSummaryRecipe.titleBlockGap, minWidth: 0 }, children: [owner, _jsxs(View, { style: [row, { gap: itemSummaryRecipe.titleGap }], children: [_jsx(Text, { accessibilityRole: "header", emphasis: itemSummaryRecipe.title.emphasis, numberOfLines: itemSummaryRecipe.title.lines, variant: itemSummaryRecipe.title.textVariant, layoutStyle: { flexShrink: 1 }, children: title }), _jsx(TitleBadge, { children: badge })] })] })] }), description ? _jsx(Text, { color: muted, variant: itemSummaryRecipe.description.textVariant, children: description }) : null, origin ? (_jsxs(Pressable, { accessibilityLabel: origin.accessibilityLabel ?? origin.label, accessibilityRole: "link", 
                // The line is 16 tall; the block slop keeps the 44 target without spacing the head apart.
                hitSlop: { top: itemSummaryRecipe.origin.hitSlopBlock, bottom: itemSummaryRecipe.origin.hitSlopBlock }, onPress: origin.onPress, style: ({ pressed }) => [row, { alignSelf: "flex-start", gap: itemSummaryRecipe.origin.gap, opacity: pressed ? itemSummaryRecipe.origin.pressedOpacity : 1 }], children: [_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", children: origin.renderIcon({ size: itemSummaryRecipe.origin.iconSize, color: muted }) }), _jsx(Text, { accessible: false, color: muted, numberOfLines: 1, variant: itemSummaryRecipe.origin.textVariant, layoutStyle: { flexShrink: 1 }, children: origin.label })] })) : null, statistics] }));
}
//# sourceMappingURL=item-summary.js.map
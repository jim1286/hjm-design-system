import { jsx as _jsx } from "react/jsx-runtime";
import { View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import Check from "lucide-react-native/icons/check";
import { useHjmNativeTheme } from "../provider.js";
import { LucideGlyph } from "./lucide-glyph.js";
/**
 * The chosen mark (selectionTreatmentContract.chosen, 2026-12-08): the trailing brand check that ListRow, Select,
 * Combobox and Menu draw for the value the user picked. Rows of a selectable set render it unchosen too, so the empty
 * box keeps choosing from moving trailing content or rewrapping the label. Decorative: the row's own
 * `accessibilityState` (selected / checked) is what assistive tech announces. A check is not a direction mark, so it
 * does not mirror in RTL (same rule as `selection-mark.tsx`). Not named `SelectionMark`: that is the checkbox box.
 */
export function ChosenMark({ selected, followsTrailing = false, rowGap = 0, markTestID }) {
    const theme = useHjmNativeTheme();
    const { mark } = selectionTreatmentContract.chosen;
    const size = glyph[mark.glyph];
    return (_jsx(View, { testID: markTestID, accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { flexShrink: 0, width: size, height: size, ...(followsTrailing ? { marginStart: mark.gap - rowGap } : {}) }, children: selected ? (_jsx(LucideGlyph, { icon: Check, size: size, color: resolveColorReference(mark.color, theme.palette), strokeWidth: iconRecipe.weights[mark.weight] })) : null }));
}
//# sourceMappingURL=chosen-mark.js.map
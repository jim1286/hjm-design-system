import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveSheetStep, resolveSheetStepDirection, sheetStepsRecipe, validateSheetStepBack } from "@hjmds/design-contracts/components/sheet-steps";
import { glyph } from "@hjmds/design-contracts/foundations";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { IconButton } from "./actions.js";
import { ContentTransition } from "./content-transition.js";
import { Heading } from "./heading.js";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/** The steps of one task inside an open Sheet. The product owns the step, its data and the sheet's footer action. */
export function SheetSteps({ steps, step, back, children, layoutStyle }) {
    const current = resolveSheetStep(steps, step);
    validateSheetStepBack(back);
    const { colors } = useHjmNativeTheme();
    const [shown, setShown] = useState({ step, direction: "forward" });
    if (shown.step !== step)
        setShown({ step, direction: resolveSheetStepDirection(steps, shown.step, step) });
    const heading = useRef(null);
    const placed = useRef(step);
    // The control that moved the step is gone with it, so the reader continues from the new step's title. The Sheet places
    // focus when it opens.
    useEffect(() => {
        if (placed.current === step)
            return;
        placed.current = step;
        focusAccessibleHost(heading.current);
    }, [step]);
    return (_jsxs(Stack, { gap: sheetStepsRecipe.gap, ...(layoutStyle === undefined ? {} : { layoutStyle }), children: [_jsxs(Stack, { axis: "inline", gap: sheetStepsRecipe.headerGap, align: "center", children: [back ? (_jsx(IconButton, { label: back.label, tone: "ghost", edge: "start", onPress: back.onPress, disabled: back.disabled ?? false, children: _jsx(ChevronGlyph, { direction: "start", size: glyph.md, color: colors.text }) })) : null, _jsx(View, { ref: heading, accessible: true, accessibilityRole: "header", accessibilityLabel: current.title, style: { flex: 1, minWidth: 0 }, children: _jsx(Heading, { level: sheetStepsRecipe.headingLevel, children: current.title }) })] }), _jsx(ContentTransition, { stateKey: step, preset: "slide", travelDirection: shown.direction, animateHeight: true, children: _jsxs(Stack, { gap: sheetStepsRecipe.gap, children: [current.description === undefined ? null : _jsx(Text, { tone: "muted", children: current.description }), children] }) })] }));
}
//# sourceMappingURL=sheet-steps.js.map
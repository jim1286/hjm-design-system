import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { resolveToggleFeedbackProposal, toggleFeedbackRecipe } from "@hjmds/design-contracts/toggle-feedback";
import { Button } from "./actions.js";
import { AnimatedStatistic } from "./statistic-motion.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useCompositionAction } from "./internal/use-composition-action.js";
import Bell from "lucide-react-native/icons/bell";
import Bookmark from "lucide-react-native/icons/bookmark";
import { BurstGlyph } from "./internal/burst-glyph.js";
import { useHaptics } from "./internal/haptics.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// Default glyphs are the Lucide icons contracts `toggleFeedbackLucideNames` names (Lucide only, 2026-11-05).
const quietIcons = { ripple: Bell, ribbon: Bookmark };
/** `burst` moves; the deprecated `ripple` and `ribbon`, and no effect at all, only show the state (2027-01-01). */
function FeedbackGlyph({ effect, selected, active, icon }) {
    const { contentBrand } = useHjmNativeTheme().colors;
    if (effect === "burst")
        return _jsx(BurstGlyph, { selected: selected, active: active, icon: icon });
    const shown = icon ?? (effect === undefined ? null : _jsx(LucideGlyph, { icon: quietIcons[effect], size: toggleFeedbackRecipe.glyphSize, color: contentBrand, strokeWidth: 1.7, fill: selected ? contentBrand : "none" }));
    return shown === null ? null : _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: shown });
}
export function ToggleFeedbackButton(props) {
    if (!props.entityId.trim())
        throw new TypeError("Toggle feedback requires a stable entity id");
    return _jsx(ToggleFeedbackBody, { ...props }, props.entityId);
}
function ToggleFeedbackBody(props) {
    resolveToggleFeedbackProposal(props.state, props.state.selected);
    const active = props.active !== false, action = useCompositionAction(props.disabled === true || !active), state = action.active ?? props.state;
    const icon = props.renderIcon ? props.renderIcon({ selected: state.selected, pending: action.pending }) : props.icon;
    const haptics = useHaptics();
    // The proposal shows at once; `run` ignores further presses while it waits, which only assistive tech is told.
    return _jsxs(Stack, { gap: "sm", children: [_jsxs(Stack, { axis: "inline", gap: "md", align: "center", wrap: true, children: [_jsx(Button, { tone: "secondary", selected: state.selected, accessibilityState: { busy: action.pending }, ...(action.pending ? { accessibilityLabel: props.labels.pending } : {}), disabled: props.disabled === true || !active, leading: _jsx(FeedbackGlyph, { effect: props.effect, selected: state.selected, active: active, icon: icon }), onPress: () => { const proposal = resolveToggleFeedbackProposal(props.state, !props.state.selected); void action.run(proposal, () => { if (proposal.selected)
                            haptics("selection"); return props.onSelectedChange(proposal.selected); }); }, children: state.selected ? props.labels.selected : props.labels.select }), _jsx(AnimatedStatistic, { density: "compact", descriptor: { id: "selection-count", label: props.labels.count }, value: state.count, locale: props.locale, animated: active })] }), action.failed ? _jsx(Text, { accessibilityRole: "alert", accessibilityLiveRegion: "assertive", tone: "danger", align: "center", children: props.labels.error }) : null] });
}
//# sourceMappingURL=toggle-feedback.js.map
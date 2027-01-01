"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveTaskChoice, resolvePasswordRules, resolvePriceOption } from "@hjmds/design-contracts/task-controls";
import { stroke } from "@hjmds/design-contracts/foundations";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { View } from "react-native";
import { Button } from "./actions.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { RecipeButton } from "./internal/recipe-button.js";
import { useHjmNativeTheme } from "./provider.js";
import { Menu } from "./navigation.js";
import { PasswordField } from "./inputs.js";
import { RadioGroup } from "./inputs.js";
import { Card } from "./data-display.js";
import { Progress } from "./feedback.js";
import { Stack, Text } from "./primitives.js";
import { useCompositionAction } from "./internal/use-composition-action.js";
function ChoiceMenu(props) {
    const available = props.choices.some(choice => !choice.disabled);
    const split = props.trigger === "split";
    const disclosure = (trigger) => _jsx(RecipeButton, { half: "end", growWithContent: true, pressMotion: "none", accessibilityLabel: props.label, disabled: trigger === undefined || props.disabled, layoutStyle: { flexGrow: 1 }, ...(trigger === undefined ? {} : { onPress: trigger.onPress, accessibilityState: trigger.accessibilityState }), children: _jsx(SlotGlyph, { icon: ChevronDown }) });
    if (split && !available)
        return _jsx(View, { children: disclosure() });
    // The menu trigger is content-width like the Web Menu trigger; a column Stack would otherwise stretch it full width.
    if (!available)
        return _jsx(Button, { disabled: true, layoutStyle: { alignSelf: "flex-start" }, children: props.label });
    return _jsx(Menu, { presentation: "anchored", triggerLabel: props.label, dismissLabel: props.dismissLabel, disabled: props.disabled, busy: props.pending === true, ...(split ? { layoutStyle: { alignSelf: "stretch" } } : {}), renderTrigger: trigger => split ? disclosure(trigger)
            : _jsx(Button, { tone: "secondary", onPress: trigger.onPress, disabled: props.disabled, loading: props.pending === true, layoutStyle: { alignSelf: "flex-start" }, children: props.label }), items: props.choices, selection: { mode: "single", selectedKey: props.selectedId, onSelectionChange: () => undefined }, onSelectionAfterDismiss: id => props.onChoose(id) });
}
function Failure({ failed, label }) {
    return failed ? _jsx(Text, { accessibilityRole: "alert", accessibilityLiveRegion: "assertive", tone: "danger", align: "center", children: label }) : null;
}
export function SplitAction(props) {
    const mode = resolveTaskChoice(props.modes, props.modeId), action = useCompositionAction(props.disabled);
    const locked = props.disabled === true || action.pending;
    const { environment } = useHjmNativeTheme();
    // One capsule in two halves (2027-01-01): an outlined chevron beside the capsule read as an unrelated tool. A press
    // answers by colour, because a shrinking half would open the joint.
    return _jsxs(Stack, { gap: "sm", children: [_jsxs(View, { style: { alignItems: "stretch", alignSelf: "flex-start", direction: environment.direction, flexDirection: "row", gap: stroke.strong, maxWidth: "100%" }, children: [_jsx(RecipeButton, { half: "start", pressMotion: "none", layoutStyle: { flexShrink: 1 }, loading: action.pending, disabled: props.disabled === true || mode.disabled === true, onPress: () => { if (!mode.disabled)
                            void action.run(mode.id, () => props.onExecute(mode.id)); }, children: props.executeLabel(mode) }), _jsx(ChoiceMenu, { trigger: "split", choices: props.modes, selectedId: mode.id, label: props.menuLabel, dismissLabel: props.dismissLabel, disabled: locked, onChoose: id => { if (!locked && !resolveTaskChoice(props.modes, id).disabled)
                            props.onModeChange(id); } })] }), _jsx(Failure, { failed: action.failed, label: props.errorLabel })] });
}
export function AccountSwitcher(props) {
    const account = resolveTaskChoice(props.accounts, props.accountId), action = useCompositionAction(props.disabled);
    const locked = props.disabled === true || action.pending;
    // The controlled account stays confirmed until the product completes the session change.
    return _jsxs(Stack, { gap: "sm", children: [_jsxs(Stack, { axis: "inline", justify: "between", align: "center", gap: "sm", wrap: true, children: [_jsx(Text, { emphasis: "strong", children: account.label }), _jsx(ChoiceMenu, { choices: props.accounts, selectedId: account.id, label: props.label, dismissLabel: props.dismissLabel, disabled: locked, pending: action.pending, onChoose: id => { if (id !== account.id && !resolveTaskChoice(props.accounts, id).disabled)
                            void action.run(id, () => props.onSwitch(id)); } })] }), _jsx(Failure, { failed: action.failed, label: props.errorLabel })] });
}
export function PasswordRulesField({ rules, progressLabel, summaryLabel, ruleLabel, ...field }) {
    const state = resolvePasswordRules(field.value, rules);
    return _jsxs(Stack, { gap: "sm", children: [_jsx(PasswordField, { ...field }), _jsx(Progress, { label: progressLabel, value: state.satisfied, max: state.total, valueText: summaryLabel(state.satisfied, state.total) }), state.rules.map(rule => _jsx(Text, { variant: "caption", tone: rule.satisfied ? "primary" : "muted", children: ruleLabel(rule) }, rule.id))] });
}
export function PricingChoice(props) {
    const option = resolvePriceOption(props.options, props.selectedId), action = useCompositionAction(props.disabled);
    const locked = props.disabled === true || action.pending;
    // The Card is the frame: options drawn as cards put a box in a box. Same as Web.
    return _jsx(Card, { title: props.label, children: _jsxs(Stack, { gap: "md", children: [_jsx(RadioGroup, { accessibilityLabel: props.label, presentation: "plain", value: option.id, disabled: locked, items: props.options.map(price => ({ value: price.id, label: price.label, description: props.formatPrice(price), disabled: price.disabled === true })), onValueChange: id => { if (id !== null && !locked && !resolveTaskChoice(props.options, id).disabled)
                        props.onSelectionChange(id); } }), _jsx(Text, { emphasis: "strong", children: props.formatPrice(option) }), option.benefits.map((benefit, index) => _jsx(Text, { children: benefit }, index)), _jsx(Button, { loading: action.pending, disabled: props.disabled === true || option.disabled === true, onPress: () => { if (!option.disabled)
                        void action.run(option.id, () => props.onContinue(Object.freeze({ ...option, benefits: Object.freeze([...option.benefits]) }))); }, children: props.continueLabel }), _jsx(Failure, { failed: action.failed, label: props.errorLabel })] }) });
}
//# sourceMappingURL=task-controls.js.map
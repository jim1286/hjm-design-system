"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveTaskChoice, resolvePasswordRules, resolvePriceOption } from "@hjmds/design-contracts/task-controls";
import { Button } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Menu } from "./overlays.js";
import { PasswordField } from "./forms.js";
import { RadioGroup } from "./selection.js";
import { Card } from "./display.js";
import { Progress } from "./feedback.js";
import { Stack, Text } from "./layout.js";
import { useCompositionAction } from "./internal/use-composition-action.js";
function ChoiceMenu(props) {
    const available = props.choices.some(choice => !choice.disabled);
    const split = props.trigger === "split";
    const disclosure = _jsx(Button, { "aria-label": props.label, className: "hjm-split-action__disclosure", pressMotion: "none", disabled: !available, children: _jsx(Icon, { name: "chevronDown", size: "sm" }) });
    if (!available)
        return split ? disclosure : _jsx(Button, { disabled: true, children: props.label });
    const trigger = split ? disclosure : _jsx(Button, { tone: "secondary", loading: props.pending === true, children: props.label });
    return _jsx(Menu, { presentation: "anchored", align: split ? "end" : "start", label: props.label, trigger: trigger, disabled: props.disabled, items: props.choices, selectionMode: "single", value: props.selectedId, onValueChange: () => undefined, onActionAfterDismiss: props.onChoose });
}
function Failure({ failed, label }) {
    return failed ? _jsx(Text, { role: "alert", tone: "danger", style: { textAlign: "center" }, children: label }) : null;
}
export function SplitAction(props) {
    const mode = resolveTaskChoice(props.modes, props.modeId), action = useCompositionAction(props.disabled);
    const locked = props.disabled === true || action.pending;
    // One capsule in two halves (2027-01-01): an outlined chevron beside the capsule read as an unrelated tool. A press
    // answers by colour, because a shrinking half would open the joint.
    return _jsxs(Stack, { gap: "sm", children: [_jsxs("div", { className: "hjm-split-action", children: [_jsx(Button, { className: "hjm-split-action__main", pressMotion: "none", loading: action.pending, disabled: props.disabled === true || mode.disabled === true, onClick: () => { if (!mode.disabled)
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
    return _jsx(Card, { title: props.label, children: _jsxs(Stack, { gap: "md", children: [_jsx(RadioGroup, { accessibilityLabel: props.label, presentation: "plain", value: option.id, disabled: locked, items: props.options.map(price => ({ value: price.id, label: price.label, description: props.formatPrice(price), disabled: price.disabled === true })), onValueChange: id => { if (id !== null && !locked && !resolveTaskChoice(props.options, id).disabled)
                        props.onSelectionChange(id); } }), _jsx(Text, { emphasis: "strong", children: props.formatPrice(option) }), option.benefits.map((benefit, index) => _jsx(Text, { children: benefit }, index)), _jsx(Button, { loading: action.pending, disabled: props.disabled === true || option.disabled === true, onClick: () => { if (!option.disabled)
                        void action.run(option.id, () => props.onContinue(Object.freeze({ ...option, benefits: Object.freeze([...option.benefits]) }))); }, children: props.continueLabel }), _jsx(Failure, { failed: action.failed, label: props.errorLabel })] }) });
}
//# sourceMappingURL=task-controls.js.map
"use client";
import { resolveTaskChoice, resolvePasswordRules, resolvePriceOption, type TaskChoice, type PasswordRule, type PriceOption } from "@hjmds/design-contracts/task-controls";
import { stroke } from "@hjmds/design-contracts/foundations";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { View } from "react-native";
import { Button } from "./actions.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { RecipeButton } from "./internal/recipe-button.js";
import { useHjmNativeTheme } from "./provider.js";
import { Menu, type MenuTriggerRenderProps } from "./navigation.js";
import { PasswordField, type PasswordFieldProps } from "./inputs.js";
import { RadioGroup } from "./inputs.js";
import { Card } from "./data-display.js";
import { Progress } from "./feedback.js";
import { Stack, Text } from "./primitives.js";
import { useCompositionAction } from "./internal/use-composition-action.js";

type ChoiceMenuProps = Readonly<{ choices: readonly TaskChoice[]; selectedId: string; label: string; dismissLabel: string; disabled: boolean; pending?: boolean; onChoose: (id: string) => void;
  /** `split`: the disclosure half of SplitAction's one control; the label stays the accessible name. */
  trigger?: "text" | "split" }>;
function ChoiceMenu(props: ChoiceMenuProps) {
  const available = props.choices.some(choice => !choice.disabled);
  const split = props.trigger === "split";
  const disclosure = (trigger?: MenuTriggerRenderProps) => <RecipeButton half="end" growWithContent pressMotion="none" accessibilityLabel={props.label}
    disabled={trigger === undefined || props.disabled} layoutStyle={{ flexGrow: 1 }}
    {...(trigger === undefined ? {} : { onPress: trigger.onPress, accessibilityState: trigger.accessibilityState })}><SlotGlyph icon={ChevronDown} /></RecipeButton>;
  if (split && !available) return <View>{disclosure()}</View>;
  // The menu trigger is content-width like the Web Menu trigger; a column Stack would otherwise stretch it full width.
  if (!available) return <Button disabled layoutStyle={{ alignSelf: "flex-start" }}>{props.label}</Button>;
  return <Menu presentation="anchored" triggerLabel={props.label} dismissLabel={props.dismissLabel} disabled={props.disabled} busy={props.pending === true}
    {...(split ? { layoutStyle: { alignSelf: "stretch" as const } } : {})}
    renderTrigger={trigger => split ? disclosure(trigger)
      : <Button tone="secondary" onPress={trigger.onPress} disabled={props.disabled} loading={props.pending === true} layoutStyle={{ alignSelf: "flex-start" }}>{props.label}</Button>}
    items={props.choices} selection={{ mode: "single", selectedKey: props.selectedId, onSelectionChange: () => undefined }} onSelectionAfterDismiss={id => props.onChoose(id)} />;
}
function Failure({ failed, label }: Readonly<{ failed: boolean; label: string }>) {
  return failed ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" tone="danger" align="center">{label}</Text> : null;
}

export type SplitActionProps = Readonly<{
  modes: readonly TaskChoice[]; modeId: string; onModeChange: (id: string) => void;
  onExecute: (modeId: string) => void | Promise<void>; executeLabel: (mode: TaskChoice) => string;
  menuLabel: string; dismissLabel: string; errorLabel: string; disabled?: boolean;
}>;
export function SplitAction(props: SplitActionProps) {
  const mode = resolveTaskChoice(props.modes, props.modeId), action = useCompositionAction(props.disabled);
  const locked = props.disabled === true || action.pending;
  const { environment } = useHjmNativeTheme();
  // One capsule in two halves (2027-01-01): an outlined chevron beside the capsule read as an unrelated tool. A press
  // answers by colour, because a shrinking half would open the joint.
  return <Stack gap="sm"><View style={{ alignItems: "stretch", alignSelf: "flex-start", direction: environment.direction, flexDirection: "row", gap: stroke.strong, maxWidth: "100%" }}>
    <RecipeButton half="start" pressMotion="none" layoutStyle={{ flexShrink: 1 }} loading={action.pending} disabled={props.disabled === true || mode.disabled === true} onPress={() => { if (!mode.disabled) void action.run(mode.id, () => props.onExecute(mode.id)); }}>{props.executeLabel(mode)}</RecipeButton>
    <ChoiceMenu trigger="split" choices={props.modes} selectedId={mode.id} label={props.menuLabel} dismissLabel={props.dismissLabel} disabled={locked} onChoose={id => { if (!locked && !resolveTaskChoice(props.modes, id).disabled) props.onModeChange(id); }} />
  </View><Failure failed={action.failed} label={props.errorLabel} /></Stack>;
}

export type AccountSwitcherProps = Readonly<{
  accounts: readonly TaskChoice[]; accountId: string; label: string; dismissLabel: string; errorLabel: string;
  onSwitch: (accountId: string) => void | Promise<void>; disabled?: boolean;
}>;
export function AccountSwitcher(props: AccountSwitcherProps) {
  const account = resolveTaskChoice(props.accounts, props.accountId), action = useCompositionAction(props.disabled);
  const locked = props.disabled === true || action.pending;
  // The controlled account stays confirmed until the product completes the session change.
  return <Stack gap="sm"><Stack axis="inline" justify="between" align="center" gap="sm" wrap><Text emphasis="strong">{account.label}</Text><ChoiceMenu choices={props.accounts} selectedId={account.id} label={props.label} dismissLabel={props.dismissLabel} disabled={locked} pending={action.pending}
    onChoose={id => { if (id !== account.id && !resolveTaskChoice(props.accounts, id).disabled) void action.run(id, () => props.onSwitch(id)); }} /></Stack>
    <Failure failed={action.failed} label={props.errorLabel} /></Stack>;
}

export type PasswordRulesFieldProps = Omit<PasswordFieldProps, "value" | "defaultValue" | "onValueChange"> & Readonly<{
  label: string; value: string; onValueChange: (value: string) => void; rules: readonly PasswordRule[];
  progressLabel: string; summaryLabel: (satisfied: number, total: number) => string;
  ruleLabel: (rule: ReturnType<typeof resolvePasswordRules>["rules"][number]) => string;
}>;
export function PasswordRulesField({ rules, progressLabel, summaryLabel, ruleLabel, ...field }: PasswordRulesFieldProps) {
  const state = resolvePasswordRules(field.value, rules);
  return <Stack gap="sm"><PasswordField {...field} />
    <Progress label={progressLabel} value={state.satisfied} max={state.total} valueText={summaryLabel(state.satisfied, state.total)} />
    {state.rules.map(rule => <Text key={rule.id} variant="caption" tone={rule.satisfied ? "primary" : "muted"}>{ruleLabel(rule)}</Text>)}
  </Stack>;
}

export type PricingChoiceProps = Readonly<{
  label: string; options: readonly PriceOption[]; selectedId: string; onSelectionChange: (id: string) => void;
  formatPrice: (option: PriceOption) => string; continueLabel: string; errorLabel: string;
  onContinue: (option: PriceOption) => void | Promise<void>; disabled?: boolean;
}>;
export function PricingChoice(props: PricingChoiceProps) {
  const option = resolvePriceOption(props.options, props.selectedId), action = useCompositionAction(props.disabled);
  const locked = props.disabled === true || action.pending;
  // The Card is the frame: options drawn as cards put a box in a box. Same as Web.
  return <Card title={props.label}><Stack gap="md"><RadioGroup accessibilityLabel={props.label} presentation="plain" value={option.id} disabled={locked}
    items={props.options.map(price => ({ value: price.id, label: price.label, description: props.formatPrice(price), disabled: price.disabled === true }))}
    onValueChange={id => { if (id !== null && !locked && !resolveTaskChoice(props.options, id).disabled) props.onSelectionChange(id); }} />
    <Text emphasis="strong">{props.formatPrice(option)}</Text>
    {option.benefits.map((benefit, index) => <Text key={index}>{benefit}</Text>)}
    <Button loading={action.pending} disabled={props.disabled === true || option.disabled === true} onPress={() => { if (!option.disabled) void action.run(option.id, () => props.onContinue(Object.freeze({ ...option, benefits: Object.freeze([...option.benefits]) }))); }}>{props.continueLabel}</Button>
    <Failure failed={action.failed} label={props.errorLabel} /></Stack></Card>;
}

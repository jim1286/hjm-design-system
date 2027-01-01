import type { ReactNode } from "react";
import { View } from "react-native";
import { resolveToggleFeedbackProposal, toggleFeedbackRecipe, type ToggleFeedbackEffect, type ToggleFeedbackState } from "@hjmds/design-contracts/toggle-feedback";
import { Button } from "./actions.js";
import { AnimatedStatistic } from "./statistic-motion.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useCompositionAction } from "./internal/use-composition-action.js";
import type { LucideIcon } from "lucide-react-native";
import Bell from "lucide-react-native/icons/bell";
import Bookmark from "lucide-react-native/icons/bookmark";
import { BurstGlyph } from "./internal/burst-glyph.js";
import { useHaptics } from "./internal/haptics.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// Default glyphs are the Lucide icons contracts `toggleFeedbackLucideNames` names (Lucide only, 2026-11-05).
const quietIcons: Readonly<Record<"ripple" | "ribbon", LucideIcon>> = { ripple: Bell, ribbon: Bookmark };
/** `burst` moves; the deprecated `ripple` and `ribbon`, and no effect at all, only show the state (2027-01-01). */
function FeedbackGlyph({ effect, selected, active, icon }: Readonly<{ effect: ToggleFeedbackEffect | undefined; selected: boolean; active: boolean; icon: ReactNode }>) {
  const { contentBrand } = useHjmNativeTheme().colors;
  if (effect === "burst") return <BurstGlyph selected={selected} active={active} icon={icon} />;
  const shown = icon ?? (effect === undefined ? null : <LucideGlyph icon={quietIcons[effect]} size={toggleFeedbackRecipe.glyphSize} color={contentBrand} strokeWidth={1.7} fill={selected ? contentBrand : "none"} />);
  return shown === null ? null : <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{shown}</View>;
}
export type ToggleFeedbackButtonProps = Readonly<{
  entityId: string; state: ToggleFeedbackState; locale: string; icon?: ReactNode;
  /** `burst`, a red heart with rays, for a like. Omit it to show only your `icon` or `renderIcon`. */
  effect?: ToggleFeedbackEffect;
  renderIcon?: (state: Readonly<{ selected: boolean; pending: boolean }>) => ReactNode;
  labels: Readonly<{ select: string; selected: string; pending: string; count: string; error: string }>;
  /** Update confirmed state from the real API snapshot before resolving. */
  onSelectedChange: (selected: boolean) => void | Promise<void>; disabled?: boolean; active?: boolean;
}>;
export function ToggleFeedbackButton(props: ToggleFeedbackButtonProps) {
  if (!props.entityId.trim()) throw new TypeError("Toggle feedback requires a stable entity id");
  return <ToggleFeedbackBody key={props.entityId} {...props} />;
}
function ToggleFeedbackBody(props: ToggleFeedbackButtonProps) {
  resolveToggleFeedbackProposal(props.state, props.state.selected);
  const active = props.active !== false, action = useCompositionAction<ToggleFeedbackState>(props.disabled === true || !active), state = action.active ?? props.state;
  const icon = props.renderIcon ? props.renderIcon({ selected: state.selected, pending: action.pending }) : props.icon;
  const haptics = useHaptics();
  // The proposal shows at once; `run` ignores further presses while it waits, which only assistive tech is told.
  return <Stack gap="sm"><Stack axis="inline" gap="md" align="center" wrap>
    <Button tone="secondary" selected={state.selected} accessibilityState={{ busy: action.pending }} {...(action.pending ? { accessibilityLabel: props.labels.pending } : {})} disabled={props.disabled === true || !active}
      leading={<FeedbackGlyph effect={props.effect} selected={state.selected} active={active} icon={icon} />}
      onPress={() => { const proposal = resolveToggleFeedbackProposal(props.state, !props.state.selected); void action.run(proposal, () => { if (proposal.selected) haptics("selection"); return props.onSelectedChange(proposal.selected); }); }}>{state.selected ? props.labels.selected : props.labels.select}</Button>
    <AnimatedStatistic density="compact" descriptor={{ id: "selection-count", label: props.labels.count }} value={state.count} locale={props.locale} animated={active} />
  </Stack>{action.failed ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" tone="danger" align="center">{props.labels.error}</Text> : null}</Stack>;
}

"use client";
import type { ReactNode } from "react";
import { resolveToggleFeedbackProposal, toggleFeedbackRecipe, type ToggleFeedbackEffect, type ToggleFeedbackState } from "@hjmds/design-contracts/toggle-feedback";
import { Button } from "./actions.js";
import { AnimatedStatistic } from "./statistic-motion.js";
import { Stack, Text } from "./layout.js";
import { useCompositionAction } from "./internal/use-composition-action.js";
import { Bell, Bookmark, type IconNode } from "lucide";
import { BurstGlyph } from "./internal/burst-glyph.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// Default glyphs are the Lucide icons contracts `toggleFeedbackLucideNames` names (Lucide only, 2026-11-05).
const quietIcons: Readonly<Record<"ripple" | "ribbon", IconNode>> = { ripple: Bell, ribbon: Bookmark };
/** `burst` moves; the deprecated `ripple` and `ribbon`, and no effect at all, only show the state (2027-01-01). */
function FeedbackGlyph({ effect, selected, active, icon }: Readonly<{ effect: ToggleFeedbackEffect | undefined; selected: boolean; active: boolean; icon: ReactNode }>) {
  if (effect === "burst") return <BurstGlyph selected={selected} active={active} icon={icon} />;
  const shown = icon ?? (effect === undefined ? null : <LucideGlyph node={quietIcons[effect]} size={toggleFeedbackRecipe.glyphSize} strokeWidth={1.7} filled={selected} />);
  return shown === null ? null : <span aria-hidden="true" style={{ display: "inline-flex" }}>{shown}</span>;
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
  // The proposal shows at once; `run` ignores further presses while it waits, which only assistive tech is told.
  return <Stack gap="sm"><Stack axis="inline" gap="md" align="center" wrap>
    <Button tone="secondary" selected={state.selected} aria-busy={action.pending || undefined} disabled={props.disabled === true || !active} aria-label={action.pending ? props.labels.pending : undefined}
      leading={<FeedbackGlyph effect={props.effect} selected={state.selected} active={active} icon={icon} />}
      onClick={() => { const proposal = resolveToggleFeedbackProposal(props.state, !props.state.selected); void action.run(proposal, () => props.onSelectedChange(proposal.selected)); }}>{state.selected ? props.labels.selected : props.labels.select}</Button>
    <AnimatedStatistic density="compact" descriptor={{ id: "selection-count", label: props.labels.count }} value={state.count} locale={props.locale} animated={active} />
  </Stack>{action.failed ? <Text role="alert" tone="danger" style={{ textAlign: "center" }}>{props.labels.error}</Text> : null}</Stack>;
}

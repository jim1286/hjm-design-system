import type { HjmCompositionStyleProp } from "../composition-style.js";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";

// Interactive identity marks reserve the standard control target; the image keeps its own size.
// `visibleSize`: the mark's drawn diameter in a row laid out around it (chat runs, comment rows). The press box is that
// size and hitSlop makes up the 44 target, as IconButton `small` does; a 44 layout box there pushed the avatar 6 in from
// the row inset and made a one-line bubble's row 44 tall, so the next bubble of the same run sat about 20 below it
// instead of the run gap (2026-12-08 Utilverse device QA). A minimum, so a wider mark (rank beside a photo) is not cut.
export function IdentityAction({ action, children, layoutStyle, visibleSize }: Readonly<{ action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; children: ReactNode; layoutStyle?: HjmCompositionStyleProp; visibleSize?: number }>) {
  if (!action.label.trim()) throw new TypeError("Member profile action requires a localized label");
  const target = iconButtonRecipe.sizes.medium.diameter;
  const box = visibleSize === undefined ? { minWidth: target, minHeight: target } : { minWidth: visibleSize, minHeight: visibleSize };
  const hitSlop = visibleSize === undefined ? undefined : Math.max(0, (target - visibleSize) / 2);
  return <Pressable accessibilityRole="button" accessibilityLabel={action.label} accessibilityState={{disabled:action.disabled===true}} disabled={action.disabled} {...(hitSlop === undefined ? {} : { hitSlop })} onPress={event => { event.stopPropagation(); if(!action.disabled)action.onPress(); }}
    style={({ pressed }) => [layoutStyle,{ ...box, alignItems: "center", justifyContent: "center", flexShrink: 0, opacity: action.disabled ? iconButtonRecipe.states.disabledOpacity : pressed ? iconButtonRecipe.states.pressedOpacity : 1 }]}>
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{children}</View>
  </Pressable>;
}


/**
 * The member's name as the same profile action as their picture (2026-10-25 avatar rule extended to names on
 * 2026-10-29: Spint users tapped the nickname and nothing happened). A nested Text press keeps the name inline,
 * including the `bodyText` sentence where the name opens the comment.
 */
export function IdentityNameAction({ action, children }: Readonly<{ action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; children: ReactNode }>) {
  if (!action.label.trim()) throw new TypeError("Member profile action requires a localized label");
  return <Text accessibilityRole="button" accessibilityLabel={action.label} accessibilityState={{disabled:action.disabled===true}} suppressHighlighting
    {...(action.disabled ? {} : { onPress: (event: { stopPropagation(): void }) => { event.stopPropagation(); action.onPress(); } })}>{children}</Text>;
}

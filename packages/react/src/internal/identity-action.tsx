"use client";

import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import type { HjmCompositionStyleProp } from "../composition-style.js";
import type { CSSProperties, ReactNode } from "react";

// Interactive identity marks reserve the standard control target; navigation stays outside bubble gestures.
// `visibleSize`: laid out at the mark's drawn size in a row built around it (chat runs, comment rows); a ::before
// reaches the 44 target (styles.css `[data-visible-size]`), as Native's hitSlop does (2026-12-08 Utilverse device QA:
// the 44 box inset the avatar and made a run's first row taller than its bubble). A minimum, so a ListRow leading that
// composes a rank beside the portrait keeps its own width.
export function IdentityAction({ action, children, layoutStyle, visibleSize }: Readonly<{ action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; children: ReactNode; layoutStyle?: HjmCompositionStyleProp; visibleSize?: number }>) {
  if (!action.label.trim()) throw new TypeError("Member profile action requires a localized label");
  const target = iconButtonRecipe.sizes.medium.diameter;
  const box: CSSProperties = visibleSize === undefined ? { minInlineSize: target, minBlockSize: target } : { minInlineSize: visibleSize, minBlockSize: visibleSize };
  return <button type="button" className="hjm-identity-action" data-visible-size={visibleSize === undefined ? undefined : ""} style={{...layoutStyle,...box,opacity:action.disabled?iconButtonRecipe.states.disabledOpacity:undefined,"--hjm-identity-pressed-opacity":iconButtonRecipe.states.pressedOpacity,"--hjm-identity-target":`${iconButtonRecipe.sizes.medium.diameter}px`} as CSSProperties} disabled={action.disabled} aria-label={action.label} title={action.label} onClick={event => { event.stopPropagation(); if(!action.disabled)action.onPress(); }}><span aria-hidden="true">{children}</span></button>;
}


/**
 * The member's name as the same profile action as their picture (2026-10-25 avatar rule extended to names on
 * 2026-10-29: Spint users tapped the nickname and nothing happened). The name keeps its text styling; the button
 * only carries the action and its focus ring.
 */
export function IdentityNameAction({ action, children }: Readonly<{ action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>; children: ReactNode }>) {
  if (!action.label.trim()) throw new TypeError("Member profile action requires a localized label");
  return <button type="button" className="hjm-identity-name-action" disabled={action.disabled} aria-label={action.label} onClick={event => { event.stopPropagation(); if(!action.disabled)action.onPress(); }}>{children}</button>;
}

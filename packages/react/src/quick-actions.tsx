"use client";

import type { ReactNode } from "react";
import { quickActionsRecipe } from "@hjmds/design-contracts/recipes";
import { validateQuickActions, type QuickActionDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type QuickActionIconRenderProps = Readonly<{ size: number; strokeWidth: number; color: string }>;

export type QuickAction = QuickActionDescriptor & Readonly<{
  onPress(): void;
  /** The product's Lucide glyph at the recipe size and stroke; `color` is currentColor (the neutral ink). */
  renderIcon: (props: QuickActionIconRenderProps) => ReactNode;
}>;

/**
 * QuickActions (beta): two to four peer actions of an item page as equal tiles, glyph over word, as Native (Utilverse
 * mini-app info page, absorbed 2026-12-07). A busy tile is announced busy and ignores presses.
 */
export type QuickActionsProps = Readonly<{
  label: string;
  actions: readonly QuickAction[];
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function QuickActions({ label, actions, layoutStyle }: QuickActionsProps) {
  validateQuickActions(actions, label);
  const { icon } = quickActionsRecipe;
  return (
    <div className="hjm-quick-actions" role="toolbar" aria-label={label} style={layoutStyle}>
      {actions.map((action) => {
        const busy = action.loading === true;
        return (
          <button key={action.id} type="button" className="hjm-quick-actions__tile"
            aria-label={action.accessibilityLabel ?? action.label}
            aria-busy={busy || undefined}
            aria-pressed={action.selected}
            aria-disabled={busy || undefined}
            disabled={action.disabled}
            onClick={() => { if (!busy) action.onPress(); }}>
            <span className="hjm-quick-actions__icon" aria-hidden="true">{action.renderIcon({ size: icon.size, strokeWidth: icon.strokeWidth, color: "currentColor" })}</span>
            <span className="hjm-quick-actions__label" aria-hidden="true">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}

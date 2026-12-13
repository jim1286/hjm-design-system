"use client";

import type { ReactNode } from "react";
import { identityLinkRecipe } from "@hjmds/design-contracts/recipes";
import { validateIdentityLink } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";

/**
 * IdentityLink (beta): a small avatar and a member's name as ONE profile action, with an optional muted suffix outside
 * the target, as Native (absorbed from Utilverse MakerLink, 2026-12-07). The portfolio avatar rule (2026-10-25)
 * applies: the picture and the name open that member's profile, so `action` is required.
 */
export type IdentityLinkProps = Readonly<{
  name: string;
  /** Opens the member's profile. `label` is the localized action name. */
  action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
  /** The product's avatar at `size` (identityLinkRecipe.avatarSize), decorative. */
  renderAvatar: (context: Readonly<{ size: number }>) => ReactNode;
  suffix?: string;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }: IdentityLinkProps) {
  validateIdentityLink({ name, accessibilityLabel: action.label, ...(suffix === undefined ? {} : { suffix }) });
  return (
    <span className="hjm-identity-link" style={layoutStyle}>
      <button type="button" className="hjm-identity-link__target" aria-label={action.label} disabled={action.disabled}
        onClick={(event) => { event.stopPropagation(); action.onPress(); }}>
        <span className="hjm-identity-link__avatar" aria-hidden="true">{renderAvatar({ size: identityLinkRecipe.avatarSize })}</span>
        <span className="hjm-identity-link__name" aria-hidden="true">{name}</span>
      </button>
      {suffix === undefined ? null : <span className="hjm-identity-link__suffix">{`${identityLinkRecipe.suffix.separator} ${suffix}`}</span>}
    </span>
  );
}

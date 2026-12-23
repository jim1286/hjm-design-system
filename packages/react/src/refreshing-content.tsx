"use client";

import { refreshingContentRecipe, validateRefreshingContent } from "@hjmds/design-contracts/components/refreshing-content";
import { easing } from "@hjmds/design-contracts/foundations";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Stack, Text } from "./layout.js";

export type RefreshingContentProps = Readonly<{
  /** Newer data is on its way for content that is already shown. The first load is a Skeleton, a failure a notice. */
  refreshing: boolean;
  /** Announced when the wait becomes visible ("Updating match details"). */
  refreshingLabel: string;
  /** When the shown data is from ("As of 10:20 AM"). Stays at full strength. */
  asOf?: string;
  children: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Keeps content readable and pressable while it refreshes, only fainter; a quick reply changes nothing on screen. */
export function RefreshingContent({ refreshing, refreshingLabel, asOf, children, layoutStyle }: RefreshingContentProps) {
  validateRefreshingContent({ refreshingLabel, asOf });
  const recipe = refreshingContentRecipe;
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (!refreshing) return;
    const timer = setTimeout(() => setWaiting(true), recipe.delay);
    return () => { clearTimeout(timer); setWaiting(false); };
  }, [refreshing, recipe.delay]);
  return (
    <Stack gap={recipe.gap} {...(layoutStyle === undefined ? {} : { layoutStyle })}>
      {asOf === undefined ? null : <Text variant={recipe.asOf.textVariant} color={colorReferenceCss(recipe.asOf.color)}>{asOf}</Text>}
      <span role="status" className="hjm-visually-hidden">{waiting ? refreshingLabel : ""}</span>
      <div className="hjm-refreshing-content" aria-busy={refreshing} data-waiting={waiting || undefined}
        style={{ "--hjm-refreshing-opacity": recipe.opacity, "--hjm-refreshing-easing": `cubic-bezier(${easing[recipe.easing].join(", ")})` } as CSSProperties}>
        {children}
      </div>
    </Stack>
  );
}

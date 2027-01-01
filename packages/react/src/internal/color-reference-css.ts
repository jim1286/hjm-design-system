import type { ColorReference } from "@hjmds/design-contracts/color-references";

function kebab(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

const prefixes = {
  theme: "--hjm-color-",
  accent: "--hjm-accent-",
  accentFill: "--hjm-accent-fill-",
  statusSurface: "--hjm-status-surface-",
} as const;

/**
 * A recipe colour as the provider's CSS variable, so a theme switch repaints without re-rendering. The one mapping of
 * every source: Chart and the table family kept copies, and a new source (`statusSurface`) fell through to a fill.
 */
export function colorReferenceCss(reference: ColorReference): string {
  if (reference.source === "fixed") {
    return reference.alpha === undefined || reference.alpha === 1
      ? reference.key
      : `color-mix(in srgb, ${reference.key} ${Math.round(reference.alpha * 100)}%, transparent)`;
  }
  const name = `${prefixes[reference.source]}${kebab(reference.key)}`;
  return reference.alpha === undefined || reference.alpha === 1
    ? `var(${name})`
    : `color-mix(in srgb, var(${name}) ${Math.round(reference.alpha * 100)}%, transparent)`;
}

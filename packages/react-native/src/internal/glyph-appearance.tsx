import { createContext, useContext, useMemo, type ReactNode } from "react";
import { glyph } from "@hjmds/design-contracts/foundations";

import { useHjmNativeTheme } from "../provider.js";

/** The colour and edge a bare glyph should take where it is drawn. */
export type GlyphAppearance = Readonly<{ color: string; size: number }>;

// A control that takes a product glyph as a child (IconButton children, Button leading/trailing, ListRow leading) says
// here what that slot's content looks like, instead of reaching into the child. Cloning the child to inject `color`/
// `size` was rejected (2026-12-08 Utilverse dark-mode audit): a wrapper such as Utilverse's ShellIcon reads `size` as a
// glyph token, so a numeric size crashed HJM Icon's descriptor check. Nothing is pushed into existing children; a glyph
// adapter that wants the slot's look reads it with `useGlyphAppearance`.
export const GlyphAppearanceContext = createContext<GlyphAppearance | null>(null);

export function GlyphAppearanceProvider({ color, size, children }: Readonly<GlyphAppearance & { children?: ReactNode }>) {
  const value = useMemo(() => ({ color, size }), [color, size]);
  return <GlyphAppearanceContext.Provider value={value}>{children}</GlyphAppearanceContext.Provider>;
}

// An HJM Icon with no stated tone follows only slots whose fill it must contrast with (Button, IconButton, Badge,
// BottomNavigation, SegmentedControl, a brand-filled choice), as on Web. ListRow's leading slot stays out: a toneless
// Icon there keeps its secondary grey.
export const IconInkContext = createContext<string | null>(null);

export function IconInkProvider({ color, children }: Readonly<{ color: string; children?: ReactNode }>) {
  return <IconInkContext.Provider value={color}>{children}</IconInkContext.Provider>;
}

export function useIconInk(): string | null {
  return useContext(IconInkContext);
}

/**
 * The colour and size for a glyph that was given none: the enclosing control slot's content colour and glyph edge, or,
 * outside any such slot, the theme's body text colour at the default `glyph.md` edge.
 */
export function useGlyphAppearance(): GlyphAppearance {
  const slot = useContext(GlyphAppearanceContext);
  const { colors } = useHjmNativeTheme();
  return slot ?? { color: colors.text, size: glyph.md };
}

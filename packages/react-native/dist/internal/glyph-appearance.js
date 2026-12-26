import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useMemo } from "react";
import { glyph } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "../provider.js";
// A control that takes a product glyph as a child (IconButton children, Button leading/trailing, ListRow leading) says
// here what that slot's content looks like, instead of reaching into the child. Cloning the child to inject `color`/
// `size` was rejected (2026-12-08 Utilverse dark-mode audit): a wrapper such as Utilverse's ShellIcon reads `size` as a
// glyph token, so a numeric size crashed HJM Icon's descriptor check. Nothing is pushed into existing children; a glyph
// adapter that wants the slot's look reads it with `useGlyphAppearance`.
export const GlyphAppearanceContext = createContext(null);
export function GlyphAppearanceProvider({ color, size, children }) {
    const value = useMemo(() => ({ color, size }), [color, size]);
    return _jsx(GlyphAppearanceContext.Provider, { value: value, children: children });
}
// An HJM Icon with no stated tone follows only slots whose fill it must contrast with (Button, IconButton, Badge,
// BottomNavigation, SegmentedControl, a brand-filled choice), as on Web. ListRow's leading slot stays out: a toneless
// Icon there keeps its secondary grey.
export const IconInkContext = createContext(null);
export function IconInkProvider({ color, children }) {
    return _jsx(IconInkContext.Provider, { value: color, children: children });
}
export function useIconInk() {
    return useContext(IconInkContext);
}
/**
 * The colour and size for a glyph that was given none: the enclosing control slot's content colour and glyph edge, or,
 * outside any such slot, the theme's body text colour at the default `glyph.md` edge.
 */
export function useGlyphAppearance() {
    const slot = useContext(GlyphAppearanceContext);
    const { colors } = useHjmNativeTheme();
    return slot ?? { color: colors.text, size: glyph.md };
}
//# sourceMappingURL=glyph-appearance.js.map
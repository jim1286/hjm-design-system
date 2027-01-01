"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { resolveScreenExitOverhang, screenExitRecipe } from "@hjmds/design-contracts/screen-patterns";
import { useContext } from "react";
import { IconButton } from "../actions.js";
import { DesignProfileContext } from "../internal.js";
import { ChevronLeft, X } from "lucide";
import { renderLucideNodes } from "../semantic-lucide.js";
/** Lucide chevron/cross (currentColor); back mirrors in RTL via CSS. */
export function ScreenExitButton({ kind, label, onClick, disabled = false }) {
    const { chevronSize, closeSize, stroke } = screenExitRecipe;
    // The product's design profile picks the bare glyph or the hairline plate (screenExitRecipe.appearances).
    const look = useContext(DesignProfileContext)?.controls?.screenExit?.appearance ?? screenExitRecipe.defaultAppearance;
    const appearance = screenExitRecipe.appearances[look];
    // Scale the 24-unit Lucide box so the marks keep the recipe's drawn extents: the chevron spans half the box
    // (0.7 × 2 × chevronSize tall before), the cross arms half (closeSize − 2 before); stroke stays `stroke` px.
    const size = kind === "back" ? chevronSize * 2.8 : (closeSize - 2) * 2;
    const overhang = resolveScreenExitOverhang(kind, look, iconButtonRecipe.sizes.small.diameter, size);
    return _jsx("span", { style: { display: "inline-flex", flexShrink: 0, marginInlineStart: -overhang }, children: _jsx(IconButton, { label: label, tone: appearance.tone, shape: appearance.shape, size: "small", hitSlop: 0, disabled: disabled, onClick: onClick, children: _jsx("svg", { className: "hjm-screen__exit-glyph", "data-kind": kind, "aria-hidden": "true", focusable: "false", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: stroke * 24 / size, strokeLinecap: "round", strokeLinejoin: "round", children: renderLucideNodes(kind === "back" ? ChevronLeft : X) }) }) });
}
//# sourceMappingURL=screen-exit.js.map
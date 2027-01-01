"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { flapTextRecipe, isFlapSeparator, resolveFlapCells, resolveFlapDelays } from "@hjmds/design-contracts/components/flap-text";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { fontWeight } from "@hjmds/design-contracts/foundations";
import { useLayoutEffect, useRef, useState } from "react";
import { useHjmTheme } from "./provider.js";
/** FlapText (beta): a split-flap board for a short value that changes now and then. Display only. */
export function FlapText({ value, length, size = flapTextRecipe.defaults.size, appearance, renderCell, accessibilityLabel, className, layoutStyle }) {
    const { environment, palette } = useHjmTheme();
    const metrics = flapTextRecipe.sizes[size];
    const color = (key) => appearance?.[key] ?? resolveColorReference(flapTextRecipe.colors[key], palette);
    const colors = { ink: color("ink"), leaf: color("leaf"), leafUpper: color("leafUpper"), hinge: color("hinge"), edge: color("edge") };
    const cells = resolveFlapCells(value, length);
    // A new board starts blank, so its first value falls in too.
    const [shown, setShown] = useState(() => ({ cells, delays: resolveFlapDelays([], cells) }));
    if (shown.cells.join("") !== cells.join(""))
        setShown({ cells, delays: resolveFlapDelays(shown.cells, cells) });
    return _jsxs("span", { className: className, "data-hjm-flap-text": "", style: { display: "inline-flex", ...layoutStyle }, children: [_jsx("span", { className: "hjm-visually-hidden", children: (accessibilityLabel ?? value).trim() }), _jsx("span", { "aria-hidden": "true", dir: "ltr", style: { display: "flex", alignItems: "center", gap: metrics.gap }, children: cells.map((char, index) => isFlapSeparator(char) ? _jsx(Separator, { metrics: metrics, ink: colors.ink }, index)
                    : _jsx(Flap, { char: char, delay: environment.reducedMotion ? null : shown.delays[index] ?? null, metrics: metrics, colors: colors, children: renderCell?.({ char, index, width: metrics.width, height: metrics.height, fontSize: metrics.fontSize }) }, index)) })] });
}
function Separator({ metrics: { separator }, ink }) {
    const dot = { width: separator.dot, height: separator.dot, borderRadius: "50%", background: ink };
    return _jsxs("span", { style: { display: "flex", flexDirection: "column", alignItems: "center", width: separator.width, gap: separator.gap }, children: [_jsx("span", { style: dot }), _jsx("span", { style: dot })] });
}
function Flap({ char, delay, metrics, colors, children }) {
    const leaf = useRef(null);
    // Only a new character turns the leaf: the delay belongs to that change, and a later render must not play it again.
    useLayoutEffect(() => {
        const node = leaf.current;
        if (delay === null || !node || typeof node.animate !== "function")
            return;
        const { angle, duration, easing, opacity, perspective } = flapTextRecipe.fall;
        const fall = node.animate([
            { opacity, transform: `perspective(${perspective}px) rotateX(${angle}deg)` },
            { opacity: 1, transform: `perspective(${perspective}px) rotateX(0deg)` },
        ], { delay, duration, easing, fill: "backwards" });
        return () => fall.cancel();
    }, [char]);
    return _jsxs("span", { style: { position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", width: metrics.width, height: metrics.height,
            boxSizing: "border-box", border: `1px solid ${colors.edge}`, borderRadius: "var(--hjm-radius-sm)", background: colors.leaf }, children: [_jsx("span", { style: { position: "absolute", inset: "0 0 50%", background: colors.leafUpper } }), _jsx("span", { ref: leaf, style: { position: "relative" }, children: children ?? _jsx("span", { style: { display: "block", whiteSpace: "pre", color: colors.ink, fontFamily: "var(--hjm-font-family-ui, inherit)", fontSize: metrics.fontSize, fontWeight: fontWeight.bold,
                        fontVariantNumeric: "tabular-nums", lineHeight: `${metrics.height}px` }, children: char }) }), _jsx("span", { style: { position: "absolute", insetInline: 0, top: "50%", height: flapTextRecipe.hinge, marginTop: -flapTextRecipe.hinge / 2, background: colors.hinge } })] });
}
//# sourceMappingURL=flap-text.js.map
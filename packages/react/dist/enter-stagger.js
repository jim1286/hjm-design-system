"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { motion as timing, spacing, stagger } from "@hjmds/design-contracts/foundations";
import { Children, isValidElement, useState } from "react";
import { useEntering, useEntranceStyle } from "./internal/entrance.js";
/**
 * Screen sections entering in order, once, when the group mounts, as Native's: each direct child fades in and rises
 * `stagger.distance`, `stagger.step` ms after the previous, the delay capped at the `stagger.maxSteps`-th. Children added
 * or re-rendered later appear without motion. Reduced motion fades all together. CSS keyframes, so a server-rendered page
 * shows its sections, and plays them, before or without JavaScript.
 */
export function EnterStagger({ children, motion: preference = "system", gap, layoutStyle }) {
    const items = Children.toArray(children);
    const keyOf = (child) => (isValidElement(child) ? child.key : null);
    // The children present at mount; one added while they enter has no entrance.
    const [first] = useState(() => new Set(items.map(keyOf)));
    const entering = useEntering(preference !== "none", timing.normal + (stagger.maxSteps - 1) * stagger.step);
    const motionStyle = useEntranceStyle();
    return (_jsx("div", { className: "hjm-enter-stagger", style: { ...(entering ? motionStyle : {}), ...(gap === undefined ? {} : { gap: `${spacing[gap]}px` }), ...layoutStyle }, children: items.map((child, index) => {
            const key = keyOf(child);
            const enters = entering && first.has(key);
            return (_jsx("div", { className: "hjm-enter-stagger__item", "data-entering": enters || undefined, ...(enters ? { style: { "--hjm-enter-index": Math.min(index, stagger.maxSteps - 1) } } : {}), children: child }, key ?? index));
        }) }));
}
//# sourceMappingURL=enter-stagger.js.map
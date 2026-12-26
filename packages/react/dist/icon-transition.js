"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { contentTransitionMotion } from "@hjmds/design-contracts/content-transition";
import { easing, motion as timing } from "@hjmds/design-contracts/foundations";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHjmTheme } from "./provider.js";
/**
 * A glyph swapped when its state changes (copy → check), as Native's: the old one fades and shrinks to
 * `contentTransitionMotion.icon` in place while the new one grows from it, over `motion.fast`. The glyph is hidden from
 * assistive tech; the button's label names it. Reduced motion swaps at once. CSS only, so a button that uses it does not
 * pull an animation library into its bundle.
 */
export function IconTransition({ stateKey, children, motion: preference = "system" }) {
    const { environment } = useHjmTheme();
    const [previous, setPrevious] = useState(null);
    const shown = useRef({ key: stateKey, node: children });
    // Before paint, so the new glyph never shows a frame alone at full size.
    useLayoutEffect(() => {
        const old = shown.current;
        if (old.key !== stateKey)
            setPrevious(environment.reducedMotion || preference === "none" || document.hidden ? null : old);
    }, [stateKey]);
    // Track what is on screen after the swap check above has read the previous glyph.
    useLayoutEffect(() => { shown.current = { key: stateKey, node: children }; });
    useEffect(() => {
        if (previous === null)
            return;
        // A timer, not `animationend`: a glyph inside `display: none` never ends its animation.
        const timer = setTimeout(() => setPrevious(null), timing.fast);
        return () => clearTimeout(timer);
    }, [previous]);
    return (_jsxs("span", { className: "hjm-icon-transition", "aria-hidden": "true", style: { "--hjm-icon-transition-scale": contentTransitionMotion.icon, "--hjm-icon-transition-easing": `cubic-bezier(${easing.standard.join(", ")})` }, children: [_jsx("span", { className: "hjm-icon-transition__glyph", "data-entering": previous !== null || undefined, children: children }, stateKey), previous === null ? null : _jsx("span", { className: "hjm-icon-transition__glyph", "data-leaving": "", children: previous.node }, `leaving-${previous.key}`)] }));
}
//# sourceMappingURL=icon-transition.js.map
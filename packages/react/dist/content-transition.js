"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { resolveContentTransition } from "@hjmds/design-contracts/content-transition";
import { useCallback, useRef, useLayoutEffect } from "react";
import { motion as timing } from "@hjmds/design-contracts/foundations";
import { useHjmTheme } from "./provider.js";
import { cssEasing } from "./internal/motion.js";
/** Motion Primitives' keyed transition pattern, adapted to HJM's single active subtree.
 * No exiting interactive copy: it would duplicate fields and focus targets. See THIRD_PARTY_NOTICES. */
export function ContentTransition({ stateKey, children, motion: preference = "system", preset: suppliedPreset, travelDirection = "forward", focusTarget, animateHeight = false, enterOnMount = false, layoutStyle }) {
    const { environment, designProfile } = useHjmTheme();
    const preset = suppliedPreset ?? designProfile?.interactions.contentTransition ?? "fade";
    const from = resolveContentTransition(preset, environment.direction, travelDirection);
    const enabled = preference !== "none" && !environment.reducedMotion;
    const frame = useRef(null);
    const measure = useRef(null);
    useLayoutEffect(() => {
        const outer = frame.current;
        const inner = measure.current;
        if (!outer || !inner || !animateHeight || !enabled || typeof ResizeObserver === "undefined")
            return;
        let previous = inner.getBoundingClientRect().height;
        let animation;
        const settle = () => { animation?.cancel(); animation = undefined; outer.style.height = ""; outer.style.overflow = ""; previous = inner.getBoundingClientRect().height; };
        const observer = new ResizeObserver(() => {
            const next = inner.getBoundingClientRect().height;
            if (Math.abs(next - previous) < 0.5)
                return;
            const fromHeight = animation ? outer.getBoundingClientRect().height : previous;
            animation?.cancel();
            previous = next;
            if (document.hidden || typeof outer.animate !== "function") {
                settle();
                return;
            }
            // Measure the unconfined inner flow; transform/layout projection would scale
            // text or duplicate input subtrees. WAAPI affects only the surrounding height.
            outer.style.height = `${next}px`;
            outer.style.overflow = "hidden";
            try {
                const current = outer.animate([{ height: `${fromHeight}px` }, { height: `${next}px` }], { duration: timing.normal, easing: cssEasing("enter") });
                animation = current;
                current.onfinish = () => { if (animation === current)
                    settle(); };
            }
            catch {
                settle();
            }
        });
        observer.observe(inner);
        const visibility = () => { if (document.hidden)
            settle(); };
        document.addEventListener("visibilitychange", visibility);
        return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); settle(); };
    }, [animateHeight, enabled]);
    const placed = useRef(enterOnMount ? null : stateKey);
    const cut = useRef(null);
    const entrance = useRef(from);
    entrance.current = from;
    const host = useRef(null);
    const restore = useRef(false);
    const capturePanel = useCallback((node) => {
        // The keyed node detaches before DOM removal. Parent effect cleanup runs too
        // late: the browser has already moved focus to body by then.
        if (!node)
            restore.current = Boolean(host.current?.contains(document.activeElement));
        host.current = node;
    }, []);
    useLayoutEffect(() => {
        if (restore.current)
            focusTarget?.current?.focus();
        restore.current = false;
    }, [stateKey, focusTarget]);
    useLayoutEffect(() => {
        if (placed.current === stateKey && cut.current !== stateKey)
            return;
        placed.current = stateKey;
        cut.current = null;
        const node = host.current;
        if (!node || !enabled || document.hidden || typeof node.animate !== "function")
            return;
        const { opacity, translateX, translateY, scale } = entrance.current;
        const animation = node.animate([{ opacity, transform: `translate(${translateX}px, ${translateY}px) scale(${scale})` }, { opacity: 1, transform: "none" }], { duration: timing.normal, easing: cssEasing("enter") });
        return () => {
            // Strict Mode runs effects twice: an entrance cut short there has not been shown yet.
            if (animation.playState !== "finished")
                cut.current = stateKey;
            animation.cancel();
        };
    }, [stateKey, enabled]);
    // Caller placement stays on a separate stable wrapper so measuring and
    // animating the inner flow does not include the product margin or flex placement.
    return _jsx("div", { style: layoutStyle, children: _jsx("div", { ref: frame, children: _jsx("div", { ref: measure, style: { display: "flow-root" }, children: _jsx("div", { ref: capturePanel, children: children }, stateKey) }) }) });
}
/** Whole-text fade preserves graphemes, text wrapping, selection and a single spoken value. */
export function TextTransition({ text, motion: preference, preset, layoutStyle }) {
    return _jsx(ContentTransition, { stateKey: text, ...(preset ? { preset } : {}), ...(preference ? { motion: preference } : {}), ...(layoutStyle ? { layoutStyle } : {}), children: text });
}
export { IconTransition } from "./icon-transition.js";
//# sourceMappingURL=content-transition.js.map
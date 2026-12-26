"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { useLayoutEffect, useRef, useState } from "react";
const { delay, minimum, crossfade } = skeletonRecipe.timing;
const timing = { "--hjm-placeholder-delay": `${delay}ms`, "--hjm-placeholder-fade": `${crossfade}ms` };
/**
 * When a loading placeholder is seen (same rule as Native): not at all when the content arrives within `delay`, at least
 * `minimum` once it is on screen, and faded off the content that replaces it. Before that it already takes its place and
 * announces the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling.
 */
export function useLoadingPlaceholder({ loading, ready, label, children }) {
    const [phase, setPhase] = useState("hidden");
    const shownAt = useRef(0);
    const node = useRef(null);
    const [place, setPlace] = useState();
    // The product stops passing (or changes) its placeholder once the content is ready.
    const last = useRef({ label, children });
    if (loading)
        last.current = { label, children };
    useLayoutEffect(() => {
        if (loading) {
            if (phase === "shown")
                return;
            if (phase === "leaving") {
                setPhase("hidden");
                return;
            }
            const timer = setTimeout(() => { shownAt.current = performance.now(); setPhase("shown"); }, delay);
            return () => clearTimeout(timer);
        }
        if (phase === "hidden")
            return;
        if (!ready) {
            setPhase("hidden");
            return;
        }
        const leave = () => {
            if (phase === "leaving") {
                setPhase("hidden");
                return;
            }
            const box = node.current;
            if (box)
                setPlace({ insetBlockStart: box.offsetTop, left: box.offsetLeft, inlineSize: box.offsetWidth, blockSize: box.offsetHeight });
            setPhase(box ? "leaving" : "hidden");
        };
        const timer = setTimeout(leave, phase === "leaving" ? crossfade : Math.max(0, shownAt.current + minimum - performance.now()));
        return () => clearTimeout(timer);
    }, [loading, ready, phase]);
    const drawing = _jsx("div", { "aria-hidden": "true", children: last.current.children });
    if (loading || (ready && phase === "shown")) {
        return { leaving: null, held: _jsx("div", { ref: node, role: "status", "aria-busy": "true", "aria-label": last.current.label, className: "hjm-loading-placeholder", style: timing, children: drawing }) };
    }
    return { held: null, leaving: ready && phase === "leaving" ? _jsx("div", { className: "hjm-loading-placeholder", "data-leaving": "", "aria-hidden": "true", style: { ...timing, ...place }, children: drawing }) : null };
}
//# sourceMappingURL=loading-placeholder.js.map
"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { gridRevealTiles, gridRevealDuration } from "@hjmds/design-contracts/grid-reveal";
import { HeldPictureContext } from "./internal/held-picture.js";
import { useHjmTheme } from "./provider.js";
const subscribeNever = () => () => { };
/**
 * Connect ready to Image.onLoadStatusChange; the image retains loading/error/accessibility.
 * @deprecated Use `Image` alone (2027-01-01): tiles say nothing about the picture. Kept until the next major.
 */
export function GridReveal({ ready, active = true, children, layoutStyle }) {
    const { environment } = useHjmTheme();
    const overlay = useRef(null);
    // A server-rendered picture can finish before hydration, and its load event is then never seen: do not hold that one.
    const hydrating = useSyncExternalStore(subscribeNever, () => false, () => true);
    const [mountedOnClient] = useState(!hydrating);
    useLayoutEffect(() => {
        if (!ready || !active || environment.reducedMotion || document.hidden)
            return;
        const animations = [];
        const stop = () => animations.forEach(animation => animation.cancel());
        // Failed decoration must reveal content, including after partial startup.
        try {
            [...overlay.current.children].forEach((node, index) => animations.push(node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: gridRevealDuration, delay: gridRevealTiles[index].delay, fill: "backwards", easing: "ease-out" })));
        }
        catch {
            stop();
            return;
        }
        const visibility = () => { if (document.hidden)
            stop(); };
        document.addEventListener("visibilitychange", visibility);
        return () => { stop(); document.removeEventListener("visibilitychange", visibility); };
    }, [ready, active, environment.reducedMotion]);
    return _jsxs("div", { style: { ...layoutStyle, position: "relative" }, children: [_jsx(HeldPictureContext.Provider, { value: mountedOnClient && active && !ready && !environment.reducedMotion, children: children }), _jsx("div", { ref: overlay, "aria-hidden": "true", style: { position: "absolute", inset: 0, pointerEvents: "none", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gridTemplateRows: "repeat(4, 1fr)" }, children: gridRevealTiles.map(tile => _jsx("span", { style: { opacity: 0, background: "var(--hjm-color-bg)" } }, tile.id)) })] });
}
//# sourceMappingURL=grid-reveal.js.map
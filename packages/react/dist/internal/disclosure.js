"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { overlayMotion } from "@hjmds/design-contracts/foundations";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useOptionalHjmTheme } from "../provider.js";
import { cssEasing, readReducedMotion, startedByKeyboard, subscribeReducedMotion, trackInputKind } from "./motion.js";
/**
 * Height of Collapsible and Accordion. Closing takes the region out of the accessibility tree, focus order and hit
 * testing at once; only its height is still on the way. Reversed midway, it turns around where it stands.
 */
export function Disclosure({ open, keepMounted, children }) {
    const preference = useOptionalHjmTheme()?.environment.reducedMotion;
    const system = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
    const reduce = useRef(false);
    reduce.current = preference ?? system;
    const frame = useRef(null);
    const clip = useRef(null);
    const [present, setPresent] = useState(open);
    const settled = useRef(open);
    const interrupted = useRef(null);
    const visible = open || present;
    useEffect(trackInputKind, []);
    useLayoutEffect(() => {
        if (settled.current === open && interrupted.current === null)
            return;
        const from = interrupted.current ?? (open ? 0 : 1);
        interrupted.current = null;
        const node = frame.current;
        const settle = () => { settled.current = open; setPresent(open); };
        if (!node || reduce.current || document.hidden || startedByKeyboard() || typeof node.animate !== "function") {
            settle();
            return;
        }
        setPresent(true);
        const { duration, easing } = overlayMotion.disclosure[open ? "enter" : "exit"];
        const animation = node.animate([{ gridTemplateRows: `${from}fr` }, { gridTemplateRows: open ? "1fr" : "0fr" }], { duration, easing: cssEasing(easing), fill: "both" });
        node.setAttribute("data-moving", "true");
        let cancelled = false;
        const rest = () => { node.removeAttribute("data-moving"); };
        const finish = () => { if (cancelled)
            return; if (open) {
            animation.cancel();
            rest();
        } settle(); };
        const onVisibility = () => { if (document.hidden)
            animation.finish(); };
        document.addEventListener("visibilitychange", onVisibility);
        animation.finished.then(finish, () => undefined);
        return () => {
            cancelled = true;
            document.removeEventListener("visibilitychange", onVisibility);
            if (animation.playState === "running") {
                const full = clip.current?.scrollHeight ?? 0;
                interrupted.current = full > 0 ? Math.min(1, node.offsetHeight / full) : 0;
            }
            animation.cancel();
            rest();
        };
    }, [open]);
    if (!visible && !keepMounted)
        return null;
    return _jsx("div", { ref: frame, className: "hjm-disclosure", inert: visible && !open, "aria-hidden": visible && !open || undefined, children: _jsx("div", { ref: clip, className: "hjm-disclosure__clip", children: children({ hidden: !visible }) }) });
}
//# sourceMappingURL=disclosure.js.map
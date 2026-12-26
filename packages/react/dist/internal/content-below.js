"use client";
import { useEffect } from "react";
/** The attribute the stylesheet fades on. Written on the node, so scrolling never re-renders the screen. */
const attribute = "data-content-below";
const scrolls = (node) => {
    const overflow = getComputedStyle(node).overflowY;
    return overflow === "auto" || overflow === "scroll";
};
/** The scroller a `scroll="content"` body hands to product content, at most a few wrappers down. */
function findScroller(body) {
    let level = [body];
    for (let depth = 0; depth < 4 && level.length > 0; depth += 1) {
        const found = level.find((node) => scrolls(node) && node.scrollHeight > node.clientHeight);
        if (found)
            return found;
        level = level.flatMap((node) => [...node.children]).slice(0, 40);
    }
    return body;
}
/** Tells a bar below `body` whether content is still hidden under it, so its fade ends with the content. */
export function useContentBelow(body, bar, enabled) {
    useEffect(() => {
        const host = body.current;
        const target = bar.current;
        if (!enabled || !host || !target)
            return;
        let frame = 0;
        const measure = () => {
            frame = 0;
            const scroller = findScroller(host);
            target.setAttribute(attribute, String(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 1));
        };
        const schedule = () => { frame ||= requestAnimationFrame(measure); };
        measure();
        // Scroll does not bubble; capture also hears a product list inside the body.
        host.addEventListener("scroll", schedule, { capture: true, passive: true });
        const sizes = new ResizeObserver(schedule);
        sizes.observe(host);
        // A child that arrives later (loading giving way to content) can still grow on its own, as an image does.
        let watched = new Set();
        const watchChildren = () => {
            const children = new Set(host.children);
            for (const child of watched)
                if (!children.has(child))
                    sizes.unobserve(child);
            for (const child of children)
                if (!watched.has(child))
                    sizes.observe(child);
            watched = children;
        };
        watchChildren();
        const content = new MutationObserver(() => { watchChildren(); schedule(); });
        content.observe(host, { childList: true, subtree: true });
        return () => {
            if (frame)
                cancelAnimationFrame(frame);
            host.removeEventListener("scroll", schedule, { capture: true });
            sizes.disconnect();
            content.disconnect();
            target.removeAttribute(attribute);
        };
    }, [body, bar, enabled]);
}
/** A sticky bar covers content only while it is held above its own place at the end of its container. */
export function useStuckAboveContent(bar, enabled) {
    useEffect(() => {
        const target = bar.current;
        const container = target?.parentElement;
        if (!enabled || !target || !container)
            return;
        let frame = 0;
        const measure = () => {
            frame = 0;
            const next = target.nextElementSibling;
            const end = next ? next.getBoundingClientRect().top : container.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(container).paddingBottom || "0");
            target.setAttribute(attribute, String(end - target.getBoundingClientRect().bottom > 1));
        };
        const schedule = () => { frame ||= requestAnimationFrame(measure); };
        measure();
        document.addEventListener("scroll", schedule, { capture: true, passive: true });
        window.addEventListener("resize", schedule);
        const sizes = new ResizeObserver(schedule);
        sizes.observe(container);
        return () => {
            if (frame)
                cancelAnimationFrame(frame);
            document.removeEventListener("scroll", schedule, { capture: true });
            window.removeEventListener("resize", schedule);
            sizes.disconnect();
        };
    }, [bar, enabled]);
}
//# sourceMappingURL=content-below.js.map
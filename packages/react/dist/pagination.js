"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isPaginationOpenEndedDescriptor, paginationDescriptorDefaults, resolvePaginationDescriptor, resolvePaginationOpenEndedDescriptor, } from "@hjmds/design-contracts/components/pagination";
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { classNames } from "./internal.js";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
export const Pagination = forwardRef(function Pagination({ label, descriptor, labels, composeAccessibleName, composeCurrentPageLabel, onPageChange, className, layoutStyle, onFocusCapture, onBlurCapture, ...props }, ref) {
    if (label.trim().length === 0)
        throw new TypeError("Pagination label must not be empty");
    // The resolvers validate that the matching composer is a function, so a mismatched pair fails loudly.
    const openEnded = isPaginationOpenEndedDescriptor(descriptor)
        ? resolvePaginationOpenEndedDescriptor(descriptor, {
            labels,
            composeCurrentPageLabel: composeCurrentPageLabel,
        })
        : null;
    // Sibling pages given up so the row stays on one line, as Native does. The window is widest one page away from
    // collapsing ("1 2 3 4 5 … 16"), so on a phone width only some pages wrapped and dropped Next onto its own line.
    const requested = openEnded ? 0 : descriptor.siblingCount ?? paginationDescriptorDefaults.siblingCount;
    const windowKey = JSON.stringify(descriptor);
    const [fit, setFit] = useState({ key: windowKey, dropped: 0 });
    // Another page or total has another row width, so it starts from the full window again.
    const dropped = fit.key === windowKey ? fit.dropped : 0;
    const root = useRef(null);
    useImperativeHandle(ref, () => root.current, []);
    // Every commit: whether the row still wraps depends on what that commit drew. Settles before paint.
    useLayoutEffect(() => {
        const list = root.current?.querySelector(":scope > ul");
        const first = list?.firstElementChild, last = list?.lastElementChild;
        if (first && last && last.offsetTop > first.offsetTop && dropped < requested)
            setFit({ key: windowKey, dropped: dropped + 1 });
    });
    useLayoutEffect(() => {
        const node = root.current;
        if (!node || typeof ResizeObserver === "undefined")
            return;
        let width = node.getBoundingClientRect().width;
        const observer = new ResizeObserver(() => {
            const next = node.getBoundingClientRect().width;
            // A narrower row re-checks the wrap; a wider one may have room for the full window again.
            if (next !== width)
                setFit(current => ({ ...current, dropped: next > width ? 0 : current.dropped }));
            width = next;
        });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);
    const resolved = openEnded ?? resolvePaginationDescriptor(dropped === 0 ? descriptor : { ...descriptor, siblingCount: requested - dropped }, {
        labels,
        composeAccessibleName: composeAccessibleName,
    });
    const focusedButton = useRef(null);
    const currentButton = useRef(null);
    useLayoutEffect(() => {
        // A smaller result set or moved page window can remove the focused numbered button.
        if (focusedButton.current && !focusedButton.current.isConnected && document.activeElement === document.body) {
            currentButton.current?.focus();
        }
    });
    // Preserve focus when a page change reaches a boundary; aria-disabled buttons
    // remain reachable but their activation is guarded below.
    return (_jsx("nav", { ...props, style: { ...props.style, ...layoutStyle }, ref: root, className: classNames("hjm-pagination", className), "aria-label": label, onFocusCapture: (event) => { focusedButton.current = event.target; onFocusCapture?.(event); }, onBlurCapture: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
                focusedButton.current = null;
            onBlurCapture?.(event);
        }, children: _jsxs("ul", { className: "hjm-pagination__list", children: [_jsx("li", { children: _jsx("button", { type: "button", className: "hjm-pagination__item hjm-pagination__previous", "aria-label": resolved.labels.previous, "aria-disabled": !resolved.hasPrevious || undefined, onClick: () => { if (resolved.hasPrevious)
                            onPageChange(resolved.currentPage - 1, "previous"); }, children: _jsx("span", { "aria-hidden": "true", children: _jsx(LucideGlyph, { node: ChevronLeft }) }) }) }), openEnded ? (_jsx("li", { children: _jsx("span", { className: "hjm-pagination__page-label", "aria-current": "page", children: openEnded.currentPageLabel }) })) : null, "items" in resolved && resolved.items.map((item, index) => item.type === "ellipsis" ? (_jsx("li", { children: _jsx("span", { className: "hjm-pagination__ellipsis", "aria-hidden": "true", children: _jsx(LucideGlyph, { node: Ellipsis }) }) }, `ellipsis-${index}`)) : (_jsx("li", { children: _jsx("button", { type: "button", className: "hjm-pagination__item", ref: item.current ? currentButton : undefined, "data-state": item.current ? "current" : "idle", "aria-current": item.current ? "page" : undefined, "aria-label": item.accessibleName, onClick: () => {
                            if (!item.current)
                                onPageChange(item.page, "page");
                        }, children: item.page }) }, item.page))), _jsx("li", { children: _jsx("button", { type: "button", className: "hjm-pagination__item hjm-pagination__next", "aria-label": resolved.labels.next, "aria-disabled": !resolved.hasNext || undefined, onClick: () => { if (resolved.hasNext)
                            onPageChange(resolved.currentPage + 1, "next"); }, children: _jsx("span", { "aria-hidden": "true", children: _jsx(LucideGlyph, { node: ChevronRight }) }) }) })] }) }));
});
//# sourceMappingURL=pagination.js.map
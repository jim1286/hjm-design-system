"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isBrowserChord, isDropDownChord } from "./internal/key-chord.js";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import { Menu as Bloom } from "bloom-menu";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { radius } from "@hjmds/design-contracts/foundations";
import { Button } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Menu } from "./overlays.js";
import { useHjmTheme } from "./provider.js";
/**
 * Action-only morph presentation. Selection/async menus retain the full Menu.
 * @deprecated Use `Menu` (2027-01-01): it already grows from the control that opened it, without `bloom-menu`. Kept until the next major.
 */
export function MorphingMenu({ label, items, onAction, disabled = false, open: controlled, onOpenChange, layoutStyle }) {
    const theme = useHjmTheme();
    const [localOpen, setLocalOpen] = useState(false);
    const open = controlled ?? localOpen;
    const root = useRef(null);
    const previousOpen = useRef(false);
    const restoreFocus = useRef(true);
    const entry = useRef("first");
    const search = useRef({ value: "", time: 0 });
    // Bloom needs numeric closed geometry. A hidden HJM secondary Button with the same label measures it, so the
    // morph trigger and the canonical fallback trigger keep one size (2026-10-17 composition review).
    const measure = useRef(null);
    const [buttonSize, setButtonSize] = useState({ width: 160, height: 44 });
    const [buttonRadius, setButtonRadius] = useState(radius.md);
    const motionPath = !(theme.environment.reducedMotion || theme.environment.direction === "rtl");
    useLayoutEffect(() => {
        const node = measure.current;
        if (!node)
            return;
        const read = () => {
            const width = Math.ceil(node.offsetWidth), height = Math.ceil(node.offsetHeight);
            if (width <= 0 || height <= 0)
                return;
            setButtonSize(current => width !== current.width || height !== current.height ? { width, height } : current);
            // A capsule is a radius of 999, which Bloom would animate down from: what is drawn is half the height.
            const corner = Number.parseFloat(getComputedStyle(node).borderTopLeftRadius);
            if (Number.isFinite(corner))
                setButtonRadius(Math.min(corner, height / 2));
        };
        read();
        if (typeof ResizeObserver === "undefined")
            return;
        const observer = new ResizeObserver(read);
        observer.observe(node);
        return () => observer.disconnect();
    }, [motionPath, label]);
    const change = (value) => { if (value)
        restoreFocus.current = true; setLocalOpen(value); onOpenChange?.(value); };
    if (!label.trim() || !items.length || new Set(items.map(item => item.id)).size !== items.length ||
        items.some(item => !item.id.trim() || !(item.textValue ?? (typeof item.label === "string" ? item.label : "")).trim())) {
        throw new TypeError("MorphingMenu needs a label and unique, named items");
    }
    useEffect(() => {
        const host = root.current;
        if (open) {
            search.current = { value: "", time: 0 };
            host?.querySelector('[role="menu"]')?.setAttribute("aria-label", label);
            const nodes = host?.querySelectorAll('[role="menuitem"]:not([disabled])');
            nodes?.[entry.current === "last" ? nodes.length - 1 : 0]?.focus();
            entry.current = "first";
        }
        else if (previousOpen.current && restoreFocus.current && (host?.contains(document.activeElement) || document.activeElement === document.body))
            host?.querySelector('[role="button"]')?.focus();
        previousOpen.current = open;
    }, [open, label]);
    // The canonical Menu owns static/RTL behavior; Bloom's left/right geometry is physical.
    const chevron = _jsx(Icon, { name: "chevronDown" });
    if (!motionPath) {
        return _jsx(Menu, { label: label, trigger: _jsx(Button, { tone: "secondary", trailing: chevron, children: label }), items: items, disabled: disabled, open: open, ...(layoutStyle === undefined ? {} : { layoutStyle }), onOpenChange: change, ...(onAction ? { onAction } : {}) });
    }
    const keyDown = (event) => {
        if (!open) {
            if (disabled || (event.key !== "ArrowDown" && event.key !== "ArrowUp") || (isBrowserChord(event) && !isDropDownChord(event)))
                return;
            event.preventDefault();
            event.stopPropagation();
            entry.current = event.key === "ArrowUp" ? "last" : "first";
            change(true);
            return;
        }
        if (event.key !== "Escape" && event.key !== "Tab" && isBrowserChord(event))
            return;
        const nodes = Array.from(root.current?.querySelectorAll('[role="menuitem"]:not([disabled])') ?? []);
        const index = nodes.indexOf(document.activeElement);
        let next;
        if (event.key === "ArrowDown")
            next = (index + 1) % nodes.length;
        if (event.key === "ArrowUp")
            next = (index - 1 + nodes.length) % nodes.length;
        if (event.key === "Home")
            next = 0;
        if (event.key === "End")
            next = nodes.length - 1;
        if (event.key === "Escape" || event.key === "Tab") {
            if (event.key === "Tab")
                restoreFocus.current = false;
            change(false);
            if (event.key === "Escape")
                event.preventDefault();
        }
        if (event.key.length === 1 && event.key !== " ") {
            const result = resolveMenuTypeahead(items.filter(item => !item.disabled).map(item => ({
                textValue: item.textValue ?? (typeof item.label === "string" ? item.label : ""),
            })), index, event.key, search.current, Date.now());
            search.current = result.state;
            next = result.index;
        }
        if (next !== undefined && next >= 0) {
            event.preventDefault();
            event.stopPropagation();
            nodes[next]?.focus();
        }
    };
    return _jsxs("div", { ref: root, className: "hjm-menu-morph", "data-open": open, style: layoutStyle, onKeyDownCapture: keyDown, children: [_jsx(Button, { ref: measure, tone: "secondary", trailing: chevron, className: "hjm-menu-morph__measure", "aria-hidden": "true", tabIndex: -1, inert: true, children: label }), _jsx(Bloom.Root, { direction: "bottom", open: open, onOpenChange: change, modal: false, children: _jsxs(Bloom.Container, { buttonSize: buttonSize, buttonRadius: buttonRadius, menuWidth: 240, className: "hjm-menu-morph__surface", children: [_jsxs(Bloom.Trigger, { disabled: disabled, className: "hjm-menu-morph__trigger", children: [_jsx("span", { className: "hjm-button__label", children: label }), chevron] }), _jsx(Bloom.Content, { children: items.map(item => _jsxs("button", { type: "button", role: "menuitem", tabIndex: -1, className: "hjm-menu-morph__item", disabled: !open || disabled || (item.disabled ?? false), "data-tone": item.tone, "aria-label": item.textValue, onClick: () => { if (!disabled && !item.disabled) {
                                    change(false);
                                    onAction?.(item.id);
                                } }, children: [item.leading, item.label, item.trailing] }, item.id)) })] }) })] });
}
//# sourceMappingURL=menu-morph.js.map
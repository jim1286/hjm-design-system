"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { isBrowserChord } from "./internal/key-chord.js";
import { setPopupOrigin } from "./internal/popup-origin.js";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import { resolveContextMenuAnchor, } from "@hjmds/design-contracts/components/context-menu";
import { menuRecipe } from "@hjmds/design-contracts/recipes";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, } from "react";
import { classNames } from "./internal.js";
import { listenForEscape, settleEscape } from "./internal/escape.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { AnchoredPortal } from "./portal.js";
import { useOptionalHjmTheme } from "./provider.js";
import { getModalLayer } from "./modal.js";
const longPressDelay = 500;
export function ContextMenu({ children, items, accessibilityLabel, title, onAction, className, layoutStyle, }) {
    const hostRef = useRef(null);
    const menuRef = useRef(null);
    const [menuMounted, setMenuMounted] = useState(false);
    const returnFocusRef = useRef(null);
    const menuId = useId();
    const [anchor, setAnchor] = useState(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const longPress = useRef(undefined);
    const pressOrigin = useRef(null);
    const cancelLongPress = useCallback(() => {
        if (longPress.current !== undefined)
            clearTimeout(longPress.current);
        longPress.current = undefined;
        pressOrigin.current = null;
    }, []);
    useEffect(() => cancelLongPress, [cancelLongPress]);
    const typeahead = useRef({ value: "", time: 0 });
    const enabled = items.filter((item) => !item.disabled);
    const resolvedActiveIndex = Math.min(activeIndex, Math.max(0, enabled.length - 1));
    useLayoutEffect(() => {
        if (activeIndex !== resolvedActiveIndex)
            setActiveIndex(resolvedActiveIndex);
    }, [activeIndex, resolvedActiveIndex]);
    const open = useCallback((reason, pointer) => {
        cancelLongPress();
        const activeElement = document.activeElement;
        returnFocusRef.current = activeElement instanceof HTMLElement && hostRef.current?.contains(activeElement)
            ? activeElement
            : hostRef.current;
        const rect = hostRef.current?.getBoundingClientRect() ?? null;
        setAnchor(resolveContextMenuAnchor(reason, pointer, rect === null ? null : { left: rect.left, bottom: rect.bottom }));
        setActiveIndex(0);
        typeahead.current = { value: "", time: 0 };
    }, [cancelLongPress]);
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode } = useOverlayMotion(anchor !== null, { kind: "menu", reduced: theme?.environment.reducedMotion });
    const shown = useRetained(anchor !== null, { anchor, items, title });
    const setMenuRef = useCallback((node) => {
        menuRef.current = node;
        if (node)
            setPopupOrigin(node, () => returnFocusRef.current);
        setMenuMounted(node !== null);
        setMotionNode(node);
    }, [setMotionNode]);
    const { pointedAt, followKey } = useActiveRowInView(anchor !== null && enabled.length > 0 ? `${menuId}-item-${resolvedActiveIndex}` : undefined, menuMounted);
    useLayoutEffect(() => {
        if (anchor === null || !menuMounted || menuRef.current === null)
            return;
        menuRef.current.focus();
        // Layout size: the menu may still be scaling in.
        const rect = { width: menuRef.current.offsetWidth, height: menuRef.current.offsetHeight };
        const edge = menuRecipe.collisionPadding;
        const x = Math.max(edge, Math.min(anchor.x, window.innerWidth - rect.width - edge));
        const y = Math.max(edge, Math.min(anchor.y, window.innerHeight - rect.height - edge));
        // The contract promises viewport coordinates; post-render measurement keeps long labels onscreen, where guessed dimensions could not account for wrapping.
        if (x !== anchor.x || y !== anchor.y)
            setAnchor({ x, y });
    }, [anchor, menuMounted]);
    useEffect(() => {
        if (anchor === null)
            return;
        const onKeyDown = (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                const item = enabled[resolvedActiveIndex];
                if (item) {
                    onAction(item.id);
                    setAnchor(null);
                    returnFocusRef.current?.focus();
                }
                return;
            }
            if (event.key === "Tab") {
                // The menu is portalled to the end of the page; the browser takes the step from where it was opened instead, as in
                // Menubar. A modal at its last or first stop has already taken it.
                if (!event.defaultPrevented)
                    returnFocusRef.current?.focus();
                setAnchor(null);
                return;
            }
            if (isBrowserChord(event))
                return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((previous) => {
                    const next = event.key === "ArrowDown" ? previous + 1 : previous - 1;
                    return (next + enabled.length) % Math.max(enabled.length, 1);
                });
                followKey();
                return;
            }
            if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                setActiveIndex(event.key === "Home" ? 0 : Math.max(enabled.length - 1, 0));
                followKey();
                return;
            }
            if (event.key.length === 1) {
                const result = resolveMenuTypeahead(enabled, resolvedActiveIndex, event.key, typeahead.current, Date.now());
                typeahead.current = result.state;
                if (result.index !== undefined) {
                    event.preventDefault();
                    setActiveIndex(result.index);
                    followKey();
                }
            }
        };
        const onPointerDown = (event) => {
            if (!(event.target instanceof Node) || !menuRef.current?.contains(event.target)) {
                setAnchor(null);
            }
        };
        const releaseEscape = listenForEscape({
            kind: "popup",
            claims: () => true,
            contains: (target) => menuRef.current?.contains(target) === true,
            dismiss: () => {
                setAnchor(null);
                // Focus goes back where the menu was opened from, not to the body.
                returnFocusRef.current?.focus();
            },
        });
        document.addEventListener("keydown", onKeyDown);
        document.addEventListener("pointerdown", onPointerDown);
        return () => {
            releaseEscape();
            document.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("pointerdown", onPointerDown);
        };
    }, [anchor, resolvedActiveIndex, enabled, onAction, followKey]);
    // React brings the portalled menu's own events here too; a press inside an open menu must not open it again elsewhere.
    const fromMenu = (event) => menuRef.current?.contains(event.target) === true;
    return (_jsxs("div", { ref: hostRef, tabIndex: 0, className: classNames("hjm-context-menu-host", className), style: layoutStyle, onContextMenu: (event) => {
            event.preventDefault();
            if (fromMenu(event))
                return;
            open("pointer", { x: event.clientX, y: event.clientY });
        }, onKeyDown: (event) => {
            // Shift+F10 and the Menu key are how a keyboard opens a context menu;
            // without them the feature does not exist without a pointer.
            if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
                event.preventDefault();
                if (!fromMenu(event))
                    open("keyboard", null);
            }
        }, onPointerDown: (event) => {
            if (event.pointerType !== "touch" || fromMenu(event))
                return;
            cancelLongPress();
            const origin = { x: event.clientX, y: event.clientY };
            pressOrigin.current = origin;
            longPress.current = setTimeout(() => open("longPress", origin), longPressDelay);
        }, onPointerMove: (event) => {
            const origin = pressOrigin.current;
            // Treat a 10px move as scrolling, while tolerating small touch jitter.
            if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 10)
                cancelLongPress();
        }, onPointerUp: cancelLongPress, onPointerCancel: cancelLongPress, children: [children, visible && shown.anchor !== null ? (_jsx(AnchoredPortal, { anchorRef: hostRef, children: _jsxs("div", { role: "menu", ...exitingProps(anchor !== null), id: menuId, ref: setMenuRef, tabIndex: -1, onKeyDown: settleEscape, "aria-activedescendant": enabled[resolvedActiveIndex] ? `${menuId}-item-${resolvedActiveIndex}` : undefined, "aria-label": accessibilityLabel, className: "hjm-context-menu", style: {
                        top: shown.anchor.y,
                        left: shown.anchor.x,
                        zIndex: getModalLayer(0),
                        minInlineSize: menuRecipe.minWidth,
                    }, children: [shown.title?.trim() ? _jsx("div", { role: "presentation", "aria-hidden": "true", className: "hjm-context-menu__title", children: shown.title }) : null, shown.items.map((item) => {
                            // A newly positioned menu can enter a stationary cursor; that
                            // boundary event must not undo the user's keyboard selection.
                            const index = enabled.findIndex((candidate) => candidate.id === item.id);
                            return (_jsxs("div", { id: index >= 0 ? `${menuId}-item-${index}` : undefined, role: "menuitem", "aria-disabled": item.disabled || undefined, "data-active": index === resolvedActiveIndex && !item.disabled ? "" : undefined, "data-tone": item.tone, className: "hjm-context-menu__item hjm-selection-row", onMouseMove: (event) => { if (index >= 0 && pointedAt(event, `${menuId}-item-${index}`))
                                    setActiveIndex(index); }, onClick: () => {
                                    if (item.disabled)
                                        return;
                                    onAction(item.id);
                                    setAnchor(null);
                                    returnFocusRef.current?.focus();
                                }, children: [shown.items.some(({ icon }) => Boolean(icon)) ? _jsx("span", { className: "hjm-context-menu__icon", "aria-hidden": "true", children: item.icon }) : null, _jsx("span", { className: "hjm-context-menu__label", children: item.label }), item.shortcut ? _jsx("kbd", { className: "hjm-context-menu__shortcut", children: item.shortcut }) : null] }, item.id));
                        })] }) })) : null] }));
}
//# sourceMappingURL=context-menu.js.map
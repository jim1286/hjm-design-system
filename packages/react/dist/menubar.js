"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { isBrowserChord } from "./internal/key-chord.js";
import { setPopupOrigin } from "./internal/popup-origin.js";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import { layer } from "@hjmds/design-contracts/foundations";
import { menubarRecipe, resolveMenubarNavigation, validateMenubarDescriptor, } from "@hjmds/design-contracts/components/menubar";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { classNames, useControllableState } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup } from "./portal.js";
export function Menubar({ descriptor, openMenuId: controlledOpen, defaultOpenMenuId, onOpenMenuIdChange, onAction, className, layoutStyle, }) {
    validateMenubarDescriptor(descriptor);
    const [openId, setOpenId] = useControllableState({
        ...(controlledOpen === undefined ? {} : { value: controlledOpen }),
        defaultValue: defaultOpenMenuId ?? null,
        ...(onOpenMenuIdChange === undefined ? {} : { onChange: onOpenMenuIdChange }),
    });
    const enabledMenus = descriptor.menus.filter((menu) => menu.disabled !== true);
    // Roving focus: the bar is one tab stop, so the bar — not each label — owns
    // which menu is reachable by Tab.
    const [focusedId, setFocusedId] = useState(enabledMenus[0]?.id ?? descriptor.menus[0].id);
    const [activeItemIndex, setActiveItemIndex] = useState(0);
    const rootRef = useRef(null);
    const labelRefs = useRef(new Map());
    const focusedNode = useRef(null);
    const previousMenuIds = useRef(descriptor.menus.map(menu => menu.id));
    const fallbackIndex = Math.min(Math.max(0, previousMenuIds.current.indexOf(focusedId)), Math.max(0, enabledMenus.length - 1));
    const resolvedFocusedId = enabledMenus.some(menu => menu.id === focusedId) ? focusedId : enabledMenus[fallbackIndex]?.id;
    const openMenu = descriptor.menus.find((menu) => menu.id === openId && !menu.disabled) ?? null;
    const effectiveOpenId = openMenu?.id ?? null;
    const openItems = openMenu?.items.filter((item) => item.disabled !== true) ?? [];
    const resolvedItemIndex = Math.min(activeItemIndex, Math.max(0, openItems.length - 1));
    useLayoutEffect(() => {
        previousMenuIds.current = descriptor.menus.map(menu => menu.id);
        if (resolvedFocusedId !== focusedId) {
            if (resolvedFocusedId !== undefined)
                setFocusedId(resolvedFocusedId);
            // Removing/disabling the focused label must leave a usable keyboard origin.
            if (focusedNode.current && (document.activeElement === document.body || document.activeElement === focusedNode.current)) {
                (resolvedFocusedId === undefined ? rootRef.current : labelRefs.current.get(resolvedFocusedId))?.focus();
            }
        }
        if (openId !== null && effectiveOpenId === null)
            setOpenId(null);
        if (resolvedItemIndex !== activeItemIndex)
            setActiveItemIndex(resolvedItemIndex);
    }, [descriptor.menus, resolvedFocusedId, focusedId, openId, effectiveOpenId, setOpenId, resolvedItemIndex, activeItemIndex]);
    // The panel was absolute inside the bar, so any overflow ancestor clipped it
    // (2026-09-30 audit WR-0930-4: at 1100px an item could not be hit). It now uses
    // the same portal + fixed positioning as Menu; focus stays on the bar label.
    const panelId = `${useId().replaceAll(":", "")}-menubar-panel`;
    const [panelNode, setPanelNode] = useState(null);
    // One panel for the whole bar: moving to the neighbouring menu changes what it shows without closing and reopening.
    const shownId = useRetained(effectiveOpenId !== null, effectiveOpenId);
    const shownMenu = descriptor.menus.find((menu) => menu.id === shownId);
    const openLabelRef = useMemo(() => ({ get current() { return shownId === null ? null : labelRefs.current.get(shownId) ?? null; } }), [shownId]);
    const panelPosition = useAnchoredPopup(openLabelRef, panelNode, { gap: 0, zIndex: layer.dropdown });
    const itemId = (index) => `${panelId}-${shownId}-item-${index}`;
    const activeItemId = effectiveOpenId !== null && openItems.length > 0 ? itemId(resolvedItemIndex) : undefined;
    const placed = panelPosition.style.visibility === "visible";
    // One panel serves every menu: the next one starts at its own top.
    useLayoutEffect(() => { if (panelNode)
        panelNode.scrollTop = 0; }, [panelNode, shownId]);
    const { pointedAt, followKey } = useActiveRowInView(activeItemId, placed);
    const theme = useOptionalHjmTheme();
    const { visible: panelVisible, setNode: setMotionNode } = useOverlayMotion(effectiveOpenId !== null, {
        kind: "menu", reduced: theme?.environment.reducedMotion, ready: panelPosition.style.visibility === "visible",
    });
    const setPanelRef = useCallback((node) => { setPanelNode(node); setMotionNode(node); }, [setMotionNode]);
    useLayoutEffect(() => { if (panelNode)
        setPopupOrigin(panelNode, () => openLabelRef.current); }, [panelNode, openLabelRef]);
    const typeahead = useRef({ value: "", time: 0 });
    useEffect(() => { typeahead.current = { value: "", time: 0 }; }, [effectiveOpenId]);
    useEffect(() => {
        if (openId === null)
            return;
        const onPointerDown = (event) => {
            if (event.target instanceof Node && (rootRef.current?.contains(event.target) || panelNode?.contains(event.target)))
                return;
            setOpenId(null);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [openId, panelNode, setOpenId]);
    const focusLabel = (id, options) => {
        setFocusedId(id);
        labelRefs.current.get(id)?.focus(options);
    };
    // Screen readers follow focus, and a label cannot carry `aria-activedescendant`: while a menu is open its panel holds
    // focus and names the chosen item, as ContextMenu's does. Focus elsewhere on the page is never taken.
    useLayoutEffect(() => {
        if (!panelNode)
            return;
        if (effectiveOpenId !== null) {
            if (placed && rootRef.current?.contains(document.activeElement))
                panelNode.focus({ preventScroll: true });
            return;
        }
        if (!panelNode.contains(document.activeElement))
            return;
        const origin = enabledMenus.some((menu) => menu.id === shownId) ? shownId : resolvedFocusedId;
        // Closed from outside: the reader may have scrolled the bar away, and a page that jumps back to it moves the press
        // that closed the menu off its target. The keys below bring the label into view themselves.
        if (origin === undefined || origin === null)
            rootRef.current?.focus({ preventScroll: true });
        else
            focusLabel(origin, { preventScroll: true });
    }, [panelNode, placed, effectiveOpenId]);
    const goTo = (id) => {
        if (effectiveOpenId === null) {
            focusLabel(id);
            return;
        }
        // Left/right while a menu is open moves to the neighbour already open, which
        // is the whole reason this is a bar and not three independent Menus.
        setFocusedId(id);
        setOpenId(id);
        setActiveItemIndex(0);
    };
    const move = (direction) => goTo(resolveMenubarNavigation(descriptor, effectiveOpenId ?? resolvedFocusedId ?? focusedId, direction));
    return (_jsxs("div", { ref: rootRef, role: "menubar", tabIndex: enabledMenus.length === 0 ? 0 : undefined, "aria-label": descriptor.accessibilityLabel, className: classNames("hjm-menubar", className), style: { ...layoutStyle,
            "--hjm-menubar-min-height": `${menubarRecipe.minHeight}px`,
            "--hjm-menubar-gap": `${menubarRecipe.gap}px`,
            "--hjm-menubar-padding": `${menubarRecipe.paddingHorizontal}px`,
            "--hjm-menubar-label-padding": `${menubarRecipe.label.paddingHorizontal}px`,
            // Consume the label sm role through CSS inheritance, retaining standalone recipe geometry.
            "--hjm-menubar-label-radius": `var(--hjm-radius-sm, ${menubarRecipe.label.radius}px)`,
        }, onKeyDown: (event) => {
            if (resolvedFocusedId === undefined)
                return;
            // Enter and Space act with any modifier, as they do on the buttons of Menu.
            const activates = event.key === "Enter" || event.key === " ";
            if (!activates && event.key !== "Escape" && event.key !== "Tab" && isBrowserChord(event))
                return;
            const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
            if (event.key === "ArrowRight") {
                event.preventDefault();
                move(rtl ? "previous" : "next");
                return;
            }
            if (event.key === "ArrowLeft") {
                event.preventDefault();
                move(rtl ? "next" : "previous");
                return;
            }
            if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                // In an open menu these reach its own ends, as in Menu and ContextMenu; the arrows move between menus.
                if (effectiveOpenId !== null) {
                    setActiveItemIndex(event.key === "Home" ? 0 : Math.max(openItems.length - 1, 0));
                    followKey();
                    return;
                }
                const target = (event.key === "Home" ? enabledMenus[0] : enabledMenus.at(-1))?.id;
                if (target !== undefined)
                    goTo(target);
                return;
            }
            if (event.key === "Escape" && effectiveOpenId !== null) {
                event.preventDefault();
                setOpenId(null);
                focusLabel(effectiveOpenId);
                return;
            }
            if (event.key === "Tab" && effectiveOpenId !== null) {
                // The panel is portalled to the end of the page; the browser takes the step from the bar instead.
                // A modal at its last or first stop has already taken it.
                if (!event.defaultPrevented)
                    focusLabel(effectiveOpenId);
                setOpenId(null);
                return;
            }
            if (effectiveOpenId === null) {
                if (event.key === "ArrowDown" || event.key === "ArrowUp" || activates) {
                    event.preventDefault();
                    const items = enabledMenus.find((menu) => menu.id === resolvedFocusedId)?.items.filter((item) => item.disabled !== true) ?? [];
                    setOpenId(resolvedFocusedId);
                    // ↑ enters at the end, as on Menu's trigger.
                    setActiveItemIndex(event.key === "ArrowUp" ? Math.max(items.length - 1, 0) : 0);
                }
                return;
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setActiveItemIndex((previous) => {
                    const next = event.key === "ArrowDown" ? previous + 1 : previous - 1;
                    return (next + openItems.length) % Math.max(openItems.length, 1);
                });
                followKey();
                return;
            }
            if (event.key.length === 1 && !activates) {
                const result = resolveMenuTypeahead(openItems, resolvedItemIndex, event.key, typeahead.current, Date.now());
                typeahead.current = result.state;
                if (result.index !== undefined) {
                    event.preventDefault();
                    setActiveItemIndex(result.index);
                    followKey();
                }
                return;
            }
            if (activates) {
                event.preventDefault();
                const item = openItems[resolvedItemIndex];
                if (item) {
                    onAction(item.id, effectiveOpenId);
                    // Activation runs an action and leaves nothing selected — unlike Tabs.
                    setOpenId(null);
                    focusLabel(effectiveOpenId);
                }
            }
        }, children: [descriptor.menus.map((menu) => {
                const open = menu.id === effectiveOpenId;
                return (_jsx("div", { className: "hjm-menubar__menu", children: _jsx("button", { type: "button", ref: (node) => { if (node)
                            labelRefs.current.set(menu.id, node);
                        else
                            labelRefs.current.delete(menu.id); }, role: "menuitem", "aria-haspopup": "menu", "aria-expanded": open, "aria-controls": open ? panelId : undefined, disabled: menu.disabled, tabIndex: menu.id === resolvedFocusedId ? 0 : -1, onFocus: (event) => {
                            focusedNode.current = event.currentTarget;
                            const from = event.relatedTarget;
                            const entered = !(from instanceof Node) || (!rootRef.current?.contains(from) && !panelNode?.contains(from));
                            if (entered && effectiveOpenId !== null && placed && panelNode) {
                                // Opened before the reader came: focus belongs to the open menu's panel, or Enter on this label would run
                                // an item of another menu.
                                setFocusedId(effectiveOpenId);
                                panelNode.focus({ preventScroll: true });
                                return;
                            }
                            setFocusedId(menu.id);
                        }, "data-open": open || undefined, className: "hjm-menubar__label", onClick: (event) => {
                            // Safari does not focus a clicked button; the panel takes focus from the bar.
                            event.currentTarget.focus();
                            setFocusedId(menu.id);
                            setOpenId(open ? null : menu.id);
                            setActiveItemIndex(0);
                        }, onMouseEnter: () => {
                            // Once one menu is open, hovering the bar switches menus — the
                            // desktop convention; with nothing open, hover opens nothing.
                            if (effectiveOpenId !== null && menu.disabled !== true) {
                                setOpenId(menu.id);
                                setFocusedId(menu.id);
                                setActiveItemIndex(0);
                            }
                        }, children: menu.label }) }, menu.id));
            }), panelVisible && shownMenu ? (_jsx(AnchoredPortal, { anchorRef: openLabelRef, ssrFallback: "inline", children: _jsx("div", { ref: setPanelRef, id: panelId, role: "menu", tabIndex: -1, "aria-activedescendant": activeItemId, ...exitingProps(effectiveOpenId !== null), "aria-label": shownMenu.label, className: "hjm-menubar__panel", "data-placement": panelPosition.placement, style: panelPosition.style, children: shownMenu.items.map((item) => {
                        // Popup positioning can cause mouseenter under a stationary
                        // cursor. Only movement should replace a keyboard choice.
                        const index = openItems.findIndex((candidate) => candidate.id === item.id);
                        return (_jsxs("div", { id: index >= 0 ? itemId(index) : undefined, role: "menuitem", "aria-disabled": item.disabled || undefined, "data-active": index === resolvedItemIndex && item.disabled !== true ? "" : undefined, "data-tone": item.tone, className: "hjm-menubar__item hjm-selection-row", onMouseMove: (event) => { if (index >= 0 && pointedAt(event, itemId(index)))
                                setActiveItemIndex(index); }, onClick: () => {
                                if (item.disabled)
                                    return;
                                onAction(item.id, shownMenu.id);
                                setOpenId(null);
                                focusLabel(shownMenu.id);
                            }, children: [_jsx("span", { children: item.label }), item.shortcut ? _jsx("kbd", { className: "hjm-menubar__shortcut", children: item.shortcut }) : null] }, item.id));
                    }) }) })) : null] }));
}
//# sourceMappingURL=menubar.js.map
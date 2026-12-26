"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isBrowserChord } from "./internal/key-chord.js";
import { resolveSwipeTabIndicator, resolveTabIndicator, resolveTabsAppearance } from "@hjmds/design-contracts/gooey-navigation";
import { springTiming } from "./internal/motion.js";
import { getTabNavigationIntent, getTabNavigationTarget, resolveInitialTabValue, tabsBehaviorDefaults, } from "@hjmds/design-contracts/behaviors";
import { iconRecipe, tabsRecipe, } from "@hjmds/design-contracts/recipes";
import { forwardRef, useEffect, useLayoutEffect, useId, useRef, useState, } from "react";
import { classNames, useControllableState } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
function validateItems(items) {
    const ids = new Set();
    for (const item of items) {
        if (item.id.trim().length === 0)
            throw new TypeError("Tabs item id must not be empty");
        if (ids.has(item.id))
            throw new TypeError(`Duplicate Tabs item id: ${item.id}`);
        ids.add(item.id);
    }
    if (!items.some((item) => !item.disabled)) {
        throw new TypeError("Tabs requires at least one enabled item");
    }
}
const panelFocusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
].join(",");
function TabPanelHost({ id, labelledBy, selected, dynamic, children, className, ...props }) {
    const ref = useRef(null);
    const [hasFocusableContent, setHasFocusableContent] = useState(false);
    useEffect(() => {
        setHasFocusableContent(ref.current?.querySelector(panelFocusableSelector) !== null);
    }, [children]);
    return (_jsx("div", { ...props, ref: ref, id: id, role: "tabpanel", className: classNames("hjm-tabs__panel", className), "aria-labelledby": labelledBy, tabIndex: selected && !hasFocusableContent ? 0 : undefined, hidden: !selected, inert: selected ? undefined : true, "data-state": selected ? "active" : "inactive", "data-panel-mode": dynamic ? "dynamic" : "keyed", children: children }));
}
function encodedTabId(value) {
    return encodeURIComponent(value);
}
export function getTabId(tabsId, value) {
    return `${tabsId}-tab-${encodedTabId(value)}`;
}
export function getTabPanelId(tabsId, value, mode = "keyed") {
    return mode === "dynamic"
        ? `${tabsId}-panel`
        : `${tabsId}-panel-${encodedTabId(value)}`;
}
export function getDynamicTabPanelId(tabsId) {
    return getTabPanelId(tabsId, "", "dynamic");
}
/** External panel host for products that keep routing, query, or scroll state outside Tabs. */
export function TabPanel(props) {
    const { tabsId, activeValue, children } = props;
    const dynamic = props.mode === "dynamic";
    const value = dynamic ? activeValue : props.value;
    const selected = value === activeValue;
    const mountPolicy = dynamic ? "active" : props.mountPolicy ?? tabsBehaviorDefaults.mountPolicy;
    let hostProps;
    if (props.mode === "dynamic") {
        const { tabsId: _tabsId, activeValue: _activeValue, children: _children, mode: _mode, layoutStyle, ...htmlProps } = props;
        hostProps = { ...htmlProps, style: { ...htmlProps.style, ...layoutStyle } };
    }
    else {
        const { tabsId: _tabsId, activeValue: _activeValue, children: _children, mode: _mode, value: _value, mountPolicy: _mountPolicy, layoutStyle, ...htmlProps } = props;
        hostProps = { ...htmlProps, style: { ...htmlProps.style, ...layoutStyle } };
    }
    const [visited, setVisited] = useState(selected);
    useEffect(() => {
        if (selected)
            setVisited(true);
    }, [selected]);
    const mounted = dynamic ||
        selected ||
        mountPolicy === "always" ||
        (mountPolicy === "visited" && visited);
    if (!mounted)
        return null;
    return (_jsx(TabPanelHost, { ...hostProps, id: getTabPanelId(tabsId, value, dynamic ? "dynamic" : "keyed"), labelledBy: getTabId(tabsId, dynamic ? activeValue : value), selected: selected, dynamic: dynamic, children: children }));
}
/** Draws nothing while `items` is empty: a list still on its way or emptied by its reader must not take the page down. */
export const Tabs = forwardRef(function Tabs(props, ref) {
    return props.items.length === 0 ? null : _jsx(FilledTabs, { ...props, ref: ref });
});
const FilledTabs = forwardRef(function FilledTabs(props, ref) {
    const { label, items, activationMode = tabsBehaviorDefaults.activationMode, mountPolicy = tabsBehaviorDefaults.mountPolicy, panelMode = tabsBehaviorDefaults.panelMode, appearance: suppliedAppearance, swipePosition, orientation = tabsBehaviorDefaults.orientation, direction: directionProp, loop = tabsBehaviorDefaults.loop, size = tabsRecipe.defaults.size, layout = tabsRecipe.defaults.layout, overflow = tabsRecipe.defaults.overflow, indicator = tabsRecipe.defaults.indicator, renderPanels = true, className, id, value: valueProp, defaultValue, onValueChange, layoutStyle, ...rest } = props;
    validateItems(items);
    if (label.trim().length === 0)
        throw new TypeError("Tabs label must not be empty");
    if (!(indicator in tabsRecipe.indicators))
        throw new TypeError(`Unsupported Tabs indicator: ${String(indicator)}`);
    if (panelMode === "dynamic" && mountPolicy !== "active") {
        throw new TypeError("Tabs dynamic panelMode requires active mountPolicy");
    }
    const descriptors = items.map((item) => ({
        id: item.id,
        label: item.id,
        ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
    const initialValueRef = useRef(null);
    if (initialValueRef.current === null) {
        const resolved = resolveInitialTabValue(descriptors, defaultValue);
        if (resolved === undefined)
            throw new TypeError("Tabs requires an enabled item");
        initialValueRef.current = { value: resolved };
    }
    const initialValue = initialValueRef.current.value;
    const collectionFallback = items.find((item) => !item.disabled)?.id;
    if (collectionFallback === undefined)
        throw new TypeError("Tabs requires an enabled item");
    const [storedValue, setValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue: initialValue,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const controlled = valueProp !== undefined;
    const storedSelectionIsValid = items.some((item) => item.id === storedValue && !item.disabled);
    if (controlled && !storedSelectionIsValid) {
        throw new RangeError(`Tabs value must identify an enabled item: ${storedValue}`);
    }
    const value = storedSelectionIsValid ? storedValue : collectionFallback;
    const [focusValue, setFocusValue] = useState(value);
    const resolvedFocusValue = items.some((item) => item.id === focusValue && !item.disabled)
        ? focusValue
        : value;
    const [visited, setVisited] = useState(() => new Set([value]));
    const tabRefs = useRef(new Map());
    const focusedTabRef = useRef(null);
    const stripDrag = useRef(null);
    const suppressDragClick = useRef(false);
    const itemOrder = JSON.stringify(items.map(item => item.id));
    const theme = useOptionalHjmTheme();
    const direction = directionProp ?? theme?.environment.direction ?? tabsBehaviorDefaults.direction;
    // Native touch scrolling already works; mouse dragging needs an explicit path
    // so narrow desktop previews can reach the same offscreen tabs without selecting them.
    useLayoutEffect(() => {
        if (overflow !== "scroll" || orientation !== "horizontal")
            return;
        const tab = tabRefs.current.get(value);
        const list = tab?.parentElement;
        if (!tab || !list)
            return;
        const reveal = () => {
            const rect = tab.getBoundingClientRect(), viewport = list.getBoundingClientRect();
            if (rect.left < viewport.left)
                list.scrollLeft += rect.left - viewport.left;
            else if (rect.right > viewport.right)
                list.scrollLeft += rect.right - viewport.right;
        };
        reveal();
        // Responsive widths and translated labels can hide an unchanged selection.
        // Adjust only the rail, preserving page scroll and deliberate manual browsing.
        const observer = new ResizeObserver(reveal);
        observer.observe(list);
        for (const node of tabRefs.current.values())
            observer.observe(node);
        return () => observer.disconnect();
    }, [value, overflow, orientation, itemOrder, direction]);
    const generatedId = useId().replaceAll(":", "");
    const baseId = id ?? `hjm-${generatedId}`;
    const appearance = resolveTabsAppearance(suppliedAppearance, theme?.designProfile?.interactions.selectionMotion, orientation);
    const movingIndicator = appearance !== "standard" || (orientation === "horizontal" && swipePosition !== undefined);
    // Recreated label/panel elements must not cancel motion on unrelated draft edits;
    // resize observation covers their geometry, while stable IDs detect reordering.
    const indicatorRef = useRef(null);
    const previousIndicator = useRef(null);
    const interruptedIndicator = useRef(null);
    useLayoutEffect(() => {
        const indicator = indicatorRef.current;
        const tab = tabRefs.current.get(value);
        if (swipePosition || appearance === "standard" || !indicator || !tab) {
            previousIndicator.current = null;
            interruptedIndicator.current = null;
            return;
        }
        let animation;
        const sample = () => {
            const style = getComputedStyle(indicator);
            const rect = { x: Number.parseFloat(style.left), width: Number.parseFloat(style.width) };
            return Number.isFinite(rect.x) && Number.isFinite(rect.width) && rect.width > 0 ? rect : null;
        };
        const place = (animate) => {
            const current = (animation?.playState === "running" || animation?.playState === "paused") ? sample() : interruptedIndicator.current;
            interruptedIndicator.current = null;
            animation?.cancel();
            const rect = { x: tab.offsetLeft, width: tab.offsetWidth };
            if (rect.width <= 0)
                return;
            indicator.style.left = `${rect.x}px`;
            indicator.style.width = `${rect.width}px`;
            const previous = previousIndicator.current;
            // A mark on its way takes a relayout (a late font, a resized row) as its new target; one at rest follows it at once.
            const from = current ?? (animate && previous && previous.value !== value ? previous.rect : null);
            if (from && !theme?.environment.reducedMotion && !document.hidden) {
                const recipe = resolveTabIndicator(from, rect, appearance);
                animation = indicator.animate(recipe.input.map((offset, index) => ({ offset, left: `${recipe.x[index]}px`, width: `${recipe.width[index]}px` })), "spring" in recipe ? springTiming(recipe.spring) : { duration: recipe.duration, easing: "ease-out" });
            }
            previousIndicator.current = { value, rect };
        };
        place(true);
        // Font loading, resizing and large text change measurements without changing selection.
        const observer = new ResizeObserver(() => {
            const previous = previousIndicator.current?.rect;
            if (previous?.x !== tab.offsetLeft || previous.width !== tab.offsetWidth)
                place(false);
        });
        const list = tab.parentElement;
        for (const child of list.children)
            if (child !== indicator)
                observer.observe(child);
        const visibility = () => { if (document.hidden)
            animation?.cancel(); };
        document.addEventListener("visibilitychange", visibility);
        // RTL fitted lists can shift x even when tab widths do not change.
        observer.observe(list);
        return () => {
            interruptedIndicator.current = (animation?.playState === "running" || animation?.playState === "paused") ? sample() : null;
            animation?.cancel();
            observer.disconnect();
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [movingIndicator, appearance, value, itemOrder, direction, theme?.environment.reducedMotion, swipePosition]);
    useLayoutEffect(() => {
        if (!swipePosition || orientation !== "horizontal")
            return;
        const indicator = indicatorRef.current;
        if (!indicator)
            return;
        const place = (position = swipePosition.get()) => {
            const rect = resolveSwipeTabIndicator(items.map(item => { const tab = tabRefs.current.get(item.id); return tab ? { x: tab.offsetLeft, width: tab.offsetWidth } : undefined; }), position);
            if (!rect)
                return;
            indicator.style.left = `${rect.x}px`;
            indicator.style.width = `${rect.width}px`;
        };
        place();
        const unsubscribe = swipePosition.subscribe(place);
        const observer = new ResizeObserver(() => place());
        for (const tab of tabRefs.current.values())
            observer.observe(tab);
        // RTL natural-width lists can move physical x when only the list width changes.
        const list = indicator.parentElement;
        if (list)
            observer.observe(list);
        return () => { unsubscribe(); observer.disconnect(); };
    }, [swipePosition, itemOrder, orientation, direction]);
    useEffect(() => {
        if (!controlled && !storedSelectionIsValid)
            setValue(collectionFallback);
    }, [collectionFallback, controlled, setValue, storedSelectionIsValid]);
    useLayoutEffect(() => {
        if (!items.some((item) => item.id === focusValue && !item.disabled)) {
            setFocusValue(value);
            // Collection updates can remove the actual focused host; roving tabindex alone cannot restore keyboard position.
            const previous = focusedTabRef.current;
            if (previous && (document.activeElement === previous || document.activeElement === document.body)) {
                tabRefs.current.get(value)?.focus();
            }
        }
    }, [focusValue, items, value]);
    useEffect(() => {
        setVisited((current) => {
            const known = new Set(items.map((item) => item.id));
            const next = new Set([...current].filter((id) => known.has(id)));
            next.add(value);
            if (next.size === current.size &&
                [...next].every((id) => current.has(id)))
                return current;
            return next;
        });
    }, [items, value]);
    const focusItem = (id) => {
        setFocusValue(id);
        if (activationMode === "automatic")
            setValue(id);
        queueMicrotask(() => {
            const node = tabRefs.current.get(id);
            if (!node)
                return;
            node.focus();
            // The tab strip is horizontally scrollable; keyboard focus must bring an offscreen roving tab into view.
            // `auto` preserves the consumer's scroll behavior, while `instant` prevents CSS smooth scrolling under reduced motion.
            node.scrollIntoView({
                block: "nearest",
                inline: "nearest",
                behavior: theme?.environment.reducedMotion ? "instant" : "auto",
            });
        });
    };
    const handleKeyDown = (event, id) => {
        if (isBrowserChord(event))
            return;
        const intent = getTabNavigationIntent(event.key === " " ? "Space" : event.key, orientation, direction);
        if (intent !== undefined) {
            const target = getTabNavigationTarget(descriptors, id, intent, loop);
            if (target !== undefined) {
                event.preventDefault();
                focusItem(target);
            }
            return;
        }
        if (activationMode === "manual" &&
            (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            setValue(id);
        }
    };
    const panelId = (value) => getTabPanelId(baseId, value, panelMode);
    return (_jsxs("div", { ...rest, style: { ...rest.style, ...layoutStyle }, ref: ref, id: baseId, className: classNames("hjm-tabs", className), "data-size": size, "data-layout": layout, "data-overflow": overflow, "data-appearance": appearance, "data-indicator": indicator, "data-indicator-motion": movingIndicator ? "moving" : "static", "data-orientation": orientation, "data-mount-policy": mountPolicy, "data-panel-mode": panelMode, "data-state": "ready", dir: direction, children: [_jsxs("div", { className: "hjm-tabs__list", onPointerDown: (event) => {
                    suppressDragClick.current = false;
                    if (event.pointerType !== "mouse" || event.button !== 0 || overflow !== "scroll" || orientation !== "horizontal")
                        return;
                    stripDrag.current = { pointer: event.pointerId, x: event.clientX, start: event.currentTarget.scrollLeft, moved: false };
                }, onPointerMove: (event) => {
                    const drag = stripDrag.current;
                    if (!drag || drag.pointer !== event.pointerId || event.buttons !== 1)
                        return;
                    const delta = event.clientX - drag.x;
                    if (!drag.moved && Math.abs(delta) < 5)
                        return;
                    drag.moved = true;
                    suppressDragClick.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    event.preventDefault();
                    event.currentTarget.scrollLeft = drag.start - delta;
                }, onPointerUp: (event) => {
                    stripDrag.current = null;
                    if (event.currentTarget.hasPointerCapture(event.pointerId))
                        event.currentTarget.releasePointerCapture(event.pointerId);
                }, onPointerCancel: () => { stripDrag.current = null; suppressDragClick.current = false; }, onLostPointerCapture: () => { stripDrag.current = null; }, onClickCapture: (event) => {
                    if (!suppressDragClick.current)
                        return;
                    suppressDragClick.current = false;
                    event.preventDefault();
                    event.stopPropagation();
                }, role: "tablist", "aria-label": label, "aria-orientation": orientation, children: [movingIndicator ? _jsx("span", { ref: indicatorRef, "aria-hidden": "true", className: classNames("hjm-tabs__indicator", appearance === "gooey" && "hjm-tabs__gooey"), style: appearance === "gooey" ? { height: tabsRecipe.gooeyIndicatorHeight } : undefined }) : null, items.map((item) => {
                        const selected = item.id === value;
                        const tabId = getTabId(baseId, item.id);
                        const leadingSize = iconRecipe.sizes[tabsRecipe.icon.glyph];
                        return (_jsxs("button", { ref: (node) => {
                                if (node)
                                    tabRefs.current.set(item.id, node);
                                else
                                    tabRefs.current.delete(item.id);
                            }, id: tabId, type: "button", role: "tab", className: "hjm-tabs__tab", "data-state": selected ? "selected" : "idle", "aria-selected": selected, "aria-controls": panelId(item.id), tabIndex: item.id === resolvedFocusValue ? 0 : -1, disabled: item.disabled, onClick: () => {
                                setFocusValue(item.id);
                                setValue(item.id);
                            }, onFocus: (event) => { focusedTabRef.current = event.currentTarget; setFocusValue(item.id); }, onKeyDown: (event) => handleKeyDown(event, item.id), children: [item.renderLeading ? (_jsx("span", { "aria-hidden": "true", className: "hjm-tabs__leading", children: item.renderLeading({
                                        selected,
                                        disabled: item.disabled ?? false,
                                        color: "currentColor",
                                        size: leadingSize,
                                    }) })) : null, item.label] }, item.id));
                    })] }), !renderPanels ? null : panelMode === "dynamic" ? (_jsx(TabPanelHost, { id: panelId(value), labelledBy: getTabId(baseId, value), selected: true, dynamic: true, children: items.find((item) => item.id === value)?.panel })) : items.map((item) => {
                const selected = item.id === value;
                const mounted = mountPolicy === "always" ||
                    (mountPolicy === "visited" && (visited.has(item.id) || selected)) ||
                    (mountPolicy === "active" && selected);
                return mounted ? (_jsx(TabPanelHost, { id: panelId(item.id), labelledBy: getTabId(baseId, item.id), selected: selected, dynamic: false, children: item.panel }, item.id)) : null;
            })] }));
});
//# sourceMappingURL=navigation.js.map
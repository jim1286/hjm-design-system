"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isBrowserChord } from "./internal/key-chord.js";
import { getNextSplitterValue, resolveSplitterBoundaryValue, resolveSplitterDragValue, resolveSplitterSeparatorOrientation, splitterDefaults, splitterRecipe, validateSplitterDescriptor, } from "@hjmds/design-contracts/components/splitter";
import { forwardRef, useCallback, useEffect, useRef, useState, } from "react";
import { classNames, composeRefs, useControllableState } from "./internal.js";
/*
  The value is a percentage of the root box: `min`/`max`/`step` stay in the
  product's own unit as the contract requires, but the pointer has to be turned
  into that unit somehow, and only a fraction of the container is meaningful
  without knowing the product's unit. Products that size in px pass min/max in
  px and read the same fraction back through their own formatting.
*/
function fractionFromPointer(root, axis, clientX, clientY) {
    const box = root.getBoundingClientRect();
    const horizontal = axis === "horizontal";
    const span = horizontal ? box.width : box.height;
    if (span === 0)
        return 0;
    const offset = horizontal ? clientX - box.left : clientY - box.top;
    // Logical, not physical: in RTL the primary pane starts at the right edge.
    const flipped = horizontal && getComputedStyle(root).direction === "rtl";
    return (flipped ? span - offset : offset) / span;
}
// Scrolling panes need a keyboard stop (axe scrollable-region-focusable), but only while they
// overflow: always-on tabIndex added two dead stops. Pane labels would need a breaking prop.
function useScrollableTabStop() {
    const [node, setNode] = useState(null);
    const [scrollable, setScrollable] = useState(false);
    useEffect(() => {
        if (!node)
            return;
        const measure = () => setScrollable(node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth);
        measure();
        if (typeof ResizeObserver === "undefined")
            return;
        // Content can grow without resizing the pane: watch children and mutations too.
        const resize = new ResizeObserver(measure);
        const observe = () => { resize.disconnect(); resize.observe(node); for (const child of node.children)
            resize.observe(child); };
        observe();
        const mutation = new MutationObserver(() => { observe(); measure(); });
        mutation.observe(node, { childList: true, subtree: true, characterData: true });
        return () => { resize.disconnect(); mutation.disconnect(); };
    }, [node]);
    return [scrollable, setNode];
}
export const Splitter = forwardRef(function Splitter({ label, min, max, step, axis = splitterDefaults.axis, value: controlledValue, defaultValue, onValueChange, onValueChangeEnd, getValueText, disabled = false, primaryPane, secondaryPane, className, layoutStyle, style, }, forwardedRef) {
    const [value, setValue] = useControllableState({
        ...(controlledValue === undefined ? {} : { value: controlledValue }),
        defaultValue: defaultValue ?? min,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const descriptor = {
        value,
        min,
        max,
        ...(step === undefined ? {} : { step }),
        axis,
        label,
        ...(getValueText === undefined ? {} : { valueText: getValueText(value) }),
    };
    validateSplitterDescriptor(descriptor);
    const rootRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    const drag = useRef(null);
    const currentValue = useRef(value);
    currentValue.current = value;
    const finishDrag = useCallback(() => {
        const session = drag.current;
        if (!session)
            return;
        // Release can synchronously produce lostpointercapture; retire ownership first.
        drag.current = null;
        setDragging(false);
        if (session.target.hasPointerCapture(session.pointerId))
            session.target.releasePointerCapture(session.pointerId);
        onValueChangeEnd?.(currentValue.current);
    }, [onValueChangeEnd]);
    useEffect(() => { if (disabled)
        finishDrag(); }, [disabled, finishDrag]);
    const commit = (next) => {
        if (next !== value)
            setValue(next);
        return next;
    };
    const onKeyDown = (event) => {
        if (disabled || isBrowserChord(event))
            return;
        const root = rootRef.current;
        const flipped = axis === "horizontal" && root !== null && getComputedStyle(root).direction === "rtl";
        const intent = arrowIntent(event.key, axis, flipped);
        const next = event.key === "Home" || event.key === "End"
            ? resolveSplitterBoundaryValue(descriptor, event.key === "Home" ? "min" : "max")
            : intent === undefined
                ? undefined
                : getNextSplitterValue(descriptor, intent);
        if (next === undefined)
            return;
        event.preventDefault();
        // Keyboard resize settles immediately: there is no drag to release, but an
        // owner persisting the size still needs the same end signal a drag gives.
        if (next === value)
            return;
        // Commit before notifying, never as the argument of an optional call:
        // `onValueChangeEnd?.(commit(next))` skips the argument entirely when no
        // handler is passed, so keyboard resize would silently do nothing.
        commit(next);
        // A step already at the boundary changes nothing, so it is not a settlement
        // — an owner persisting on every end would otherwise write a no-op.
        onValueChangeEnd?.(next);
    };
    const onPointerDown = (event) => {
        if (disabled || event.button !== 0 || drag.current)
            return;
        event.preventDefault();
        drag.current = { pointerId: event.pointerId, target: event.currentTarget };
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
    };
    const resize = (event) => {
        const root = rootRef.current;
        if (disabled || drag.current?.pointerId !== event.pointerId || !root)
            return;
        const fraction = fractionFromPointer(root, axis, event.clientX, event.clientY);
        commit(resolveSplitterDragValue(descriptor, min + fraction * (max - min)));
    };
    const endDrag = (event) => {
        if (drag.current?.pointerId === event.pointerId)
            finishDrag();
    };
    const [primaryScrollable, primaryPaneRef] = useScrollableTabStop();
    const [secondaryScrollable, secondaryPaneRef] = useScrollableTabStop();
    const fraction = max === min ? 0 : (value - min) / (max - min);
    return (_jsxs("div", { ref: composeRefs(rootRef, forwardedRef), className: classNames("hjm-splitter", className), "data-axis": axis, "data-dragging": dragging || undefined, style: { ...style, ...layoutStyle, "--hjm-splitter-primary": `${fraction * 100}%` }, children: [_jsx("div", { className: "hjm-splitter__frame", children: _jsx("div", { ref: primaryPaneRef, className: "hjm-splitter__pane", tabIndex: primaryScrollable ? 0 : undefined, "data-pane": "primary", children: primaryPane }) }), _jsx("div", { role: "separator", "aria-orientation": resolveSplitterSeparatorOrientation(axis), "aria-label": label, "aria-valuenow": value, "aria-valuemin": min, "aria-valuemax": max, "aria-valuetext": descriptor.valueText, "aria-disabled": disabled || undefined, tabIndex: disabled ? -1 : 0, className: "hjm-splitter__separator", style: { "--hjm-splitter-hit-target": `${splitterRecipe.separator.hitTarget}px`, "--hjm-splitter-thickness": `${splitterRecipe.separator.thickness}px` }, onKeyDown: onKeyDown, onPointerDown: onPointerDown, onPointerMove: resize, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag, children: _jsx("span", { className: "hjm-splitter__handle", "aria-hidden": "true" }) }), _jsx("div", { className: "hjm-splitter__frame", children: _jsx("div", { ref: secondaryPaneRef, className: "hjm-splitter__pane", tabIndex: secondaryScrollable ? 0 : undefined, "data-pane": "secondary", children: secondaryPane }) })] }));
});
function arrowIntent(key, axis, flipped) {
    // Only the axis the panes are arranged along resizes; the other pair of arrow
    // keys belongs to whatever the pane content does with them. `flipped` keeps the
    // keyboard on the same logical direction the drag uses: in RTL the primary pane
    // grows toward the left, so ArrowLeft is the increment.
    if (axis === "horizontal") {
        if (key === (flipped ? "ArrowLeft" : "ArrowRight"))
            return "increment";
        if (key === (flipped ? "ArrowRight" : "ArrowLeft"))
            return "decrement";
        return undefined;
    }
    if (key === "ArrowDown")
        return "increment";
    if (key === "ArrowUp")
        return "decrement";
    return undefined;
}
//# sourceMappingURL=splitter.js.map
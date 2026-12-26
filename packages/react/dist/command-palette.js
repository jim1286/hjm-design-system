"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { isTextChord } from "./internal/key-chord.js";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { canDismissCommandPalette, commandPaletteBehaviorDefaults, commandPaletteRecipe, validateCommandPaletteDescriptor, } from "@hjmds/design-contracts/components/command-palette";
import { getCollectionNavigationIntent, getCollectionNavigationTarget, isComboboxResultCurrent, } from "@hjmds/design-contracts/components/collection";
import { forwardRef, useEffect, useId, useMemo, useRef, useState, } from "react";
import { classNames, composeRefs } from "./internal.js";
import { getModalLayer, HjmPortal, renderTrigger, useModalFocus } from "./modal.js";
import { X } from "lucide";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// Local filter = Native Combobox substring rule; why not prefix/contracts:
// docs/command-palette.md "2026-10-06" (comments ship in dist byte budgets).
function resolveResults(source, query, queryState, emptyMessage) {
    const external = queryState?.filtering === "external";
    const needle = query.trim().toLocaleLowerCase();
    const keep = (item) => external || `${item.label} ${item.textValue}`.toLocaleLowerCase().includes(needle);
    const sections = (source.sections
        ? source.sections.map((section) => ({
            id: section.id,
            label: section.label,
            // validateCollection's precedence.
            name: section.accessibilityLabel?.trim() || section.label?.trim() || undefined,
            items: section.items.filter(keep),
        }))
        : [{ id: "__all", label: undefined, name: undefined, items: source.items.filter(keep) }]).filter((section) => section.items.length > 0);
    const items = sections.flatMap((section) => section.items);
    const asyncState = queryState?.asyncState ?? { status: "idle" };
    const status = asyncState.status !== "idle"
        ? { kind: asyncState.status, message: asyncState.message }
        : items.length > 0 || emptyMessage === undefined ? null : { kind: "empty", message: emptyMessage };
    return {
        sections,
        items,
        current: !external || isComboboxResultCurrent(queryState.queryValue, queryState.resultQuery),
        status,
    };
}
export const CommandPalette = forwardRef(function CommandPalette({ descriptor, source, query, onQueryChange, onActivate, onActivateAfterDismiss, queryState, dismissPolicy, open: openProp, defaultOpen, onOpenChange, trigger, renderLeading, portalContainer, className, }, forwardedRef) {
    validateCommandPaletteDescriptor(descriptor);
    const policy = { ...commandPaletteBehaviorDefaults, ...dismissPolicy };
    const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
    const open = openProp ?? internalOpen;
    const results = useMemo(() => resolveResults(source, query, queryState, descriptor.emptyMessage), [source, query, queryState, descriptor.emptyMessage]);
    // Stale external rows stay visible but inert, as in the Native Combobox.
    const enabled = results.current ? results.items.filter((item) => !item.disabled) : [];
    const [activeId, setActiveId] = useState(null);
    // The portal mounts the rows a commit after `open`.
    const [list, setList] = useState(null);
    const pendingActivation = useRef(null);
    const leaving = useRef(false);
    const contentRef = useRef(null);
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, { reduced: theme?.environment.reducedMotion });
    // Products clear the query as they close; the leaving list must not flash back to every command.
    const shown = useRetained(open, { query, results });
    const triggerRef = useRef(null);
    const inputRef = useRef(null);
    const id = `${useId().replaceAll(":", "")}-command-palette`;
    const active = enabled.find((item) => item.id === activeId) ?? enabled[0] ?? null;
    useEffect(() => {
        // A new query builds a new result list; the first enabled row becomes active
        // so Enter always has an unambiguous target. Only the query resets it: products
        // often pass `source`/`queryState` as inline objects, and keying on their
        // identity snapped the active row back to the first item on every render
        // (2026-10-06 usage-guide audit). A row that disappears from the results
        // already falls back to the first enabled row through `active` above.
        setActiveId(null);
    }, [query]);
    // Without a query to change, the command chosen last time stayed active out of sight and Enter ran it.
    useEffect(() => { if (open)
        setActiveId(null); }, [open]);
    const { pointedAt, followKey } = useActiveRowInView(open && active ? `${id}-${active.id}` : undefined, list !== null, active ? enabled.indexOf(active) : -1);
    const change = (next, reason) => {
        if (openProp === undefined)
            setInternalOpen(next);
        onOpenChange?.(next, { reason });
    };
    const requestClose = (reason) => {
        if (!canDismissCommandPalette(reason, policy))
            return;
        change(false, reason);
    };
    const activate = (itemId, reason) => {
        onActivate(itemId, reason);
        // Running a command always closes the palette — `activation` is a dismiss
        // reason no policy can veto — and the follow-up surface opens after that.
        pendingActivation.current = { itemId, reason };
        change(false, "activation");
    };
    useModalFocus({
        active: open,
        contentRef,
        initialFocusRef: inputRef,
        ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
        onEscape: () => requestClose("escape"),
    });
    useEffect(() => {
        // Reopening ends the wait for the exit too, as Menu's does: the choice belongs to the opening it was made in.
        const reopened = open && leaving.current;
        leaving.current = !open && visible;
        if ((visible && !reopened) || !pendingActivation.current)
            return;
        const { itemId, reason } = pendingActivation.current;
        pendingActivation.current = null;
        // A controlled owner may delay closing; wait for teardown and focus release.
        if (onActivateAfterDismiss)
            queueMicrotask(() => onActivateAfterDismiss(itemId, reason));
    }, [open, visible, onActivateAfterDismiss]);
    const onKeyDown = (event) => {
        // IME confirmation and candidate navigation belong to the text input.
        if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
            return;
        const intent = getCollectionNavigationIntent(event.key);
        if (intent) {
            // The caret and the selection of the typed text stay with the field.
            if (isTextChord(event))
                return;
            const target = getCollectionNavigationTarget({ items: enabled }, active?.id ?? null, intent, true);
            if (target === undefined)
                return;
            event.preventDefault();
            setActiveId(target);
            followKey();
            return;
        }
        if (event.key === "Enter" && active) {
            event.preventDefault();
            activate(active.id, "keyboard");
        }
    };
    const searchInput = (_jsx("input", { ref: inputRef, type: "text", role: "combobox", "aria-expanded": true, "aria-controls": `${id}-results`, "aria-activedescendant": active ? `${id}-${active.id}` : undefined, "aria-label": descriptor.accessibilityLabel, placeholder: descriptor.searchPlaceholder, className: "hjm-command-palette__search", value: shown.query, onChange: (event) => { if (list)
            list.scrollTop = 0; onQueryChange(event.target.value); }, onKeyDown: onKeyDown }));
    const renderedTrigger = trigger === undefined
        ? null
        : renderTrigger(trigger, triggerRef, open, id, "dialog", () => change(true, "trigger"));
    if (!visible)
        return renderedTrigger;
    return (_jsxs(_Fragment, { children: [renderedTrigger, _jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { ref: scrimRef, className: "hjm-overlay hjm-command-palette-positioner", "data-kind": "command-palette", "data-state": open ? "open" : "closed", style: { zIndex: getModalLayer(0) }, onMouseDown: (event) => { if (event.target === event.currentTarget)
                        requestClose("outside"); }, children: _jsxs("div", { ref: composeRefs(contentRef, forwardedRef, setMotionNode), id: id, role: "dialog", "aria-modal": open || undefined, ...exitingProps(open), "aria-label": descriptor.accessibilityLabel, "data-hjm-modal-content": "", className: classNames("hjm-command-palette", className), style: { maxInlineSize: commandPaletteRecipe.content.maxWidth, // Also the room left on a short screen: the overlay is fixed, so what runs past it cannot be reached.
                            maxBlockSize: `min(${commandPaletteRecipe.content.maxHeight}px, 100%)` }, children: [descriptor.closeLabel ? (_jsxs("div", { className: "hjm-command-palette__search-row", children: [searchInput, _jsx("button", { type: "button", className: "hjm-dialog__close hjm-command-palette__close", "aria-label": descriptor.closeLabel, onClick: () => requestClose("close-action"), children: _jsx(LucideGlyph, { node: X }) })] })) : searchInput, _jsxs("div", { ref: setList, id: `${id}-results`, role: "listbox", "aria-label": descriptor.accessibilityLabel, className: "hjm-command-palette__viewport", children: [shown.results.status === null ? null : (
                                    // Once for the whole list, never per section.
                                    _jsx("p", { className: "hjm-command-palette__state", "data-kind": shown.results.status.kind, role: shown.results.status.kind === "error" ? "alert" : "status", children: shown.results.status.message })), shown.results.sections.map((section) => (_jsxs("div", { className: "hjm-command-palette__section", ...(section.name === undefined ? { role: "presentation" } : { role: "group", "aria-label": section.name }), children: [section.label ? _jsx("p", { className: "hjm-command-palette__section-label", "aria-hidden": "true", children: section.label }) : null, section.items.map((item) => {
                                                // Positioning or filtering can enter a stationary cursor;
                                                // only mouse movement should override keyboard navigation.
                                                const inert = item.disabled === true || !results.current;
                                                return (_jsxs("div", { id: `${id}-${item.id}`, role: "option", "aria-selected": item.id === active?.id, "aria-disabled": inert || undefined, "data-active": item.id === active?.id || undefined, className: "hjm-command-palette__item hjm-selection-row", "data-tone": item.tone, 
                                                    // Focus stays in the search field; the command runs on the click, so a press can be taken back.
                                                    onMouseDown: (event) => event.preventDefault(), onClick: () => { if (!inert)
                                                        activate(item.id, "pointer"); }, onMouseMove: (event) => { if (!inert && pointedAt(event, `${id}-${item.id}`))
                                                        setActiveId(item.id); }, children: [renderLeading?.(item.id), _jsxs("span", { className: "hjm-command-palette__copy", children: [_jsx("span", { children: item.label }), item.description ? _jsx("span", { className: "hjm-command-palette__description", children: item.description }) : null] }), item.shortcut ? _jsx("kbd", { className: "hjm-command-palette__shortcut", children: item.shortcut }) : null] }, item.id));
                                            })] }, section.id)))] })] }) }) })] }));
});
//# sourceMappingURL=command-palette.js.map
"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveTypeaheadQuery } from "./menu-typeahead.js";
import { isBrowserChord, isDropDownChord } from "./internal/key-chord.js";
import { fieldGlyphSize } from "./internal/field-end.js";
import { exitingProps, useOverlayMotion } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { layer } from "@hjmds/design-contracts/foundations";
import { getCollectionNavigationIntent, getCollectionNavigationTarget, getCollectionTypeaheadMatch, reconcileSelectSelection, resolveCollectionItem, resolveSelectSelectedItem, validateCollection, } from "@hjmds/design-contracts/components/collection";
import { resolveControlAccessibleName, selectBehaviorDefaults, } from "@hjmds/design-contracts/behaviors";
import { iconRecipe, selectRecipe, menuRecipe, } from "@hjmds/design-contracts/recipes";
import { forwardRef, useCallback, useEffect, useId, useRef, useState, } from "react";
import { classNames, useControllableState } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup, } from "./portal.js";
import { FieldError } from "./internal/field-error.js";
import { FieldInsideStack, fieldInsideClass } from "./internal/field-inside.js";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { ChevronDown } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
const emptySelectionKey = Symbol("hjm-select-empty-selection");
function SelectInner(props, forwardedRef) {
    const { items, sections, label, accessibilityLabel, description, error, placeholder, emptySelectionLabel, asyncState = { status: "idle" }, selectedItem, disallowEmptySelection = selectBehaviorDefaults.disallowEmptySelection, loop = selectBehaviorDefaults.loop, busy = false, readOnly = false, size = selectRecipe.defaults.size, density = selectRecipe.defaults.density, align = "start", fieldClassName, layoutStyle, portalContainer, locale, renderLeading, renderOptionLeading, selectionMode = "single", selectedKeys, defaultSelectedKeys, onSelectedKeysChange, formatSelectedLabels, className, id: idProp, name, disabled = false, required = false, selectedKey: selectedKeyProp, defaultSelectedKey, onSelectionChange, open: openProp, defaultOpen = false, onOpenChange, onClick, onFocus, onBlur, onKeyDown, ...buttonProps } = props;
    const source = sections === undefined
        ? { items: items ?? [] }
        : { sections };
    validateCollection(source);
    const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Select");
    if (placeholder.trim().length === 0)
        throw new TypeError("Select placeholder must not be empty");
    if (emptySelectionLabel.trim().length === 0) {
        throw new TypeError("Select emptySelectionLabel must not be empty");
    }
    const flatItems = source.sections
        ? source.sections.flatMap((section) => section.items)
        : source.items;
    if (flatItems.length === 0 &&
        (asyncState.status === "idle" || asyncState.status === "loadingMore")) {
        throw new TypeError("Select requires options unless its async state is transient or empty");
    }
    const initialSelectionRef = useRef(null);
    if (initialSelectionRef.current === null) {
        initialSelectionRef.current = {
            value: reconcileSelectSelection(source, selectedKeyProp ?? defaultSelectedKey ?? null, {
                disallowEmptySelection,
                asyncState,
                ...(selectedItem === undefined ? {} : { selectedItem }),
            }),
        };
    }
    const [storedSelectedKey, setSelectedKey] = useControllableState({
        ...(selectedKeyProp === undefined ? {} : { value: selectedKeyProp }),
        defaultValue: initialSelectionRef.current.value,
        ...(onSelectionChange === undefined ? {} : { onChange: onSelectionChange }),
    });
    const reconciledSelectedKey = reconcileSelectSelection(source, storedSelectedKey, {
        disallowEmptySelection,
        asyncState,
        ...(selectedItem === undefined ? {} : { selectedItem }),
    });
    const reconciliationRequestRef = useRef(undefined);
    useEffect(() => {
        if (storedSelectedKey === reconciledSelectedKey) {
            reconciliationRequestRef.current = undefined;
            return;
        }
        const token = `${storedSelectedKey ?? "<empty>"}->${reconciledSelectedKey ?? "<empty>"}`;
        if (reconciliationRequestRef.current === token)
            return;
        reconciliationRequestRef.current = token;
        setSelectedKey(reconciledSelectedKey);
    }, [reconciledSelectedKey, setSelectedKey, storedSelectedKey]);
    const resolvedSelectedItem = resolveSelectSelectedItem(source, reconciledSelectedKey, selectedItem !== undefined && selectedItem.id === reconciledSelectedKey
        ? selectedItem
        : undefined);
    const multiple = selectionMode === "multiple";
    if (multiple && (selectedKeyProp !== undefined || defaultSelectedKey !== undefined)) {
        throw new TypeError("Select selectionMode=\"multiple\" uses selectedKeys, not selectedKey");
    }
    const [chosenKeys, setChosenKeys] = useControllableState({
        ...(selectedKeys === undefined ? {} : { value: selectedKeys }),
        defaultValue: defaultSelectedKeys ?? new Set(),
        ...(onSelectedKeysChange === undefined ? {} : { onChange: onSelectedKeysChange }),
    });
    // Collection order, not press order, so the trigger text stays stable as options toggle.
    const chosenItems = multiple ? flatItems.filter((item) => chosenKeys.has(item.id)) : [];
    const triggerText = multiple
        ? chosenItems.length === 0
            ? null
            : formatSelectedLabels?.(chosenItems) ?? chosenItems.map((item) => item.selectedLabel ?? item.label).join(", ")
        : resolvedSelectedItem?.selectedLabel ?? resolvedSelectedItem?.label ?? null;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const openControlled = openProp !== undefined;
    const open = openControlled ? openProp : internalOpen;
    const pendingOpenRequestRef = useRef(undefined);
    useEffect(() => {
        if (pendingOpenRequestRef.current === open)
            pendingOpenRequestRef.current = undefined;
    }, [open]);
    const changeOpen = useCallback((nextOpen, reason) => {
        if (nextOpen === open || pendingOpenRequestRef.current === nextOpen)
            return;
        pendingOpenRequestRef.current = nextOpen;
        if (!openControlled)
            setInternalOpen(nextOpen);
        onOpenChange?.(nextOpen, reason);
        if (openControlled && nextOpen) {
            queueMicrotask(() => {
                if (pendingOpenRequestRef.current === true) {
                    pendingOpenRequestRef.current = undefined;
                }
            });
        }
    }, [onOpenChange, open, openControlled]);
    useEffect(() => {
        // A field locked while open must stop presenting an actionable option list.
        if (open && (disabled || readOnly))
            changeOpen(false, "programmatic");
    }, [changeOpen, disabled, open, readOnly]);
    const generatedId = useId().replaceAll(":", "");
    const controlId = idProp ?? `hjm-select-${generatedId}`;
    const listboxId = `${controlId}-listbox`;
    const descriptionId = `${controlId}-description`;
    const errorId = `${controlId}-error`;
    const labelId = `${controlId}-label`;
    const optionId = (key) => `${controlId}-option-${flatItems.findIndex((item) => item.id === key)}`;
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const listboxRef = useRef(null);
    const [listboxNode, setListboxNode] = useState(null);
    const typeaheadRef = useRef({ value: "", time: 0 });
    const restoreFocusRef = useRef(false);
    const showOptions = asyncState.status === "idle" || asyncState.status === "loadingMore";
    // Multiple selection is empty when nothing is checked, so it has no separate empty entry.
    const emptySelectionAvailable = !multiple && !disallowEmptySelection && showOptions;
    const selectionItemInSource = resolveCollectionItem(source, reconciledSelectedKey);
    const initialHighlight = selectionItemInSource && !selectionItemInSource.disabled
        ? selectionItemInSource.id
        : reconciledSelectedKey === null && emptySelectionAvailable
            ? emptySelectionKey
            : getCollectionNavigationTarget(source, null, "first", loop) ?? null;
    const [highlightedKey, setHighlightedKey] = useState(initialHighlight);
    const highlightedItem = showOptions && highlightedKey !== emptySelectionKey
        ? resolveCollectionItem(source, highlightedKey)
        : null;
    const activeKey = highlightedItem && !highlightedItem.disabled
        ? highlightedItem.id
        : highlightedKey === emptySelectionKey && emptySelectionAvailable
            ? emptySelectionKey
            : null;
    const activeOptionId = activeKey === emptySelectionKey
        ? `${controlId}-option-empty`
        : activeKey === null
            ? undefined
            : optionId(activeKey);
    const popupPosition = useAnchoredPopup(triggerRef, listboxNode, {
        align,
        // Offset and edge padding come from selectRecipe.popover (2026-10-06 follow-up); the helper
        // default edge padding 16 disagreed with the recipe's collisionPadding 8.
        gap: selectRecipe.popover.sideOffset,
        viewportPadding: selectRecipe.popover.collisionPadding,
        matchAnchorWidth: true,
        zIndex: layer.dropdown,
    });
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode } = useOverlayMotion(open, {
        kind: "menu", reduced: theme?.environment.reducedMotion, ready: popupPosition.style.visibility === "visible",
    });
    const setListboxRef = useCallback((node) => {
        listboxRef.current = node;
        setListboxNode(node);
        setMotionNode(node);
    }, [setMotionNode]);
    useEffect(() => {
        if (!open) {
            if (restoreFocusRef.current) {
                restoreFocusRef.current = false;
                queueMicrotask(() => triggerRef.current?.focus());
            }
            return;
        }
        if (activeKey === null && showOptions)
            setHighlightedKey(initialHighlight);
    }, [activeKey, initialHighlight, open, showOptions]);
    const { pointedAt, followKey } = useActiveRowInView(open ? activeOptionId : undefined, popupPosition.style.visibility === "visible", showOptions);
    useEffect(() => {
        if (!open)
            return;
        const handlePointerDown = (event) => {
            if (event.target instanceof Node &&
                !rootRef.current?.contains(event.target) &&
                !listboxRef.current?.contains(event.target)) {
                changeOpen(false, "outside");
            }
        };
        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [changeOpen, open]);
    const openWithIntent = (intent = "first") => {
        if (disabled || busy || readOnly)
            return;
        const selectedInSource = resolveCollectionItem(source, reconciledSelectedKey);
        const target = selectedInSource && !selectedInSource.disabled
            ? selectedInSource.id
            : reconciledSelectedKey === null && emptySelectionAvailable
                ? emptySelectionKey
                // The empty-selection entry renders first in the listbox, so only the
                // "first" intent (Home/ArrowDown on a closed trigger) lands on it; "last"
                // (End/ArrowUp) must reach the last real option. The previous mapping sent
                // "last" to the empty entry, which contradicted DOM order. See issue #18.
                : intent === "first" && emptySelectionAvailable
                    ? emptySelectionKey
                    : getCollectionNavigationTarget(source, null, intent, loop) ?? null;
        setHighlightedKey(target);
        changeOpen(true, "keyboard");
    };
    const moveHighlight = (intent) => {
        const enabledKeys = flatItems
            .filter((item) => !item.disabled)
            .map((item) => item.id);
        const firstKey = enabledKeys[0];
        const lastKey = enabledKeys.at(-1);
        // Treat the empty-selection entry as the first row, matching DOM order. `loop`
        // only joins the two ends of the list: moving between the empty entry and the
        // first option is adjacency, not a wrap, so it stays loop-independent. The
        // previous code gated that "next" on `loop`, which trapped the arrow keys on the
        // empty entry for every Select using the defaults (disallowEmptySelection: false,
        // loop: false). See issue #18.
        if (emptySelectionAvailable) {
            if (intent === "first") {
                setHighlightedKey(emptySelectionKey);
                return;
            }
            if (activeKey === emptySelectionKey) {
                if (intent === "next") {
                    if (firstKey !== undefined)
                        setHighlightedKey(firstKey);
                    return;
                }
                if (intent === "previous") {
                    if (loop && lastKey !== undefined)
                        setHighlightedKey(lastKey);
                    return;
                }
                // intent === "last" falls through: the shared path picks the last option.
            }
            else {
                if (intent === "previous" && activeKey === firstKey) {
                    setHighlightedKey(emptySelectionKey);
                    return;
                }
                if (intent === "next" && activeKey === lastKey && loop) {
                    setHighlightedKey(emptySelectionKey);
                    return;
                }
            }
        }
        const target = getCollectionNavigationTarget(source, activeKey === emptySelectionKey ? null : activeKey, intent, loop);
        if (target !== undefined)
            setHighlightedKey(target);
    };
    const commit = (key) => {
        if (key === emptySelectionKey) {
            if (disabled || busy || readOnly || !emptySelectionAvailable)
                return;
            setSelectedKey(null);
            restoreFocusRef.current = true;
            changeOpen(false, "selection");
            return;
        }
        const item = resolveCollectionItem(source, key);
        if (!item ||
            item.disabled ||
            disabled ||
            busy ||
            readOnly ||
            asyncState.status === "loading")
            return;
        if (multiple) {
            const next = new Set(chosenKeys);
            if (next.has(key))
                next.delete(key);
            else
                next.add(key);
            setChosenKeys(next);
            return;
        }
        setSelectedKey(key);
        restoreFocusRef.current = true;
        changeOpen(false, "selection");
    };
    const runTypeahead = (key) => {
        const { state, query } = resolveTypeaheadQuery(key, typeaheadRef.current, Date.now(), locale);
        typeaheadRef.current = state;
        const match = getCollectionTypeaheadMatch(source, query, {
            startsAfterKey: activeKey === emptySelectionKey
                ? reconciledSelectedKey
                : activeKey ?? reconciledSelectedKey,
            ...(locale === undefined ? {} : { locale }),
        });
        if (match !== undefined) {
            setHighlightedKey(match);
            followKey();
            if (!open)
                changeOpen(true, "keyboard");
        }
    };
    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || disabled || busy || readOnly)
            return;
        const navigationIntent = getCollectionNavigationIntent(event.key);
        if (navigationIntent !== undefined) {
            if (isBrowserChord(event) && !isDropDownChord(event))
                return;
            event.preventDefault();
            if (!open) {
                openWithIntent(navigationIntent === "previous" || navigationIntent === "last"
                    ? "last"
                    : "first");
            }
            else {
                moveHighlight(navigationIntent);
                followKey();
            }
            return;
        }
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!open)
                openWithIntent();
            else if (activeKey !== null)
                commit(activeKey);
        }
        else if (event.key === "Escape" && open) {
            event.preventDefault();
            restoreFocusRef.current = true;
            changeOpen(false, "escape");
        }
        else if (event.key === "Tab" && open) {
            changeOpen(false, "blur");
        }
        else if (event.key.length === 1 &&
            event.key !== " " &&
            !isBrowserChord(event)) {
            event.preventDefault();
            runTypeahead(event.key);
        }
    };
    const handleBlur = (event) => {
        onBlur?.(event);
        if (event.defaultPrevented)
            return;
        queueMicrotask(() => {
            if (open &&
                document.activeElement instanceof Node &&
                !rootRef.current?.contains(document.activeElement) &&
                !listboxRef.current?.contains(document.activeElement))
                changeOpen(false, "blur");
        });
    };
    const describedBy = [description ? descriptionId : undefined, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
    const renderOption = (item) => {
        const selected = multiple ? chosenKeys.has(item.id) : item.id === reconciledSelectedKey;
        const active = item.id === activeKey;
        const leadingSize = iconRecipe.sizes[selectRecipe.optionLeading.glyph];
        const leading = renderOptionLeading?.(item, {
            selected,
            highlighted: active,
            disabled: item.disabled ?? false,
            color: "currentColor",
            size: leadingSize,
        });
        return (_jsxs("div", { id: optionId(item.id), role: "option", 
            // Shared selection treatments (selectionTreatmentContract): the chosen option is the trailing check only, and
            // `data-active` (keyboard candidate / pointer hover) draws the brand inset ring.
            className: "hjm-select__option hjm-selection-row", "aria-selected": selected, "aria-disabled": item.disabled || undefined, "data-state": item.disabled ? "disabled" : selected ? "selected" : "idle", "data-active": active || undefined, onMouseDown: (event) => event.preventDefault(), onMouseMove: (event) => { if (!item.disabled && pointedAt(event, optionId(item.id)))
                setHighlightedKey(item.id); }, onClick: () => commit(item.id), children: [leading ? (_jsx("span", { className: "hjm-select__option-leading", "aria-hidden": "true", children: leading })) : null, _jsxs("span", { className: "hjm-select__option-copy", children: [_jsx("span", { children: item.label }), item.description ? (_jsx("span", { className: "hjm-select__option-description", children: item.description })) : null] }), _jsx(ChosenMark, { selected: selected, className: "hjm-select__check" })] }, item.id));
    };
    const triggerLeadingSize = iconRecipe.sizes[selectRecipe.sizes[size].glyph];
    const triggerLeading = renderLeading?.(resolvedSelectedItem, {
        color: "currentColor",
        size: triggerLeadingSize,
    });
    const value = _jsx("span", { className: "hjm-select__value", "data-state": triggerText ? "selected" : "placeholder", children: triggerText ?? placeholder });
    return (_jsxs("div", { ref: rootRef, className: classNames("hjm-field hjm-select", fieldClassName), 
        // fieldRecipe.disabledScope fades label and trigger; the amount is selectRecipe.states,
        // which Native already read (Web used the frame default 0.6 until 2026-10-06).
        style: disabled
            ? { ...layoutStyle, "--hjm-field-disabled-opacity": selectRecipe.states.disabledOpacity }
            : layoutStyle, "data-state": disabled ? "disabled" : error ? "invalid" : open ? "focused" : "idle", "data-size": size, "data-density": density, "data-async-state": asyncState.status, "data-busy": busy || undefined, children: [_jsxs("div", { className: "hjm-select__anchor", children: [_jsxs("button", { ...buttonProps, ref: (node) => {
                            triggerRef.current = node;
                            if (typeof forwardedRef === "function")
                                forwardedRef(node);
                            else if (forwardedRef)
                                forwardedRef.current = node;
                        }, id: controlId, type: "button", role: "combobox", className: classNames("hjm-field__control hjm-select__trigger", label !== undefined && fieldInsideClass, className), disabled: disabled, "aria-disabled": busy || undefined, "aria-label": accessibilityLabel ?? (label === undefined ? accessibleName : undefined), "aria-labelledby": buttonProps["aria-labelledby"] ?? (accessibilityLabel === undefined && label !== undefined ? labelId : undefined), "aria-haspopup": "listbox", "aria-expanded": open, "aria-controls": open ? listboxId : undefined, "aria-activedescendant": open ? activeOptionId : undefined, "aria-busy": busy || asyncState.status === "loading" || asyncState.status === "loadingMore" || undefined, "data-busy": busy || undefined, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, "aria-readonly": readOnly || undefined, "aria-required": required || undefined, onFocus: onFocus, onBlur: handleBlur, onKeyDown: handleKeyDown, onClick: (event) => {
                            onClick?.(event);
                            if (event.defaultPrevented || disabled || busy || readOnly)
                                return;
                            if (open)
                                changeOpen(false, "trigger");
                            else
                                openWithIntent();
                        }, children: [triggerLeading ? (_jsx("span", { className: "hjm-select__leading", "aria-hidden": "true", children: triggerLeading })) : null, label === undefined ? value : _jsx(FieldInsideStack, { label: label, required: required, labelId: labelId, children: value }), busy ? (_jsx("span", { className: "hjm-select__busy-overlay", "aria-hidden": "true", children: _jsx("span", { className: "hjm-select__busy-indicator" }) })) : (_jsx("span", { className: "hjm-select__indicator", "aria-hidden": "true", children: _jsx(LucideGlyph, { node: ChevronDown, size: fieldGlyphSize }) }))] }), visible ? (_jsx(AnchoredPortal, { anchorRef: triggerRef, ssrFallback: "inline", ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsxs("div", { ref: setListboxRef, id: listboxId, role: "listbox", ...exitingProps(open), "aria-label": accessibleName, "aria-multiselectable": multiple || undefined, className: "hjm-select__listbox", "data-density": density, "data-placement": popupPosition.placement, "data-align": popupPosition.align, style: { ...popupPosition.style, "--hjm-anchored-row-height": `${menuRecipe.presentations.anchored.rowHeight}px` }, children: [asyncState.status !== "idle" ? (_jsx("div", { className: "hjm-select__message", role: asyncState.status === "error" ? "alert" : "status", children: asyncState.status === "loading" || asyncState.status === "loadingMore" ? _jsx("span", { className: "hjm-visually-hidden", children: asyncState.message }) : asyncState.message })) : null, emptySelectionAvailable ? (_jsx("div", { id: `${controlId}-option-empty`, role: "option", className: "hjm-select__option hjm-select__option--empty", "aria-selected": reconciledSelectedKey === null, "data-state": reconciledSelectedKey === null ? "selected" : "idle", "data-active": activeKey === emptySelectionKey || undefined, onMouseDown: (event) => event.preventDefault(), onMouseMove: (event) => { if (pointedAt(event, `${controlId}-option-empty`))
                                        setHighlightedKey(emptySelectionKey); }, onClick: () => commit(emptySelectionKey), children: emptySelectionLabel })) : null, showOptions ? (source.sections ? source.sections.map((section) => {
                                    const sectionLabelId = `${controlId}-section-${section.id}`;
                                    return (_jsxs("div", { role: "group", "aria-labelledby": section.label ? sectionLabelId : undefined, "aria-label": section.label ? undefined : section.accessibilityLabel, className: "hjm-select__section", children: [section.label ? (_jsx("div", { id: sectionLabelId, className: "hjm-select__section-label", children: section.label })) : null, section.items.map(renderOption)] }, section.id));
                                }) : source.items.map(renderOption)) : null] }) })) : null] }), description ? (_jsx("div", { id: descriptionId, className: "hjm-field__description", children: description })) : null, _jsx(FieldError, { id: errorId, error: error }), name ? multiple
                ? chosenItems.map((item) => _jsx("input", { type: "hidden", name: name, value: item.id }, item.id))
                : _jsx("input", { type: "hidden", name: name, value: reconciledSelectedKey ?? "" }) : null] }));
}
export const Select = forwardRef(SelectInner);
//# sourceMappingURL=select.js.map
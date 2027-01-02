import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { fieldActionOverhang, fieldFramePress, FieldInsideColumn, FieldMessage, NativeFieldFrame, fieldCaretProps, singleLineEditorLineHeight, useFieldControlFrame, webEditorReset } from "./internal/field-frame.js";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { formRecipe, } from "@hjmds/design-contracts/components/form";
import { comboboxBehaviorDefaults, resolveControlAccessibleName, } from "@hjmds/design-contracts/behaviors";
import { flattenCollectionItems, isComboboxResultCurrent, reconcileSelectSelection, resolveComboboxInputSync, resolveComboboxSelectedItem, resolveSelectSelectedItem, validateCollection, } from "@hjmds/design-contracts/components/collection";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { glyph, opacity as opacityToken, spacing, } from "@hjmds/design-contracts/foundations";
import { comboboxRecipe, selectRecipe, } from "@hjmds/design-contracts/recipes";
import { useImperativeHandle, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { ActivityIndicator, Pressable, ScrollView, TextInput, View, } from "react-native";
import { Button } from "./actions.js";
import { useControllableState } from "./internal/state.js";
import { Sheet } from "./overlays.js";
import { logicalTextAlign, minimumTargetStyle, resolveNativeFontStyle, resolveNativeTextScaleProps, } from "./internal/styles.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import X from "lucide-react-native/icons/x";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { FieldInvalidContext } from "./internal/slot-contexts.js";
import { resolveActiveRowStyle } from "./internal/selection-treatment.js";
// Sheet owns native teardown. Commit locale/navigation changes only after its exit completes.
function useAfterSheetDismiss(visible) {
    const pendingRef = useRef(null);
    // Reopened while closing: as Menu's, the choice that was closing it must not run under the open sheet or its next exit.
    useLayoutEffect(() => { if (visible)
        pendingRef.current = null; }, [visible]);
    return {
        queue(action) { pendingRef.current = action; },
        onDismiss({ left }) {
            const pending = pendingRef.current;
            pendingRef.current = null;
            if (pending)
                void pending(left === true);
        },
    };
}
// Preserve the collection API's reasons while the shared Sheet owns dismissal gestures.
function collectionDismissReason(reason) {
    return reason === "outside" ? "outside" : reason === "back" || reason === "escape" ? "escape" : "programmatic";
}
/** A renderer-neutral field frame for custom Native controls. */
export function Field({ label, children, description, error, required = false, disabled = false, layoutStyle, }) {
    const visibleLabel = `${label}${required ? " *" : ""}`;
    const hint = error ?? description;
    const controlProps = {
        accessibilityLabel: visibleLabel,
        ...(hint === undefined ? {} : { accessibilityHint: hint }),
        accessibilityState: { disabled },
    };
    return (
    // fieldRecipe.disabledScope: the frame fades the label. The control is the consumer's and is a direct
    // child (no wrapper View, see field-frame.tsx), so it dims itself from accessibilityState.disabled.
    _jsx(NativeFieldFrame, { label: label, required: required, groupControl: false, style: layoutStyle, ...(disabled ? { disabledOpacity: fieldRecipe.disabledOpacity } : {}), ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { description }), children: _jsx(FieldInvalidContext.Provider, { value: Boolean(error), children: typeof children === "function" ? children(controlProps) : children }) }));
}
/**
 * A Native submit boundary. Products retain ownership of values and validation;
 * this renderer only owns submit re-entrancy, feedback, and field rhythm.
 */
export function Form({ label, values, onSubmit, children, submitLabel, actions, ref, status, defaultStatus = "idle", onStatusChange, error, fallbackErrorMessage, disabled = false, density = "comfortable", firstInvalidFieldRef, layoutStyle, }) {
    const [submitStatus, setSubmitStatus] = useControllableState({
        ...(status === undefined ? {} : { value: status }),
        defaultValue: defaultStatus,
        ...(onStatusChange === undefined ? {} : { onChange: onStatusChange }),
    });
    const [internalError, setInternalError] = useState();
    const submittingRef = useRef(false);
    const mountedRef = useRef(true);
    const busy = submitStatus === "submitting";
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);
    const submit = async () => {
        if (disabled || busy || submittingRef.current)
            return;
        const invalidField = firstInvalidFieldRef?.current;
        if (invalidField) {
            // Field order and validity belong to the product; the renderer only executes the
            // selected target. Focusing the TextInput also opens the native keyboard, while
            // setAccessibilityFocus moves VoiceOver/TalkBack to that same field.
            invalidField.focus();
            focusAccessibleHost(invalidField);
            return;
        }
        submittingRef.current = true;
        setInternalError(undefined);
        setSubmitStatus("submitting");
        try {
            await onSubmit(values);
            if (mountedRef.current)
                setSubmitStatus("succeeded");
        }
        catch (caught) {
            if (mountedRef.current) {
                setInternalError(caught instanceof Error && caught.message.trim().length > 0
                    ? caught.message
                    : fallbackErrorMessage);
                setSubmitStatus("failed");
            }
        }
        finally {
            submittingRef.current = false;
        }
    };
    // Keyboard return and a sheet footer share validation/reentrancy instead of reimplementing submission.
    useImperativeHandle(ref, () => ({ submit }));
    return (_jsxs(View, { accessibilityLabel: label, accessibilityState: { busy, disabled }, style: [{ gap: formRecipe.density[density].fieldGap }, layoutStyle], children: [children, error ?? internalError ? (_jsx(View, { accessibilityLiveRegion: "assertive", accessibilityRole: "alert", children: _jsx(Text, { tone: "danger", children: error ?? internalError }) })) : null, actions !== undefined ? actions : _jsx(Button, { disabled: disabled, loading: busy, onPress: () => void submit(), children: submitLabel })] }));
}
/** Native adaptive Select with shared sections, async states, and teardown-safe commits. */
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Select({ label, accessibilityLabel, source: sourceProp, items, sections, selectedKey, defaultSelectedKey, onSelectionChange, selectedItem, disallowEmptySelection = false, selectionMode = "single", selectedKeys, defaultSelectedKeys, onSelectedKeysChange, formatSelectedLabels, open, defaultOpen = false, onOpenChange, placeholder, description, error, required = false, disabled = false, readOnly = false, busy = false, size = selectRecipe.defaults.size, density = selectRecipe.defaults.density, asyncState = { status: "idle" }, onRetry, retryLabel, readOnlyLabel, openHint, renderLeading, renderOptionLeading, onSelectionAfterDismiss, onDismiss, dismissLabel, optionsAccessibilityLabel, layoutStyle, ...modalProps }) {
    assertNoRemovedStyleProps("Select", modalProps, ["style"]);
    const providedSources = [sourceProp, items, sections].filter((candidate) => candidate !== undefined).length;
    if (providedSources !== 1) {
        throw new TypeError("Select requires exactly one of source, items, or sections");
    }
    const source = useMemo(() => {
        if (sourceProp)
            return sourceProp;
        if (sections)
            return { sections };
        if (items)
            return { items };
        return { items: items };
    }, [items, sections, sourceProp]);
    validateCollection(source);
    const collectionItems = flattenCollectionItems(source);
    if (collectionItems.length === 0 && asyncState.status === "idle") {
        throw new Error("Select requires an option or a non-idle asyncState");
    }
    const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Select");
    const theme = useHjmNativeTheme();
    const { environment, tokens } = theme;
    const requestedControlled = selectedKey;
    const requestedDefault = defaultSelectedKey ?? null;
    const [selected, setSelected] = useControllableState({
        ...(requestedControlled === undefined ? {} : { value: requestedControlled }),
        defaultValue: requestedDefault,
        onChange: (next) => {
            onSelectionChange?.(next);
        },
    });
    // A key the items no longer hold is drawn as no selection and reported through onSelectionChange, controlled or not,
    // as Web's Select does. It threw a RangeError until 2026-12-19: Utilverse QA round 30 (a book club rota, v1463) picked a member
    // from a list that left out those already in the order, saved, and the screen drew once more on the new record before
    // it went back; the picked member left the items with the controlled key still on it, and the whole screen died.
    const reconciledSelected = reconcileSelectSelection(source, selected, {
        disallowEmptySelection,
        asyncState,
        ...(selectedItem === undefined ? {} : { selectedItem }),
    });
    const reconciliationRequest = useRef(undefined);
    useEffect(() => {
        if (reconciledSelected === selected) {
            reconciliationRequest.current = undefined;
            return;
        }
        // Once per stale key: a parent that keeps passing it is not told again on every render.
        const token = `${String(selected)}->${String(reconciledSelected)}`;
        if (reconciliationRequest.current === token)
            return;
        reconciliationRequest.current = token;
        if (requestedControlled !== undefined && process.env.NODE_ENV !== "production") {
            console.warn(`Select: selectedKey ${String(selected)} is not among the items; drawn as ${reconciledSelected === null ? "no selection" : String(reconciledSelected)}`);
        }
        setSelected(reconciledSelected);
    }, [reconciledSelected, requestedControlled, selected, setSelected]);
    const resolvedSelectedItem = resolveSelectSelectedItem(source, reconciledSelected, selectedItem);
    const multiple = selectionMode === "multiple";
    if (multiple && (selectedKey !== undefined || defaultSelectedKey !== undefined)) {
        throw new TypeError("Select selectionMode=\"multiple\" uses selectedKeys, not selectedKey");
    }
    const [chosenKeys, setChosenKeys] = useControllableState({
        ...(selectedKeys === undefined ? {} : { value: selectedKeys }),
        defaultValue: defaultSelectedKeys ?? new Set(),
        onChange: (next) => {
            onSelectedKeysChange?.(next);
        },
    });
    // Collection order, not press order, so the trigger text stays stable as options toggle.
    const chosenItems = multiple ? collectionItems.filter((item) => chosenKeys.has(item.id)) : [];
    const triggerText = multiple
        ? chosenItems.length === 0
            ? null
            : formatSelectedLabels?.(chosenItems) ?? chosenItems.map((item) => item.selectedLabel ?? item.label).join(", ")
        : resolvedSelectedItem?.selectedLabel ?? resolvedSelectedItem?.label ?? null;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const visible = open ?? uncontrolledOpen;
    const requestOpen = useCallback((next, reason) => {
        if (next === visible)
            return;
        if (open === undefined)
            setUncontrolledOpen(next);
        onOpenChange?.(next, reason);
    }, [onOpenChange, open, visible]);
    const triggerRef = useRef(null);
    const optionRefs = useRef(new Map());
    const optionsScroll = useRef(null);
    const optionsContent = useRef(null);
    const optionViewport = useRef({ height: 0, contentHeight: 0, presented: false, positioned: false, measuring: false, epoch: 0 });
    useLayoutEffect(() => {
        const viewport = optionViewport.current;
        viewport.epoch += 1;
        viewport.presented = false;
        viewport.positioned = false;
        viewport.measuring = false;
    }, [visible]);
    const modalDismiss = useAfterSheetDismiss(visible);
    const sizeContract = selectRecipe.sizes[size];
    const densityContract = selectRecipe.density[density];
    const close = useCallback((reason, after) => {
        modalDismiss.queue(async (left) => {
            if (!left)
                focusAccessibleHost(triggerRef.current);
            onDismiss?.(reason);
            if (!left)
                await after?.();
        });
        requestOpen(false, reason);
    }, [modalDismiss, onDismiss, requestOpen]);
    useEffect(() => {
        if (visible && (disabled || readOnly))
            close("programmatic");
    }, [close, disabled, readOnly, visible]);
    const focusInitialOption = () => {
        const initialValue = (multiple ? chosenItems[0]?.id : reconciledSelected) ?? collectionItems.find((option) => !option.disabled)?.id;
        if (initialValue === undefined)
            return;
        const target = optionRefs.current.get(initialValue);
        focusAccessibleHost(target);
    };
    const revealInitialOption = () => {
        const viewport = optionViewport.current;
        const scroll = optionsScroll.current;
        const content = optionsContent.current;
        const key = (multiple ? chosenItems[0]?.id : reconciledSelected) ?? collectionItems.find(option => !option.disabled)?.id;
        const target = key === undefined ? undefined : optionRefs.current.get(key);
        if (!visible || !viewport.presented || viewport.positioned || viewport.measuring || !scroll || !content || !target || viewport.height <= 0 || viewport.contentHeight <= 0)
            return;
        // Accessibility focus does not scroll a native Select. Measure actual rows (including section headings and
        // wrapped descriptions) instead of estimating an index offset; late measurements must not move a reopened list.
        viewport.measuring = true;
        const epoch = viewport.epoch;
        target.measureLayout(content, (_left, top, _width, height) => {
            if (epoch !== viewport.epoch)
                return;
            viewport.measuring = false;
            viewport.positioned = true;
            scroll.scrollTo({ y: Math.max(0, Math.min(top - (viewport.height - height) / 2, viewport.contentHeight - viewport.height)), animated: false });
            focusInitialOption();
        });
    };
    const triggerFrame = useFieldControlFrame({ invalid: Boolean(error), minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal, inside: Boolean(label) });
    const leadingColor = resolveColorReference(selectRecipe.leading.color, theme.palette);
    const triggerLeading = renderLeading?.(resolvedSelectedItem, {
        placement: "trigger",
        selected: resolvedSelectedItem !== null,
        disabled: disabled || busy,
        color: leadingColor,
        size: glyph[sizeContract.glyph],
    });
    const renderOption = (option) => {
        const checked = multiple ? chosenKeys.has(option.id) : option.id === reconciledSelected;
        const optionDisabled = option.disabled === true || disabled || readOnly || busy;
        const optionLeading = renderOptionLeading?.(option, {
            placement: "option",
            selected: checked,
            disabled: optionDisabled,
            color: resolveColorReference(selectRecipe.optionLeading.color, theme.palette),
            size: glyph[selectRecipe.optionLeading.glyph],
        });
        return (_jsxs(Pressable, { ref: (node) => {
                if (node)
                    optionRefs.current.set(option.id, node);
                else
                    optionRefs.current.delete(option.id);
            }, accessibilityHint: option.description, accessibilityLabel: option.label, accessibilityRole: multiple ? "checkbox" : "radio", accessibilityState: { checked, disabled: optionDisabled }, disabled: optionDisabled, onPress: () => {
                if (multiple) {
                    const next = new Set(chosenKeys);
                    if (next.has(option.id))
                        next.delete(option.id);
                    else
                        next.add(option.id);
                    setChosenKeys(next);
                    return;
                }
                setSelected(option.id);
                close("selection", onSelectionAfterDismiss
                    ? () => onSelectionAfterDismiss(option.id)
                    : null);
            }, 
            // Shared selection treatments (selectionTreatmentContract): the chosen option is the trailing check only, with no
            // fill or weight change (2026-12-08); a press shows the `active` canvas fill.
            style: ({ pressed }) => [
                minimumTargetStyle,
                {
                    alignItems: "center",
                    ...resolveActiveRowStyle(theme.palette, pressed),
                    borderRadius: tokens.radius[densityContract.radius],
                    direction: environment.direction,
                    flexDirection: "row",
                    gap: densityContract.gap,
                    minHeight: densityContract.minHeight,
                    opacity: optionDisabled ? selectRecipe.states.disabledOpacity : 1,
                    paddingHorizontal: densityContract.paddingHorizontal,
                },
            ], children: [optionLeading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: optionLeading })) : null, _jsxs(View, { style: { flex: 1, gap: spacing.xxs, minWidth: 0 }, children: [_jsx(Text, { fontRole: "ui", style: {
                                color: resolveColorReference(densityContract.label.color, theme.palette),
                                fontWeight: selectRecipe.optionLabel.fontWeight,
                            }, variant: densityContract.label.textVariant, children: option.label }), option.description ? (_jsx(Text, { style: { color: resolveColorReference(densityContract.description.color, theme.palette) }, variant: densityContract.description.textVariant, children: option.description })) : null] }), _jsx(ChosenMark, { selected: checked })] }, option.id));
    };
    const collection = source.sections ? source.sections.map((section) => (_jsxs(View, { accessibilityLabel: section.accessibilityLabel ?? section.label, children: [section.label ? (_jsx(Text, { style: {
                    color: resolveColorReference(selectRecipe.sectionLabel.color, theme.palette),
                    paddingHorizontal: selectRecipe.sectionLabel.paddingHorizontal,
                    paddingVertical: selectRecipe.sectionLabel.paddingVertical,
                }, variant: selectRecipe.sectionLabel.textVariant, children: section.label })) : null, section.items.map(renderOption)] }, section.id))) : collectionItems.map(renderOption);
    const blockingState = asyncState.status === "loading" || asyncState.status === "error" || asyncState.status === "empty";
    const triggerValue = _jsx(Text, { fontRole: "ui", numberOfLines: multiple ? 1 : undefined, style: { ...(label ? {} : { flexGrow: 1, flexShrink: 1 }), ...(triggerText ? {} : { color: theme.colors.textSub }), opacity: busy ? 0 : 1 }, tone: triggerText ? "body" : "muted", variant: label ? fieldRecipe.inside.textVariant : sizeContract.textVariant, children: triggerText ?? placeholder });
    return (_jsxs(View, { style: [{ gap: spacing.xs }, layoutStyle], children: [_jsxs(Pressable, { ref: triggerRef, accessibilityLabel: accessibleName, accessibilityHint: readOnly ? readOnlyLabel : error ?? description ?? openHint, accessibilityRole: "combobox", accessibilityState: {
                    busy: busy || asyncState.status === "loading",
                    disabled: disabled || readOnly || busy,
                    expanded: visible,
                }, accessibilityValue: { text: multiple ? triggerText ?? placeholder : resolvedSelectedItem?.label ?? placeholder }, disabled: disabled || readOnly || busy, onPress: () => {
                    if (!readOnly)
                        requestOpen(!visible, "trigger");
                }, style: ({ pressed }) => [
                    minimumTargetStyle,
                    {
                        ...triggerFrame.style,
                        gap: selectRecipe.value.gap,
                        opacity: disabled ? selectRecipe.states.disabledOpacity : pressed && !busy ? opacityToken.pressed : 1,
                    },
                ], children: [triggerLeading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: { opacity: busy ? 0 : 1 }, children: triggerLeading })) : null, label ? _jsx(FieldInsideColumn, { label: label, color: triggerFrame.labelColor, required: required, intrinsic: true, children: triggerValue }) : triggerValue, _jsx(View, { accessible: false, style: { opacity: busy ? 0 : 1 }, children: _jsx(ChevronGlyph, { direction: "down", size: glyph.sm, color: theme.colors.textMuted }) }), busy ? _jsx(View, { pointerEvents: "none", style: { alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }, children: _jsx(ActivityIndicator, { size: glyph[selectRecipe.busyIndicator.glyph] }) }) : null, triggerFrame.ring] }), _jsx(FieldMessage, { ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { supportText: description }) }), _jsx(Sheet, { ...modalProps, open: visible, title: label ?? accessibleName, closeLabel: dismissLabel, onOpenChange: (next, detail) => { if (!next)
                    close(collectionDismissReason(detail.reason)); }, onDismissComplete: modalDismiss.onDismiss, onShow: () => {
                    optionViewport.current.presented = true;
                    revealInitialOption();
                    focusInitialOption();
                }, children: _jsx(View, { accessibilityLabel: optionsAccessibilityLabel ?? accessibleName, accessibilityRole: multiple ? "list" : "radiogroup", style: { flexShrink: 1 }, children: _jsx(SheetScrollView, { ref: optionsScroll, onLayout: event => { optionViewport.current.height = event.nativeEvent.layout.height; revealInitialOption(); }, onContentSizeChange: (_width, height) => { optionViewport.current.contentHeight = height; revealInitialOption(); }, children: _jsxs(View, { ref: optionsContent, collapsable: false, children: [blockingState ? (_jsxs(View, { accessibilityLabel: asyncState.status === "loading" ? asyncState.message : undefined, accessibilityRole: asyncState.status === "loading" ? "progressbar" : undefined, style: { alignItems: "center", gap: spacing.sm, justifyContent: "center", minHeight: selectRecipe.stateMessage.minHeight }, children: [asyncState.status === "loading" ? _jsx(ActivityIndicator, {}) : null, asyncState.status !== "loading" ? _jsx(Text, { accessibilityLiveRegion: "polite", accessibilityRole: asyncState.status === "error" ? "alert" : undefined, tone: asyncState.status === "error" ? "danger" : "muted", children: asyncState.message }) : null, asyncState.status === "error" && onRetry ? (_jsx(Button, { onPress: onRetry, tone: "secondary", children: retryLabel ?? dismissLabel })) : null] })) : collection, asyncState.status === "loadingMore" ? (_jsx(View, { accessibilityLabel: asyncState.message, accessibilityRole: "progressbar", accessibilityState: { busy: true }, style: { alignItems: "center", justifyContent: "center" }, children: _jsx(ActivityIndicator, {}) })) : null] }) }) }) })] }));
}
/**
 * How long focus events are ignored after a result is chosen. It covers the
 * modal teardown in which iOS restores first responder; a real tap comes later.
 */
const comboboxRefocusGuardMs = 600;
/** Editable Native combobox with sectioned async results and teardown-safe commits. */
export function Combobox({ label, accessibilityLabel, items, sections, source: sourceProp, selectedKey, defaultSelectedKey = null, selectedItem, onSelectionChange, inputValue, defaultInputValue, onInputValueChange, open, defaultOpen = false, onOpenChange, onCommit, onCommitAfterDismiss, onDismiss, filtering = comboboxBehaviorDefaults.filtering, queryValue, resultQuery, asyncState, loading = false, emptyMessage, loadingMessage, loadingMoreMessage, errorMessage, promptMessage, minimumQueryLength = 0, onRetry, retryLabel, description, error, placeholder, openHint, sheetTitle, required = false, disabled = false, readOnly = false, busy = false, openOnFocus = true, size = comboboxRecipe.defaults.size, density = comboboxRecipe.defaults.density, readOnlyLabel, renderLeading, clearLabel, dismissLabel, resultsAccessibilityLabel, layoutStyle, ...modalProps }) {
    assertNoRemovedStyleProps("Combobox", modalProps, ["style"]);
    const providedSources = [sourceProp, items, sections].filter((candidate) => candidate !== undefined).length;
    if (providedSources !== 1) {
        throw new TypeError("Combobox requires exactly one of source, items, or sections");
    }
    const source = useMemo(() => {
        if (sourceProp)
            return sourceProp;
        if (sections)
            return { sections };
        return { items: items ?? [] };
    }, [items, sections, sourceProp]);
    validateCollection(source);
    const collectionItems = flattenCollectionItems(source);
    if (!emptyMessage.trim() || !loadingMessage.trim()) {
        throw new TypeError("Combobox state messages must not be empty");
    }
    if (openHint !== undefined && !openHint.trim()) {
        throw new TypeError("Combobox openHint must not be empty");
    }
    if (sheetTitle !== undefined && !sheetTitle.trim()) {
        throw new TypeError("Combobox sheetTitle must not be empty");
    }
    if (!Number.isInteger(minimumQueryLength) || minimumQueryLength < 0) {
        throw new RangeError("Combobox minimumQueryLength must be a non-negative integer");
    }
    const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Combobox");
    const theme = useHjmNativeTheme();
    const { colors, environment, tokens } = theme;
    const [committedKey, setCommittedKey] = useControllableState({
        ...(selectedKey === undefined ? {} : { value: selectedKey }),
        defaultValue: defaultSelectedKey,
        ...(onSelectionChange === undefined ? {} : { onChange: onSelectionChange }),
    });
    // A refreshed list may drop the item that was chosen from an earlier one. The selection stands with the item it had.
    const lastCommittedItem = useRef(null);
    const isListed = committedKey !== null && collectionItems.some((item) => item.id === committedKey);
    // The choice itself, because the list may drop the item in the same update that commits its key.
    const [chosenItem, setChosenItem] = useState(null);
    const retainedItem = isListed || committedKey === null
        ? undefined
        : [lastCommittedItem.current, chosenItem].find((item) => item?.id === committedKey) ?? undefined;
    const snapshot = selectedItem ?? retainedItem;
    if (committedKey !== null && !isListed && snapshot?.id !== committedKey) {
        throw new RangeError(`Combobox selectedKey needs a matching item snapshot: ${committedKey}`);
    }
    const committedItem = resolveComboboxSelectedItem(source, committedKey, snapshot);
    useLayoutEffect(() => { lastCommittedItem.current = committedItem; });
    const inputControlled = inputValue !== undefined;
    const [inputControlledAtMount] = useState(inputControlled);
    if (inputControlled !== inputControlledAtMount) {
        throw new Error("HJM components cannot switch between controlled and uncontrolled state");
    }
    const [innerQuery, setInnerQuery] = useState(defaultInputValue ?? committedItem?.label ?? "");
    const query = inputValue ?? innerQuery;
    const setQuery = (next) => {
        setInnerQuery(next);
        onInputValueChange?.(next);
    };
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const visible = open ?? uncontrolledOpen;
    const [inputFocused, setInputFocused] = useState(false);
    const [typed, setTyped] = useState(false);
    // React Native reports no composition events, so a search counts as an edit until its editor and sheet are left.
    const searching = typed && (visible || inputFocused);
    const [inputSync, setInputSync] = useState(() => ({
        key: committedKey,
        label: committedItem?.label ?? null,
        pending: false,
    }));
    const synced = resolveComboboxInputSync(inputSync, { key: committedKey, label: committedItem?.label ?? null }, 
    // Typing here never drops the selection, so an emptied key is always the owner's and waits like any other.
    { value: query, typed: false, editing: searching });
    if (synced.sync !== inputSync) {
        setInputSync(synced.sync);
        // The owner made this change, so it is not reported back as input; a controlled inputValue stays the owner's.
        if (synced.value !== query)
            setInnerQuery(synced.value);
    }
    if (typed && !searching)
        setTyped(false);
    const requestOpen = useCallback((next, reason) => {
        if (next === visible)
            return;
        openedByRef.current = next ? reason : null;
        if (open === undefined)
            setUncontrolledOpen(next);
        onOpenChange?.(next, reason);
    }, [onOpenChange, open, visible]);
    const [activeIndex, setActiveIndex] = useState(-1);
    // The results sheet covers the field, so the sheet carries the same query editor and typing goes on there.
    const sheetInputRef = useRef(null);
    const openedByRef = useRef(null);
    const inputRef = useRef(null);
    const refocusGuardRef = useRef(false);
    const refocusGuardTimer = useRef(null);
    useEffect(() => () => {
        // The guard goes with the timer that would have ended it: a hidden Activity comes back with the same refs.
        if (refocusGuardTimer.current !== null) {
            clearTimeout(refocusGuardTimer.current);
            refocusGuardRef.current = false;
        }
    }, []);
    const optionRefs = useRef(new Map());
    const modalDismiss = useAfterSheetDismiss(visible);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const resultsAreCurrent = filtering !== "external" ||
        isComboboxResultCurrent(queryValue ?? query, resultQuery ?? query);
    const filteredItems = useMemo(() => filtering === "external"
        ? collectionItems
        : collectionItems.filter((item) => `${item.label} ${item.textValue}`.toLocaleLowerCase().includes(normalizedQuery)), [collectionItems, filtering, normalizedQuery]);
    const resolvedAsyncState = asyncState ??
        (loading ? { status: "loading", message: loadingMessage } : { status: "idle" });
    const sizeContract = comboboxRecipe.sizes[size];
    const densityContract = comboboxRecipe.density[density];
    const inputTypography = theme.tokens.typography[sizeContract.textVariant];
    const inputTextScaleProps = resolveNativeTextScaleProps(theme.textScaling, {
        ...resolveNativeFontStyle(theme.tokens.fontFamily.ui),
        color: colors.text,
        flex: 1,
        fontSize: inputTypography.fontSize,
        fontWeight: inputTypography.fontWeight,
        ...singleLineEditorLineHeight(inputTypography.lineHeight),
        // The frame owns the height; the editor fills what its border leaves (a full minHeight here made the frame 46).
        minHeight: sizeContract.minHeight - 2 * fieldRecipe.borderWidth,
        // The frame owns the inset; Android adds its own to an editor that states none.
        paddingHorizontal: 0,
        textAlign: logicalTextAlign(environment.direction),
        ...webEditorReset,
    });
    // The query input is a text editor, so it takes the field focus treatment (useFieldControlFrame); Select and
    // DatePicker triggers on Native are touch targets and show none.
    const [sheetInputFocused, setSheetInputFocused] = useState(false);
    const sheetFrame = useFieldControlFrame({ focused: sheetInputFocused, minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal });
    const frame = useFieldControlFrame({ focused: inputFocused && !disabled, invalid: Boolean(error), minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal, inside: Boolean(label) });
    // Under its label the field's own editor is one line of the value. The sheet's editor has no label and keeps its size.
    const insideTypography = theme.tokens.typography[fieldRecipe.inside.textVariant];
    const frameTextScaleProps = label ? resolveNativeTextScaleProps(theme.textScaling, {
        ...resolveNativeFontStyle(theme.tokens.fontFamily.ui),
        color: colors.text,
        fontSize: insideTypography.fontSize,
        fontWeight: insideTypography.fontWeight,
        ...singleLineEditorLineHeight(insideTypography.lineHeight),
        minHeight: Math.ceil(insideTypography.lineHeight * theme.textScaling.scale),
        paddingHorizontal: 0,
        paddingVertical: 0,
        textAlign: logicalTextAlign(environment.direction),
        ...webEditorReset,
    }) : inputTextScaleProps;
    // The options stand under the sheet's own field, so their text starts where its text does: inside its stroke and inset.
    // Select has no field in its sheet and keeps the collection inset.
    const optionInset = sizeContract.paddingHorizontal + fieldRecipe.borderWidth;
    const close = useCallback((reason, after) => {
        // Closing ends the edit. iOS hands first responder back to the field when the modal dismisses, which reopened the
        // keyboard over the committed value (2026-09-30 audit) and, through onFocus, the sheet itself. Blur now and again
        // once the modal is gone; the field keeps accessibility focus, only the IME goes away, and the guard swallows focus
        // events until the dismissal has settled. Typing resumes on tap.
        refocusGuardRef.current = true;
        sheetInputRef.current?.blur?.();
        inputRef.current?.blur?.();
        modalDismiss.queue(async (left) => {
            inputRef.current?.blur?.();
            if (!left)
                focusAccessibleHost(inputRef.current);
            onDismiss?.(reason);
            if (!left)
                await after?.();
        });
        requestOpen(false, reason);
        setActiveIndex(-1);
    }, [modalDismiss, onDismiss, requestOpen]);
    // Every exit lets the guard go, also one that forgot its choice (useAfterSheetDismiss): released with the choice, a
    // sheet reopened while it closed and then closed by the product left the field unable to open it again.
    const onSheetGone = (detail) => {
        if (refocusGuardRef.current) {
            if (refocusGuardTimer.current !== null)
                clearTimeout(refocusGuardTimer.current);
            refocusGuardTimer.current = setTimeout(() => {
                refocusGuardRef.current = false;
                refocusGuardTimer.current = null;
            }, comboboxRefocusGuardMs);
        }
        modalDismiss.onDismiss(detail);
    };
    useEffect(() => {
        if (visible && (disabled || readOnly))
            close("programmatic");
    }, [close, disabled, readOnly, visible]);
    const firstEnabledIndex = () => filteredItems.findIndex((item) => !item.disabled);
    const lastEnabledIndex = () => {
        for (let index = filteredItems.length - 1; index >= 0; index -= 1) {
            if (!filteredItems[index]?.disabled)
                return index;
        }
        return -1;
    };
    const moveActive = (delta) => {
        if (filteredItems.length === 0)
            return;
        let next = activeIndex;
        for (let offset = 0; offset < filteredItems.length; offset += 1) {
            next = (next + delta + filteredItems.length) % filteredItems.length;
            if (!filteredItems[next]?.disabled) {
                setActiveIndex(next);
                return;
            }
        }
    };
    const restoreCommittedQuery = () => {
        setQuery(committedItem?.label ?? "");
        setTyped(false);
    };
    const dismiss = (reason) => {
        restoreCommittedQuery();
        close(reason);
    };
    const commit = (item) => {
        // Hidden async/prompt results cannot be selected by a hardware keyboard.
        if (item.disabled || disabled || readOnly || busy || !resultsAreCurrent
            || query.trim().length < minimumQueryLength
            || !["idle", "loadingMore"].includes(resolvedAsyncState.status))
            return;
        setChosenItem(item);
        setCommittedKey(item.id);
        setQuery(item.label);
        setTyped(false);
        onCommit?.(item.id, "selection");
        close("selection", () => onCommitAfterDismiss?.(item.id, "selection"));
    };
    const clear = () => {
        setCommittedKey(null);
        setQuery("");
        setTyped(false);
        onCommit?.(null, "clear");
    };
    const focusOpenedSheet = () => {
        if (openedByRef.current === "trigger") {
            sheetInputRef.current?.focus?.();
            return;
        }
        // Typing opened it: moving focus now would break a Hangul syllable being composed, so the editor stays where it is
        // and the sheet's copy shows the same text.
        if (openedByRef.current === "keyboard")
            return;
        const initial = (committedKey === null ? undefined : optionRefs.current.get(committedKey)) ??
            optionRefs.current.get(filteredItems.find((item) => !item.disabled)?.id);
        focusAccessibleHost(initial);
    };
    const leading = committedItem && renderLeading ? renderLeading(committedItem, {
        placement: "trigger",
        selected: true,
        disabled: disabled || busy,
        color: resolveColorReference(comboboxRecipe.leading.color, theme.palette),
        size: glyph[sizeContract.glyph],
    }) : null;
    const queryTooShort = query.trim().length < minimumQueryLength;
    const viewStatus = queryTooShort
        ? "prompt"
        : !resultsAreCurrent || resolvedAsyncState.status === "loading"
            ? "loading"
            : resolvedAsyncState.status === "error"
                ? "error"
                : resolvedAsyncState.status === "empty" || filteredItems.length === 0
                    ? "empty"
                    : resolvedAsyncState.status === "loadingMore"
                        ? "loadingMore"
                        : "ready";
    const stateMessage = viewStatus === "prompt"
        ? promptMessage ?? emptyMessage
        : viewStatus === "loading"
            ? resolvedAsyncState.status === "loading" ? resolvedAsyncState.message : loadingMessage
            : viewStatus === "error"
                ? resolvedAsyncState.status === "error" ? resolvedAsyncState.message : errorMessage ?? emptyMessage
                : viewStatus === "empty"
                    ? resolvedAsyncState.status === "empty" ? resolvedAsyncState.message : emptyMessage
                    : viewStatus === "loadingMore"
                        ? resolvedAsyncState.status === "loadingMore" ? resolvedAsyncState.message : loadingMoreMessage ?? loadingMessage
                        : "";
    const filteredIds = new Set(filteredItems.map((item) => item.id));
    const renderOption = (item, index) => {
        const checked = item.id === committedKey;
        const active = index === activeIndex;
        const itemDisabled = item.disabled === true || disabled || readOnly || busy || !resultsAreCurrent;
        const optionLeading = renderLeading?.(item, {
            placement: "option",
            selected: checked,
            disabled: itemDisabled,
            color: resolveColorReference(comboboxRecipe.optionLeading.color, theme.palette),
            size: glyph[comboboxRecipe.optionLeading.glyph],
        });
        return (_jsxs(Pressable, { ref: (node) => {
                if (node)
                    optionRefs.current.set(item.id, node);
                else
                    optionRefs.current.delete(item.id);
            }, accessibilityHint: item.description, accessibilityLabel: item.label, accessibilityRole: "radio", accessibilityState: { checked, disabled: itemDisabled }, disabled: itemDisabled, onPress: () => commit(item), 
            // Shared selection treatments (selectionTreatmentContract): the committed option is the trailing check only, with
            // no fill or brand label (2026-12-08); the keyboard candidate or a press shows the `active` canvas fill.
            style: ({ pressed }) => [
                minimumTargetStyle,
                {
                    alignItems: "center",
                    ...resolveActiveRowStyle(theme.palette, active || pressed),
                    borderRadius: tokens.radius[densityContract.radius],
                    direction: environment.direction,
                    flexDirection: "row",
                    gap: densityContract.gap,
                    minHeight: densityContract.minHeight,
                    opacity: itemDisabled ? comboboxRecipe.states.disabledOpacity : 1,
                    paddingHorizontal: optionInset,
                },
            ], children: [optionLeading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: optionLeading })) : null, _jsxs(View, { style: { flex: 1, gap: spacing.xxs, minWidth: 0 }, children: [_jsx(Text, { fontRole: "ui", tone: "body", variant: densityContract.label.textVariant, children: item.label }), item.description ? _jsx(Text, { tone: "muted", variant: densityContract.description.textVariant, children: item.description }) : null] }), _jsx(ChosenMark, { selected: checked })] }, item.id));
    };
    const handleKeyPress = (event) => {
        if (disabled || readOnly || busy)
            return;
        const key = event.nativeEvent.key;
        if (key === "Escape") {
            dismiss("escape");
        }
        else if (key === "ArrowDown") {
            if (!visible)
                requestOpen(true, "keyboard");
            moveActive(1);
        }
        else if (key === "ArrowUp") {
            if (!visible)
                requestOpen(true, "keyboard");
            moveActive(-1);
        }
        else if (key === "Home") {
            setActiveIndex(firstEnabledIndex());
        }
        else if (key === "End") {
            setActiveIndex(lastEnabledIndex());
        }
        else if (key === "Enter" && visible && activeIndex >= 0) {
            const active = filteredItems[activeIndex];
            if (active)
                commit(active);
        }
    };
    // `affixMargin` of the frame it stands in: the 44 target lies over the border and the padding.
    const clearAction = (marginVertical) => query.length > 0 && !readOnly ? (_jsx(Pressable, { accessibilityLabel: clearLabel, accessibilityRole: "button", disabled: disabled || busy || viewStatus === "loading", onPress: clear, style: [minimumTargetStyle, { alignItems: "center", justifyContent: "center", marginVertical, marginEnd: -fieldActionOverhang(minimumTargetStyle.minWidth, glyph.sm) }], children: _jsx(LucideGlyph, { icon: X, size: glyph.sm, color: theme.colors.textMuted }) })) : null;
    let optionIndex = -1;
    const collection = source.sections ? source.sections.map((section) => {
        const visibleItems = section.items.filter((item) => filteredIds.has(item.id));
        if (visibleItems.length === 0)
            return null;
        return (_jsxs(View, { accessibilityLabel: section.accessibilityLabel ?? section.label, children: [section.label ? (_jsx(Text, { style: {
                        color: resolveColorReference(comboboxRecipe.sectionLabel.color, theme.palette),
                        paddingHorizontal: optionInset,
                        paddingVertical: comboboxRecipe.sectionLabel.paddingVertical,
                    }, variant: comboboxRecipe.sectionLabel.textVariant, children: section.label })) : null, visibleItems.map((item) => {
                    optionIndex += 1;
                    return renderOption(item, optionIndex);
                })] }, section.id));
    }) : filteredItems.map(renderOption);
    const editor = (_jsx(TextInput, { keyboardAppearance: theme.environment.theme, ...fieldCaretProps(colors), ...frameTextScaleProps, ref: inputRef, accessibilityHint: readOnly
            ? readOnlyLabel
            : [error ?? description, openHint].filter(Boolean).join(". ") || undefined, accessibilityLabel: accessibleName, accessibilityRole: "combobox", accessibilityState: {
            busy: busy || viewStatus === "loading" || viewStatus === "loadingMore",
            disabled: disabled || readOnly || busy,
            expanded: visible,
        }, editable: !disabled && !readOnly && !busy, onChangeText: (next) => {
            setQuery(next);
            setTyped(true);
            setActiveIndex(-1);
            if (!visible && !readOnly)
                requestOpen(true, "keyboard");
        }, onFocus: () => {
            if (refocusGuardRef.current) {
                inputRef.current?.blur?.();
                return;
            }
            setInputFocused(true);
            if (openOnFocus && !disabled && !readOnly && !busy)
                requestOpen(true, "trigger");
        }, onBlur: () => setInputFocused(false), onKeyPress: handleKeyPress, placeholder: placeholder, placeholderTextColor: colors.textSub, value: query }));
    return (_jsxs(View, { style: [{ gap: spacing.xs }, layoutStyle], children: [_jsxs(View, { ...fieldFramePress(Boolean(label) && !disabled && !readOnly && !busy, inputRef), style: {
                    ...frame.style,
                    opacity: disabled ? fieldRecipe.disabledOpacity : 1,
                }, children: [leading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: leading })) : null, label ? _jsx(FieldInsideColumn, { label: label, color: frame.labelColor, required: required, children: editor }) : editor, clearAction(frame.affixMargin) ?? (
                    // An empty field looked like one to type in, though touching it opens the sheet; the arrow says so, as on Select
                    // and Web. The editor beside it already carries the name and the action.
                    _jsx(Pressable, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", disabled: disabled || readOnly || busy, onPress: () => requestOpen(true, "trigger"), style: [minimumTargetStyle, { alignItems: "center", justifyContent: "center", marginVertical: frame.affixMargin, marginEnd: -fieldActionOverhang(minimumTargetStyle.minWidth, glyph.sm) }], children: _jsx(ChevronGlyph, { direction: "down", size: glyph.sm, color: theme.colors.textMuted }) })), frame.ring] }), _jsx(FieldMessage, { ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { supportText: description }) }), _jsxs(Sheet, { ...modalProps, open: visible, title: sheetTitle ?? label ?? accessibleName, closeLabel: dismissLabel, onOpenChange: (next, detail) => { if (!next)
                    dismiss(collectionDismissReason(detail.reason)); }, onDismissComplete: onSheetGone, onShow: focusOpenedSheet, children: [_jsxs(View, { style: { ...sheetFrame.style, flexShrink: 0 }, children: [_jsx(TextInput, { keyboardAppearance: theme.environment.theme, ...fieldCaretProps(colors), ...inputTextScaleProps, ref: sheetInputRef, accessibilityLabel: accessibleName, accessibilityRole: "search", editable: !disabled && !readOnly && !busy, onChangeText: (next) => { setQuery(next); setTyped(true); setActiveIndex(-1); }, onFocus: () => setSheetInputFocused(true), onBlur: () => setSheetInputFocused(false), onKeyPress: handleKeyPress, placeholder: placeholder, placeholderTextColor: colors.textSub, value: query }), clearAction(sheetFrame.affixMargin), sheetFrame.ring] }), _jsx(View, { accessibilityLabel: resultsAccessibilityLabel ?? accessibleName, accessibilityRole: "radiogroup", style: { flexShrink: 1 }, children: viewStatus === "loading" || viewStatus === "prompt" || viewStatus === "error" || viewStatus === "empty" ? (_jsxs(View, { accessibilityLabel: viewStatus === "loading" ? stateMessage : undefined, accessibilityRole: viewStatus === "loading" ? "progressbar" : undefined, style: { alignItems: "center", gap: spacing.sm, justifyContent: "center", minHeight: comboboxRecipe.stateMessage.minHeight }, children: [viewStatus === "loading" ? _jsx(ActivityIndicator, {}) : null, viewStatus !== "loading" ? _jsx(Text, { accessibilityLiveRegion: viewStatus === "error" ? "assertive" : "polite", accessibilityRole: viewStatus === "error" ? "alert" : undefined, tone: viewStatus === "error" ? "danger" : "muted", children: stateMessage }) : null, viewStatus === "error" && onRetry ? (_jsx(Button, { onPress: onRetry, tone: "secondary", children: retryLabel ?? dismissLabel })) : null] })) : (_jsxs(SheetScrollView, { keyboardShouldPersistTaps: "handled", children: [collection, viewStatus === "loadingMore" ? (_jsx(View, { accessibilityLabel: stateMessage || loadingMoreMessage || loadingMessage, accessibilityRole: "progressbar", accessibilityState: { busy: true }, style: { alignItems: "center", justifyContent: "center" }, children: _jsx(ActivityIndicator, {}) })) : null] })) })] })] }));
}
//# sourceMappingURL=forms.js.map
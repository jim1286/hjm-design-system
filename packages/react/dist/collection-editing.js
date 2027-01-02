"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useCompositionAction } from "./internal/use-composition-action.js";
import { assertDistinctIds, changeColumnSettings, collectionEditingRecipe, focusAfterRemoval, recoverableFilters, snapshotSelection } from "@hjmds/design-contracts/collection-editing";
import { FunnelX } from "lucide";
import { Button, IconButton } from "./actions.js";
import { EmptyState } from "./feedback.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Icon } from "./supplemental-display.js";
import { TextField } from "./forms.js";
import { Checkbox } from "./selection.js";
import { Stack, Text } from "./layout.js";
import { ActionRow } from "./internal/action-row.js";
import { FieldGroup } from "./field-group.js";
function ErrorMessage({ children }) {
    return _jsx("div", { role: "alert", style: { display: "grid", placeItems: "center", textAlign: "center" }, children: _jsx(Text, { tone: "danger", children: children }) });
}
export function InlineEdit(props) { return _jsx(InlineEditBody, { ...props }, props.id); }
function InlineEditBody(props) {
    const [editing, setEditing] = useState(false), [draft, setDraft] = useState(props.value);
    const action = useCompositionAction(props.disabled);
    const input = useRef(null), trigger = useRef(null), group = useRef(null);
    const restore = useRef(false);
    useLayoutEffect(() => {
        if (editing)
            input.current?.focus();
        else if (restore.current) {
            restore.current = false;
            trigger.current?.focus();
        }
    }, [editing]);
    const error = props.validate?.(draft);
    const close = () => {
        restore.current = group.current?.contains(document.activeElement) ?? false;
        setEditing(false);
    };
    const save = async () => {
        if (props.disabled || error || action.pending || action.session.getSnapshot().status === "pending")
            return;
        const result = await action.run("save", () => props.onSave(draft));
        if (result.status === "success")
            close();
    };
    return _jsx("div", { ref: group, role: "group", "aria-label": props.label, onKeyDown: event => {
            if (!editing || event.key !== "Escape" || event.nativeEvent.isComposing || event.keyCode === 229)
                return;
            // From the buttons too, and while saving the key does nothing rather than closing the surface around the draft.
            event.preventDefault();
            event.stopPropagation();
            if (!action.pending)
                close();
        }, children: !editing ? _jsxs(Stack, { axis: "inline", gap: "sm", align: "center", children: [_jsxs(Stack, { gap: "xxs", layoutStyle: { flex: 1, minInlineSize: 0 }, children: [_jsx(Text, { variant: "caption", tone: "muted", children: props.label }), _jsx(Text, { emphasis: "strong", children: props.value })] }), _jsx(IconButton, { ref: trigger, label: props.editLabel, tone: "ghost", edge: "end", disabled: props.disabled ?? false, onClick: () => { setDraft(props.value); action.session.reset(null); setEditing(true); }, children: _jsx(Icon, { name: "edit" }) })] })
            : _jsxs(Stack, { gap: collectionEditingRecipe.actionGap, children: [_jsx(TextField, { ref: input, label: props.label, value: draft, disabled: props.disabled ?? false, readOnly: action.pending, ...(error ? { error, "aria-invalid": true } : {}), onValueChange: setDraft, onKeyDown: event => {
                            // Enter during IME composition confirms a character, not the title.
                            if (event.nativeEvent.isComposing || event.keyCode === 229)
                                return;
                            if (event.key === "Enter") {
                                event.preventDefault();
                                void save();
                            }
                        } }), _jsxs(ActionRow, { capped: true, children: [_jsx(Button, { tone: "secondary", disabled: action.pending, onClick: close, children: props.cancelLabel }), _jsx(Button, { loading: action.pending, disabled: props.disabled === true || !!error, onClick: () => void save(), children: props.saveLabel })] }), action.failed ? _jsx(ErrorMessage, { children: props.errorLabel }) : null] }) });
}
export function RepeatableFieldGroup({ renderField, addLabel, removeLabel, minFields = 0, maxFields = Infinity, isRemoveDisabled, onAdd, onRemove, ...props }) {
    const targets = useRef(new Map()), add = useRef(null);
    const focus = useRef(undefined);
    useLayoutEffect(() => {
        if (focus.current === undefined)
            return;
        if (focus.current === null) {
            add.current?.focus();
            focus.current = undefined;
        }
        else if (targets.current.has(focus.current)) {
            targets.current.get(focus.current)?.focus();
            focus.current = undefined;
        }
    });
    const fields = props.descriptor.fields;
    const live = useRef(true), policy = useRef({ fields, minFields, maxFields, isRemoveDisabled, onAdd, onRemove, disabled: props.descriptor.disabled });
    policy.current = { fields, minFields, maxFields, isRemoveDisabled, onAdd, onRemove, disabled: props.descriptor.disabled };
    useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
    return _jsxs(Stack, { gap: collectionEditingRecipe.gap, children: [_jsx(FieldGroup, { ...props, renderField: binding => _jsxs(Stack, { axis: "inline", gap: "xs", align: "center", children: [_jsx("div", { style: { flex: 1, minInlineSize: 0 }, children: renderField({ ...binding, focusRef: target => { if (target)
                                    targets.current.set(binding.id, target);
                                else
                                    targets.current.delete(binding.id); } }) }), _jsx(IconButton, { label: removeLabel(binding.id), tone: "ghost", edge: "end", disabled: binding.controlProps.disabled || fields.length <= minFields || isRemoveDisabled?.(binding.id) === true, onClick: binding.guardChange(() => {
                                const current = policy.current;
                                if (!live.current || current.disabled || current.fields.length <= current.minFields || current.isRemoveDisabled?.(binding.id))
                                    return;
                                focus.current = focusAfterRemoval(current.fields.map(field => field.id), binding.id, current.fields.filter(field => field.disabled).map(field => field.id)) ?? null;
                                current.onRemove(binding.id);
                            }), children: _jsx(Icon, { name: "delete" }) })] }) }), _jsx(Button, { ref: add, tone: "secondary", disabled: props.descriptor.disabled === true, "aria-disabled": fields.length >= maxFields, onClick: () => {
                    const current = policy.current;
                    if (!live.current || current.disabled || current.fields.length >= current.maxFields)
                        return;
                    const id = current.onAdd();
                    if (id !== undefined)
                        focus.current = id;
                }, children: addLabel })] });
}
export function SelectionActionBar(props) {
    const action = useCompositionAction(props.disabled);
    assertDistinctIds(props.actions);
    snapshotSelection(props.selectedIds);
    const hasSelection = props.selectedIds.length > 0 || action.pending;
    const bar = useRef(null);
    const focusInside = useRef(false);
    // The buttons that empty the selection leave with it; with `recovery` the bar stays, so the keyboard moves to what is left.
    useLayoutEffect(() => {
        if (!hasSelection && focusInside.current && !bar.current?.contains(document.activeElement))
            bar.current?.querySelector("button")?.focus();
    }, [hasSelection]);
    if (!props.selectedIds.length && !props.recovery && !action.pending && !action.failed)
        return null;
    return _jsx("div", { ref: bar, role: "group", "aria-label": props.selectionLabel(props.selectedIds.length), onFocus: () => { focusInside.current = true; }, onBlur: event => { if (event.relatedTarget)
            focusInside.current = false; }, children: _jsxs(Stack, { gap: "sm", children: [_jsx(Text, { role: "status", children: hasSelection ? props.selectionLabel(props.selectedIds.length) : null }), _jsxs(ActionRow, { capped: true, children: [hasSelection ? _jsx(Button, { tone: "secondary", disabled: props.disabled === true || action.pending, "aria-disabled": !props.selectedIds.length, onClick: props.onClear, children: props.clearLabel }) : null, hasSelection ? props.actions.map((item, index) => _jsx(Button, { tone: item.destructive ? "danger" : index === 0 ? "primary" : "secondary", loading: action.active === `action:${item.id}`, disabled: props.disabled === true || (action.pending && action.active !== `action:${item.id}`), "aria-disabled": !props.selectedIds.length, onClick: () => {
                                if (props.disabled)
                                    return;
                                const scope = snapshotSelection(props.selectedIds);
                                if (scope.length)
                                    void action.run(`action:${item.id}`, () => props.onAction(item.id, scope));
                            }, children: item.label }, item.id)) : null, props.recovery ? _jsx(Button, { tone: "secondary", loading: action.active === "undo", disabled: props.disabled === true || (action.pending && action.active !== "undo"), onClick: () => {
                                if (!props.disabled)
                                    void action.run("undo", () => props.recovery.onUndo());
                            }, children: props.recovery.label }) : null] }), action.failed ? _jsx(ErrorMessage, { children: props.errorLabel }) : null] }) });
}
export function FilterRecovery(props) {
    const action = useCompositionAction(props.disabled), options = recoverableFilters(props.options);
    // Fills the result area its host gives it (flex parent) and centers there, like Native.
    return _jsx("div", { role: "group", "aria-label": props.title, style: { display: "flex", flexDirection: "column", justifyContent: "center", flexGrow: 1 }, children: _jsx(EmptyState, { density: "compact", icon: _jsx(LucideGlyph, { node: FunnelX }), title: props.title, ...(props.description ? { description: props.description } : {}), action: _jsxs(Stack, { gap: "sm", align: "center", children: [_jsx(Stack, { gap: "xs", children: options.map(option => _jsx(Button, { tone: "secondary", loading: action.active === option.id, disabled: props.disabled === true || (action.pending && action.active !== option.id), onClick: () => { if (!props.disabled)
                                void action.run(option.id, () => props.onApply(option.id)); }, children: props.optionLabel(option) }, option.id)) }), action.failed ? _jsx(ErrorMessage, { children: props.errorLabel }) : null] }) }) });
}
export function TableColumnSettings(props) {
    assertDistinctIds(props.columns);
    const change = (id, kind) => {
        if (props.disabled)
            return;
        const next = changeColumnSettings(props.columns, id, kind);
        if (next !== props.columns)
            props.onColumnsChange(next);
    };
    // Reordering may re-parent the pressed row, which drops its focus to body; hand it back once the new order is in.
    const pressed = useRef(null);
    useLayoutEffect(() => {
        const button = pressed.current;
        pressed.current = null;
        if (button?.isConnected && document.activeElement === document.body)
            button.focus();
    }, [props.columns]);
    const reorder = (event, id, kind) => {
        pressed.current = document.activeElement === event.currentTarget ? event.currentTarget : null;
        change(id, kind);
    };
    const labelId = useId(), disabled = props.disabled === true;
    // One row per column: visibility checkbox, then reorder as icon tools (labels stay the accessible names); the last
    // tool takes edge="end" so its glyph slot ends on the group's edge like the checkbox starts on it (2026-10-17 audit).
    // The group label is HJM Text like Native; a browser-default <legend> rendered differently (2026-10-17 review).
    return _jsxs(Stack, { gap: "sm", role: "group", "aria-labelledby": labelId, children: [_jsx(Text, { id: labelId, emphasis: "strong", children: props.label }), props.columns.map(column => _jsxs(Stack, { axis: "inline", gap: "xs", align: "center", children: [_jsx(Checkbox, { label: column.label, checked: column.visible, layoutStyle: { flex: 1, minInlineSize: 0 }, disabled: disabled || column.locked === true || (column.visible && props.columns.filter(item => item.visible).length === 1), onCheckedChange: () => change(column.id, "toggle") }), _jsx(IconButton, { label: props.earlierLabel(column), tone: "ghost", disabled: disabled, "aria-disabled": changeColumnSettings(props.columns, column.id, "earlier") === props.columns, onClick: event => reorder(event, column.id, "earlier"), children: _jsx(Icon, { name: "chevronUp" }) }), _jsx(IconButton, { label: props.laterLabel(column), tone: "ghost", edge: "end", disabled: disabled, "aria-disabled": changeColumnSettings(props.columns, column.id, "later") === props.columns, onClick: event => reorder(event, column.id, "later"), children: _jsx(Icon, { name: "chevronDown" }) })] }, column.id))] });
}
//# sourceMappingURL=collection-editing.js.map
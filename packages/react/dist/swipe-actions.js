"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Ellipsis } from "lucide";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { glyph, opacity } from "@hjmds/design-contracts/foundations";
import { resolveSwipeActionsTileTone, swipeActionsRecipe, validateActions, } from "@hjmds/design-contracts/components/swipe-actions";
import { Button, IconButton } from "./actions.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Text } from "./layout.js";
/**
 * Row actions. Without `actionsLabel` the actions stay a button row under the row: making `actionsLabel` required
 * would break every current caller, so the folded row is opt-in until the user orders the next major, when
 * `actionsLabel` becomes required and the always-visible row goes. The Web has no drag: a pointer drag would compete
 * with text selection and horizontal scroll, and the more button does the same thing.
 */
export function SwipeActions(props) {
    validateActions(props.actions);
    const controlled = [props.rowId !== undefined, props.openRowId !== undefined, props.onOpenRowChange !== undefined];
    if (controlled.some(Boolean) && !controlled.every(Boolean)) {
        throw new TypeError("SwipeActions takes rowId, openRowId and onOpenRowChange together or none of them");
    }
    if (props.actionsLabel !== undefined && !props.actionsLabel.trim())
        throw new TypeError("SwipeActions actionsLabel must not be empty");
    return props.actionsLabel === undefined ? _jsx(ActionRow, { ...props }) : _jsx(FoldedRow, { ...props, actionsLabel: props.actionsLabel });
}
/**
 * One action at a time, and `after` when it finishes. The row can leave while its action is pending: the action removed
 * it, or an index-keyed list gave this instance another rowId. That finish must not close or unlock whichever row now
 * holds the instance, so `leave` gets the departed rowId at that moment instead (the Native row's generation; 2026-12-13
 * device QA: an undo restoring the same id drew it open).
 */
function useRun(props, after, leave = () => undefined) {
    const pending = useRef(false);
    const generation = useMemo(() => ({}), [props.rowId]);
    const activeGeneration = useRef(generation);
    const release = useRef(leave);
    release.current = leave;
    useLayoutEffect(() => {
        activeGeneration.current = generation;
        pending.current = false;
        const rowId = props.rowId;
        return () => {
            activeGeneration.current = null;
            if (pending.current)
                release.current(rowId);
        };
    }, [generation]);
    return async function run(action) {
        if (props.busy || pending.current || action.disabled)
            return;
        pending.current = true;
        try {
            await props.onAction(action.id);
        }
        catch (error) {
            props.onError(error);
        }
        finally {
            if (activeGeneration.current === generation) {
                pending.current = false;
                after();
            }
        }
    };
}
/** Desktop exposes the same actions directly; no hidden swipe-only functionality. */
function ActionRow(props) {
    const { children, label, actions, busy, layoutStyle } = props;
    const run = useRun(props, () => undefined);
    return _jsxs("div", { role: "group", "aria-label": label, "aria-busy": busy, style: layoutStyle, children: [children, _jsx("div", { style: { display: "flex", gap: "var(--hjm-space-xs)", flexWrap: "wrap" }, children: actions.map(action => _jsx(Button, { tone: action.intent === "danger" ? "danger" : "ghost", disabled: Boolean(busy || action.disabled), onClick: () => void run(action), children: action.label }, action.id)) })] });
}
function FoldedRow(props) {
    const { children, label, actions, busy, layoutStyle, actionsLabel } = props;
    const [ownOpen, setOwnOpen] = useState(false);
    const open = props.rowId !== undefined ? props.openRowId === props.rowId : ownOpen;
    const groupId = useId();
    const more = useRef(null);
    const group = useRef(null);
    const latest = useRef(props);
    latest.current = props;
    const setOpen = (next) => {
        const current = latest.current;
        if (current.rowId !== undefined)
            current.onOpenRowChange?.(next ? current.rowId : null);
        else
            setOwnOpen(next);
    };
    const close = () => {
        // The group is hidden on close; focus inside it would be lost, so it returns to the more button.
        const focusInside = group.current?.contains(document.activeElement) === true;
        const current = latest.current;
        if (current.rowId === undefined)
            setOwnOpen(false);
        else if (current.openRowId === current.rowId)
            current.onOpenRowChange?.(null);
        if (focusInside)
            more.current?.focus();
    };
    // A row that left mid-action: release the list's open row if it still names that row. `latest` holds the last props
    // a removed row saw, or the new render's (the list's current openRowId) when the instance took another rowId.
    const run = useRun(props, close, (rowId) => {
        const current = latest.current;
        if (rowId !== undefined && current.openRowId === rowId)
            current.onOpenRowChange?.(null);
    });
    const onKeyDown = (event) => {
        if (event.key !== "Escape" || !open || event.defaultPrevented)
            return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        more.current?.focus();
    };
    const rowSurface = props.rowSurface ?? swipeActionsRecipe.defaults.rowSurface;
    const tile = swipeActionsRecipe.tile;
    return _jsxs("div", { "aria-busy": busy, onKeyDown: onKeyDown, style: { ...layoutStyle, display: "flex", alignItems: "stretch", background: colorReferenceCss(swipeActionsRecipe.rowSurfaces[rowSurface]) }, children: [_jsx("div", { style: { flex: "1 1 auto", minWidth: 0 }, children: children }), _jsx("div", { style: { display: "flex", alignItems: "center" }, children: _jsx(IconButton, { ref: more, label: actionsLabel, edge: "end", tone: swipeActionsRecipe.more.tone, size: swipeActionsRecipe.more.size, "aria-expanded": open, "aria-controls": groupId, onClick: () => setOpen(!open), children: _jsx(LucideGlyph, { node: Ellipsis, size: glyph[iconButtonRecipe.sizes[swipeActionsRecipe.more.size].glyph] }) }) }), _jsx("div", { ref: group, id: groupId, role: "group", "aria-label": label, hidden: !open, style: { display: open ? "flex" : "none", alignItems: "stretch", maxWidth: `${swipeActionsRecipe.maxPanelRatio * 100}%` }, children: actions.map(action => {
                    const tone = resolveSwipeActionsTileTone(action.intent);
                    const disabled = Boolean(busy || action.disabled);
                    return _jsx("button", { type: "button", className: "hjm-swipe-actions__tile", disabled: disabled, onClick: () => void run(action), style: {
                            flex: "0 1 auto", minWidth: tile.minWidth, paddingInline: tile.paddingHorizontal, border: 0, borderRadius: 0, margin: 0,
                            background: colorReferenceCss(tone.background), color: colorReferenceCss(tone.content), cursor: disabled ? "default" : "pointer",
                            opacity: disabled ? opacity.disabled : 1, overflow: "hidden",
                        }, children: _jsx(Text, { variant: tile.textVariant, color: "inherit", style: { display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, children: action.label }) }, action.id);
                }) })] });
}
//# sourceMappingURL=swipe-actions.js.map
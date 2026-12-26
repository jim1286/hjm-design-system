"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { canDismissSidePanel, sidePanelBehaviorDefaults, sidePanelRecipe, } from "@hjmds/design-contracts/components/side-panel";
import { forwardRef, useEffect, useId, useRef, } from "react";
import { classNames, composeRefs } from "./internal.js";
import { listenForEscape } from "./internal/escape.js";
import { getModalLayer, HjmPortal, renderTrigger, useModalFocus, useOpenState, } from "./modal.js";
import { X } from "lucide";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
export const SidePanel = forwardRef(function SidePanel({ trigger, title, description, children, footer, edge = sidePanelRecipe.defaults.edge, size = sidePanelRecipe.defaults.size, busy = false, dismissPolicy = sidePanelBehaviorDefaults, closeLabel, initialFocusRef, returnFocusRef, onDismissComplete, modalPriority = 0, portalContainer, open: openProp, defaultOpen, onOpenChange, className, }, forwardedRef) {
    const policy = dismissPolicy;
    const modal = policy.modal;
    const [open, changeOpen, asks] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, { kind: "sheet", edge, reduced: theme?.environment.reducedMotion });
    const shown = useRetained(open, { title, description, children, footer, busy });
    const triggerRef = useRef(null);
    const contentRef = useRef(null);
    const nonModalFocusWithin = useRef(false);
    const id = useId().replaceAll(":", "");
    const contentId = `${id}-side-panel`;
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const dismissReasonRef = useRef(undefined);
    const wasOpenRef = useRef(open);
    const dismissCompleteRef = useRef(onDismissComplete);
    dismissCompleteRef.current = onDismissComplete;
    const requestClose = (reason) => {
        if (!canDismissSidePanel(reason, busy, policy))
            return;
        dismissReasonRef.current = reason;
        changeOpen(false, { reason });
    };
    useEffect(() => {
        if (open) {
            wasOpenRef.current = true;
            dismissReasonRef.current = undefined;
            return;
        }
        // A non-modal panel does not trap focus, but closing its focused subtree still needs a keyboard return point.
        const active = document.activeElement;
        if (!modal && nonModalFocusWithin.current && (active === document.body || contentRef.current?.contains(active) === true)) {
            (returnFocusRef?.current ?? triggerRef.current)?.focus();
        }
        nonModalFocusWithin.current = false;
        // `asks`: still open when a close asked for commits, its owner refused, and that reason is not the next close's.
    }, [asks, open]);
    useEffect(() => {
        // Settles once the exit has removed the panel. A panel reopened during its exit is the same visible cycle. An owner
        // that closed it without a user gesture is reported as `programmatic`.
        if (visible || !wasOpenRef.current)
            return;
        wasOpenRef.current = false;
        const reason = dismissReasonRef.current ?? "programmatic";
        dismissReasonRef.current = undefined;
        dismissCompleteRef.current?.({ reason });
    }, [visible]);
    useModalFocus({
        // Only modal panels trap focus and lock scroll. A non-modal panel leaves the
        // rest of the page live and tabbable, so it must not enter the modal stack.
        active: open && modal,
        priority: modalPriority,
        contentRef,
        ...(initialFocusRef === undefined ? {} : { initialFocusRef }),
        ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
        ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
        onEscape: () => requestClose("escape"),
    });
    const escapeRef = useRef(() => requestClose("escape"));
    escapeRef.current = () => requestClose("escape");
    useEffect(() => {
        if (!open || modal)
            return;
        // Escape dismisses non-modal panels too, but only while focus is inside them
        // — the live page behind keeps its own Escape handling.
        // Read the ref per event: the portal mounts one commit after this effect,
        // so a value captured here would still be null for the panel's first keys.
        const contains = (target) => target instanceof Node && contentRef.current?.contains(target) === true;
        return listenForEscape({
            kind: "surface",
            claims: (event) => contains(event.target),
            contains,
            dismiss: () => escapeRef.current(),
        });
    }, [open, modal]);
    const style = {
        zIndex: getModalLayer(modalPriority),
        "--hjm-side-panel-size": `${sidePanelRecipe.sizes[size]}px`,
    };
    const panel = (_jsxs("div", { ref: composeRefs(contentRef, forwardedRef, setMotionNode), id: contentId, 
        // A modal panel is a dialog; a non-modal one stays a complementary landmark
        // so assistive technology can move past it like any other page region.
        role: modal ? "dialog" : "complementary", "aria-modal": (modal && open) || undefined, ...exitingProps(open), "aria-labelledby": titleId, "aria-describedby": shown.description ? descriptionId : undefined, "aria-busy": shown.busy || undefined, tabIndex: -1, onFocusCapture: () => { nonModalFocusWithin.current = true; }, onBlurCapture: (event) => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget))
                nonModalFocusWithin.current = false;
        }, className: classNames("hjm-side-panel", className), "data-hjm-modal-content": modal ? "" : undefined, "data-edge": edge, "data-size": size, "data-modal": modal, "data-state": shown.busy ? "busy" : "idle", style: modal ? undefined : style, children: [_jsxs("header", { className: "hjm-side-panel__header", children: [_jsxs("div", { children: [_jsx("h2", { id: titleId, className: "hjm-side-panel__title", children: shown.title }), shown.description ? _jsx("p", { id: descriptionId, className: "hjm-side-panel__description", children: shown.description }) : null] }), policy.dismissible ? (_jsx("button", { type: "button", className: "hjm-dialog__close", "aria-label": closeLabel, disabled: shown.busy && !policy.dismissWhileBusy, onClick: () => requestClose("close-action"), children: _jsx(LucideGlyph, { node: X }) })) : null] }), shown.children ? _jsx("div", { className: "hjm-side-panel__body", children: shown.children }) : null, shown.footer ? _jsx("footer", { className: "hjm-side-panel__footer", children: shown.footer }) : null] }));
    return (_jsxs(_Fragment, { children: [trigger === undefined ? null : renderTrigger(trigger, triggerRef, open, contentId, "dialog", () => changeOpen(true, { reason: "trigger" })), visible ? (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: modal ? (_jsx("div", { ref: scrimRef, className: "hjm-overlay hjm-side-panel-positioner", "data-kind": "side-panel", "data-modal-priority": modalPriority, "data-edge": edge, "data-state": open ? "open" : "closed", style: style, onMouseDown: (event) => {
                        if (event.target === event.currentTarget)
                            requestClose("outside");
                    }, children: panel })) : panel })) : null] }));
});
//# sourceMappingURL=side-panel.js.map
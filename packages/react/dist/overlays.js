"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { InitialFocusProvider, useInitialFocusScope } from "./internal/initial-focus.js";
import { ScreenFooterContext } from "./internal/screen-footer.js";
import { initialFocusDefaults } from "@hjmds/design-contracts/screen-patterns";
import { useOverlayOriginMotion } from "./internal/overlay-origin-motion.js";
import { layer } from "@hjmds/design-contracts/foundations";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import { createAlertDialogSession, getAlertDialogInitialFocus, validateAlertDialogRequest, } from "@hjmds/design-contracts/components/alert-dialog";
import { createSheetLifecycle, resolveNextSheetDetent, resolveSheetCloseButton, resolveSheetDismissPolicy, sheetDragRecipe, } from "@hjmds/design-contracts/components/sheet";
import { resolveTooltipDescriptor, tooltipBehaviorDefaults, } from "@hjmds/design-contracts/components/tooltip";
import { dialogRecipe, menuRecipe, sheetRecipe, tooltipRecipe, } from "@hjmds/design-contracts/recipes";
import { cloneElement, forwardRef, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, } from "react";
import { Button } from "./actions.js";
import { classNames, composeRefs, useControllableState } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup } from "./portal.js";
import { useHjmDensityDefault, useTooltipCoordinator, useOptionalHjmTheme } from "./provider.js";
import { containsEventTarget, getModalLayer, HjmPortal, renderTrigger, useModalFocus, useOpenState, } from "./modal.js";
import { TriangleAlert, X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
export const Dialog = forwardRef(function Dialog({ trigger, title, description, children, footer, overlayLayer, scrollEnabled = true, size = dialogRecipe.defaults.size, motionOrigin, dismissible = dialogRecipe.defaults.dismissible, busy = false, closeLabel, initialFocusRef, initialFocus = initialFocusDefaults.overlay, returnFocusRef, onDismissComplete, modalPriority = 0, portalContainer, open: openProp, defaultOpen, onOpenChange, className, surface = "canvas", }, forwardedRef) {
    const modalLayer = getModalLayer(modalPriority);
    const [open, changeOpen] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode } = useOverlayOriginMotion(open, motionOrigin, theme?.environment.reducedMotion);
    const triggerRef = useRef(null);
    const contentRef = useRef(null);
    const mergedContentRef = composeRefs(contentRef, forwardedRef, setMotionNode);
    const id = useId().replaceAll(":", "");
    const contentId = `${id}-dialog`;
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const dismissReasonRef = useRef(undefined);
    const wasOpenRef = useRef(visible);
    const completeRef = useRef(onDismissComplete);
    completeRef.current = onDismissComplete;
    const openRef = useRef(visible);
    openRef.current = visible;
    const requestClose = (reason) => {
        if (!dismissible || busy)
            return;
        dismissReasonRef.current = reason;
        changeOpen(false, { reason });
    };
    const settle = () => {
        const reason = dismissReasonRef.current ?? "programmatic";
        dismissReasonRef.current = undefined;
        // After the portal is unmounted and `useModalFocus` has restored focus in
        // its own microtask, so the next overlay can open without a 0ms guess.
        queueMicrotask(() => queueMicrotask(() => completeRef.current?.({ reason })));
    };
    useEffect(() => {
        if (visible) {
            wasOpenRef.current = true;
            if (open)
                dismissReasonRef.current = undefined;
            return;
        }
        if (!wasOpenRef.current)
            return;
        wasOpenRef.current = false;
        settle();
    }, [open, visible]);
    const epochRef = useRef(0);
    useEffect(() => {
        const epoch = epochRef.current + 1;
        epochRef.current = epoch;
        return () => {
            queueMicrotask(() => {
                // StrictMode re-runs setup right after its probe cleanup; only a real
                // unmount has no later epoch. An open Dialog torn down that way still
                // settles exactly once.
                if (epochRef.current !== epoch || !openRef.current || !wasOpenRef.current)
                    return;
                wasOpenRef.current = false;
                settle();
            });
        };
    }, []);
    const focusLayer = useRef(null);
    const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible, layer: focusLayer });
    useModalFocus({
        active: visible,
        priority: modalPriority,
        contentRef,
        ...(initialFocusRef === undefined ? {} : { initialFocusRef }),
        resolveInitialFocus: focusScope.enter,
        layerRef: focusLayer,
        ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
        ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
        onEscape: () => requestClose("escape"),
    });
    return (_jsxs(_Fragment, { children: [trigger === undefined ? null : renderTrigger(trigger, triggerRef, open, contentId, "dialog", () => changeOpen(true, { reason: "trigger" })), visible ? (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsxs("div", { className: "hjm-overlay", "data-kind": "dialog", "data-modal-priority": modalPriority, "data-state": "open", style: { zIndex: modalLayer }, onMouseDown: (event) => {
                        if (event.target === event.currentTarget) {
                            // Diairy QA W16: Chrome's default backdrop blur can run after focus
                            // cleanup and undo its return target. Cancel that default, not the modal's dismissal.
                            event.preventDefault();
                            requestClose("outside");
                        }
                    }, children: [_jsxs("div", { ref: mergedContentRef, id: contentId, role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, "aria-describedby": description ? descriptionId : undefined, "aria-busy": busy || undefined, inert: !open, "aria-hidden": !open || undefined, tabIndex: -1, className: classNames("hjm-dialog", className), "data-hjm-modal-content": "", "data-surface": surface === "elevated" ? "elevated" : undefined, "data-size": size, "data-state": busy ? "busy" : "idle", "data-scroll": scrollEnabled ? undefined : "locked", children: [_jsxs("header", { className: "hjm-dialog__header", children: [_jsx("h2", { id: titleId, className: "hjm-dialog__title", children: title }), dismissible ? (_jsx("button", { type: "button", className: "hjm-dialog__close", "aria-label": closeLabel, disabled: busy, onClick: () => requestClose("close-action"), children: _jsx(LucideGlyph, { node: X }) })) : null] }), description ? _jsx("p", { id: descriptionId, className: "hjm-dialog__description", children: description }) : null, children ? _jsx("div", { className: "hjm-dialog__body", children: _jsx(InitialFocusProvider, { scope: focusScope, children: children }) }) : null, footer ? _jsx("footer", { className: "hjm-dialog__footer", children: footer }) : null] }), overlayLayer ? _jsx("div", { className: "hjm-dialog__overlay-layer", "aria-hidden": "true", inert: true, children: overlayLayer }) : null] }) })) : null] }));
});
export const AlertDialog = forwardRef(function AlertDialog({ trigger, request, confirmDisabled = false, icon, size = dialogRecipe.defaults.size, returnFocusRef, modalPriority = 0, portalContainer, open: openProp, defaultOpen, onOpenChange, className, surface = "canvas", }, forwardedRef) {
    const modalLayer = getModalLayer(modalPriority);
    validateAlertDialogRequest(request);
    const [open, changeOpen] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const sessionRef = useRef(null);
    const [sessionGeneration, setSessionGeneration] = useState(0);
    if (open && sessionRef.current === null) {
        sessionRef.current = createAlertDialogSession(request);
    }
    const idleSnapshot = useRef({ status: "idle" });
    const phase = useSyncExternalStore((listener) => sessionRef.current?.subscribe(listener) ?? (() => undefined), () => sessionRef.current?.getSnapshot() ?? idleSnapshot.current, () => idleSnapshot.current);
    const busy = phase.status === "busy";
    const closing = phase.status === "closing" || phase.status === "closed";
    const error = phase.status === "error" ? phase.message : undefined;
    const triggerRef = useRef(null);
    const contentRef = useRef(null);
    const cancelRef = useRef(null);
    const confirmRef = useRef(null);
    const initialFocusRef = getAlertDialogInitialFocus(request.mode) === "cancel"
        ? cancelRef
        : confirmRef;
    const id = useId().replaceAll(":", "");
    const contentId = `${id}-alert-dialog`;
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;
    const startSession = () => {
        sessionRef.current?.interrupt();
        const session = createAlertDialogSession(request);
        sessionRef.current = session;
        setSessionGeneration((current) => current + 1);
        return session;
    };
    const cancel = (reason) => {
        const session = sessionRef.current;
        if (!session?.cancel(reason))
            return;
        changeOpen(false, { reason });
    };
    useModalFocus({
        active: open,
        priority: modalPriority,
        contentRef,
        initialFocusRef,
        ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
        ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
        onEscape: () => cancel("escape"),
    });
    const confirm = async () => {
        const session = sessionRef.current;
        if (!session || confirmDisabled)
            return;
        if (await session.confirm())
            changeOpen(false, { reason: "confirm" });
    };
    useEffect(() => {
        if (open)
            return;
        const session = sessionRef.current;
        if (!session)
            return;
        const snapshot = session.getSnapshot();
        if (snapshot.status === "idle" || snapshot.status === "error") {
            session.cancel("programmatic");
        }
        if (session.getSnapshot().status === "closing")
            session.completeExit();
        else if (session.getSnapshot().status !== "closed")
            session.interrupt();
        sessionRef.current = null;
    }, [open, sessionGeneration]);
    useEffect(() => {
        // StrictMode replays mount effects after a simulated unmount whose cleanup interrupted the session created in
        // render, so an AlertDialog mounted open could never confirm or cancel (BurnTok delayed its open by one task to
        // avoid it, 2026-10-23). Only that replay finds an interrupted session while still open; replace it.
        if (open && sessionRef.current?.getSnapshot().status === "closed")
            startSession();
        return () => {
            sessionRef.current?.interrupt();
        };
        // Mount/unmount only: later opens create their session in render or through the trigger.
    }, []);
    const tone = request.tone ?? "attention";
    return (_jsxs(_Fragment, { children: [trigger === undefined ? null : renderTrigger(trigger, triggerRef, open, contentId, "dialog", () => {
                startSession();
                changeOpen(true, { reason: "trigger" });
            }), open ? (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { className: "hjm-overlay", "data-kind": "alert-dialog", "data-modal-priority": modalPriority, "data-state": "open", style: { zIndex: modalLayer }, children: _jsxs("div", { ref: composeRefs(contentRef, forwardedRef), id: contentId, role: "alertdialog", "aria-modal": "true", "aria-labelledby": titleId, "aria-describedby": `${descriptionId}${error ? ` ${errorId}` : ""}`, "aria-busy": busy || undefined, tabIndex: -1, className: classNames("hjm-alert-dialog", className), "data-hjm-modal-content": "", "data-surface": surface === "elevated" ? "elevated" : undefined, "data-size": size, "data-tone": tone, "data-state": busy ? "busy" : error ? "error" : "idle", children: [icon ? _jsx("div", { className: "hjm-alert-dialog__icon", "aria-hidden": "true", children: icon }) : null, _jsx("h2", { id: titleId, className: "hjm-alert-dialog__title", children: request.title }), _jsx("p", { id: descriptionId, className: "hjm-alert-dialog__description", children: request.description }), error ? _jsx("p", { id: errorId, className: "hjm-alert-dialog__error", role: "alert", children: error }) : null, _jsxs("div", { className: "hjm-alert-dialog__actions", children: [request.mode === "confirm" ? (_jsx(Button, { ref: cancelRef, tone: "secondary", disabled: busy || closing, onClick: () => cancel("cancel-action"), children: request.cancelLabel })) : null, _jsx(Button, { ref: confirmRef, tone: tone === "danger" ? "danger" : "primary", loading: busy, disabled: closing || confirmDisabled, onClick: () => void confirm(), children: request.confirmLabel })] })] }) }) })) : null] }));
});
export const Sheet = forwardRef(function Sheet({ trigger, title, description, children, footer, placement = sheetRecipe.defaults.placement, size = sheetRecipe.defaults.size, detents, activeDetent, onDetentChange, detentLabels, busy = false, dismissPolicy, swipeDirection, closeLabel, initialFocusRef, initialFocus = initialFocusDefaults.overlay, returnFocusRef, onDismissComplete, modalPriority = 0, portalContainer, open: openProp, defaultOpen, onOpenChange, className, showClose, surface = "canvas", titleVisibility = "hidden", }, forwardedRef) {
    const modalLayer = getModalLayer(modalPriority);
    const [open, changeOpen] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const policy = resolveSheetDismissPolicy(placement, dismissPolicy);
    const closeVisible = resolveSheetCloseButton(placement, showClose);
    // A visible title with no description takes the start of the × row, as on native (2026-12-09 Utilverse QA: alone on
    // its own line it left the × on a second, empty-looking row under it).
    const titleInHeaderRow = titleVisibility === "visible" && !description && policy.dismissible && closeVisible;
    // Drag-to-dismiss (2026-10-16 user decision; body touch pull-downs joined 2026-10-27): the sheet follows the pointer downward and a
    // release past the distance or velocity threshold closes with reason "swipe".
    const showHandle = (placement === "bottom" || swipeDirection === "down") && policy.dismissible && policy.swipeDismiss;
    const closeBlocked = busy && !policy.dismissWhileBusy;
    const canSwipe = showHandle && !closeBlocked;
    const dragRef = useRef(null);
    const [dragY, setDragY] = useState(0);
    const suppressDragClick = useRef(false);
    const cancelDrag = (pointerId) => {
        if (dragRef.current?.pointerId !== pointerId)
            return;
        suppressDragClick.current = dragRef.current.moved;
        dragRef.current = null;
        setDragY(0);
    };
    useEffect(() => {
        // Retire a held gesture when its modal closes or becomes busy/non-dismissible.
        if (open && canSwipe)
            return;
        dragRef.current = null;
        suppressDragClick.current = false;
        setDragY(0);
    }, [open, canSwipe]);
    // State, not a ref: the portal mounts the body after this component's first commit.
    const [bodyElement, setBodyElement] = useState(null);
    const requestCloseRef = useRef(() => undefined);
    useEffect(() => {
        // Body drag-to-dismiss (2026-10-27 user decision): a touch pull-down on the body closes like the handle,
        // but only while the body, and any scroller between the finger and it, is already at the top. Otherwise
        // the same pull scrolls the content back first. Touch only: a mouse keeps text selection and uses the handle.
        // Native listeners because React's touch handlers are passive and cannot stop the browser's own pan.
        const body = bodyElement;
        if (!open || !canSwipe || !body)
            return undefined;
        let drag = null;
        const atTop = (target) => {
            for (let node = target instanceof Element ? target : null; node && body.contains(node); node = node.parentElement) {
                if (node.scrollTop > 0)
                    return false;
                if (node === body)
                    break;
            }
            return body.scrollTop <= 0;
        };
        const onStart = (event) => {
            const touch = event.touches[0];
            const editable = event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable='false'])");
            drag = event.touches.length !== 1 || !touch || editable || !atTop(event.target)
                ? null
                : { x: touch.clientX, y: touch.clientY, t: event.timeStamp, state: "pending" };
        };
        const onMove = (event) => {
            const touch = event.touches[0];
            if (!drag || !touch || drag.state === "rejected")
                return;
            const dy = touch.clientY - drag.y;
            const dx = Math.abs(touch.clientX - drag.x);
            if (drag.state === "pending") {
                // Upward or sideways movement belongs to scrolling, rails and swipe rows inside the body.
                if (dy < 0 || dx > dy) {
                    if (dy < 0 || dx > sheetDragRecipe.activationDistance)
                        drag.state = "rejected";
                    return;
                }
                // Hold the browser's pan from the first downward move so the pull is still cancelable once it activates.
                if (event.cancelable)
                    event.preventDefault();
                if (dy < sheetDragRecipe.activationDistance)
                    return;
                drag.state = "dragging";
            }
            if (event.cancelable)
                event.preventDefault();
            setDragY(Math.max(0, dy));
        };
        const onEnd = (event) => {
            const current = drag;
            drag = null;
            if (current?.state !== "dragging")
                return;
            setDragY(0);
            const touch = event.changedTouches[0];
            if (event.type === "touchcancel" || !touch)
                return;
            const dy = touch.clientY - current.y;
            const velocity = dy / Math.max(1, event.timeStamp - current.t);
            const height = contentRef.current?.getBoundingClientRect().height ?? 0;
            if (dy > height * sheetDragRecipe.dismissDistanceRatio || velocity > sheetDragRecipe.dismissVelocity)
                requestCloseRef.current("swipe");
        };
        body.addEventListener("touchstart", onStart, { passive: true });
        body.addEventListener("touchmove", onMove, { passive: false });
        body.addEventListener("touchend", onEnd);
        body.addEventListener("touchcancel", onEnd);
        return () => {
            body.removeEventListener("touchstart", onStart);
            body.removeEventListener("touchmove", onMove);
            body.removeEventListener("touchend", onEnd);
            body.removeEventListener("touchcancel", onEnd);
        };
    }, [open, canSwipe, bodyElement]);
    const lifecycleRef = useRef(createSheetLifecycle(open));
    const previousOpenRef = useRef(open);
    const currentOpenRef = useRef(open);
    currentOpenRef.current = open;
    const dismissReasonRef = useRef(undefined);
    const dismissCompleteRef = useRef(onDismissComplete);
    dismissCompleteRef.current = onDismissComplete;
    const settleDismissRef = useRef(() => undefined);
    settleDismissRef.current = (reason) => {
        const cycle = lifecycleRef.current.beginDismiss();
        if (cycle !== null && lifecycleRef.current.completeDismiss(cycle)) {
            dismissReasonRef.current = undefined;
            previousOpenRef.current = false;
            dismissCompleteRef.current?.({ reason });
        }
    };
    const triggerRef = useRef(null);
    const contentRef = useRef(null);
    const id = useId().replaceAll(":", "");
    const contentId = `${id}-sheet`;
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const requestClose = (reason) => {
        if (lifecycleRef.current.requestClose(reason, busy, policy)) {
            dismissReasonRef.current = reason;
            changeOpen(false, { reason });
            if (openProp !== undefined)
                queueMicrotask(() => {
                    // Controlled owners may reject a request. Deduplicate this interaction,
                    // then allow a later attempt instead of permanently latching the sheet.
                    if (currentOpenRef.current) {
                        lifecycleRef.current = createSheetLifecycle(true);
                    }
                });
        }
    };
    requestCloseRef.current = requestClose;
    useEffect(() => {
        if (open) {
            lifecycleRef.current.open();
            previousOpenRef.current = true;
            dismissReasonRef.current = undefined;
            return;
        }
        if (!previousOpenRef.current)
            return;
        settleDismissRef.current(dismissReasonRef.current ?? "programmatic");
    }, [open]);
    const mountEpochRef = useRef(0);
    useEffect(() => {
        const epoch = mountEpochRef.current + 1;
        mountEpochRef.current = epoch;
        return () => {
            queueMicrotask(() => {
                // React StrictMode immediately runs the setup again after its probe
                // cleanup. A real unmount has no later epoch and is settled here,
                // after the portal and focus-lock cleanups have completed.
                if (mountEpochRef.current !== epoch || !currentOpenRef.current)
                    return;
                settleDismissRef.current(dismissReasonRef.current ?? "programmatic");
            });
        };
    }, []);
    const focusLayer = useRef(null);
    const focusScope = useInitialFocusScope({ mode: initialFocus, active: open, layer: focusLayer, enabled: placement !== "bottom" });
    useModalFocus({
        active: open,
        priority: modalPriority,
        contentRef,
        // Bottom sheets focus their container for the modal trap, never a text field (2026-10-18 page-entry policy).
        ...(placement === "bottom" ? { initialFocusRef: contentRef } : initialFocusRef === undefined ? {} : { initialFocusRef }),
        resolveInitialFocus: focusScope.enter,
        layerRef: focusLayer,
        ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
        ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
        onEscape: () => requestClose("escape"),
    });
    return (_jsxs(_Fragment, { children: [trigger === undefined ? null : renderTrigger(trigger, triggerRef, open, contentId, "dialog", () => changeOpen(true, { reason: "trigger" })), open ? (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { className: "hjm-overlay hjm-sheet-positioner", "data-kind": "sheet", "data-modal-priority": modalPriority, "data-placement": placement, "data-detent": activeDetent ?? (size === "auto" ? undefined : size), "data-state": "open", style: { zIndex: modalLayer }, onMouseDown: (event) => {
                        if (event.target === event.currentTarget) {
                            // Match Dialog: a real backdrop click must not undo return focus or
                            // move focus to body when busy/outside-dismiss policy keeps the sheet open.
                            event.preventDefault();
                            requestClose("outside");
                        }
                    }, children: _jsxs("div", { ref: composeRefs(contentRef, forwardedRef), id: contentId, role: "dialog", "aria-modal": "true", "aria-labelledby": titleId, "aria-describedby": description ? descriptionId : undefined, "aria-busy": busy || undefined, tabIndex: -1, className: classNames("hjm-sheet", className), "data-hjm-modal-content": "", "data-surface": surface === "elevated" ? "elevated" : undefined, "data-placement": placement, "data-detent": activeDetent ?? (size === "auto" ? undefined : size), "data-has-footer": footer ? true : undefined, "data-state": busy ? "busy" : "idle", "data-dragging": dragY > 0 || undefined, style: dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined, children: [titleVisibility === "visible" ? null : _jsx("h2", { id: titleId, className: "hjm-visually-hidden", children: title }), _jsxs("div", { className: "hjm-sheet__drag", "data-swipe": canSwipe || undefined, onPointerDown: (event) => {
                                    if (!canSwipe || dragRef.current || event.button !== 0 || event.target.closest("a,input,textarea,select,.hjm-dialog__close"))
                                        return;
                                    suppressDragClick.current = false;
                                    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, moved: false };
                                    // Capture from the start so a release outside cannot strand ownership. Preserve the
                                    // originating handle button as the click target for tap/keyboard/detent behavior.
                                    (event.target.closest("button") ?? event.currentTarget).setPointerCapture(event.pointerId);
                                }, onPointerMove: (event) => {
                                    const drag = dragRef.current;
                                    if (!canSwipe || !drag || drag.pointerId !== event.pointerId)
                                        return;
                                    const dy = event.clientY - drag.y;
                                    if (!drag.moved && (dy < sheetDragRecipe.activationDistance || dy <= Math.abs(event.clientX - drag.x)))
                                        return;
                                    drag.moved = true;
                                    setDragY(Math.max(0, dy));
                                }, onPointerUp: (event) => {
                                    const drag = dragRef.current;
                                    if (!drag || drag.pointerId !== event.pointerId)
                                        return;
                                    dragRef.current = null;
                                    suppressDragClick.current = drag.moved;
                                    setDragY(0);
                                    if (!canSwipe || !drag.moved)
                                        return;
                                    const dy = event.clientY - drag.y;
                                    const velocity = dy / Math.max(1, event.timeStamp - drag.t);
                                    const height = contentRef.current?.getBoundingClientRect().height ?? 0;
                                    if (dy > height * sheetDragRecipe.dismissDistanceRatio || velocity > sheetDragRecipe.dismissVelocity)
                                        requestClose("swipe");
                                }, onPointerCancel: (event) => cancelDrag(event.pointerId), onLostPointerCapture: (event) => cancelDrag(event.pointerId), onClickCapture: (event) => {
                                    // The browser emits click after a released drag; it must not turn a short drag into a close.
                                    if (!suppressDragClick.current || event.detail === 0)
                                        return;
                                    suppressDragClick.current = false;
                                    event.preventDefault();
                                    event.stopPropagation();
                                }, children: [detents && detentLabels && activeDetent ? (_jsx("div", { className: "hjm-sheet__handle-row", children: _jsx("button", { type: "button", className: "hjm-sheet__handle", "aria-label": resolveNextSheetDetent(detents, activeDetent, "expand") === null
                                                ? detentLabels.collapse
                                                : detentLabels.expand, onClick: () => {
                                                const expand = resolveNextSheetDetent(detents, activeDetent, "expand");
                                                const next = expand ?? resolveNextSheetDetent(detents, activeDetent, "collapse");
                                                if (next !== null)
                                                    onDetentChange?.(next);
                                            }, children: _jsx("span", { "aria-hidden": "true", className: "hjm-sheet__handle-bar" }) }) })) : showHandle ? (
                                    // Keep one close command: an explicit × owns it; otherwise the handle supports keyboard and switch users.
                                    _jsx("div", { className: "hjm-sheet__handle-row", children: closeVisible ? (_jsx("div", { className: "hjm-sheet__handle", "aria-hidden": "true", children: _jsx("span", { className: "hjm-sheet__handle-bar" }) })) : (_jsx("button", { type: "button", className: "hjm-sheet__handle", "aria-label": closeLabel, disabled: closeBlocked, onClick: () => requestClose("close-action"), children: _jsx("span", { "aria-hidden": "true", className: "hjm-sheet__handle-bar" }) })) })) : null, titleVisibility === "visible" && !titleInHeaderRow ? _jsx("h2", { id: titleId, className: "hjm-sheet__title", children: title }) : null, description || (policy.dismissible && closeVisible) ? _jsxs("header", { className: "hjm-sheet__header", children: [titleInHeaderRow ? _jsx("h2", { id: titleId, className: "hjm-sheet__title", children: title }) : null, description ? _jsx("div", { children: _jsx("p", { id: descriptionId, className: "hjm-sheet__description", children: description }) }) : null, policy.dismissible && closeVisible ? (_jsx("button", { type: "button", className: "hjm-dialog__close", "aria-label": closeLabel, disabled: busy && !policy.dismissWhileBusy, onClick: () => requestClose("close-action"), children: _jsx(LucideGlyph, { node: X }) })) : null] }) : null] }), children ? _jsx("div", { ref: setBodyElement, className: "hjm-sheet__body", children: _jsx(ScreenFooterContext.Provider, { value: null, children: _jsx(InitialFocusProvider, { scope: focusScope, children: children }) }) }) : null, footer ? _jsx("footer", { className: "hjm-sheet__footer", children: _jsx(ScreenFooterContext.Provider, { value: { bottomPadding: placement === "bottom" ? "calc(var(--hjm-space-sm) + env(safe-area-inset-bottom, 0px))" : "var(--hjm-space-sm)" }, children: _jsx(InitialFocusProvider, { scope: focusScope, children: footer }) }) }) : null] }) }) })) : null] }));
});
export const Tooltip = forwardRef(function Tooltip({ trigger, content, placement, align, pointerOpenDelayMs = tooltipBehaviorDefaults.pointerOpenDelayMs, focusOpenDelayMs = tooltipBehaviorDefaults.focusOpenDelayMs, portalContainer, open: openProp, defaultOpen, onOpenChange, className, layoutStyle, }, ref) {
    const descriptor = resolveTooltipDescriptor({
        content,
        ...(placement === undefined ? {} : { placement }),
        ...(align === undefined ? {} : { align }),
    });
    const [open, changeOpen] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const timerRef = useRef(undefined);
    const suppressedRef = useRef(false);
    const touchTapRef = useRef(null);
    const triggerRef = useRef(null);
    const [tooltipNode, setTooltipNode] = useState(null);
    const id = `${useId().replaceAll(":", "")}-tooltip`;
    const coordinator = useTooltipCoordinator();
    const activeTooltipId = coordinator?.activeId ?? null;
    const activateTooltip = coordinator?.activate;
    const deactivateTooltip = coordinator?.deactivate;
    const shouldSkipTooltipDelay = coordinator?.shouldSkipDelay;
    const visible = open &&
        (coordinator === null ||
            activeTooltipId === null ||
            activeTooltipId === id);
    const clearTimer = () => {
        if (timerRef.current !== undefined)
            clearTimeout(timerRef.current);
        timerRef.current = undefined;
    };
    useEffect(() => clearTimer, []);
    const schedule = (nextOpen, delay, detail) => {
        clearTimer();
        if (nextOpen && suppressedRef.current)
            return;
        if (delay <= 0) {
            if (nextOpen)
                activateTooltip?.(id);
            changeOpen(nextOpen, detail);
            return;
        }
        timerRef.current = setTimeout(() => {
            if (nextOpen)
                activateTooltip?.(id);
            changeOpen(nextOpen, detail);
        }, delay);
    };
    useEffect(() => {
        if (open)
            activateTooltip?.(id);
        else
            deactivateTooltip?.(id);
    }, [activateTooltip, deactivateTooltip, id, open]);
    useEffect(() => {
        if (open &&
            activeTooltipId !== null &&
            activeTooltipId !== id) {
            clearTimer();
            changeOpen(false, { reason: "another-tooltip" });
        }
    }, [activeTooltipId, changeOpen, id, open]);
    useEffect(() => () => deactivateTooltip?.(id), [deactivateTooltip, id]);
    const triggerProps = trigger.props;
    const describedBy = visible
        ? [triggerProps["aria-describedby"], id].filter(Boolean).join(" ")
        : triggerProps["aria-describedby"];
    const renderedTrigger = cloneElement(trigger, {
        ref: composeRefs(triggerProps.ref, triggerRef),
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        onPointerDown: (event) => {
            triggerProps.onPointerDown?.(event);
            touchTapRef.current = event.pointerType === "touch" ? { wasVisible: visible } : null;
        },
        onPointerEnter: (event) => {
            triggerProps.onPointerEnter?.(event);
            if (event.pointerType === "touch")
                return;
            schedule(true, shouldSkipTooltipDelay?.() ? 0 : pointerOpenDelayMs, { reason: "pointer" });
        },
        onPointerLeave: (event) => {
            triggerProps.onPointerLeave?.(event);
            if (event.pointerType === "touch")
                return;
            suppressedRef.current = false;
            if (containsEventTarget(tooltipNode, event.relatedTarget)) {
                clearTimer();
                return;
            }
            schedule(false, 0, { reason: "pointer-leave" });
        },
        onFocus: (event) => {
            triggerProps.onFocus?.(event);
            schedule(true, focusOpenDelayMs, { reason: "focus" });
        },
        onBlur: (event) => {
            triggerProps.onBlur?.(event);
            suppressedRef.current = false;
            schedule(false, 0, { reason: "blur" });
        },
        onKeyDown: (event) => {
            triggerProps.onKeyDown?.(event);
            if (event.key === "Escape" && visible) {
                event.preventDefault();
                clearTimer();
                suppressedRef.current = true;
                changeOpen(false, { reason: "escape" });
            }
        },
        onClick: (event) => {
            triggerProps.onClick?.(event);
            const touchTap = touchTapRef.current;
            touchTapRef.current = null;
            if (event.defaultPrevented)
                return;
            // Touch has no hover, so a tap is the only way to show the hint. The tap's
            // own focus already opened it; closing here (the mouse/keyboard path) made it
            // flash for 1ms (2026-09-30 audit WR-0930-1). A second tap closes instead.
            if (touchTap !== null && !touchTap.wasVisible) {
                if (!visible)
                    schedule(true, 0, { reason: "pointer" });
                return;
            }
            if (visible)
                changeOpen(false, { reason: "trigger-activation" });
        },
    });
    useEffect(() => {
        if (!visible)
            return;
        // Tap-opened tooltips have no pointer-leave; an outside press dismisses them.
        // Mobile Safari does not focus buttons on tap, so blur alone is not enough.
        const onOutsidePress = (event) => {
            if (containsEventTarget(triggerRef.current, event.target) ||
                containsEventTarget(tooltipNode, event.target))
                return;
            clearTimer();
            changeOpen(false, { reason: "blur" });
        };
        document.addEventListener("pointerdown", onOutsidePress, true);
        return () => document.removeEventListener("pointerdown", onOutsidePress, true);
    }, [changeOpen, tooltipNode, visible]);
    const popupPosition = useAnchoredPopup(triggerRef, tooltipNode, {
        align: descriptor.align,
        placement: descriptor.placement,
        // tooltipRecipe.positioning (2026-10-06 follow-up): 4 from the trigger and 12 from the edge;
        // the helper defaults 8/16 had made Web tooltips float further away than Native.
        gap: tooltipRecipe.positioning.sideOffset,
        viewportPadding: tooltipRecipe.positioning.collisionPadding,
        zIndex: layer.tooltip,
    });
    const setTooltipRef = useCallback((node) => {
        setTooltipNode(node);
    }, []);
    return (_jsxs("span", { ref: ref, style: layoutStyle, className: classNames("hjm-tooltip", className), "data-placement": descriptor.placement, "data-align": descriptor.align, "data-state": visible ? "open" : "closed", onPointerEnter: (event) => {
            if (event.pointerType !== "touch")
                clearTimer();
        }, onPointerLeave: (event) => {
            if (event.pointerType === "touch")
                return;
            suppressedRef.current = false;
            if (containsEventTarget(tooltipNode, event.relatedTarget)) {
                clearTimer();
                return;
            }
            schedule(false, 0, { reason: "pointer-leave" });
        }, children: [renderedTrigger, visible ? (_jsx(AnchoredPortal, { anchorRef: triggerRef, ssrFallback: "inline", ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("span", { ref: setTooltipRef, id: id, role: "tooltip", className: "hjm-tooltip__content", "data-placement": popupPosition.placement, "data-align": popupPosition.align, 
                    // The positioner's inline maxWidth (space left in the viewport) would override the stylesheet cap,
                    // so tooltipRecipe.content.maxWidth (280) is applied here too (2026-10-06; Web had grown to 320).
                    style: {
                        ...popupPosition.style,
                        maxWidth: typeof popupPosition.style.maxWidth === "number"
                            ? Math.min(popupPosition.style.maxWidth, tooltipRecipe.content.maxWidth)
                            : tooltipRecipe.content.maxWidth,
                    }, onPointerEnter: (event) => {
                        if (event.pointerType !== "touch")
                            clearTimer();
                    }, onPointerLeave: (event) => {
                        if (event.pointerType === "touch")
                            return;
                        suppressedRef.current = false;
                        if (containsEventTarget(triggerRef.current, event.relatedTarget)) {
                            clearTimer();
                            return;
                        }
                        schedule(false, 0, { reason: "pointer-leave" });
                    }, children: descriptor.content }) })) : null] }));
});
function menuTextValue(item) {
    const value = item.textValue ?? (typeof item.label === "string" ? item.label : undefined);
    if (value === undefined || value.trim().length === 0) {
        throw new TypeError(`Menu item ${item.id} needs textValue for typeahead`);
    }
    return value.trim();
}
function validateMenuItems(items, sections, asyncState) {
    if (items.length === 0 && (asyncState.status === "idle" || asyncState.status === "loadingMore")) {
        throw new TypeError("Menu requires at least one item");
    }
    const ids = new Set();
    for (const item of items) {
        if (item.id.trim().length === 0)
            throw new TypeError("Menu item id must not be empty");
        if (ids.has(item.id))
            throw new TypeError(`Duplicate Menu item id: ${item.id}`);
        ids.add(item.id);
        menuTextValue(item);
    }
    if (sections !== undefined) {
        const sectionIds = new Set();
        for (const section of sections) {
            if (section.id.trim().length === 0)
                throw new TypeError("Menu section id must not be empty");
            if (sectionIds.has(section.id))
                throw new TypeError(`Duplicate Menu section id: ${section.id}`);
            sectionIds.add(section.id);
            if (section.items.length === 0)
                throw new TypeError(`Menu section ${section.id} must not be empty`);
            if ((section.label?.trim().length ?? 0) === 0 &&
                (section.accessibilityLabel?.trim().length ?? 0) === 0) {
                throw new TypeError(`Menu section ${section.id} needs a label or accessibilityLabel`);
            }
        }
    }
    if ((asyncState.status === "idle" || asyncState.status === "loadingMore") &&
        !items.some((item) => !item.disabled)) {
        throw new TypeError("Menu requires at least one enabled item");
    }
}
export const Menu = forwardRef(function Menu(props, ref) {
    // Unconditional: `??` on the hook call would break the rules of hooks.
    const densityDefault = useHjmDensityDefault({
        comfortable: menuRecipe.defaults.density,
        compact: "compact",
    });
    const { trigger, label, density: densityProp, presentation = "anchored", dismissLabel, title, description, dismissPlacement = "footer", align = "start", disabled = false, asyncState = { status: "idle" }, onAction, onActionAfterDismiss, portalContainer, open: openProp, defaultOpen, onOpenChange, className, layoutStyle, } = props;
    const density = densityProp ?? densityDefault;
    if (presentation !== "anchored" && !dismissLabel?.trim())
        throw new TypeError("Modal Menu requires dismissLabel");
    const sections = props.sections;
    const items = sections === undefined ? props.items : sections.flatMap((section) => section.items);
    if (label.trim().length === 0)
        throw new TypeError("Menu label must not be empty");
    validateMenuItems(items, sections, asyncState);
    const selectionMode = props.selectionMode ?? "action";
    const [open, changeOpen] = useOpenState({
        ...(openProp === undefined ? {} : { open: openProp }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const [focusIndex, setFocusIndex] = useState(() => items.findIndex((item) => !item.disabled));
    const singleSelection = selectionMode === "single"
        ? props
        : undefined;
    const multipleSelection = selectionMode === "multiple"
        ? props
        : undefined;
    const [singleValue, setSingleValue] = useControllableState({
        ...(singleSelection?.value !== undefined
            ? { value: singleSelection.value }
            : {}),
        defaultValue: singleSelection?.defaultValue ?? null,
        ...(singleSelection?.onValueChange !== undefined
            ? {
                onChange: (next) => {
                    if (next !== null)
                        singleSelection.onValueChange?.(next);
                },
            }
            : {}),
    });
    const [multipleValue, setMultipleValue] = useControllableState({
        ...(multipleSelection?.value !== undefined
            ? { value: multipleSelection.value }
            : {}),
        defaultValue: multipleSelection?.defaultValue ?? new Set(),
        ...(multipleSelection?.onValueChange !== undefined
            ? { onChange: multipleSelection.onValueChange }
            : {}),
    });
    const knownIds = new Set(items.map((item) => item.id));
    if (selectionMode === "single" && singleValue !== null && !knownIds.has(singleValue)) {
        throw new RangeError(`Unknown Menu single value: ${singleValue}`);
    }
    if (selectionMode === "multiple") {
        for (const selectedId of multipleValue) {
            if (!knownIds.has(selectedId))
                throw new RangeError(`Unknown Menu multiple value: ${selectedId}`);
        }
    }
    const triggerRef = useRef(null);
    const itemRefs = useRef(new Map());
    const wrapperRef = useRef(null);
    const contentRef = useRef(null);
    const [contentNode, setContentNode] = useState(null);
    const restoreFocusRef = useRef(false);
    const afterDismissIdRef = useRef(undefined);
    const typeaheadRef = useRef({ value: "", time: 0 });
    const id = `${useId().replaceAll(":", "")}-menu`;
    // menuRecipe offset/edge padding (2026-10-06 follow-up; helper default edge padding was 16).
    const popupPosition = useAnchoredPopup(triggerRef, presentation === "anchored" ? contentNode : null, {
        align, gap: menuRecipe.sideOffset, viewportPadding: menuRecipe.collisionPadding, zIndex: layer.dropdown,
    });
    const setMenuContentRef = useCallback((node) => {
        contentRef.current = node;
        setContentNode(node);
        if (typeof ref === "function")
            ref(node);
        else if (ref)
            ref.current = node;
    }, [ref]);
    useEffect(() => {
        if (!open) {
            if (restoreFocusRef.current) {
                restoreFocusRef.current = false;
                queueMicrotask(() => triggerRef.current?.focus());
            }
            const completedId = afterDismissIdRef.current;
            if (completedId !== undefined) {
                afterDismissIdRef.current = undefined;
                queueMicrotask(() => onActionAfterDismiss?.(completedId));
            }
            return;
        }
        const item = itemRefs.current.get(focusIndex);
        if (item && !item.disabled)
            item.focus();
        else
            contentRef.current?.focus();
    }, [contentNode, focusIndex, onActionAfterDismiss, open]);
    const itemIsDisabled = (item) => disabled || asyncState.status === "loading" || Boolean(item.disabled);
    const firstEnabled = () => items.findIndex((item) => !itemIsDisabled(item));
    const lastEnabled = () => {
        for (let index = items.length - 1; index >= 0; index -= 1) {
            if (items[index] && !itemIsDisabled(items[index]))
                return index;
        }
        return firstEnabled();
    };
    const focusAt = (index) => {
        setFocusIndex(index);
        queueMicrotask(() => itemRefs.current.get(index)?.focus());
    };
    const moveFocus = (step) => {
        for (let offset = 1; offset <= items.length; offset += 1) {
            const next = (focusIndex + step * offset + items.length) % items.length;
            if (items[next] && !itemIsDisabled(items[next])) {
                focusAt(next);
                return;
            }
        }
    };
    const close = (reason, restore) => {
        if (restore)
            restoreFocusRef.current = true;
        changeOpen(false, { reason });
    };
    const openMenu = (focus = "first") => {
        if (disabled)
            return;
        const index = focus === "first" ? firstEnabled() : lastEnabled();
        setFocusIndex(index);
        changeOpen(true, { reason: "trigger" });
    };
    const itemSelected = (id) => selectionMode === "single"
        ? singleValue === id
        : selectionMode === "multiple"
            ? multipleValue.has(id)
            : false;
    const activateItem = (item, index) => {
        if (itemIsDisabled(item))
            return;
        onAction?.(item.id);
        if (selectionMode === "multiple") {
            const next = new Set(multipleValue);
            if (next.has(item.id))
                next.delete(item.id);
            else
                next.add(item.id);
            setMultipleValue(next);
            focusAt(index);
            return;
        }
        if (selectionMode === "single")
            setSingleValue(item.id);
        afterDismissIdRef.current = item.id;
        close("selection", true);
    };
    const runTypeahead = (key) => {
        const result = resolveMenuTypeahead(items.map((item) => ({ textValue: menuTextValue(item), disabled: itemIsDisabled(item) })), focusIndex, key, typeaheadRef.current, Date.now());
        typeaheadRef.current = result.state;
        if (result.index !== undefined)
            focusAt(result.index);
    };
    useEffect(() => {
        if (!open)
            return;
        const handlePointerDown = (event) => {
            if (event.target instanceof Node &&
                !wrapperRef.current?.contains(event.target) &&
                !contentRef.current?.contains(event.target)) {
                close("outside", false);
            }
        };
        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    });
    const triggerProps = trigger.props;
    const renderedTrigger = cloneElement(trigger, {
        ref: composeRefs(triggerProps.ref, triggerRef),
        "aria-controls": id,
        "aria-expanded": open,
        "aria-haspopup": "menu",
        "aria-disabled": disabled || undefined,
        disabled: triggerProps.disabled || disabled,
        onClick: (event) => {
            triggerProps.onClick?.(event);
            if (event.defaultPrevented || triggerProps.disabled || disabled)
                return;
            if (open)
                close("trigger", false);
            else
                openMenu();
        },
        onKeyDown: (event) => {
            triggerProps.onKeyDown?.(event);
            if (event.defaultPrevented)
                return;
            if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openMenu("first");
            }
            else if (event.key === "ArrowUp") {
                event.preventDefault();
                openMenu("last");
            }
        },
    });
    const handleMenuKeyDown = (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            moveFocus(1);
        }
        else if (event.key === "ArrowUp") {
            event.preventDefault();
            moveFocus(-1);
        }
        else if (event.key === "Home") {
            event.preventDefault();
            focusAt(firstEnabled());
        }
        else if (event.key === "End") {
            event.preventDefault();
            focusAt(lastEnabled());
        }
        else if (event.key === "Escape") {
            event.preventDefault();
            close("escape", true);
        }
        else if (event.key === "Tab" && presentation === "anchored") {
            close("tab", false);
        }
        else if (event.key.length === 1 &&
            event.key !== " " &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey) {
            event.preventDefault();
            runTypeahead(event.key);
        }
    };
    useModalFocus({ active: open && presentation !== "anchored", contentRef,
        fallbackReturnRef: triggerRef, onEscape: () => close("escape", true) });
    const showItems = asyncState.status !== "empty" && asyncState.status !== "error";
    const content = (_jsxs("div", { ref: setMenuContentRef, id: id, role: "menu", "aria-label": label, className: classNames("hjm-menu__content", className), "data-presentation": presentation, "data-dismiss-placement": dismissPlacement, "data-density": density, "data-async-state": asyncState.status, "data-placement": popupPosition.placement, "data-align": popupPosition.align, "aria-busy": asyncState.status === "loading" || asyncState.status === "loadingMore" || undefined, style: presentation === "anchored" ? popupPosition.style : undefined, tabIndex: -1, onKeyDown: handleMenuKeyDown, children: [presentation !== "anchored" && (title || description || dismissPlacement === "header") ? (_jsxs("div", { className: "hjm-menu__header", children: [_jsxs("div", { className: "hjm-menu__heading", children: [title ? _jsx("div", { className: "hjm-menu__title", children: title }) : null, description ? _jsx("div", { className: "hjm-menu__subtitle", children: description }) : null] }), dismissPlacement === "header" ? _jsx("button", { type: "button", className: "hjm-dialog__close", "aria-label": dismissLabel, onClick: () => close("programmatic", true), children: _jsx(LucideGlyph, { node: X }) }) : null] })) : null, asyncState.status !== "idle" ? (_jsx("div", { className: "hjm-menu__state-message", role: asyncState.status === "error" ? "alert" : "status", children: asyncState.message })) : null, _jsx("div", { className: "hjm-menu__viewport", children: showItems ? (sections === undefined ? items.map((item, index) => {
                    const selected = itemSelected(item.id);
                    const itemDisabled = itemIsDisabled(item);
                    const role = selectionMode === "single"
                        ? "menuitemradio"
                        : selectionMode === "multiple"
                            ? "menuitemcheckbox"
                            : "menuitem";
                    return renderMenuItem(item, index, role, selected, itemDisabled);
                }) : sections.map((section, sectionIndex) => {
                    const sectionLabelId = `${id}-section-${sectionIndex}`;
                    const firstIndex = sections
                        .slice(0, sectionIndex)
                        .reduce((total, current) => total + current.items.length, 0);
                    return (_jsxs("div", { className: "hjm-menu__section-boundary", children: [sectionIndex > 0 ? _jsx("div", { role: "separator", className: "hjm-menu__separator" }) : null, _jsxs("div", { role: "group", "aria-labelledby": section.label ? sectionLabelId : undefined, "aria-label": section.label ? undefined : section.accessibilityLabel, className: "hjm-menu__section", children: [section.label ? (_jsx("div", { id: sectionLabelId, className: "hjm-menu__section-label", children: section.label })) : null, section.items.map((item, itemIndex) => {
                                        const index = firstIndex + itemIndex;
                                        const selected = itemSelected(item.id);
                                        const itemDisabled = itemIsDisabled(item);
                                        const role = selectionMode === "single"
                                            ? "menuitemradio"
                                            : selectionMode === "multiple"
                                                ? "menuitemcheckbox"
                                                : "menuitem";
                                        return renderMenuItem(item, index, role, selected, itemDisabled);
                                    })] })] }, section.id));
                })) : null }), presentation !== "anchored" && dismissPlacement === "footer" ? _jsx(Button, { tone: "secondary", role: "menuitem", onClick: () => close("programmatic", true), children: dismissLabel }) : null] }));
    return (_jsxs("span", { ref: wrapperRef, className: "hjm-menu", style: layoutStyle, "data-state": open ? "open" : "closed", children: [renderedTrigger, open ? presentation === "anchored" ? (_jsx(AnchoredPortal, { anchorRef: triggerRef, ssrFallback: "inline", ...(portalContainer === undefined ? {} : { container: portalContainer }), children: content })) : (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { className: "hjm-overlay hjm-menu-positioner", "data-presentation": presentation, style: { zIndex: getModalLayer(0) }, onPointerDown: event => { if (event.target === event.currentTarget)
                        close("outside", true); }, children: content }) })) : null] }));
    function renderMenuItem(item, index, role, selected, itemDisabled) {
        return (_jsxs("button", { ref: (node) => {
                if (node) {
                    itemRefs.current.set(index, node);
                    if (open && !itemDisabled && index === focusIndex) {
                        queueMicrotask(() => {
                            if (node.isConnected && open)
                                node.focus();
                        });
                    }
                }
                else
                    itemRefs.current.delete(index);
            }, type: "button", role: role, "aria-checked": selectionMode === "action" ? undefined : selected, 
            // Shared selection treatments (selectionTreatmentContract): a chosen item is the trailing check only (as
            // Native), and the roving focus / hover position (`data-active`) draws the brand inset ring.
            className: "hjm-menu__item hjm-selection-row", "data-tone": item.tone ?? menuRecipe.defaults.itemTone, "data-state": itemDisabled ? "disabled" : selected ? "selected" : "idle", "data-focus": index === focusIndex || undefined, "data-active": index === focusIndex || undefined, disabled: itemDisabled, tabIndex: !itemDisabled && index === focusIndex ? 0 : -1, onClick: () => activateItem(item, index), children: [item.tone === "danger" ? (_jsx("span", { className: "hjm-menu__danger-indicator", "aria-hidden": "true", children: _jsx(LucideGlyph, { node: TriangleAlert }) })) : null, item.leading ? _jsx("span", { className: "hjm-menu__leading", "aria-hidden": "true", children: item.leading }) : null, _jsxs("span", { className: "hjm-menu__copy", children: [_jsx("span", { children: item.label }), item.description ? _jsx("span", { className: "hjm-menu__description", children: item.description }) : null] }), item.trailing ? _jsx("span", { className: "hjm-menu__trailing", children: item.trailing }) : null, selectionMode === "action" ? null : _jsx(ChosenMark, { selected: selected })] }, item.id));
    }
});
/**
 * Edge-to-edge presentation (Dialog companion): no card, scrim or header, on the shared modal stack with its focus
 * trap, Escape dismissal, background isolation and focus return. The browser Fullscreen API is deliberately not
 * requested: it needs a fresh user activation, its Escape exits fullscreen before the page sees the key (leaving the
 * overlay open in a window), and iOS Safari does not grant it to elements.
 */
export const ImmersiveOverlay = forwardRef(function ImmersiveOverlay({ open, onOpenChange, label, exitLabel, children, tools, status, initialFocusRef, returnFocusRef, modalPriority = 0, portalContainer, className }, forwardedRef) {
    const contentRef = useRef(null);
    const exitRef = useRef(null);
    const focusLayer = useRef(null);
    // The stage is a presentation, not a form: fields inside stay with this overlay instead of an outer screen scope.
    const focusScope = useInitialFocusScope({ mode: "none", active: open, layer: focusLayer });
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;
    useModalFocus({
        active: open,
        priority: modalPriority,
        contentRef,
        initialFocusRef: initialFocusRef ?? exitRef,
        resolveInitialFocus: focusScope.enter,
        layerRef: focusLayer,
        ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
        onEscape: () => onOpenChangeRef.current(false, { reason: "escape" }),
    });
    const { controls } = dialogRecipe.immersive;
    if (!open)
        return null;
    return (_jsx(HjmPortal, { ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { className: "hjm-overlay hjm-immersive-positioner", "data-kind": "immersive", "data-modal-priority": modalPriority, "data-state": "open", style: { zIndex: getModalLayer(modalPriority) }, children: _jsxs("div", { ref: composeRefs(contentRef, forwardedRef), role: "dialog", "aria-modal": "true", "aria-label": label, tabIndex: -1, className: classNames("hjm-immersive", className), "data-hjm-modal-content": "", style: {
                    "--hjm-immersive-padding": `${controls.padding}px`,
                    "--hjm-immersive-gap": `${controls.gap}px`,
                    "--hjm-immersive-action-gap": `${controls.actionGap}px`,
                }, children: [_jsx("div", { className: "hjm-immersive__stage", children: _jsx(InitialFocusProvider, { scope: focusScope, children: children }) }), _jsxs("div", { className: "hjm-immersive__controls", children: [status ? _jsx("div", { className: "hjm-immersive__status", children: status }) : null, _jsxs("div", { className: "hjm-immersive__actions", children: [tools, _jsx(Button, { ref: exitRef, size: "large", layoutStyle: { flex: 1 }, onClick: () => onOpenChange(false, { reason: "exit-action" }), children: exitLabel })] })] })] }) }) }));
});
//# sourceMappingURL=overlays.js.map
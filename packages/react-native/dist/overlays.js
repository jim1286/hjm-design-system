import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HostInlineInsetContext, ScreenBodyInsetContext, ScreenBodyScrollContext } from "./internal/screen-body-inset.js";
// An overlay is not part of the page under it: a header inside it must not move that page's top toasts.
import { ScreenFooterContext, ScreenHeaderEdgeReporterContext } from "./internal/screen-footer.js";
// Overlays cover the bottom bar, so screens inside them must not pad for it.
import { BottomNavigationInsetContext } from "./internal/bottom-navigation-inset.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { InitialFocusProvider, useInitialFocusScope, useOverlayLayer } from "./internal/initial-focus.js";
import { initialFocusDefaults } from "@hjmds/design-contracts/screen-patterns";
import { resolveOriginTransition } from "@hjmds/design-contracts/content-transition";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import { createAlertDialogSession, getAlertDialogInitialFocus, validateAlertDialogRequest, } from "@hjmds/design-contracts/components/alert-dialog";
import {} from "./composition-style.js";
import { KeyboardAvoidanceContext } from "./keyboard.js";
import { canDismissSheet, createSheetLifecycle, resolveSheetCloseButton, resolveSheetDismissPolicy, sheetDragRecipe, } from "@hjmds/design-contracts/components/sheet";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { backdrop, control, easing, glyph, spacing } from "@hjmds/design-contracts/foundations";
import { actionGroupRecipe, alertDialogRecipe, dialogRecipe, sheetRecipe, } from "@hjmds/design-contracts/recipes";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, } from "react";
import { Animated, Easing, Modal, PanResponder, Platform, ScrollView, Pressable, StatusBar, View, useWindowDimensions, } from "react-native";
import { Button, IconButton } from "./actions.js";
import { scheduleAfterNativeModalTeardown, shouldAwaitNativeModalDismiss, } from "./internal/modal-lifecycle.js";
import { isDevelopment } from "./internal/diagnostics.js";
import { OverlayPresenter, useOverlayKeyboardViewport, useOverlaySafeAreaInsets } from "./internal/overlay-containment.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { SheetBodyScrollContext, SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { minimumTargetStyle } from "./internal/styles.js";
import { Text } from "./primitives.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "./provider.js";
import { resolveNativeShadowElevation } from "./internal/styles.js";
// A close glyph is icon artwork, not body copy: Lucide's X at a fixed size stays inside IconButton's frame.
function CloseGlyph() {
    return _jsx(LucideGlyph, { icon: X, size: glyph.sm, color: useHjmNativeTheme().colors.text });
}
// Keep interaction visibility off native-driven animation hosts: closing content becomes inert while its host exits.
// This boundary does not reset UIKit state leaked by Fabric's native view recycling (react/react-native#58361);
// that dependency defect needs a prepareForRecycle correction, not another JS visibility/animation toggle.
function ModalInteractionBoundary({ visible, onTouchStart, children }) {
    return _jsx(View, { onTouchStart: onTouchStart, accessibilityElementsHidden: !visible, importantForAccessibility: visible ? "auto" : "no-hide-descendants", pointerEvents: visible ? "auto" : "none", style: { flex: 1 }, children: children });
}
// BT-QA-027: maximum text made a centered BurnTok confirmation taller than the
// window, putting its title/cancel off-screen. Keep full copy in a bounded scroll
// and actions outside it; capping fonts or clipping copy would hide the decision.
function DialogScrollBody({ children, gap, scrollEnabled = true }) {
    return _jsx(ScrollView, { scrollEnabled: scrollEnabled, style: { flexGrow: 0, flexShrink: 1 }, contentContainerStyle: { gap }, keyboardShouldPersistTaps: "handled", 
        // Positioner owns safe-area clearance.
        automaticallyAdjustContentInsets: false, automaticallyAdjustKeyboardInsets: false, children: children });
}
function useDialogViewportPadding() {
    // A region's insets inside an OverlayRegion, the window's otherwise.
    const insets = useOverlaySafeAreaInsets();
    // Missing insets count as zero.
    return {
        paddingTop: spacing.md + (insets.top ?? 0),
        paddingBottom: spacing.md + (insets.bottom ?? 0),
        paddingLeft: spacing.md + (insets.left ?? 0),
        paddingRight: spacing.md + (insets.right ?? 0),
    };
}
function useReasonedOpenState({ open, defaultOpen = false, onOpenChange, }) {
    const controlledAtMount = useRef(open !== undefined);
    const controlled = open !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const pendingClose = useRef(false);
    if (controlledAtMount.current !== controlled) {
        throw new Error("HJM overlays cannot switch between controlled and uncontrolled state");
    }
    const visible = controlled ? open : internalOpen;
    const changeOpen = useCallback((next, detail) => {
        if (next === visible || (!next && pendingClose.current))
            return false;
        if (!next) {
            pendingClose.current = true;
            setTimeout(() => {
                pendingClose.current = false;
            }, 0);
        }
        if (!controlled)
            setInternalOpen(next);
        onOpenChange?.(next, detail);
        return true;
    }, [controlled, onOpenChange, visible]);
    return [visible, changeOpen];
}
function focusNativeTarget(target) {
    focusAccessibleHost(target?.current);
}
function Scrim() {
    return (_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", style: {
            backgroundColor: backdrop.modal.color,
            bottom: 0,
            left: 0,
            opacity: backdrop.modal.opacity,
            position: "absolute",
            right: 0,
            top: 0,
        } }));
}
function OverlayActions({ primaryAction, secondaryAction, busy, stacked = false, onAction, pendingAction, }) {
    const { environment } = useHjmNativeTheme();
    if (!primaryAction && !secondaryAction)
        return null;
    const renderAction = (action, fallbackTone) => (_jsx(View, { style: { flex: stacked ? undefined : 1, width: stacked ? "100%" : undefined }, children: _jsx(Button, { ...(action.accessibilityHint === undefined
                ? {}
                : { accessibilityHint: action.accessibilityHint }), disabled: busy || action.disabled === true, loading: pendingAction === action, onPress: () => onAction(action), tone: action.tone ?? fallbackTone, children: action.label }) }));
    return (_jsxs(View, { style: {
            direction: environment.direction,
            flexDirection: stacked ? "column" : "row",
            gap: stacked ? actionGroupRecipe.stackedGap : actionGroupRecipe.inlineGap,
        }, children: [stacked && primaryAction ? renderAction(primaryAction, "primary") : null, secondaryAction ? renderAction(secondaryAction, "secondary") : null, !stacked && primaryAction ? renderAction(primaryAction, "primary") : null] }));
}
function resolveOverlayAccessibleTitle(title, accessibilityTitle) {
    if (accessibilityTitle !== undefined)
        return accessibilityTitle;
    if (typeof title === "string")
        return title;
    // Reached only from untyped callers; failing loudly beats an unnamed modal.
    throw new TypeError("An element `title` requires `accessibilityTitle` for the modal accessible name");
}
/** Native modal boundary with one reasoned close intent for each user attempt. */
export function Dialog({ open, defaultOpen, onOpenChange, title, accessibilityTitle, description, children, primaryAction, secondaryAction, dismissible = true, busy: externalBusy = false, onActionError, size = dialogRecipe.defaults.size, motionOrigin, closeLabel, returnFocusRef, contentStyle, onShow, initialFocus = initialFocusDefaults.overlay, overlayLayer, scrollEnabled = true, surface = "canvas", ...modalProps }) {
    const [actionPending, setActionPending] = useState(null);
    const actionRun = useRef(null);
    const busy = externalBusy || actionPending !== null;
    // Late results must not close a reopened or unmounted dialog.
    useEffect(() => {
        if (open === false) {
            actionRun.current = null;
            setActionPending(null);
        }
        return () => { actionRun.current = null; };
    }, [open]);
    const { environment, palette, tokens, designProfile } = useHjmNativeTheme();
    // The profile floating role is shared with Web. Modal lifecycle, inset and
    // action state remain recipe-owned; changing decoration must not replace them.
    const surfaceShadow = designProfile?.tokens.shadow.floating ?? dialogRecipe.content.shadow;
    const accessibleTitle = resolveOverlayAccessibleTitle(title, accessibilityTitle);
    const viewportPadding = useDialogViewportPadding();
    // The card's room is the region the dialog is presented in (a mini-app body inside an OverlayRegion is narrower than
    // the window), so its button stacking follows that width; outside a region it is the window (2026-12-08).
    const { width: viewportWidth } = useRegionViewport();
    const [visible, changeOpen] = useReasonedOpenState({
        ...(open === undefined ? {} : { open }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const previousVisible = useRef(visible);
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const [nativeVisible, setNativeVisible] = useState(visible);
    // Entry focus waits for the native presentation (onShow) so it runs after the enter animation's interaction.
    const [entered, setEntered] = useState(false);
    // On the overlay stack from opening until the exit has fully torn down (where return focus runs), so screens below
    // keep a pending entry focus until then.
    const [layered, setLayered] = useState(visible);
    useEffect(() => { if (!visible)
        setEntered(false);
    else
        setLayered(true); }, [visible]);
    const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered) });
    const keyboardViewport = useOverlayKeyboardViewport(nativeVisible);
    const nativeVisibleRef = useRef(visible);
    nativeVisibleRef.current = nativeVisible;
    const nativeShownRef = useRef(false);
    const reopenAfterExitRef = useRef(false);
    const sequenceRef = useRef(0);
    const pendingExitRef = useRef(null);
    const [motionProgress] = useState(() => new Animated.Value(0));
    const reducedMotionRef = useRef(environment.reducedMotion);
    reducedMotionRef.current = environment.reducedMotion;
    const exitFallbackTask = useRef(null);
    const cancelExitFallback = useCallback(() => {
        exitFallbackTask.current?.cancel();
        exitFallbackTask.current = null;
    }, []);
    const originContentRef = useRef(null);
    const originLayout = useRef(null);
    const originRef = useRef(motionOrigin);
    originRef.current = motionOrigin;
    const measurementRun = useRef(0);
    const measurementDeadline = useRef(null);
    const [originTransform, setOriginTransform] = useState(null);
    const startEnter = useCallback(() => {
        const run = ++measurementRun.current;
        if (measurementDeadline.current)
            clearTimeout(measurementDeadline.current);
        let measured = false;
        motionProgress.stopAnimation();
        const play = (destination) => {
            if (measured || run !== measurementRun.current || !visibleRef.current)
                return;
            measured = true;
            if (measurementDeadline.current)
                clearTimeout(measurementDeadline.current);
            measurementDeadline.current = null;
            setOriginTransform(resolveOriginTransition(originRef.current, destination, reducedMotionRef.current));
            Animated.timing(motionProgress, {
                toValue: 1,
                duration: dialogRecipe.transition.enter.duration,
                easing: Easing.bezier(...easing[dialogRecipe.transition.enter.easing]),
                useNativeDriver: true,
            }).start();
        };
        // Measure the actual modal window, never infer its center from the app window:
        // safe areas and keyboards change the destination independently of the trigger.
        if (originRef.current && !reducedMotionRef.current && originContentRef.current?.measureInWindow) {
            // Optional geometry must not leave an invisible modal if a host drops the callback.
            // Limit that wait to the existing enter interval; late results cannot restart it.
            measurementDeadline.current = setTimeout(() => play(), dialogRecipe.transition.enter.duration);
            try {
                originContentRef.current.measureInWindow((x, y, width, height) => play({ x, y, width, height }));
            }
            catch {
                play();
            }
        }
        else
            play();
    }, [motionProgress]);
    const completeExit = useCallback((token) => {
        if (pendingExitRef.current?.token !== token)
            return;
        cancelExitFallback();
        pendingExitRef.current = null;
        if (visibleRef.current && reopenAfterExitRef.current) {
            reopenAfterExitRef.current = false;
            motionProgress.setValue(0);
            const keptNativeHost = nativeVisibleRef.current;
            nativeVisibleRef.current = true;
            setNativeVisible(true);
            if (keptNativeHost)
                startEnter();
            return;
        }
        if (!visibleRef.current) {
            setLayered(false);
            focusNativeTarget(returnFocusRef);
        }
    }, [cancelExitFallback, motionProgress, returnFocusRef, startEnter]);
    const startExit = useCallback((token) => {
        measurementRun.current += 1;
        if (measurementDeadline.current)
            clearTimeout(measurementDeadline.current);
        measurementDeadline.current = null;
        motionProgress.stopAnimation();
        Animated.timing(motionProgress, {
            toValue: 0,
            duration: reducedMotionRef.current ? 0 : dialogRecipe.transition.exit.duration,
            easing: Easing.bezier(...easing[dialogRecipe.transition.exit.easing]),
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (!finished || pendingExitRef.current?.token !== token)
                return;
            if (visibleRef.current && reopenAfterExitRef.current) {
                completeExit(token);
                return;
            }
            pendingExitRef.current.awaitNativeDismiss = shouldAwaitNativeModalDismiss(nativeShownRef.current);
            nativeShownRef.current = false;
            nativeVisibleRef.current = false;
            setNativeVisible(false);
        });
    }, [completeExit, motionProgress]);
    useEffect(() => {
        if (!previousVisible.current && visible) {
            if (pendingExitRef.current) {
                reopenAfterExitRef.current = true;
            }
            else {
                motionProgress.setValue(0);
                nativeVisibleRef.current = true;
                setNativeVisible(true);
            }
        }
        else if (previousVisible.current && !visible) {
            const token = sequenceRef.current + 1;
            sequenceRef.current = token;
            pendingExitRef.current = { token, awaitNativeDismiss: false };
            startExit(token);
        }
        previousVisible.current = visible;
    }, [motionProgress, startExit, visible]);
    useEffect(() => {
        cancelExitFallback();
        if (nativeVisible)
            return undefined;
        const pending = pendingExitRef.current;
        if (!pending || pending.awaitNativeDismiss)
            return undefined;
        const task = scheduleAfterNativeModalTeardown(() => {
            exitFallbackTask.current = null;
            if (!nativeVisibleRef.current && pendingExitRef.current?.token === pending.token) {
                completeExit(pending.token);
            }
        });
        exitFallbackTask.current = task;
        return cancelExitFallback;
    }, [cancelExitFallback, completeExit, nativeVisible]);
    useEffect(() => () => {
        measurementRun.current += 1;
        if (measurementDeadline.current)
            clearTimeout(measurementDeadline.current);
        cancelExitFallback();
        motionProgress.stopAnimation();
    }, [cancelExitFallback, motionProgress]);
    const requestClose = (reason) => {
        if (dismissible && !busy && !actionRun.current)
            changeOpen(false, { reason });
    };
    const runAction = (action) => {
        if (busy || actionRun.current || action.disabled)
            return;
        const run = {};
        actionRun.current = run;
        const finish = (succeeded, error) => {
            if (actionRun.current !== run)
                return;
            actionRun.current = null;
            setActionPending(null);
            // Bypass requestClose: its captured busy state may be stale.
            if (succeeded) {
                if (dismissible)
                    changeOpen(false, { reason: "close-action" });
            }
            else if (onActionError)
                onActionError(error);
            else if (isDevelopment())
                console.error("[@hjmds/react-native] Dialog action failed without onActionError; the dialog stays open.", error);
        };
        try {
            const result = action.onPress();
            if (result && typeof result.then === "function") {
                setActionPending(action);
                void result.then(() => finish(true), error => finish(false, error));
            }
            else
                finish(true);
        }
        catch (error) {
            finish(false, error);
        }
    };
    const sizeRecipe = dialogRecipe.sizes[size];
    const contentBackground = resolveColorReference(surface === "elevated" ? dialogRecipe.content.elevatedBackground : dialogRecipe.content.background, palette);
    const contentBorder = resolveColorReference(dialogRecipe.content.border, palette);
    const contentBorderWidth = surface === "elevated" ? 0 : dialogRecipe.content.borderWidth;
    const stackActions = environment.textScale >= 1.6 || viewportWidth < 480;
    // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
    return (_jsx(ScreenBodyInsetContext.Provider, { value: 0, children: _jsx(ScreenBodyScrollContext.Provider, { value: null, children: _jsx(BottomNavigationInsetContext.Provider, { value: 0, children: _jsx(ScreenHeaderEdgeReporterContext.Provider, { value: null, children: _jsx(RaisedSurfaceContext.Provider, { value: surface === "elevated", children: _jsx(InitialFocusProvider, { scope: focusScope, children: _jsx(OverlayPresenter, { ...modalProps, animationType: "none", onDismiss: () => {
                                    nativeShownRef.current = false;
                                    const pending = pendingExitRef.current;
                                    if (pending)
                                        completeExit(pending.token);
                                }, onRequestClose: () => requestClose("back"), onShow: (event) => {
                                    nativeShownRef.current = true;
                                    startEnter();
                                    setEntered(true);
                                    onShow?.(event);
                                }, statusBarTranslucent: true, transparent: true, visible: nativeVisible, children: _jsxs(ModalInteractionBoundary, { visible: visible, onTouchStart: focusScope.onTouchStart, children: [_jsxs(Animated.View, { onLayout: (event) => keyboardViewport.setLayerHeight(event.nativeEvent.layout.height), style: {
                                                flex: 1,
                                                justifyContent: "center",
                                                opacity: motionProgress,
                                                ...viewportPadding,
                                                paddingBottom: keyboardViewport.dockedKeyboard
                                                    ? spacing.md + keyboardViewport.keyboardInset
                                                    : viewportPadding.paddingBottom,
                                            }, children: [_jsx(Scrim, {}), dismissible ? (_jsx(Pressable, { accessible: false, importantForAccessibility: "no-hide-descendants", onPress: () => requestClose("outside"), style: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 } })) : null, _jsxs(Animated.View, { ref: originContentRef, onLayout: (event) => {
                                                        const { width, height } = event.nativeEvent.layout;
                                                        const previous = originLayout.current;
                                                        originLayout.current = { width, height };
                                                        // Error copy, keyboard or rotation may change the destination after entry.
                                                        // Fade instead of returning through stale dimensions; a later open remeasures.
                                                        if (previous && (previous.width !== width || previous.height !== height))
                                                            setOriginTransform(null);
                                                    }, accessibilityLabel: [accessibleTitle, description].filter(Boolean).join(", "), accessibilityState: { busy }, accessibilityViewIsModal: true, importantForAccessibility: "yes", role: "dialog", style: [
                                                        {
                                                            alignSelf: "center",
                                                            backgroundColor: contentBackground,
                                                            borderColor: contentBorder,
                                                            borderRadius: tokens.radius[dialogRecipe.content.radius],
                                                            borderWidth: contentBorderWidth,
                                                            ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                                                            gap: dialogRecipe.content.gap,
                                                            maxWidth: sizeRecipe.maxWidth,
                                                            maxHeight: "100%",
                                                            flexShrink: 1,
                                                            padding: sizeRecipe.padding,
                                                            shadowColor: surfaceShadow.color,
                                                            shadowOffset: { width: 0, height: surfaceShadow.offsetY },
                                                            shadowOpacity: surfaceShadow.opacity,
                                                            shadowRadius: surfaceShadow.radius,
                                                            width: "100%",
                                                        },
                                                        originTransform && !environment.reducedMotion ? { transform: [
                                                                { translateX: motionProgress.interpolate({ inputRange: [0, 1], outputRange: [originTransform.translateX, 0] }) },
                                                                { translateY: motionProgress.interpolate({ inputRange: [0, 1], outputRange: [originTransform.translateY, 0] }) },
                                                                { scaleX: motionProgress.interpolate({ inputRange: [0, 1], outputRange: [originTransform.scaleX, 1] }) },
                                                                { scaleY: motionProgress.interpolate({ inputRange: [0, 1], outputRange: [originTransform.scaleY, 1] }) },
                                                            ] } : undefined,
                                                        contentStyle,
                                                    ], children: [_jsxs(View, { style: { flexShrink: 1, gap: description ? spacing.xs : dialogRecipe.content.gap }, children: [_jsxs(View, { style: {
                                                                        alignItems: "flex-start",
                                                                        direction: environment.direction,
                                                                        flexDirection: "row",
                                                                        gap: spacing.sm,
                                                                    }, children: [_jsx(View, { style: { flex: 1 }, children: _jsx(Text, { accessibilityRole: "header", tone: "primary", variant: "title", children: title }) }), dismissible ? (_jsx(IconButton, { disabled: busy, label: closeLabel, onPress: () => requestClose("close-action"), children: _jsx(CloseGlyph, {}) })) : null] }), description || children ? (_jsxs(DialogScrollBody, { gap: dialogRecipe.content.gap, scrollEnabled: scrollEnabled, children: [description ? _jsx(Text, { tone: "muted", children: description }) : null, _jsx(KeyboardAvoidanceContext.Provider, { value: true, children: children })] })) : null] }), _jsx(OverlayActions, { busy: busy, onAction: runAction, pendingAction: actionPending, stacked: stackActions, ...(primaryAction === undefined ? {} : { primaryAction }), ...(secondaryAction === undefined ? {} : { secondaryAction }) })] })] }), overlayLayer ? _jsx(Animated.View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { bottom: 0, left: 0, opacity: motionProgress, position: "absolute", right: 0, top: 0 }, children: overlayLayer }) : null] }) }) }) }) }) }) }) }));
}
/** Contract session owns duplicate confirms, busy dismissal, error and settlement. */
export function AlertDialog({ open, defaultOpen, onOpenChange, request, confirmDisabled = false, size = alertDialogRecipe.defaults.size, returnFocusRef, onResult, contentStyle, onShow, surface = "canvas", ...modalProps }) {
    // Prompt-style content with one text entry is focused on open; confirm-only dialogs have no field to choose.
    const initialFocus = initialFocusDefaults.overlay;
    validateAlertDialogRequest(request);
    const viewportPadding = useDialogViewportPadding();
    const { colors, environment, palette, tokens, designProfile } = useHjmNativeTheme();
    // The profile floating role is shared with Web. Modal lifecycle, inset and
    // action state remain recipe-owned; changing decoration must not replace them.
    const surfaceShadow = designProfile?.tokens.shadow.floating ?? alertDialogRecipe.content.shadow;
    // Button stacking follows the region the alert is presented in, the window outside one (as Dialog, 2026-12-08).
    const { width: viewportWidth } = useRegionViewport();
    const [visible, changeOpen] = useReasonedOpenState({
        ...(open === undefined ? {} : { open }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const requestRef = useRef(request);
    requestRef.current = request;
    const [session, setSession] = useState(() => createAlertDialogSession(request));
    const phase = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
    const previousVisible = useRef(visible);
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const [nativeVisible, setNativeVisible] = useState(visible);
    // Entry focus waits for the native presentation (onShow) so it runs after the enter animation's interaction.
    const [entered, setEntered] = useState(false);
    // On the overlay stack from opening until the exit has fully torn down (where return focus runs), so screens below
    // keep a pending entry focus until then.
    const [layered, setLayered] = useState(visible);
    useEffect(() => { if (!visible)
        setEntered(false);
    else
        setLayered(true); }, [visible]);
    const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered) });
    const keyboardViewport = useOverlayKeyboardViewport(nativeVisible);
    const nativeVisibleRef = useRef(visible);
    nativeVisibleRef.current = nativeVisible;
    const nativeShownRef = useRef(false);
    const reopenAfterExitRef = useRef(false);
    const [motionProgress] = useState(() => new Animated.Value(0));
    const reducedMotionRef = useRef(environment.reducedMotion);
    reducedMotionRef.current = environment.reducedMotion;
    const sessionRef = useRef(session);
    sessionRef.current = session;
    const pendingExitSessions = useRef([]);
    const suppressedResults = useRef(new WeakSet());
    const rearmTimer = useRef(null);
    const exitFallbackTask = useRef(null);
    const onResultRef = useRef(onResult);
    onResultRef.current = onResult;
    const cancelRef = useRef(null);
    const confirmRef = useRef(null);
    const cancelExitFallback = useCallback(() => {
        exitFallbackTask.current?.cancel();
        exitFallbackTask.current = null;
    }, []);
    const ensurePendingExit = useCallback((target, awaitNativeDismiss = false) => {
        const pending = pendingExitSessions.current.find((candidate) => candidate.session === target);
        if (pending) {
            pending.awaitNativeDismiss ||= awaitNativeDismiss;
            return;
        }
        pendingExitSessions.current.push({ session: target, awaitNativeDismiss });
    }, []);
    const startEnter = useCallback(() => {
        motionProgress.stopAnimation();
        Animated.timing(motionProgress, {
            toValue: 1,
            duration: alertDialogRecipe.transition.enter.duration,
            easing: Easing.bezier(...easing[alertDialogRecipe.transition.enter.easing]),
            useNativeDriver: true,
        }).start();
    }, [motionProgress]);
    const completeExit = useCallback((target) => {
        cancelExitFallback();
        pendingExitSessions.current = pendingExitSessions.current.filter((candidate) => candidate.session !== target);
        if (!target.completeExit())
            return;
        if (visibleRef.current &&
            reopenAfterExitRef.current &&
            pendingExitSessions.current.length === 0) {
            reopenAfterExitRef.current = false;
            const nextSession = createAlertDialogSession(requestRef.current);
            setSession(nextSession);
            motionProgress.setValue(0);
            const keptNativeHost = nativeVisibleRef.current;
            nativeVisibleRef.current = true;
            setNativeVisible(true);
            if (keptNativeHost)
                startEnter();
            return;
        }
        if (!visibleRef.current) {
            setLayered(false);
            focusNativeTarget(returnFocusRef);
        }
    }, [cancelExitFallback, motionProgress, returnFocusRef, startEnter]);
    const startExit = useCallback((target) => {
        motionProgress.stopAnimation();
        Animated.timing(motionProgress, {
            toValue: 0,
            duration: reducedMotionRef.current
                ? 0
                : alertDialogRecipe.transition.exit.duration,
            easing: Easing.bezier(...easing[alertDialogRecipe.transition.exit.easing]),
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (!finished ||
                !pendingExitSessions.current.some((candidate) => candidate.session === target)) {
                return;
            }
            if (visibleRef.current && reopenAfterExitRef.current) {
                completeExit(target);
                return;
            }
            const pending = pendingExitSessions.current.find((candidate) => candidate.session === target);
            if (!pending)
                return;
            pending.awaitNativeDismiss = shouldAwaitNativeModalDismiss(nativeShownRef.current);
            nativeShownRef.current = false;
            nativeVisibleRef.current = false;
            setNativeVisible(false);
        });
    }, [completeExit, motionProgress]);
    useEffect(() => {
        if (!previousVisible.current && visible) {
            if (pendingExitSessions.current.length > 0) {
                reopenAfterExitRef.current = true;
            }
            else {
                setSession(createAlertDialogSession(requestRef.current));
                motionProgress.setValue(0);
                nativeVisibleRef.current = true;
                setNativeVisible(true);
            }
        }
        else if (previousVisible.current && !visible) {
            const snapshot = session.getSnapshot();
            if (snapshot.status === "idle" || snapshot.status === "error") {
                session.cancel("programmatic");
            }
            ensurePendingExit(session);
            startExit(session);
        }
        previousVisible.current = visible;
    }, [ensurePendingExit, motionProgress, session, startExit, visible]);
    useEffect(() => {
        cancelExitFallback();
        if (nativeVisible)
            return undefined;
        const pending = pendingExitSessions.current[0];
        if (!pending || pending.awaitNativeDismiss)
            return undefined;
        const task = scheduleAfterNativeModalTeardown(() => {
            exitFallbackTask.current = null;
            if (!nativeVisibleRef.current &&
                pendingExitSessions.current.some((candidate) => candidate.session === pending.session)) {
                completeExit(pending.session);
            }
        });
        exitFallbackTask.current = task;
        return cancelExitFallback;
    }, [cancelExitFallback, completeExit, nativeVisible]);
    useEffect(() => {
        void session.result.then((result) => {
            if (!suppressedResults.current.has(session))
                onResultRef.current?.(result);
        });
    }, [session]);
    useEffect(() => () => {
        if (rearmTimer.current !== null)
            clearTimeout(rearmTimer.current);
        cancelExitFallback();
        motionProgress.stopAnimation();
        const pending = pendingExitSessions.current.map((entry) => entry.session);
        pendingExitSessions.current = [];
        for (const target of new Set([...pending, sessionRef.current])) {
            suppressedResults.current.add(target);
            target.interrupt();
        }
    }, [cancelExitFallback, motionProgress]);
    const requestClose = (target, reason) => {
        ensurePendingExit(target);
        changeOpen(false, { reason });
        if (open !== undefined) {
            if (rearmTimer.current !== null)
                clearTimeout(rearmTimer.current);
            rearmTimer.current = setTimeout(() => {
                rearmTimer.current = null;
                if (!visibleRef.current)
                    return;
                pendingExitSessions.current = pendingExitSessions.current.filter((candidate) => candidate.session !== target);
                suppressedResults.current.add(target);
                target.interrupt();
                setSession(createAlertDialogSession(requestRef.current));
            }, 0);
        }
    };
    const busy = phase.status === "busy";
    const error = phase.status === "error" ? phase.message : undefined;
    const cancel = (reason) => {
        if (!session.cancel(reason))
            return;
        requestClose(session, reason);
    };
    const confirm = () => {
        if (confirmDisabled)
            return;
        void session.confirm().then((closing) => {
            if (closing)
                requestClose(session, "confirm");
        });
    };
    const focusLeastDestructive = (event) => {
        nativeShownRef.current = true;
        startEnter();
        const focus = getAlertDialogInitialFocus(request.mode) === "cancel" ? cancelRef : confirmRef;
        focusNativeTarget(focus);
        onShow?.(event);
    };
    const resolvedTone = request.tone ?? alertDialogRecipe.defaults.tone;
    const toneRecipe = alertDialogRecipe.tones[resolvedTone];
    const sizeRecipe = alertDialogRecipe.sizes[size];
    const stackActions = viewportWidth < alertDialogRecipe.actions.stackBelow ||
        environment.textScale >= 1.6;
    const contentBackground = resolveColorReference(surface === "elevated" ? alertDialogRecipe.content.elevatedBackground : alertDialogRecipe.content.background, palette);
    const contentBorder = resolveColorReference(alertDialogRecipe.content.border, palette);
    const contentBorderWidth = surface === "elevated" ? 0 : alertDialogRecipe.content.borderWidth;
    const confirmBackground = resolveColorReference(toneRecipe.confirm, palette);
    const confirmContent = resolveColorReference(toneRecipe.confirmContent, palette);
    const errorColor = resolveColorReference(alertDialogRecipe.error.color, palette);
    const confirmAction = (_jsx(Pressable, { ref: confirmRef, accessibilityLabel: request.confirmLabel, accessibilityRole: "button", accessibilityState: { busy, disabled: busy || confirmDisabled }, disabled: busy || confirmDisabled, onPress: confirm, style: ({ pressed }) => [
            minimumTargetStyle,
            {
                alignItems: "center",
                backgroundColor: confirmBackground,
                borderRadius: tokens.radius.md,
                flex: stackActions ? undefined : 1,
                justifyContent: "center",
                minWidth: alertDialogRecipe.actions.minButtonWidth,
                opacity: busy || confirmDisabled ? 0.5 : pressed ? 0.86 : 1,
                paddingHorizontal: spacing.md,
            },
        ], children: _jsx(Text, { style: { color: confirmContent }, variant: "label", children: request.confirmLabel }) }));
    // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
    return (_jsx(ScreenBodyInsetContext.Provider, { value: 0, children: _jsx(ScreenBodyScrollContext.Provider, { value: null, children: _jsx(BottomNavigationInsetContext.Provider, { value: 0, children: _jsx(ScreenHeaderEdgeReporterContext.Provider, { value: null, children: _jsx(RaisedSurfaceContext.Provider, { value: surface === "elevated", children: _jsx(InitialFocusProvider, { scope: focusScope, children: _jsx(OverlayPresenter, { ...modalProps, animationType: "none", onDismiss: () => {
                                    nativeShownRef.current = false;
                                    const pending = pendingExitSessions.current[0];
                                    if (pending)
                                        completeExit(pending.session);
                                }, onRequestClose: () => cancel("back"), onShow: (event) => { focusLeastDestructive(event); setEntered(true); }, statusBarTranslucent: true, transparent: true, visible: nativeVisible, children: _jsx(ModalInteractionBoundary, { visible: visible, onTouchStart: focusScope.onTouchStart, children: _jsxs(Animated.View, { onLayout: (event) => keyboardViewport.setLayerHeight(event.nativeEvent.layout.height), style: {
                                            flex: 1,
                                            justifyContent: "center",
                                            opacity: motionProgress,
                                            ...viewportPadding,
                                            paddingBottom: keyboardViewport.dockedKeyboard
                                                ? spacing.md + keyboardViewport.keyboardInset
                                                : viewportPadding.paddingBottom,
                                        }, children: [_jsx(Scrim, {}), _jsxs(View, { accessibilityLabel: `${request.title}, ${request.description}`, accessibilityState: { busy }, accessibilityViewIsModal: true, importantForAccessibility: "yes", role: "alertdialog", style: [
                                                    {
                                                        alignSelf: "center",
                                                        backgroundColor: contentBackground,
                                                        borderColor: contentBorder,
                                                        borderRadius: tokens.radius[alertDialogRecipe.content.radius],
                                                        borderWidth: contentBorderWidth,
                                                        ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                                                        gap: alertDialogRecipe.content.gap,
                                                        maxWidth: sizeRecipe.maxWidth,
                                                        maxHeight: "100%",
                                                        flexShrink: 1,
                                                        padding: sizeRecipe.padding,
                                                        shadowColor: surfaceShadow.color,
                                                        shadowOffset: {
                                                            width: 0,
                                                            height: surfaceShadow.offsetY,
                                                        },
                                                        shadowOpacity: surfaceShadow.opacity,
                                                        shadowRadius: surfaceShadow.radius,
                                                        width: "100%",
                                                    },
                                                    contentStyle,
                                                ], children: [_jsxs(DialogScrollBody, { gap: spacing.xs, children: [_jsx(Text, { accessibilityRole: "header", tone: "primary", variant: "title", children: request.title }), _jsx(Text, { tone: "muted", children: request.description }), error ? (_jsx(Text, { accessibilityLiveRegion: "assertive", accessibilityRole: "alert", style: { color: errorColor }, children: error })) : null] }), _jsxs(View, { style: {
                                                            direction: environment.direction,
                                                            flexDirection: stackActions ? "column" : "row",
                                                            gap: stackActions
                                                                ? alertDialogRecipe.actions.stackedGap
                                                                : alertDialogRecipe.actions.gap,
                                                        }, children: [stackActions ? confirmAction : null, request.mode === "confirm" ? (_jsx(Pressable, { ref: cancelRef, accessibilityLabel: request.cancelLabel, accessibilityRole: "button", accessibilityState: { disabled: busy }, disabled: busy, onPress: () => cancel("cancel-action"), style: ({ pressed }) => [
                                                                    minimumTargetStyle,
                                                                    {
                                                                        alignItems: "center",
                                                                        // The cancel action is a quiet outline on the dialog surface. surfaceAlt
                                                                        // turned it into a tinted slab wherever a product brands that token
                                                                        // (BurnTok's pale blue, 2026-09-27), competing with the confirm fill.
                                                                        backgroundColor: colors.bg,
                                                                        borderColor: colors.border,
                                                                        borderRadius: tokens.radius.md,
                                                                        borderWidth: 1,
                                                                        flex: stackActions ? undefined : 1,
                                                                        justifyContent: "center",
                                                                        minWidth: alertDialogRecipe.actions.minButtonWidth,
                                                                        opacity: busy ? 0.5 : pressed ? 0.86 : 1,
                                                                        paddingHorizontal: spacing.md,
                                                                    },
                                                                ], children: _jsx(Text, { variant: "label", children: request.cancelLabel }) })) : null, stackActions ? null : confirmAction] })] })] }) }) }) }) }) }) }) }) }));
}
/** Native Sheet applies policy before emitting a concrete dismissal reason. */
export function Sheet({ open, defaultOpen, onOpenChange, title, accessibilityTitle, description, children, footer, placement = "bottom", size = sheetRecipe.defaults.size, busy = false, dismissPolicy, swipeDirection, closeLabel, returnFocusRef, safeAreaInsets: suppliedSafeAreaInsets, onDismissComplete, contentStyle, 
// Default on since the 2026-10-16 keyboard audit: input sheets that forgot the opt-in were covered.
keyboardAvoidance = true, scrollable = false, showClose, onShow, initialFocus = initialFocusDefaults.overlay, surface = "canvas", titleVisibility = "hidden", ...modalProps }) {
    const { environment, palette, tokens, designProfile } = useHjmNativeTheme();
    // The profile floating role is shared with Web. Modal lifecycle, inset and
    // action state remain recipe-owned; changing decoration must not replace them.
    const surfaceShadow = designProfile?.tokens.shadow.floating ?? sheetRecipe.content.shadow;
    // Default to the provider's window insets so a bare <Sheet> clears the home
    // indicator and navigation bar (2026-09-30 audit). Edges the call site passes win.
    // Inside an OverlayRegion the region's insets replace the window's (its layer is the coordinate space).
    const providerInsets = useOverlaySafeAreaInsets();
    const safeAreaInsets = {
        top: suppliedSafeAreaInsets?.top ?? providerInsets.top,
        right: suppliedSafeAreaInsets?.right ?? providerInsets.right,
        bottom: suppliedSafeAreaInsets?.bottom ?? providerInsets.bottom,
        left: suppliedSafeAreaInsets?.left ?? providerInsets.left,
    };
    const accessibleTitle = resolveOverlayAccessibleTitle(title, accessibilityTitle);
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const sizeRatio = sheetRecipe.sizes[size];
    const policy = resolveSheetDismissPolicy(placement, dismissPolicy);
    const closeVisible = resolveSheetCloseButton(placement, showClose);
    // A visible title with no description takes the start of the × row (see the header below).
    const titleInHeaderRow = titleVisibility === "visible" && !description && policy.dismissible && closeVisible;
    const [visible, changeOpen] = useReasonedOpenState({
        ...(open === undefined ? {} : { open }),
        ...(defaultOpen === undefined ? {} : { defaultOpen }),
        ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const lifecycle = useRef(createSheetLifecycle(visible));
    const previousVisible = useRef(visible);
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const [nativeVisible, setNativeVisible] = useState(visible);
    // Entry focus waits for the native presentation (onShow) so it runs after the enter animation's interaction.
    const [entered, setEntered] = useState(false);
    // On the overlay stack from opening until the exit has fully torn down (where return focus runs), so screens below
    // keep a pending entry focus until then.
    const [layered, setLayered] = useState(visible);
    useEffect(() => { if (!visible)
        setEntered(false);
    else
        setLayered(true); }, [visible]);
    const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered), enabled: placement !== "bottom" });
    const { viewportHeight, keyboardInset, dockedKeyboard, setLayerHeight } = useOverlayKeyboardViewport(nativeVisible, keyboardAvoidance);
    const nativeVisibleRef = useRef(visible);
    nativeVisibleRef.current = nativeVisible;
    const nativeShownRef = useRef(false);
    const reopenAfterDismissRef = useRef(false);
    const dismissingCycle = useRef(null);
    const [motionProgress] = useState(() => new Animated.Value(0));
    const reducedMotionRef = useRef(environment.reducedMotion);
    reducedMotionRef.current = environment.reducedMotion;
    const pendingDismissReason = useRef(null);
    const pendingDismissals = useRef([]);
    const rearmTimer = useRef(null);
    const dismissFallbackTask = useRef(null);
    const insets = {
        top: safeAreaInsets.top ?? 0,
        right: safeAreaInsets.right ?? 0,
        bottom: safeAreaInsets.bottom ?? 0,
        left: safeAreaInsets.left ?? 0,
    };
    for (const [edge, value] of Object.entries(insets)) {
        if (!Number.isFinite(value) || value < 0) {
            throw new RangeError(`Sheet safeAreaInsets.${edge} must be non-negative`);
        }
    }
    const availableHeight = Math.max(0, viewportHeight - keyboardInset - insets.top);
    const bottomInset = dockedKeyboard ? 0 : insets.bottom;
    const cancelDismissFallback = useCallback(() => {
        dismissFallbackTask.current?.cancel();
        dismissFallbackTask.current = null;
    }, []);
    const startEnter = useCallback(() => {
        motionProgress.stopAnimation();
        Animated.timing(motionProgress, {
            toValue: 1,
            duration: sheetRecipe.transition.enter.duration,
            easing: Easing.bezier(...easing[sheetRecipe.transition.enter.easing]),
            useNativeDriver: true,
        }).start();
    }, [motionProgress]);
    const startExit = useCallback((cycle) => {
        motionProgress.stopAnimation();
        Animated.timing(motionProgress, {
            toValue: 0,
            duration: reducedMotionRef.current
                ? 0
                : sheetRecipe.transition.exit.duration,
            easing: Easing.bezier(...easing[sheetRecipe.transition.exit.easing]),
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (!finished ||
                visibleRef.current ||
                dismissingCycle.current !== cycle) {
                return;
            }
            const pending = pendingDismissals.current.find((candidate) => candidate.cycle === cycle);
            if (!pending)
                return;
            pending.awaitNativeDismiss = shouldAwaitNativeModalDismiss(nativeShownRef.current);
            nativeShownRef.current = false;
            nativeVisibleRef.current = false;
            setNativeVisible(false);
        });
    }, [motionProgress]);
    const completeDismiss = useCallback((cycle) => {
        cancelDismissFallback();
        const pending = pendingDismissals.current.find((candidate) => candidate.cycle === cycle);
        if (!pending || !lifecycle.current.completeDismiss(cycle))
            return;
        pendingDismissals.current = pendingDismissals.current.filter((candidate) => candidate.cycle !== cycle);
        if (dismissingCycle.current === cycle)
            dismissingCycle.current = null;
        if (visibleRef.current &&
            reopenAfterDismissRef.current &&
            pendingDismissals.current.length === 0) {
            reopenAfterDismissRef.current = false;
            lifecycle.current.open();
            motionProgress.setValue(0);
            nativeVisibleRef.current = true;
            setNativeVisible(true);
            return;
        }
        if (!visibleRef.current) {
            onDismissComplete?.({ reason: pending.reason });
            setLayered(false);
            focusNativeTarget(returnFocusRef);
        }
    }, [cancelDismissFallback, motionProgress, onDismissComplete, returnFocusRef]);
    useEffect(() => {
        if (!previousVisible.current && visible) {
            const activeExit = dismissingCycle.current;
            if (activeExit !== null && nativeVisibleRef.current) {
                motionProgress.stopAnimation();
                lifecycle.current.completeDismiss(activeExit);
                pendingDismissals.current = pendingDismissals.current.filter((candidate) => candidate.cycle !== activeExit);
                dismissingCycle.current = null;
                reopenAfterDismissRef.current = false;
                lifecycle.current.open();
                startEnter();
            }
            else if (pendingDismissals.current.length > 0) {
                reopenAfterDismissRef.current = true;
            }
            else {
                lifecycle.current.open();
                motionProgress.setValue(0);
                nativeVisibleRef.current = true;
                setNativeVisible(true);
            }
        }
        if (previousVisible.current && !visible) {
            pendingDismissReason.current ??= "programmatic";
            const cycle = lifecycle.current.beginDismiss();
            if (cycle !== null) {
                dismissingCycle.current = cycle;
                pendingDismissals.current.push({
                    cycle,
                    reason: pendingDismissReason.current,
                    awaitNativeDismiss: false,
                });
                startExit(cycle);
            }
            pendingDismissReason.current = null;
        }
        previousVisible.current = visible;
    }, [motionProgress, startEnter, startExit, visible]);
    useEffect(() => {
        cancelDismissFallback();
        if (nativeVisible)
            return undefined;
        const pending = pendingDismissals.current[0];
        if (!pending || pending.awaitNativeDismiss)
            return undefined;
        const task = scheduleAfterNativeModalTeardown(() => {
            dismissFallbackTask.current = null;
            if (!nativeVisibleRef.current &&
                pendingDismissals.current.some((candidate) => candidate.cycle === pending.cycle)) {
                completeDismiss(pending.cycle);
            }
        });
        dismissFallbackTask.current = task;
        return cancelDismissFallback;
    }, [cancelDismissFallback, completeDismiss, nativeVisible]);
    useEffect(() => () => {
        if (rearmTimer.current !== null)
            clearTimeout(rearmTimer.current);
        cancelDismissFallback();
        motionProgress.stopAnimation();
    }, [cancelDismissFallback, motionProgress]);
    const requestClose = (reason) => {
        if (!canDismissSheet(reason, busy, policy))
            return;
        if (!lifecycle.current.requestClose(reason, busy, policy))
            return;
        pendingDismissReason.current = reason;
        changeOpen(false, { reason });
        if (open !== undefined) {
            if (rearmTimer.current !== null)
                clearTimeout(rearmTimer.current);
            rearmTimer.current = setTimeout(() => {
                rearmTimer.current = null;
                if (!visibleRef.current)
                    return;
                lifecycle.current = createSheetLifecycle(true);
                pendingDismissReason.current = null;
                // The owner kept the sheet open (an unsaved-input question, 2026-12-07 Utilverse leave guard). A drag that
                // asked to close was released where the finger left it, and the reset effect only runs when `visible`
                // changes, so the sheet must spring back here or it stays half dragged down.
                settleDrag();
            }, 0);
        }
    };
    const physicalPlacement = placement === "bottom"
        ? "bottom"
        : placement === "start"
            ? environment.direction === "rtl" ? "right" : "left"
            : environment.direction === "rtl" ? "left" : "right";
    const side = physicalPlacement !== "bottom";
    const translationDistance = side ? windowWidth : windowHeight;
    const hiddenTranslation = physicalPlacement === "left"
        ? -translationDistance
        : translationDistance;
    const enterTranslate = motionProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [hiddenTranslation, 0],
    });
    // Drag-to-dismiss (2026-10-16 user decision; the body joined 2026-10-27): the sheet follows the finger downward;
    // release past the distance or velocity threshold closes with reason "swipe", otherwise it springs back.
    const [dragOffset] = useState(() => new Animated.Value(0));
    const sheetHeight = useRef(0);
    const showHandle = (!side || swipeDirection === "down") && policy.dismissible && policy.swipeDismiss;
    const closeBlocked = busy && !policy.dismissWhileBusy;
    const canSwipe = showHandle && !closeBlocked;
    const requestCloseRef = useRef(requestClose);
    requestCloseRef.current = requestClose;
    const canSwipeRef = useRef(canSwipe);
    canSwipeRef.current = canSwipe;
    const settleDrag = useCallback(() => Animated.spring(dragOffset, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(), [dragOffset]);
    // The scrollable body only hands a downward drag to the sheet when it is already at the top; otherwise the
    // same finger movement scrolls the content back up (2026-10-27 user decision).
    const bodyScrollY = useRef(0);
    const bodyDragEligible = useRef(true);
    const scrollTouchAllowed = useRef(true);
    // The body ScrollView stops scrolling while the sheet owns the finger, so iOS does not bounce the content
    // under a moving sheet.
    const [bodyDragging, setBodyDragging] = useState(false);
    // A touch that starts inside a nested scroller (SheetBodyScrollContext) belongs to that scroller's pull wiring;
    // the plain body responder must not also claim it, or a scrolled list and the sheet move together.
    const nestedTouch = useRef(false);
    const dragActivationY = useRef(0);
    const wantsDrag = (gesture) => (gesture.numberActiveTouches ?? 1) === 1 && canSwipeRef.current && gesture.dy > sheetDragRecipe.activationDistance && Math.abs(gesture.dy) > Math.abs(gesture.dx);
    // PanResponder owns accumulated distance/velocity. Recreating it on keyboard,
    // layout or owner updates replaces that state while the finger is still down.
    // One gesture physics for every zone: the handle/header, a plain body, and a scrollable body at its top.
    // 2026-10-27: the body used to ignore downward drags, so sheets only closed from the 44pt handle strip.
    const [dragResponders] = useState(() => {
        const physics = {
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => { dragOffset.stopAnimation(); dragOffset.setValue(dragActivationY.current); },
            onPanResponderMove: (_, gesture) => { if (canSwipeRef.current)
                dragOffset.setValue(Math.max(0, dragActivationY.current + gesture.dy)); },
            onPanResponderRelease: (_, gesture) => {
                const distance = dragActivationY.current + gesture.dy;
                dragActivationY.current = 0;
                setBodyDragging(false);
                if (canSwipeRef.current && (distance > sheetHeight.current * sheetDragRecipe.dismissDistanceRatio || gesture.vy > sheetDragRecipe.dismissVelocity))
                    requestCloseRef.current("swipe");
                else
                    settleDrag();
            },
            onPanResponderTerminate: () => { dragActivationY.current = 0; setBodyDragging(false); settleDrag(); },
        };
        return {
            // Bubble phase: a pressable row or field keeps a tap, and yields once the finger clearly moves down.
            // A nested native scroller still wins its own gesture, as before.
            zone: PanResponder.create({ ...physics, onMoveShouldSetPanResponder: (_, gesture) => {
                    if (nestedTouch.current || !wantsDrag(gesture))
                        return false;
                    // RN resets dy on responder grant. Preserve the activating move, including fast single-move flicks.
                    dragActivationY.current = gesture.dy;
                    return true;
                } }),
            // Android only: capture phase so the sheet, not the ScrollView, takes the pull-down that starts at the top.
            scroll: PanResponder.create({
                ...physics,
                onMoveShouldSetPanResponderCapture: (_, gesture) => {
                    // Freeze ownership at touch start; reaching the top during the same scroll must not dismiss.
                    if (gesture.dy < -sheetDragRecipe.activationDistance || (Math.abs(gesture.dx) > sheetDragRecipe.activationDistance && Math.abs(gesture.dx) >= Math.abs(gesture.dy)))
                        bodyDragEligible.current = false;
                    if (!scrollTouchAllowed.current || !bodyDragEligible.current || !wantsDrag(gesture))
                        return false;
                    dragActivationY.current = gesture.dy;
                    return true;
                },
                onPanResponderGrant: () => { setBodyDragging(true); physics.onPanResponderGrant(); },
            }),
        };
    });
    const dragResponder = dragResponders.zone;
    // iOS UIScrollView keeps its own pan even under a JS responder (RCTScrollViewComponentView only stops
    // cancelling child touches), so the capture responder above never sees the pull: verified on the iOS 26.5
    // simulator, 2026-10-27. There the pull is read from the native top overscroll instead. A drag that starts at
    // the top opens a gate; the sheet follows the overscroll and the content is pinned to the sheet, so the whole
    // panel slides down with UIKit's own resistance. Android has no top overscroll offset and keeps the responder.
    const pullFromOverscroll = Platform.OS === "ios";
    const [bodyPull] = useState(() => {
        const offsetY = new Animated.Value(0);
        const gate = new Animated.Value(0);
        const pull = Animated.multiply(offsetY.interpolate({ inputRange: [-1, 0], outputRange: [1, 0], extrapolateRight: "clamp" }), gate);
        return { offsetY, gate, pull, pin: Animated.multiply(pull, -1) };
    });
    const pullOpen = useRef(false);
    const bodyUserDragging = useRef(false);
    const bodyViewportHeight = useRef(0);
    const setPullOpen = (next) => { pullOpen.current = next; bodyPull.gate.setValue(next ? 1 : 0); };
    // UIKit's rubber band (offset = (1 - 1 / (x * 0.55 / d + 1)) * d), so the overscroll that matches the
    // handle's finger distance threshold closes the sheet at the same point.
    const overscrollForFinger = (finger) => {
        const d = bodyViewportHeight.current || sheetHeight.current;
        return d > 0 ? (1 - 1 / ((finger * 0.55) / d + 1)) * d : finger;
    };
    // One scroll wiring moves the sheet: the Sheet's own scrollable body, or, when the body is not scrollable, the one
    // nested scroller that adopts it through SheetBodyScrollContext (an embedded SearchScreen, 2026-10-30).
    const [onBodyScroll] = useState(() => Animated.event([{ nativeEvent: { contentOffset: { y: bodyPull.offsetY } } }], {
        useNativeDriver: true,
        listener: (event) => {
            const y = event.nativeEvent.contentOffset.y;
            bodyScrollY.current = y;
            // The released pull has bounced back: later momentum bounces stay inside the content.
            if (pullOpen.current && (bodyUserDragging.current ? y > 0 : y >= 0))
                setPullOpen(false);
        },
    }));
    const bodyScrollProps = {
        onLayout: (event) => { bodyViewportHeight.current = event.nativeEvent.layout.height; },
        onScroll: onBodyScroll,
        scrollEventThrottle: 16,
        scrollEnabled: !bodyDragging,
        onScrollBeginDrag: (event) => {
            bodyUserDragging.current = true;
            // Only a drag that starts at the top may move the sheet; one that scrolls up to it does not.
            if (pullFromOverscroll)
                setPullOpen(scrollTouchAllowed.current && canSwipeRef.current && event.nativeEvent.contentOffset.y <= 0);
        },
        onScrollEndDrag: (event) => {
            bodyUserDragging.current = false;
            if (!pullOpen.current)
                return;
            const pull = -event.nativeEvent.contentOffset.y;
            const downwardVelocity = -(event.nativeEvent.velocity?.y ?? 0);
            if (pull <= 0 || !canSwipeRef.current)
                return;
            if (pull > overscrollForFinger(sheetHeight.current * sheetDragRecipe.dismissDistanceRatio) || downwardVelocity > sheetDragRecipe.dismissVelocity) {
                // The gate stays open through the exit: the content stays pinned while UIKit bounces it back,
                // and the shrinking pull is far slower than the exit motion, so the sheet keeps moving down.
                requestCloseRef.current("swipe");
            }
        },
    };
    const keepScroll = () => {
        nestedTouch.current = true;
        scrollTouchAllowed.current = false;
        bodyDragEligible.current = false;
        setPullOpen(false);
    };
    const startBodyTouch = () => {
        nestedTouch.current = true;
        scrollTouchAllowed.current = true;
        bodyDragEligible.current = bodyScrollY.current <= 0;
        setPullOpen(false);
    };
    const bodyScrollWrapper = canSwipe && !pullFromOverscroll ? dragResponders.scroll.panHandlers : {};
    const nestedBodyScroll = scrollable ? null : {
        scrollProps: bodyScrollProps,
        contentStyle: { transform: [{ translateY: bodyPull.pin }] },
        wrapperProps: { ...bodyScrollWrapper, onTouchStart: startBodyTouch },
    };
    useEffect(() => {
        if (visible || !canSwipe) {
            dragOffset.stopAnimation();
            dragOffset.setValue(0);
        }
    }, [visible, canSwipe, dragOffset]);
    useEffect(() => {
        if (visible)
            return;
        bodyScrollY.current = 0;
        pullOpen.current = false;
        bodyPull.gate.setValue(0);
    }, [visible, bodyPull]);
    const translate = enterTranslate;
    // A fixed-height sheet (side, or a `size` step) gives the body the height left after header and footer,
    // as Web `.hjm-sheet__body { flex: 1 1 auto }` does, so a `flex: 1` child (a SearchScreen, a list) fills it.
    // The content-sized body collapsed such a child to 0pt and only the search field painted (utilverse chat
    // tool picker, 1.13.0 adoption 2026-10-06; the product patched it with a window-height flexBasis).
    // `auto` stays content-sized: growing there has no free space to take. The ScrollView body grows too, so the
    // footer sits at the bottom on both platforms; its content container does not, so scroll content keeps its height.
    const bodyFill = side || sizeRatio !== null ? { flexGrow: 1, minHeight: 0 } : {};
    const sheetBodyRoom = listRowScrollRoom(sheetRecipe.content.paddingHorizontal);
    const contentBackground = resolveColorReference(surface === "elevated" ? sheetRecipe.content.elevatedBackground : sheetRecipe.content.background, palette);
    const contentBorder = resolveColorReference(sheetRecipe.content.border, palette);
    // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
    // The sheet pads its content inline itself, so a ScreenLayout inside adds no second gutter (HostInlineInsetContext).
    return (_jsx(ScreenBodyInsetContext.Provider, { value: 0, children: _jsx(ScreenBodyScrollContext.Provider, { value: null, children: _jsx(BottomNavigationInsetContext.Provider, { value: 0, children: _jsx(ScreenHeaderEdgeReporterContext.Provider, { value: null, children: _jsx(RaisedSurfaceContext.Provider, { value: surface === "elevated", children: _jsx(InitialFocusProvider, { scope: focusScope, children: _jsx(HostInlineInsetContext.Provider, { value: true, children: _jsx(OverlayPresenter, { ...modalProps, animationType: "none", onDismiss: () => {
                                        nativeShownRef.current = false;
                                        const pending = pendingDismissals.current[0];
                                        if (pending)
                                            completeDismiss(pending.cycle);
                                    }, onRequestClose: () => requestClose("back"), onShow: (event) => {
                                        nativeShownRef.current = true;
                                        startEnter();
                                        setEntered(true);
                                        onShow?.(event);
                                    }, statusBarTranslucent: true, transparent: true, visible: nativeVisible, children: _jsx(ModalInteractionBoundary, { visible: visible, onTouchStart: focusScope.onTouchStart, children: _jsxs(Animated.View, { onLayout: (event) => setLayerHeight(event.nativeEvent.layout.height), style: {
                                                alignItems: physicalPlacement === "right" ? "flex-end" : "flex-start",
                                                flex: 1,
                                                justifyContent: physicalPlacement === "bottom" ? "flex-end" : "flex-start",
                                                opacity: motionProgress,
                                                paddingTop: insets.top,
                                                paddingBottom: keyboardInset,
                                            }, children: [_jsx(Scrim, {}), policy.dismissible && policy.outsideDismiss ? (
                                                // Backdrop press closes every sheet by default (2026-10-17 user decision) through the same
                                                // requestClose path as the handle, so busy and dismissPolicy guards apply. Named by closeLabel.
                                                _jsx(Pressable, { accessibilityLabel: closeLabel, accessibilityRole: "button", accessibilityState: { disabled: closeBlocked }, disabled: closeBlocked, onPress: () => requestClose("outside"), style: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 } })) : null, _jsxs(Animated.View, { accessibilityLabel: [accessibleTitle, description].filter(Boolean).join(", "), accessibilityState: { busy }, accessibilityViewIsModal: true, importantForAccessibility: "yes", onAccessibilityEscape: () => requestClose("escape"), 
                                                    // Reset ownership for every new touch before a nested scroller marks its own.
                                                    // Resetting only the body left a previous list touch blocking later handle/header drags.
                                                    onTouchStartCapture: () => { dragActivationY.current = 0; nestedTouch.current = false; }, onLayout: (event) => { sheetHeight.current = event.nativeEvent.layout.height; }, role: "dialog", style: [
                                                        {
                                                            backgroundColor: contentBackground,
                                                            borderColor: contentBorder,
                                                            borderRadius: tokens.radius[sheetRecipe.content.radius],
                                                            borderBottomLeftRadius: physicalPlacement === "bottom" ? 0 : tokens.radius[sheetRecipe.content.radius],
                                                            borderBottomRightRadius: physicalPlacement === "bottom" ? 0 : tokens.radius[sheetRecipe.content.radius],
                                                            borderWidth: sheetRecipe.content.borderWidth,
                                                            // A bottom sheet continues into the screen/keyboard edge; closing its outline there
                                                            // leaves a clipped-looking horizontal rule (Utilverse calendar report, 2026-10-23).
                                                            borderBottomWidth: physicalPlacement === "bottom" ? 0 : sheetRecipe.content.borderWidth,
                                                            ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                                                            gap: sheetRecipe.body.gap,
                                                            // A fixed size ratio drives the height; `auto` lets the content decide
                                                            // and the recipe's maxHeightRatio caps it.
                                                            height: side
                                                                ? availableHeight
                                                                : sizeRatio === null
                                                                    ? undefined
                                                                    : Math.min(viewportHeight * sizeRatio, availableHeight),
                                                            maxWidth: side ? 420 : undefined,
                                                            // maxHeightRatio caps only `auto`. A fixed size is already bounded by availableHeight
                                                            // (viewport − top inset − keyboard); capping it too stopped `full` at 90% (2026-10-06 follow-up).
                                                            maxHeight: side || sizeRatio !== null
                                                                ? availableHeight
                                                                : Math.min(availableHeight, viewportHeight * sheetRecipe.content.maxHeightRatio),
                                                            paddingBottom: sheetRecipe.content.paddingBottom + bottomInset,
                                                            paddingLeft: sheetRecipe.content.paddingHorizontal + insets.left,
                                                            paddingRight: sheetRecipe.content.paddingHorizontal + insets.right,
                                                            // The top safe area limits the viewport, rather than adding a second
                                                            // notch-sized gap inside a sheet anchored to the bottom.
                                                            paddingTop: sheetRecipe.content.paddingTop,
                                                            shadowColor: surfaceShadow.color,
                                                            shadowOffset: {
                                                                width: 0,
                                                                height: surfaceShadow.offsetY,
                                                            },
                                                            shadowOpacity: surfaceShadow.opacity,
                                                            shadowRadius: surfaceShadow.radius,
                                                            transform: environment.reducedMotion
                                                                ? undefined
                                                                : side
                                                                    ? [{ translateX: translate }, { translateY: dragOffset }]
                                                                    // Two translateY entries compose: the enter/exit motion plus the live drag offset.
                                                                    : [{ translateY: translate }, { translateY: dragOffset }, { translateY: bodyPull.pull }],
                                                            width: side ? "88%" : "100%",
                                                        },
                                                        contentStyle,
                                                    ], children: [titleVisibility === "hidden" ? (_jsx(View, { accessible: true, accessibilityRole: "header", accessibilityLabel: accessibleTitle, style: { position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" } })) : null, _jsxs(View, { ...(canSwipe ? dragResponder.panHandlers : {}), style: { flexShrink: 0 }, children: [showHandle && sheetRecipe.handle.visibleByDefault ? (
                                                                // An explicit × owns the close command; its handle remains a drag affordance.
                                                                closeVisible ? (_jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { alignSelf: "center", minWidth: control.minTouchTarget, minHeight: control.minTouchTarget, alignItems: "center", justifyContent: "center", paddingVertical: spacing.xs }, children: _jsx(View, { style: { width: sheetRecipe.handle.width, height: sheetRecipe.handle.height, borderRadius: tokens.radius[sheetRecipe.handle.radius], backgroundColor: resolveColorReference(sheetRecipe.handle.color, palette) } }) })) : (_jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: closeLabel, accessibilityState: { disabled: closeBlocked }, disabled: closeBlocked, onPress: () => requestClose("close-action"), hitSlop: spacing.sm, style: { alignSelf: "center", minWidth: control.minTouchTarget, minHeight: control.minTouchTarget, alignItems: "center", justifyContent: "center", paddingVertical: spacing.xs }, children: _jsx(View, { style: { width: sheetRecipe.handle.width, height: sheetRecipe.handle.height, borderRadius: tokens.radius[sheetRecipe.handle.radius], backgroundColor: resolveColorReference(sheetRecipe.handle.color, palette) } }) }))) : null, titleVisibility === "visible" && !titleInHeaderRow ? (_jsx(Text, { accessibilityRole: "header", variant: sheetRecipe.visibleTitle.textVariant, emphasis: sheetRecipe.visibleTitle.emphasis, color: resolveColorReference(sheetRecipe.visibleTitle.color, palette), numberOfLines: 2, style: { paddingBottom: sheetRecipe.visibleTitle.paddingBottom, writingDirection: environment.direction }, children: accessibleTitle })) : null, description || (policy.dismissible && closeVisible) ? (_jsxs(View, { style: {
                                                                        alignItems: "center",
                                                                        minHeight: sheetRecipe.header.minHeight,
                                                                        flexShrink: 0,
                                                                        direction: environment.direction,
                                                                        flexDirection: "row",
                                                                        // Without a description the × keeps its inline-end place (2026-10-17: no visible title).
                                                                        justifyContent: "flex-end",
                                                                        gap: spacing.sm,
                                                                    }, children: [titleInHeaderRow ? (_jsx(Text, { accessibilityRole: "header", variant: sheetRecipe.visibleTitle.textVariant, emphasis: sheetRecipe.visibleTitle.emphasis, color: resolveColorReference(sheetRecipe.visibleTitle.color, palette), numberOfLines: 2, style: { flex: 1, writingDirection: environment.direction }, children: accessibleTitle })) : null, description ? _jsx(View, { style: { flex: 1 }, children: _jsx(Text, { tone: "muted", children: description }) }) : null, policy.dismissible && closeVisible ? (_jsx(IconButton, { disabled: busy && !policy.dismissWhileBusy, label: closeLabel, onPress: () => requestClose("close-action"), children: _jsx(CloseGlyph, {}) })) : null] })) : null] }), scrollable ? (_jsx(View, { ...bodyScrollWrapper, onTouchStartCapture: startBodyTouch, style: { flexShrink: 1, minHeight: 0, ...bodyFill }, children: _jsx(Animated.ScrollView
                                                            // The sheet's inline padding used to sit outside this clipping viewport, so ListRows cut their surface
                                                            // bleed. The viewport now reaches the padding edge and carries the padding inside its content (Web's
                                                            // body scroll box does the same); content keeps its position (2026-10-17 1.27.2 adoption).
                                                            , { 
                                                                // The sheet's inline padding used to sit outside this clipping viewport, so ListRows cut their surface
                                                                // bleed. The viewport now reaches the padding edge and carries the padding inside its content (Web's
                                                                // body scroll box does the same); content keeps its position (2026-10-17 1.27.2 adoption).
                                                                style: { flexShrink: 1, minHeight: 0, ...bodyFill, ...sheetBodyRoom.viewport }, 
                                                                // Fill the scroll viewport so a CompositionLayout state can center in the sheet body.
                                                                contentContainerStyle: { flexGrow: 1, gap: sheetRecipe.body.gap, ...sheetBodyRoom.content }, keyboardShouldPersistTaps: "handled", keyboardDismissMode: Platform.OS === "ios" ? "interactive" : "on-drag", automaticallyAdjustKeyboardInsets: false, ...bodyScrollProps, children: _jsx(Animated.View, { style: { flexGrow: 1, gap: sheetRecipe.body.gap, transform: [{ translateY: bodyPull.pin }] }, children: _jsx(SheetScrollOwnershipContext.Provider, { value: { keepScroll }, children: _jsx(SheetBodyScrollContext.Provider, { value: null, children: _jsx(ScreenFooterContext.Provider, { value: null, children: _jsx(KeyboardAvoidanceContext.Provider, { value: keyboardAvoidance, children: children }) }) }) }) }) }) })) : _jsx(View, { ...(canSwipe ? dragResponder.panHandlers : {}), style: { gap: sheetRecipe.body.gap, flexShrink: 1, ...bodyFill }, children: _jsx(SheetScrollOwnershipContext.Provider, { value: { keepScroll }, children: _jsx(SheetBodyScrollContext.Provider, { value: nestedBodyScroll, children: _jsx(ScreenFooterContext.Provider, { value: null, children: _jsx(KeyboardAvoidanceContext.Provider, { value: keyboardAvoidance, children: children }) }) }) }) }), footer ? (_jsx(View, { style: {
                                                                gap: sheetRecipe.footer.gap,
                                                                flexShrink: 0,
                                                                paddingTop: sheetRecipe.footer.paddingTop,
                                                            }, children: _jsx(ScreenFooterContext.Provider, { value: { bottomPadding: sheetRecipe.content.paddingBottom + bottomInset }, children: footer }) })) : null] })] }) }) }) }) }) }) }) }) }) }));
}
/**
 * Edge-to-edge presentation (Dialog companion): a full-screen Modal with the status bar hidden and rotation allowed,
 * no card, scrim or header. It joins the overlay stack (screens below keep a pending entry focus until it has torn
 * down), dismisses on back with a reason, and returns accessibility focus after the native dismissal.
 */
export function ImmersiveOverlay({ open, onOpenChange, label, exitLabel, children, tools, status, returnFocusRef, onShow }) {
    const { palette, environment } = useHjmNativeTheme();
    const insets = useHjmNativeSafeAreaInsets();
    const recipe = dialogRecipe.immersive;
    const [layered, setLayered] = useState(open);
    const [entered, setEntered] = useState(false);
    const wasOpen = useRef(open);
    const shown = useRef(false);
    const pendingDismiss = useRef(null);
    const focusScope = useInitialFocusScope({ mode: "none", active: open && entered, layer: useOverlayLayer(layered) });
    useEffect(() => {
        if (open) {
            wasOpen.current = true;
            pendingDismiss.current = null;
            setLayered(true);
            return undefined;
        }
        setEntered(false);
        if (!wasOpen.current)
            return undefined;
        wasOpen.current = false;
        // Leave the stack and return focus once the native window is gone, the point Dialog and Sheet use.
        const finish = () => { pendingDismiss.current = null; setLayered(false); focusNativeTarget(returnFocusRef); };
        if (shouldAwaitNativeModalDismiss(shown.current)) {
            pendingDismiss.current = finish;
            return undefined;
        }
        const task = scheduleAfterNativeModalTeardown(finish);
        return () => task.cancel();
    }, [open, returnFocusRef]);
    const background = resolveColorReference(recipe.background, palette);
    // The stage is not in a screen body: a bleeding rail inside must not reach for the screen gutter.
    return (_jsx(ScreenBodyInsetContext.Provider, { value: 0, children: _jsx(ScreenBodyScrollContext.Provider, { value: null, children: _jsx(InitialFocusProvider, { scope: focusScope, children: _jsxs(Modal, { visible: open, 
                    // Animation "none": teardown completion is scheduled after removal, which assumes no built-in exit animation.
                    animationType: "none", presentationStyle: "fullScreen", supportedOrientations: [...recipe.orientations], statusBarTranslucent: true, onRequestClose: () => onOpenChange(false, { reason: "back" }), onShow: (event) => { shown.current = true; setEntered(true); onShow?.(event); }, onDismiss: () => { shown.current = false; pendingDismiss.current?.(); }, children: [_jsx(StatusBar, { hidden: recipe.statusBarHidden }), _jsxs(View, { onTouchStart: focusScope.onTouchStart, accessibilityViewIsModal: true, accessibilityLabel: label, role: "dialog", style: { backgroundColor: background, direction: environment.direction, flex: 1 }, children: [_jsx(View, { style: { flex: 1, overflow: "hidden" }, children: children }), _jsxs(View, { style: {
                                        gap: recipe.controls.gap,
                                        paddingTop: recipe.controls.padding,
                                        paddingBottom: Math.max(recipe.controls.padding, insets.bottom ?? 0),
                                        paddingLeft: Math.max(recipe.controls.padding, insets.left ?? 0),
                                        paddingRight: Math.max(recipe.controls.padding, insets.right ?? 0),
                                    }, children: [status, _jsxs(View, { style: { alignItems: "center", flexDirection: "row", gap: recipe.controls.actionGap }, children: [tools, _jsx(Button, { size: "large", growWithContent: true, layoutStyle: { flex: 1 }, onPress: () => onOpenChange(false, { reason: "exit-action" }), children: exitLabel })] })] })] })] }) }) }) }));
}
// Public scroll host for custom Sheet content and FlatList.renderScrollComponent.
export { SheetScrollView } from "./internal/sheet-scroll-view.js";
//# sourceMappingURL=overlays.js.map
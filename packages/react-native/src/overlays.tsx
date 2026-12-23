import type { ComponentRef } from "react";
import { HostInlineInsetContext, ScreenBodyInsetContext, ScreenBodyScrollContext } from "./internal/screen-body-inset.js";
// An overlay is not part of the page under it: a header inside it must not move that page's top toasts.
import { ScreenFooterContext, ScreenHeaderEdgeReporterContext } from "./internal/screen-footer.js";
// Overlays cover the bottom bar, so screens inside them must not pad for it.
import { BottomNavigationInsetContext } from "./internal/bottom-navigation-inset.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { InitialFocusProvider, useInitialFocusScope, useOverlayLayer } from "./internal/initial-focus.js";
import { initialFocusDefaults, type InitialFocusMode } from "@hjmds/design-contracts/screen-patterns";
import { resolveOriginTransition, type TransitionRect } from "@hjmds/design-contracts/content-transition";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import {
  createAlertDialogSession,
  getAlertDialogInitialFocus,
  validateAlertDialogRequest,
  type AlertDialogOpenChangeReason,
  type AlertDialogRequest,
  type AlertDialogResult,
  type AlertDialogSession,
} from "@hjmds/design-contracts/components/alert-dialog";
import { type HjmCompositionStyleProp } from "./composition-style.js";
import { KeyboardAvoidanceContext } from "./keyboard.js";
import {
  canDismissSheet,
  createSheetLifecycle,
  resolveSheetCloseButton,
  resolveSheetDismissPolicy,
  resolveSheetOverdrag,
  sheetDragRecipe,
  type SheetDismissPolicy,
  type SheetDismissReason,
  type SheetOpenChangeDetails,
} from "@hjmds/design-contracts/components/sheet";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { backdrop, control, glyph, overlayMotion, resolveScrimOpacity, spacing, spring } from "@hjmds/design-contracts/foundations";
import {
  actionGroupRecipe,
  alertDialogRecipe,
  dialogRecipe,
  sheetRecipe,
  type DialogSize,
} from "@hjmds/design-contracts/recipes";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Animated,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  Pressable,
  StatusBar,
  TextInput,
  View,
  useWindowDimensions,
  type Insets,
  type ModalProps,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { Button, IconButton, type ButtonTone } from "./actions.js";
import {
  scheduleAfterNativeModalTeardown,
  shouldAwaitNativeModalDismiss,
  type NativeModalTeardownTask,
} from "./internal/modal-lifecycle.js";
import { isDevelopment } from "./internal/diagnostics.js";
import { OverlayPresenter, useOverlayKeyboardViewport, useOverlaySafeAreaInsets } from "./internal/overlay-containment.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { SheetBodyScrollContext, SheetScrollOwnershipContext, type SheetBodyScroll } from "./internal/sheet-body-scroll.js";
import { useFocusedInputReveal } from "./internal/focused-input-reveal.js";
import { Text } from "./primitives.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "./provider.js";
import { resolveNativeShadowElevation } from "./internal/styles.js";
import { motionCurve, releaseEasing, resolveOverlayEdgeWidth, usePopupMotion } from "./internal/overlay-motion.js";
import { SurfaceFrameContext } from "./internal/surface-frame.js";
import { ScrollEdgeFade } from "./internal/scroll-edge-fade.js";
import { SheetFooterActions } from "./internal/sheet-footer-actions.js";

// A close glyph is icon artwork, not body copy: Lucide's X at a fixed size stays inside IconButton's frame.
function CloseGlyph() {
  return <LucideGlyph icon={X} size={glyph.sm} color={useHjmNativeTheme().colors.text} />;
}

// Keep interaction visibility off native-driven animation hosts: closing content becomes inert while its host exits.
// This boundary does not reset UIKit state leaked by Fabric's native view recycling (react/react-native#58361);
// that dependency defect needs a prepareForRecycle correction, not another JS visibility/animation toggle.
function ModalInteractionBoundary({ visible, onTouchStart, children }: { visible: boolean; onTouchStart(): void; children: ReactNode }) {
  return <View
    onTouchStart={onTouchStart}
    accessibilityElementsHidden={!visible}
    importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
    pointerEvents={visible ? "auto" : "none"}
    style={{ flex: 1 }}
  >{children}</View>;
}

// BT-QA-027: maximum text made a centered BurnTok confirmation taller than the
// window, putting its title/cancel off-screen. Keep full copy in a bounded scroll
// and actions outside it; capping fonts or clipping copy would hide the decision.
function DialogScrollBody({ children, gap, scrollEnabled = true }: { children: ReactNode; gap: number; scrollEnabled?: boolean }) {
  return <ScrollView
    scrollEnabled={scrollEnabled}
    style={{ flexGrow: 0, flexShrink: 1 }}
    contentContainerStyle={{ gap }}
    keyboardShouldPersistTaps="handled"
    // Positioner owns safe-area clearance.
    automaticallyAdjustContentInsets={false}
    automaticallyAdjustKeyboardInsets={false}
  >{children}</ScrollView>;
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

export type OverlayAction = Readonly<{
  label: string;
  onPress: () => void | Promise<void>;
  tone?: ButtonTone;
  disabled?: boolean;
  accessibilityHint?: string;
}>;

type NativeModalProps = Omit<
  ModalProps,
  "animationType" | "children" | "onDismiss" | "onRequestClose" | "transparent" | "visible"
>;

type ReasonedOpenProps<Reason> = Readonly<{
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, detail: Readonly<{ reason: Reason }>) => void;
}>;

function useReasonedOpenState<Reason>({
  open,
  defaultOpen = false,
  onOpenChange,
}: ReasonedOpenProps<Reason>) {
  const controlledAtMount = useRef(open !== undefined);
  const controlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const pendingClose = useRef(false);

  if (controlledAtMount.current !== controlled) {
    throw new Error("HJM overlays cannot switch between controlled and uncontrolled state");
  }

  const visible = controlled ? open : internalOpen;
  const changeOpen = useCallback(
    (next: boolean, detail: Readonly<{ reason: Reason }>): boolean => {
      if (next === visible || (!next && pendingClose.current)) return false;
      if (!next) {
        pendingClose.current = true;
        setTimeout(() => {
          pendingClose.current = false;
        }, 0);
      }
      if (!controlled) setInternalOpen(next);
      onOpenChange?.(next, detail);
      return true;
    },
    [controlled, onOpenChange, visible],
  );
  return [visible, changeOpen] as const;
}

function focusNativeTarget(target: RefObject<ComponentRef<typeof View> | null> | undefined): void {
  focusAccessibleHost(target?.current);
}

/** `opacity` when the layer around it does not fade as a whole (Sheet). */
function Scrim({ opacity }: Readonly<{ opacity?: ReturnType<typeof Animated.multiply> }>): ReactNode {
  const { environment } = useHjmNativeTheme();
  const strength = resolveScrimOpacity(environment.theme);
  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        backgroundColor: backdrop.modal.color,
        bottom: 0,
        left: 0,
        opacity: opacity ? Animated.multiply(opacity, strength) : strength,
        position: "absolute",
        right: 0,
        top: 0,
      }}
    />
  );
}

function OverlayActions({
  primaryAction,
  secondaryAction,
  busy,
  stacked = false,
  onAction,
  pendingAction,
}: Readonly<{
  primaryAction?: OverlayAction;
  secondaryAction?: OverlayAction;
  busy: boolean;
  stacked?: boolean;
  onAction: (action: OverlayAction) => void;
  pendingAction: OverlayAction | null;
}>) {
  const { environment } = useHjmNativeTheme();
  if (!primaryAction && !secondaryAction) return null;
  const renderAction = (action: OverlayAction, fallbackTone: ButtonTone) => (
    <View style={{ flex: stacked ? undefined : 1, width: stacked ? "100%" : undefined }}>
      <Button
        {...(action.accessibilityHint === undefined
          ? {}
          : { accessibilityHint: action.accessibilityHint })}
        disabled={busy || action.disabled === true}
        loading={pendingAction === action}
        onPress={() => onAction(action)}
        tone={action.tone ?? fallbackTone}
      >
        {action.label}
      </Button>
    </View>
  );
  return (
    <View
      style={{
        direction: environment.direction,
        flexDirection: stacked ? "column" : "row",
        gap: stacked ? actionGroupRecipe.stackedGap : actionGroupRecipe.inlineGap,
      }}
    >
      {/* Stacked, primary renders first so visual and screen-reader order match AlertDialog's confirm-first rule (2026-12-09). */}
      {stacked && primaryAction ? renderAction(primaryAction, "primary") : null}
      {secondaryAction ? renderAction(secondaryAction, "secondary") : null}
      {!stacked && primaryAction ? renderAction(primaryAction, "primary") : null}
    </View>
  );
}

export type DialogOpenChangeReason = "close-action" | "back" | "outside";

/**
 * Heading slot shared by Dialog and Sheet. A string is its own accessible name. An
 * element (a product heading with an icon or emphasis) cannot be flattened by the
 * renderer, so the consumer supplies `accessibilityTitle` for the modal's
 * accessibility label; the union makes that pairing mandatory instead of letting the
 * name silently go empty. Web takes a plain ReactNode because `aria-labelledby`
 * reads the rendered DOM. Products cast `as unknown as string` before this existed.
 */
export type OverlayTitleProps =
  | Readonly<{ title: string; accessibilityTitle?: string }>
  | Readonly<{ title: ReactElement; accessibilityTitle: string }>;

function resolveOverlayAccessibleTitle(
  title: string | ReactElement,
  accessibilityTitle: string | undefined,
): string {
  if (accessibilityTitle !== undefined) return accessibilityTitle;
  if (typeof title === "string") return title;
  // Reached only from untyped callers; failing loudly beats an unnamed modal.
  throw new TypeError("An element `title` requires `accessibilityTitle` for the modal accessible name");
}

export type DialogProps = NativeModalProps &
  ReasonedOpenProps<DialogOpenChangeReason> &
  OverlayTitleProps &
  Readonly<{
    description?: string;
    /**
     * Body below the fixed title row. It is placed in a bounded ScrollView, so do not pass a
     * FlatList/SectionList here (nested virtualized lists lose virtualization and warn); use a
     * Sheet or a plain mapped list for long collections.
     */
    children?: ReactNode;
    primaryAction?: OverlayAction;
    secondaryAction?: OverlayAction;
    /**
     * Called when an action throws or its promise rejects. The dialog stays open with the action
     * re-enabled; the host presents a localized, recoverable error. Without it, development builds
     * log every failure with console.error (not warnOnce: deduplication would hide repeats), so a
     * failed action does not vanish silently.
     *
     * The pending/settle logic is a run token, not contracts `createActionSession`: that store settles a
     * microtask later and carries value/retry state, but a synchronous action must close in the same
     * press. (Kept in this type comment so the rationale does not ship in the overlays bundle.)
     */
    onActionError?: (error: unknown) => void;
    dismissible?: boolean;
    busy?: boolean;
    /** Trigger bounds measured in window coordinates immediately before opening. */
    motionOrigin?: TransitionRect;
    size?: DialogSize;
    /** Localized accessible name for the close action. */
    closeLabel: string;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    /** Layout-only placement for the sheet content. Use `size` for height. */
    contentStyle?: HjmCompositionStyleProp;
    /**
     * Text field focused after the dialog opens: by default only a lone text entry (`single-input`); `first-input`
     * prefers the field marked `initialFocusTarget`; `none` leaves focus alone (2026-10-18, screen-patterns rules).
     */
    initialFocus?: InitialFocusMode;
    /**
     * Decorative layer over the whole modal window, outside the card frame (a drag ghost following the finger, a
     * highlight anchored to a measured view). Children are positioned in window coordinates (`pageX`/`pageY`,
     * `measureInWindow`), never receive touches and are hidden from accessibility; interactive content belongs in
     * `children`.
     */
    overlayLayer?: ReactNode;
    /**
     * Whether the user can scroll the dialog body (default true). `false` locks the bounded ScrollView while a
     * gesture inside the body owns touch movement, e.g. dragging an item in a folder popup (BurnTok, 2026-10-18);
     * turn it back on when the gesture ends.
     */
    scrollEnabled?: boolean;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground).
     */
    surface?: "canvas" | "elevated";
  }>;

/** Native modal boundary with one reasoned close intent for each user attempt. */
export function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  title,
  accessibilityTitle,
  description,
  children,
  primaryAction,
  secondaryAction,
  dismissible = true,
  busy: externalBusy = false,
  onActionError,
  size = dialogRecipe.defaults.size,
  motionOrigin,
  closeLabel,
  returnFocusRef,
  contentStyle,
  onShow,
  initialFocus = initialFocusDefaults.overlay,
  overlayLayer,
  scrollEnabled = true,
  surface = "canvas",
  ...modalProps
}: DialogProps) {
  const [actionPending, setActionPending] = useState<OverlayAction | null>(null);
  const actionRun = useRef<object | null>(null);
  const busy = externalBusy || actionPending !== null;
  // Late results must not close a reopened or unmounted dialog.
  useEffect(() => {
    if (open === false) { actionRun.current = null; setActionPending(null); }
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
  useEffect(() => { if (!visible) setEntered(false); else setLayered(true); }, [visible]);
  const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered) });
  const keyboardViewport = useOverlayKeyboardViewport(nativeVisible);
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
  const nativeShownRef = useRef(false);
  const reopenAfterExitRef = useRef(false);
  const sequenceRef = useRef(0);
  const pendingExitRef = useRef<{
    token: number;
    awaitNativeDismiss: boolean;
  } | null>(null);
  const popup = usePopupMotion(overlayMotion.dialog, environment.reducedMotion);
  const motionProgress = popup.progress;
  const reducedMotionRef = useRef(environment.reducedMotion);
  reducedMotionRef.current = environment.reducedMotion;
  const exitFallbackTask = useRef<NativeModalTeardownTask | null>(null);

  const cancelExitFallback = useCallback(() => {
    exitFallbackTask.current?.cancel();
    exitFallbackTask.current = null;
  }, []);
  const originContentRef = useRef<ComponentRef<typeof View>>(null);
  const originLayout = useRef<{ width: number; height: number } | null>(null);
  const originRef = useRef(motionOrigin); originRef.current = motionOrigin;
  const measurementRun = useRef(0);
  const measurementDeadline = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [originTransform, setOriginTransform] = useState<ReturnType<typeof resolveOriginTransition>>(null);
  const startEnter = useCallback(() => {
    const run = ++measurementRun.current;
    if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
    let measured = false;
    const play = (destination?: TransitionRect) => {
      if (measured || run !== measurementRun.current || !visibleRef.current) return;
      measured = true;
      if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
      measurementDeadline.current = null;
      const transform = resolveOriginTransition(originRef.current, destination, reducedMotionRef.current);
      setOriginTransform(transform);
      popup.enter({ scales: transform === null });
    };
    // Measure the actual modal window, never infer its center from the app window:
    // safe areas and keyboards change the destination independently of the trigger.
    if (originRef.current && !reducedMotionRef.current && originContentRef.current?.measureInWindow) {
      // Optional geometry must not leave an invisible modal if a host drops the callback.
      // Limit that wait to the existing enter interval; late results cannot restart it.
      measurementDeadline.current = setTimeout(() => play(), overlayMotion.dialog.enter.duration);
      try { originContentRef.current.measureInWindow((x, y, width, height) => play({ x, y, width, height })); }
      catch { play(); }
    } else play();
  }, [popup]);
  const completeExit = useCallback(
    (token: number) => {
      if (pendingExitRef.current?.token !== token) return;
      cancelExitFallback();
      pendingExitRef.current = null;
      if (visibleRef.current && reopenAfterExitRef.current) {
        reopenAfterExitRef.current = false;
        popup.reset();
        const keptNativeHost = nativeVisibleRef.current;
        nativeVisibleRef.current = true;
        setNativeVisible(true);
        if (keptNativeHost) startEnter();
        return;
      }
      if (!visibleRef.current) { setLayered(false); focusNativeTarget(returnFocusRef); }
    },
    [cancelExitFallback, popup, returnFocusRef, startEnter],
  );
  const startExit = useCallback(
    (token: number) => {
      measurementRun.current += 1;
      if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
      measurementDeadline.current = null;
      popup.exit(() => {
        if (pendingExitRef.current?.token !== token) return;
        if (visibleRef.current && reopenAfterExitRef.current) {
          completeExit(token);
          return;
        }
        pendingExitRef.current.awaitNativeDismiss = shouldAwaitNativeModalDismiss(
          nativeShownRef.current,
        );
        nativeShownRef.current = false;
        nativeVisibleRef.current = false;
        setNativeVisible(false);
      });
    },
    [completeExit, popup],
  );

  useEffect(() => {
    if (!previousVisible.current && visible) {
      if (pendingExitRef.current) {
        reopenAfterExitRef.current = true;
      } else {
        popup.reset();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
      }
    } else if (previousVisible.current && !visible) {
      const token = sequenceRef.current + 1;
      sequenceRef.current = token;
      pendingExitRef.current = { token, awaitNativeDismiss: false };
      startExit(token);
    }
    previousVisible.current = visible;
  }, [popup, startExit, visible]);

  useEffect(() => {
    cancelExitFallback();
    if (nativeVisible) return undefined;
    const pending = pendingExitRef.current;
    if (!pending || pending.awaitNativeDismiss) return undefined;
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
    if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
    cancelExitFallback();
  }, [cancelExitFallback]);

  const requestClose = (reason: DialogOpenChangeReason) => {
    if (dismissible && !busy && !actionRun.current) changeOpen(false, { reason });
  };
  const runAction = (action: OverlayAction) => {
    if (busy || actionRun.current || action.disabled) return;
    const run = {};
    actionRun.current = run;
    const finish = (succeeded: boolean, error?: unknown) => {
      if (actionRun.current !== run) return;
      actionRun.current = null;
      setActionPending(null);
      // Bypass requestClose: its captured busy state may be stale.
      if (succeeded) { if (dismissible) changeOpen(false, { reason: "close-action" }); }
      else if (onActionError) onActionError(error);
      else if (isDevelopment()) console.error("[@hjmds/react-native] Dialog action failed without onActionError; the dialog stays open.", error);
    };
    try {
      const result = action.onPress();
      if (result && typeof result.then === "function") {
        setActionPending(action);
        void result.then(() => finish(true), error => finish(false, error));
      } else finish(true);
    } catch (error) { finish(false, error); }
  };
  const sizeRecipe = dialogRecipe.sizes[size];
  const contentBackground = resolveColorReference(surface === "elevated" ? dialogRecipe.content.elevatedBackground : dialogRecipe.content.background, palette);
  const contentBorder = resolveColorReference(dialogRecipe.content.border, palette);
  const contentBorderWidth = resolveOverlayEdgeWidth(dialogRecipe.content, environment.theme, surfaceShadow.opacity > 0, surface === "elevated");
  const stackActions = environment.textScale >= 1.6 || viewportWidth < 480;

  // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
  return (
    <ScreenBodyInsetContext.Provider value={0}><ScreenBodyScrollContext.Provider value={null}><BottomNavigationInsetContext.Provider value={0}><ScreenHeaderEdgeReporterContext.Provider value={null}><RaisedSurfaceContext.Provider value={surface === "elevated"}><SurfaceFrameContext.Provider value={null}><InitialFocusProvider scope={focusScope}>
    <OverlayPresenter
      {...modalProps}
      animationType="none"
      onDismiss={() => {
        nativeShownRef.current = false;
        const pending = pendingExitRef.current;
        if (pending) completeExit(pending.token);
      }}
      onRequestClose={() => requestClose("back")}
      onShow={(event) => {
        nativeShownRef.current = true;
        startEnter();
        setEntered(true);
        onShow?.(event);
      }}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View
          onLayout={(event) => keyboardViewport.setLayerHeight(event.nativeEvent.layout.height)}
          style={{
            flex: 1,
            justifyContent: "center",
            opacity: motionProgress,
            ...viewportPadding,
            paddingBottom: keyboardViewport.dockedKeyboard
              ? spacing.md + keyboardViewport.keyboardInset
              : viewportPadding.paddingBottom,
          }}
        >
          <Scrim />
          {dismissible ? (
            <Pressable
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              onPress={() => requestClose("outside")}
              style={{ bottom: 0, left: 0, position: "absolute", right: 0, top: 0 }}
            />
          ) : null}
          <Animated.View ref={originContentRef}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              const previous = originLayout.current;
              originLayout.current = { width, height };
              // Error copy, keyboard or rotation may change the destination after entry.
              // Fade instead of returning through stale dimensions; a later open remeasures.
              if (previous && (previous.width !== width || previous.height !== height)) setOriginTransform(null);
            }}
            accessibilityLabel={[accessibleTitle, description].filter(Boolean).join(", ")}
            accessibilityState={{ busy }}
            accessibilityViewIsModal
            importantForAccessibility="yes"
            role="dialog"
            style={[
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
              ] } : { transform: [{ scale: popup.scale }] },
              contentStyle,
            ]}
          >
            {/* The title row stays outside the scroll so Close remains reachable while a long body
                scrolls (2026-10-06 review). The description moves into the scroll: BT-QA-027 showed
                maximum text can exceed the window, and only the title row is kept fixed. The wrapper
                gap keeps title->description at spacing.xs and title->body at the recipe gap. */}
            <View style={{ flexShrink: 1, gap: description ? spacing.xs : dialogRecipe.content.gap }}>
              <View
                style={{
                  alignItems: "flex-start",
                  direction: environment.direction,
                  flexDirection: "row",
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text accessibilityRole="header" tone="primary" variant={dialogRecipe.title.textVariant} style={{ fontWeight: dialogRecipe.title.fontWeight }}>{title}</Text>
                </View>
                {dismissible ? (
                  <IconButton
                    disabled={busy}
                    label={closeLabel}
                    onPress={() => requestClose("close-action")}
                  >
                    <CloseGlyph />
                  </IconButton>
                ) : null}
              </View>
              {description || children ? (
                <DialogScrollBody gap={dialogRecipe.content.gap} scrollEnabled={scrollEnabled}>
                  {description ? <Text tone="muted">{description}</Text> : null}
                  <KeyboardAvoidanceContext.Provider value>{children}</KeyboardAvoidanceContext.Provider>
                </DialogScrollBody>
              ) : null}
            </View>
            <OverlayActions
              busy={busy}
              onAction={runAction}
              pendingAction={actionPending}
              stacked={stackActions}
              {...(primaryAction === undefined ? {} : { primaryAction })}
              {...(secondaryAction === undefined ? {} : { secondaryAction })}
            />
          </Animated.View>
        </Animated.View>
        {/* Outside the positioner: its safe-area and keyboard padding would offset window coordinates, and the card
            would clip the layer (BurnTok folder drag ghost, 2026-10-18). Later sibling, so it paints above the card. */}
        {overlayLayer ? <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ bottom: 0, left: 0, opacity: motionProgress, position: "absolute", right: 0, top: 0 }}
        >{overlayLayer}</Animated.View> : null}
      </ModalInteractionBoundary>
    </OverlayPresenter>
    </InitialFocusProvider></SurfaceFrameContext.Provider></RaisedSurfaceContext.Provider></ScreenHeaderEdgeReporterContext.Provider></BottomNavigationInsetContext.Provider></ScreenBodyScrollContext.Provider></ScreenBodyInsetContext.Provider>
  );
}

export type AlertDialogProps = NativeModalProps &
  ReasonedOpenProps<AlertDialogOpenChangeReason> &
  Readonly<{
    request: AlertDialogRequest;
    /** Product eligibility (for example a retry cooldown); cancel remains available. */
    confirmDisabled?: boolean;
    size?: DialogSize;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    onResult?: (result: AlertDialogResult) => void;
    /** Layout-only placement; semantic size and the recipe own appearance. */
    contentStyle?: HjmCompositionStyleProp;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground).
     */
    surface?: "canvas" | "elevated";
  }>;

/** Contract session owns duplicate confirms, busy dismissal, error and settlement. */
export function AlertDialog({
  open,
  defaultOpen,
  onOpenChange,
  request,
  confirmDisabled = false,
  size = alertDialogRecipe.defaults.size,
  returnFocusRef,
  onResult,
  contentStyle,
  onShow,
  surface = "canvas",
  ...modalProps
}: AlertDialogProps) {
  // Prompt-style content with one text entry is focused on open; confirm-only dialogs have no field to choose.
  const initialFocus = initialFocusDefaults.overlay;
  validateAlertDialogRequest(request);
  const viewportPadding = useDialogViewportPadding();
  const { environment, palette, tokens, designProfile } = useHjmNativeTheme();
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
  const [session, setSession] = useState<AlertDialogSession>(() =>
    createAlertDialogSession(request),
  );
  const phase = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const previousVisible = useRef(visible);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const [nativeVisible, setNativeVisible] = useState(visible);
  // Entry focus waits for the native presentation (onShow) so it runs after the enter animation's interaction.
  const [entered, setEntered] = useState(false);
  // On the overlay stack from opening until the exit has fully torn down (where return focus runs), so screens below
  // keep a pending entry focus until then.
  const [layered, setLayered] = useState(visible);
  useEffect(() => { if (!visible) setEntered(false); else setLayered(true); }, [visible]);
  const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered) });
  const keyboardViewport = useOverlayKeyboardViewport(nativeVisible);
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
  const nativeShownRef = useRef(false);
  const reopenAfterExitRef = useRef(false);
  const popup = usePopupMotion(overlayMotion.dialog, environment.reducedMotion);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const pendingExitSessions = useRef<
    Array<{ session: AlertDialogSession; awaitNativeDismiss: boolean }>
  >([]);
  const suppressedResults = useRef(new WeakSet<AlertDialogSession>());
  const rearmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitFallbackTask = useRef<NativeModalTeardownTask | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const cancelRef = useRef<ComponentRef<typeof View>>(null);
  const confirmRef = useRef<ComponentRef<typeof View>>(null);

  const cancelExitFallback = useCallback(() => {
    exitFallbackTask.current?.cancel();
    exitFallbackTask.current = null;
  }, []);

  const ensurePendingExit = useCallback(
    (target: AlertDialogSession, awaitNativeDismiss = false) => {
      const pending = pendingExitSessions.current.find(
        (candidate) => candidate.session === target,
      );
      if (pending) {
        pending.awaitNativeDismiss ||= awaitNativeDismiss;
        return;
      }
      pendingExitSessions.current.push({ session: target, awaitNativeDismiss });
    },
    [],
  );

  const startEnter = popup.enter;

  const completeExit = useCallback(
    (target: AlertDialogSession) => {
      cancelExitFallback();
      pendingExitSessions.current = pendingExitSessions.current.filter(
        (candidate) => candidate.session !== target,
      );
      if (!target.completeExit()) return;

      if (
        visibleRef.current &&
        reopenAfterExitRef.current &&
        pendingExitSessions.current.length === 0
      ) {
        reopenAfterExitRef.current = false;
        const nextSession = createAlertDialogSession(requestRef.current);
        setSession(nextSession);
        popup.reset();
        const keptNativeHost = nativeVisibleRef.current;
        nativeVisibleRef.current = true;
        setNativeVisible(true);
        if (keptNativeHost) startEnter();
        return;
      }
      if (!visibleRef.current) { setLayered(false); focusNativeTarget(returnFocusRef); }
    },
    [cancelExitFallback, popup, returnFocusRef, startEnter],
  );

  const startExit = useCallback(
    (target: AlertDialogSession) => {
      popup.exit(() => {
        if (
          !pendingExitSessions.current.some(
            (candidate) => candidate.session === target,
          )
        ) {
          return;
        }
        if (visibleRef.current && reopenAfterExitRef.current) {
          completeExit(target);
          return;
        }
        const pending = pendingExitSessions.current.find(
          (candidate) => candidate.session === target,
        );
        if (!pending) return;
        pending.awaitNativeDismiss = shouldAwaitNativeModalDismiss(
          nativeShownRef.current,
        );
        nativeShownRef.current = false;
        nativeVisibleRef.current = false;
        setNativeVisible(false);
      });
    },
    [completeExit, popup],
  );

  useEffect(() => {
    if (!previousVisible.current && visible) {
      if (pendingExitSessions.current.length > 0) {
        reopenAfterExitRef.current = true;
      } else {
        setSession(createAlertDialogSession(requestRef.current));
        popup.reset();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
      }
    } else if (previousVisible.current && !visible) {
      const snapshot = session.getSnapshot();
      if (snapshot.status === "idle" || snapshot.status === "error") {
        session.cancel("programmatic");
      }
      ensurePendingExit(session);
      startExit(session);
    }
    previousVisible.current = visible;
  }, [ensurePendingExit, popup, session, startExit, visible]);

  useEffect(() => {
    cancelExitFallback();
    if (nativeVisible) return undefined;
    const pending = pendingExitSessions.current[0];
    if (!pending || pending.awaitNativeDismiss) return undefined;

    const task = scheduleAfterNativeModalTeardown(() => {
      exitFallbackTask.current = null;
      if (
        !nativeVisibleRef.current &&
        pendingExitSessions.current.some(
          (candidate) => candidate.session === pending.session,
        )
      ) {
        completeExit(pending.session);
      }
    });
    exitFallbackTask.current = task;
    return cancelExitFallback;
  }, [cancelExitFallback, completeExit, nativeVisible]);

  useEffect(() => {
    void session.result.then((result) => {
      if (!suppressedResults.current.has(session)) onResultRef.current?.(result);
    });
  }, [session]);
  useEffect(() => () => {
    if (rearmTimer.current !== null) clearTimeout(rearmTimer.current);
    cancelExitFallback();
    const pending = pendingExitSessions.current.map((entry) => entry.session);
    pendingExitSessions.current = [];
    for (const target of new Set([...pending, sessionRef.current])) {
      suppressedResults.current.add(target);
      target.interrupt();
    }
  }, [cancelExitFallback]);

  const requestClose = (
    target: AlertDialogSession,
    reason: AlertDialogOpenChangeReason,
  ) => {
    ensurePendingExit(target);
    changeOpen(false, { reason });
    if (open !== undefined) {
      if (rearmTimer.current !== null) clearTimeout(rearmTimer.current);
      rearmTimer.current = setTimeout(() => {
        rearmTimer.current = null;
        if (!visibleRef.current) return;
        pendingExitSessions.current = pendingExitSessions.current.filter(
          (candidate) => candidate.session !== target,
        );
        suppressedResults.current.add(target);
        target.interrupt();
        setSession(createAlertDialogSession(requestRef.current));
      }, 0);
    }
  };

  const busy = phase.status === "busy";
  const error = phase.status === "error" ? phase.message : undefined;
  const cancel = (reason: "cancel-action" | "back") => {
    if (!session.cancel(reason)) return;
    requestClose(session, reason);
  };
  const confirm = () => {
    if (confirmDisabled) return;
    void session.confirm().then((closing) => {
      if (closing) requestClose(session, "confirm");
    });
  };
  const focusLeastDestructive: NonNullable<ModalProps["onShow"]> = (event) => {
    nativeShownRef.current = true;
    startEnter();
    const focus = getAlertDialogInitialFocus(request.mode) === "cancel" ? cancelRef : confirmRef;
    focusNativeTarget(focus);
    onShow?.(event);
  };
  const resolvedTone = request.tone ?? alertDialogRecipe.defaults.tone;
  const sizeRecipe = alertDialogRecipe.sizes[size];
  const stackActions =
    viewportWidth < alertDialogRecipe.actions.stackBelow ||
    environment.textScale >= 1.6;
  const contentBackground = resolveColorReference(
    surface === "elevated" ? alertDialogRecipe.content.elevatedBackground : alertDialogRecipe.content.background,
    palette,
  );
  const contentBorder = resolveColorReference(
    alertDialogRecipe.content.border,
    palette,
  );
  const contentBorderWidth = resolveOverlayEdgeWidth(alertDialogRecipe.content, environment.theme, surfaceShadow.opacity > 0, surface === "elevated");
  const errorColor = resolveColorReference(alertDialogRecipe.error.color, palette);

  // The shared Button owns height, padding, spinner, profile shape and raised face, as in Web's AlertDialog and Dialog's
  // OverlayActions. Hand-drawn Pressables here kept their own measurements and showed no spinner (2026-12-23 B-10).
  const actionLayout = stackActions ? undefined : { flex: 1, minWidth: alertDialogRecipe.actions.minButtonWidth };
  const confirmAction = (
    <Button
      ref={confirmRef}
      disabled={confirmDisabled}
      disableWhileLoading
      loading={busy}
      onPress={confirm}
      tone={resolvedTone === "danger" ? "danger" : "primary"}
      {...(actionLayout ? { layoutStyle: actionLayout } : {})}
    >
      {request.confirmLabel}
    </Button>
  );

  // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
  return (
    <ScreenBodyInsetContext.Provider value={0}><ScreenBodyScrollContext.Provider value={null}><BottomNavigationInsetContext.Provider value={0}><ScreenHeaderEdgeReporterContext.Provider value={null}><RaisedSurfaceContext.Provider value={surface === "elevated"}><SurfaceFrameContext.Provider value={null}><InitialFocusProvider scope={focusScope}>
    <OverlayPresenter
      {...modalProps}
      animationType="none"
      onDismiss={() => {
        nativeShownRef.current = false;
        const pending = pendingExitSessions.current[0];
        if (pending) completeExit(pending.session);
      }}
      onRequestClose={() => cancel("back")}
      onShow={(event) => { focusLeastDestructive(event); setEntered(true); }}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View
          onLayout={(event) => keyboardViewport.setLayerHeight(event.nativeEvent.layout.height)}
          style={{
            flex: 1,
            justifyContent: "center",
            opacity: popup.progress,
            ...viewportPadding,
            paddingBottom: keyboardViewport.dockedKeyboard
              ? spacing.md + keyboardViewport.keyboardInset
              : viewportPadding.paddingBottom,
          }}
        >
          <Scrim />
          <Animated.View
            accessibilityLabel={`${request.title}, ${request.description}`}
            accessibilityState={{ busy }}
            accessibilityViewIsModal
            importantForAccessibility="yes"
            role="alertdialog"
            style={[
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
                transform: [{ scale: popup.scale }],
              },
              contentStyle,
            ]}
          >
            <DialogScrollBody gap={spacing.xs}>
              <Text accessibilityRole="header" tone="primary" variant={alertDialogRecipe.title.textVariant} style={{ fontWeight: alertDialogRecipe.title.fontWeight }}>{request.title}</Text>
              <Text tone="muted">{request.description}</Text>
              {error ? (
                <Text
                  accessibilityLiveRegion="assertive"
                  accessibilityRole="alert"
                  style={{ color: errorColor }}
                >
                  {error}
                </Text>
              ) : null}
            </DialogScrollBody>
            <View
              style={{
                direction: environment.direction,
                flexDirection: stackActions ? "column" : "row",
                gap: stackActions
                  ? alertDialogRecipe.actions.stackedGap
                  : alertDialogRecipe.actions.gap,
              }}
            >
              {/* Stacked, the confirm action renders first so visual, VoiceOver/TalkBack and
                  focus-traversal order agree (recipe actions.stackedOrder). Reversing with
                  column-reverse was rejected: it would leave the reading order upside down. */}
              {stackActions ? confirmAction : null}
              {request.mode === "confirm" ? (
                <Button
                  ref={cancelRef}
                  disabled={busy}
                  onPress={() => cancel("cancel-action")}
                  tone="secondary"
                  {...(actionLayout ? { layoutStyle: actionLayout } : {})}
                >
                  {request.cancelLabel}
                </Button>
              ) : null}
              {stackActions ? null : confirmAction}
            </View>
          </Animated.View>
        </Animated.View>
      </ModalInteractionBoundary>
    </OverlayPresenter>
    </InitialFocusProvider></SurfaceFrameContext.Provider></RaisedSurfaceContext.Provider></ScreenHeaderEdgeReporterContext.Provider></BottomNavigationInsetContext.Provider></ScreenBodyScrollContext.Provider></ScreenBodyInsetContext.Provider>
  );
}

export type SheetPlacement = "bottom" | "start" | "end";
export type SheetSize = keyof typeof sheetRecipe.sizes;

export type SheetMinSize = keyof typeof sheetRecipe.minSizes;
export type SheetProps = NativeModalProps &
  ReasonedOpenProps<SheetOpenChangeDetails["reason"]> &
  OverlayTitleProps &
  Readonly<{
    description?: string;
    children?: ReactNode;
    footer?: ReactNode;
    placement?: SheetPlacement;
    /**
     * How tall the sheet opens. `auto` keeps the content-driven height. Without this
     * axis a consumer has to set `contentStyle={{ height }}`, which moves a
     * recipe-owned dimension into product code.
     */
    size?: SheetSize;
    /**
     * Least height of an `auto` bottom sheet, for a body whose height changes while it is open (search results), so the
     * sheet does not jump. Without it the sheet is exactly as tall as its content.
     */
    minSize?: SheetMinSize;
    busy?: boolean;
    dismissPolicy?: Partial<SheetDismissPolicy>;
    /** Downward handle dismissal. Bottom sheets enable it by default; side reading panels opt in. */
    swipeDirection?: "down";
    /** Localized accessible name for the close action. */
    closeLabel: string;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    safeAreaInsets?: Partial<Insets>;
    onDismissComplete?: (detail: Readonly<{ reason: SheetDismissReason }>) => void;
    /** Layout-only placement; semantic size and the recipe own appearance. */
    contentStyle?: HjmCompositionStyleProp;
    /** The modal owns keyboard clearance; on by default (2026-10-16). Turn off only for input-free sheets with custom motion. */
    keyboardAvoidance?: boolean;
    /** Keep the header/footer fixed while long content scrolls. Do not nest a virtualized list. */
    scrollable?: boolean;
    /** Visible close button (Lucide X) in the header. Off by default for bottom sheets, which close by dragging (2026-10-16). */
    showClose?: boolean;
    /** Side sheets only: same as Dialog. Bottom sheets disable automatic input focus, including nested screens. */
    initialFocus?: InitialFocusMode;
    /**
     * `canvas` (default) paints the page colour. `elevated` paints the theme surface, for a sheet over a page whose
     * own colour is the canvas in a dark theme, where no shadow can separate the two (sheetRecipe.content rationale).
     */
    surface?: "canvas" | "elevated";
    /**
     * `hidden` (default) keeps the 2026-10-17 rule: the title is the accessible name only. `visible` draws it as a small
     * start-aligned muted line under the handle (sheetRecipe.visibleTitle), the action-sheet title, for a sheet whose
     * rows do not say on their own what they choose. Products no longer draw their own titles into the body.
     */
    titleVisibility?: "hidden" | "visible";
  }>;

/** React Native Web has no `State.currentlyFocusedInput`. */
const focusedInput = (): unknown => (TextInput as unknown as { State?: { currentlyFocusedInput?: () => unknown } }).State?.currentlyFocusedInput?.() ?? null;

/** Native Sheet applies policy before emitting a concrete dismissal reason. */
export function Sheet({
  open,
  defaultOpen,
  onOpenChange,
  title,
  accessibilityTitle,
  description,
  children,
  footer,
  placement = "bottom",
  size = sheetRecipe.defaults.size,
  minSize,
  busy = false,
  dismissPolicy,
  swipeDirection,
  closeLabel,
  returnFocusRef,
  safeAreaInsets: suppliedSafeAreaInsets,
  onDismissComplete,
  contentStyle,
  // Default on since the 2026-10-16 keyboard audit: input sheets that forgot the opt-in were covered.
  keyboardAvoidance = true,
  scrollable = false,
  showClose,
  onShow,
  initialFocus = initialFocusDefaults.overlay,
  surface = "canvas",
  titleVisibility = "hidden",
  ...modalProps
}: SheetProps) {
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
  const policy: SheetDismissPolicy = resolveSheetDismissPolicy(placement, dismissPolicy);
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
  useEffect(() => { if (!visible) setEntered(false); else setLayered(true); }, [visible]);
  const focusScope = useInitialFocusScope({ mode: initialFocus, active: visible && entered, layer: useOverlayLayer(layered), enabled: placement !== "bottom" });
  const { viewportHeight, keyboardInset: liveKeyboardInset, dockedKeyboard, setLayerHeight } = useOverlayKeyboardViewport(nativeVisible, keyboardAvoidance);
  // The keyboard goes down with a closing sheet (2026-12-23). The panel leaves from where it stood: following the
  // falling keyboard would drop it by the keyboard's height in one frame, on top of its own exit.
  const heldKeyboard = useRef({ inset: liveKeyboardInset, docked: dockedKeyboard });
  if (visible) heldKeyboard.current = { inset: liveKeyboardInset, docked: dockedKeyboard };
  const { inset: keyboardInset, docked: keyboardDocked } = heldKeyboard.current;
  const keyboardInsetRef = useRef(keyboardInset);
  /** The field inside this sheet that last took focus; only its keyboard is the sheet's to put away. */
  const sheetField = useRef<unknown>(null);
  const dockedKeyboardRef = useRef(dockedKeyboard);
  dockedKeyboardRef.current = dockedKeyboard;
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
  const nativeShownRef = useRef(false);
  const reopenAfterDismissRef = useRef(false);
  const dismissingCycle = useRef<number | null>(null);
  const [motionProgress] = useState(() => new Animated.Value(0));
  // What the panel travels to leave the screen: its own height (a side panel's width), the window's until measured, so
  // a short sheet does not spend its entrance below the screen. The drag fades the scrim over the panel's height.
  const [panelTravel] = useState(() => new Animated.Value(placement === "bottom" ? windowHeight : windowWidth));
  const [panelHeight] = useState(() => new Animated.Value(windowHeight));
  const travel = useRef(placement === "bottom" ? windowHeight : windowWidth);
  /** Downward speed (pt/ms) at the release that asked to close; the exit starts from it. */
  const releaseVelocity = useRef(0);
  const reducedMotionRef = useRef(environment.reducedMotion);
  reducedMotionRef.current = environment.reducedMotion;
  const [dragOffset] = useState(() => new Animated.Value(0));
  // A lifted bottom sheet leaves past the keyboard's height as well as its own, or it stops where the keyboard was.
  const [liftExit] = useState(() => new Animated.Value(0));
  // Whether the finger left the panel away from its place, so a settled sheet starts no animation.
  const displaced = useRef(false);
  const resetDrag = useCallback(() => {
    displaced.current = false;
    dragOffset.stopAnimation();
    dragOffset.setValue(0);
  }, [dragOffset]);
  const pendingDismissReason = useRef<SheetDismissReason | null>(null);
  const pendingDismissals = useRef<
    Array<{
      cycle: number;
      reason: SheetDismissReason;
      awaitNativeDismiss: boolean;
    }>
  >([]);
  const rearmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissFallbackTask = useRef<NativeModalTeardownTask | null>(null);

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
  const bottomInset = keyboardDocked ? 0 : insets.bottom;

  const cancelDismissFallback = useCallback(() => {
    dismissFallbackTask.current?.cancel();
    dismissFallbackTask.current = null;
  }, []);

  const startEnter = useCallback(() => {
    motionProgress.stopAnimation();
    if (reducedMotionRef.current) {
      Animated.timing(motionProgress, { toValue: 1, duration: overlayMotion.reduced.duration, useNativeDriver: true }).start();
      return;
    }
    Animated.spring(motionProgress, { toValue: 1, ...spring[overlayMotion.sheet.spring], useNativeDriver: true }).start();
  }, [motionProgress]);

  const startExit = useCallback(
    (cycle: number) => {
      motionProgress.stopAnimation();
      const { duration, easing: curve } = overlayMotion.sheet.exit;
      const velocity = releaseVelocity.current;
      releaseVelocity.current = 0;
      const lift = placement === "bottom" ? keyboardInsetRef.current : 0;
      const easingCurve = velocity > 0 ? releaseEasing((velocity * duration) / (travel.current + lift)) : motionCurve(curve);
      if (lift > 0 && !reducedMotionRef.current) Animated.timing(liftExit, { toValue: lift, duration, easing: easingCurve, useNativeDriver: true }).start();
      Animated.timing(motionProgress, {
        toValue: 0,
        duration: reducedMotionRef.current ? 0 : duration,
        easing: easingCurve,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (
          !finished ||
          visibleRef.current ||
          dismissingCycle.current !== cycle
        ) {
          return;
        }
        const pending = pendingDismissals.current.find(
          (candidate) => candidate.cycle === cycle,
        );
        if (!pending) return;
        pending.awaitNativeDismiss = shouldAwaitNativeModalDismiss(
          nativeShownRef.current,
        );
        nativeShownRef.current = false;
        nativeVisibleRef.current = false;
        setNativeVisible(false);
      });
    },
    [liftExit, motionProgress, placement],
  );

  const completeDismiss = useCallback(
    (cycle: number) => {
      cancelDismissFallback();
      const pending = pendingDismissals.current.find(
        (candidate) => candidate.cycle === cycle,
      );
      if (!pending || !lifecycle.current.completeDismiss(cycle)) return;
      pendingDismissals.current = pendingDismissals.current.filter(
        (candidate) => candidate.cycle !== cycle,
      );
      if (dismissingCycle.current === cycle) dismissingCycle.current = null;

      if (
        visibleRef.current &&
        reopenAfterDismissRef.current &&
        pendingDismissals.current.length === 0
      ) {
        reopenAfterDismissRef.current = false;
        lifecycle.current.open();
        motionProgress.setValue(0);
        liftExit.setValue(0);
        resetDrag();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
        return;
      }
      if (!visibleRef.current) {
        onDismissComplete?.({ reason: pending.reason });
        setLayered(false);
        focusNativeTarget(returnFocusRef);
      }
    },
    [cancelDismissFallback, liftExit, motionProgress, onDismissComplete, resetDrag, returnFocusRef],
  );

  useEffect(() => {
    if (!previousVisible.current && visible) {
      const activeExit = dismissingCycle.current;
      if (activeExit !== null && nativeVisibleRef.current) {
        motionProgress.stopAnimation();
        lifecycle.current.completeDismiss(activeExit);
        pendingDismissals.current = pendingDismissals.current.filter(
          (candidate) => candidate.cycle !== activeExit,
        );
        dismissingCycle.current = null;
        reopenAfterDismissRef.current = false;
        lifecycle.current.open();
        // The panel stands on the live keyboard again, so what it lost of the lift is taken off its travel.
        if (placement === "bottom" && keyboardInsetRef.current > 0 && !reducedMotionRef.current) {
          liftExit.stopAnimation();
          liftExit.setOffset(keyboardInset - keyboardInsetRef.current);
          liftExit.flattenOffset();
          Animated.spring(liftExit, { toValue: 0, ...spring[overlayMotion.sheet.spring], useNativeDriver: true }).start();
        }
        startEnter();
      } else if (pendingDismissals.current.length > 0) {
        reopenAfterDismissRef.current = true;
      } else {
        lifecycle.current.open();
        motionProgress.setValue(0);
        liftExit.setValue(0);
        resetDrag();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
      }
    }
    if (previousVisible.current && !visible) {
      // Every way of closing ends here once it is decided; a refused close and a drag that springs back do not. The
      // keyboard used to stay up alone for 0.3-0.5 s after the panel had gone (2026-12-23 iOS capture).
      if (sheetField.current !== null && focusedInput() === sheetField.current) Keyboard.dismiss();
      sheetField.current = null;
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
  }, [motionProgress, resetDrag, startEnter, startExit, visible]);
  // After the transition effect, which compares the lift the panel is leaving with the one it returns to.
  useEffect(() => { keyboardInsetRef.current = keyboardInset; }, [keyboardInset]);

  useEffect(() => {
    cancelDismissFallback();
    if (nativeVisible) return undefined;
    const pending = pendingDismissals.current[0];
    if (!pending || pending.awaitNativeDismiss) return undefined;

    const task = scheduleAfterNativeModalTeardown(() => {
      dismissFallbackTask.current = null;
      if (
        !nativeVisibleRef.current &&
        pendingDismissals.current.some(
          (candidate) => candidate.cycle === pending.cycle,
        )
      ) {
        completeDismiss(pending.cycle);
      }
    });
    dismissFallbackTask.current = task;
    return cancelDismissFallback;
  }, [cancelDismissFallback, completeDismiss, nativeVisible]);

  useEffect(() => () => {
    if (rearmTimer.current !== null) clearTimeout(rearmTimer.current);
    cancelDismissFallback();
    motionProgress.stopAnimation();
  }, [cancelDismissFallback, motionProgress]);

  const requestClose = (reason: SheetDismissReason) => {
    if (!canDismissSheet(reason, busy, policy)) return;
    if (!lifecycle.current.requestClose(reason, busy, policy)) return;
    pendingDismissReason.current = reason;
    changeOpen(false, { reason });
    if (open !== undefined) {
      if (rearmTimer.current !== null) clearTimeout(rearmTimer.current);
      rearmTimer.current = setTimeout(() => {
        rearmTimer.current = null;
        if (!visibleRef.current) return;
        lifecycle.current = createSheetLifecycle(true);
        pendingDismissReason.current = null;
        // The owner kept the sheet open (an unsaved-input question, 2026-12-07 Utilverse leave guard). A drag that
        // asked to close was released where the finger left it, and the reset effect only runs when `visible`
        // changes, so the sheet must spring back here or it stays half dragged down.
        releaseVelocity.current = 0;
        settleDrag();
      }, 0);
    }
  };
  const physicalPlacement =
    placement === "bottom"
      ? "bottom"
      : placement === "start"
        ? environment.direction === "rtl" ? "right" : "left"
        : environment.direction === "rtl" ? "left" : "right";
  const side = physicalPlacement !== "bottom";
  const enterTranslate = useMemo(() => {
    const own = Animated.multiply(
      motionProgress.interpolate({ inputRange: [0, 1], outputRange: [physicalPlacement === "left" ? -1 : 1, 0] }),
      panelTravel,
    );
    return physicalPlacement === "bottom" ? Animated.add(own, liftExit) : own;
  }, [liftExit, motionProgress, panelTravel, physicalPlacement]);
  // Drag-to-dismiss (2026-10-16 user decision; the body joined 2026-10-27): the sheet follows the finger downward;
  // release past the distance or velocity threshold closes with reason "swipe", otherwise it springs back.
  const sheetHeight = useRef(0);
  const showHandle = (!side || swipeDirection === "down") && policy.dismissible && policy.swipeDismiss;
  const closeBlocked = busy && !policy.dismissWhileBusy;
  const canSwipe = showHandle && !closeBlocked;
  const requestCloseRef = useRef(requestClose);
  requestCloseRef.current = requestClose;
  const canSwipeRef = useRef(canSwipe);
  canSwipeRef.current = canSwipe;
  const settleDrag = useCallback((velocity = 0) => {
    if (!displaced.current) return;
    displaced.current = false;
    if (reducedMotionRef.current) { resetDrag(); return; }
    // Clamped: a bottom sheet that swung past its place would lift off the screen's edge.
    Animated.spring(dragOffset, { toValue: 0, velocity: velocity * 1000, ...spring[sheetDragRecipe.releaseSpring], overshootClamping: true, useNativeDriver: true }).start();
  }, [dragOffset, resetDrag]);
  // Upwards a bottom sheet only gives a little (sheetDragRecipe.overdrag), so the handle never feels stuck. A side panel
  // already fills the height and has nothing to show under it.
  const stretchesUp = useRef(!side);
  stretchesUp.current = !side;
  const followFinger = (distance: number) => {
    const offset = distance >= 0 ? distance : stretchesUp.current ? -resolveSheetOverdrag(-distance) : 0;
    displaced.current = offset !== 0;
    dragOffset.setValue(offset);
  };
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
  // A body touch that starts while the keyboard is docked to this sheet is the keyboard's: its downward drag puts the
  // keyboard away instead of moving the sheet. 2026-12-16 Utilverse QA: dragging the body down to drop the number pad
  // started closing the sheet, because the pull gate below opened as if no keyboard were there. Read once at touch start,
  // so the same finger does not turn into a sheet drag once the keyboard has gone; the next touch moves the sheet as
  // before. The handle and header row stay the sheet's own grip and move it with the keyboard up too.
  const keyboardTouch = useRef(false);
  const keyboardDismissed = useRef(false);
  const dismissKeyboardForTouch = () => {
    if (keyboardDismissed.current) return;
    keyboardDismissed.current = true;
    Keyboard.dismiss();
  };
  const dragActivationY = useRef(0);
  const wantsDrag = (gesture: { dx: number; dy: number; numberActiveTouches?: number }, bothWays = false) =>
    (gesture.numberActiveTouches ?? 1) === 1 && canSwipeRef.current
    && (bothWays && stretchesUp.current ? Math.abs(gesture.dy) : gesture.dy) > sheetDragRecipe.activationDistance && Math.abs(gesture.dy) > Math.abs(gesture.dx);
  // PanResponder owns accumulated distance/velocity. Recreating it on keyboard,
  // layout or owner updates replaces that state while the finger is still down.
  // One gesture physics for every zone: the handle/header, a plain body, and a scrollable body at its top.
  // 2026-10-27: the body used to ignore downward drags, so sheets only closed from the 44pt handle strip.
  const [dragResponders] = useState(() => {
    const physics = {
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        // A panel caught while it settles continues from where it is.
        const activation = dragActivationY.current;
        dragOffset.stopAnimation(value => { if (value > 0) dragActivationY.current = activation + value; });
        followFinger(dragActivationY.current);
      },
      onPanResponderMove: (_: unknown, gesture: { dy: number }) => { if (canSwipeRef.current) followFinger(dragActivationY.current + gesture.dy); },
      onPanResponderRelease: (_: unknown, gesture: { dy: number; vy: number }) => {
        const distance = dragActivationY.current + gesture.dy;
        dragActivationY.current = 0;
        setBodyDragging(false);
        if (canSwipeRef.current && (distance > sheetHeight.current * sheetDragRecipe.dismissDistanceRatio || gesture.vy > sheetDragRecipe.dismissVelocity)) {
          releaseVelocity.current = Math.max(0, gesture.vy);
          requestCloseRef.current("swipe");
        } else settleDrag(gesture.vy);
      },
      onPanResponderTerminate: () => { dragActivationY.current = 0; setBodyDragging(false); settleDrag(); },
    };
    return {
      // Bubble phase: a pressable row or field keeps a tap, and yields once the finger clearly moves down.
      // A nested native scroller still wins its own gesture, as before.
      zone: PanResponder.create({ ...physics, onMoveShouldSetPanResponder: (_, gesture) => {
        if (nestedTouch.current || !wantsDrag(gesture, true)) return false;
        // RN resets dy on responder grant. Preserve the activating move, including fast single-move flicks.
        dragActivationY.current = gesture.dy;
        return true;
      } }),
      // A plain (not scrollable) body: the same zone gesture, except that a keyboard touch only dismisses the keyboard.
      body: PanResponder.create({ ...physics, onMoveShouldSetPanResponder: (_, gesture) => {
        if (nestedTouch.current || !wantsDrag(gesture)) return false;
        if (keyboardTouch.current) {
          dismissKeyboardForTouch();
          return false;
        }
        dragActivationY.current = gesture.dy;
        return true;
      } }),
      // Android only: capture phase so the sheet, not the ScrollView, takes the pull-down that starts at the top.
      scroll: PanResponder.create({
        ...physics,
        onMoveShouldSetPanResponderCapture: (_, gesture) => {
          // Freeze ownership at touch start; reaching the top during the same scroll must not dismiss.
          if (gesture.dy < -sheetDragRecipe.activationDistance || (Math.abs(gesture.dx) > sheetDragRecipe.activationDistance && Math.abs(gesture.dx) >= Math.abs(gesture.dy))) bodyDragEligible.current = false;
          if (!scrollTouchAllowed.current || !bodyDragEligible.current || !wantsDrag(gesture)) return false;
          if (keyboardTouch.current) {
            dismissKeyboardForTouch();
            return false;
          }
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
    const pull = Animated.multiply(
      offsetY.interpolate({ inputRange: [-1, 0], outputRange: [1, 0], extrapolateRight: "clamp" }),
      gate,
    );
    return { offsetY, gate, pull, pin: Animated.multiply(pull, -1) };
  });
  const pullOpen = useRef(false);
  // iOS: a keyboard touch that started at the top, in place of the gate. Its first downward overscroll dismisses the
  // keyboard; the content bounces back on its own and the sheet stays put.
  const keyboardPull = useRef(false);
  const bodyUserDragging = useRef(false);
  const bodyViewportHeight = useRef(0);
  // Whether the scrollable body has content below its viewport. The fixed footer then fades it as
  // ScreenLayout's does, so a field cut at the viewport's bottom edge reads as content that scrolls on, not as a field the footer
  // covers (2026-12-17 Utilverse draft preview: a 레시피 적기 sheet in about 375pt showed its 재료 label above the save
  // button and nothing under it, and QA read the fields as hidden behind the button).
  const bodyContentHeight = useRef(0);
  const [moreBelow, setMoreBelow] = useState(false);
  const measureMoreBelow = () => setMoreBelow(bodyContentHeight.current - bodyScrollY.current - bodyViewportHeight.current > 1);
  const setPullOpen = (next: boolean) => { pullOpen.current = next; bodyPull.gate.setValue(next ? 1 : 0); };
  // UIKit's rubber band (offset = (1 - 1 / (x * 0.55 / d + 1)) * d), so the overscroll that matches the
  // handle's finger distance threshold closes the sheet at the same point.
  const overscrollForFinger = (finger: number) => {
    const d = bodyViewportHeight.current || sheetHeight.current;
    return d > 0 ? (1 - 1 / ((finger * 0.55) / d + 1)) * d : finger;
  };
  // The keyboard this sheet avoids is its own fields' keyboard, so keeping the focused field visible is its job too: a
  // ScreenLayout inside skips its own (KeyboardAvoidanceContext), and a sheet screen's body has no ScreenLayout at all.
  // Lifting the panel alone left a field focused low in the scrollable body under the footer (2026-12-13 Utilverse
  // restaurant-log sheet: the memo TextArea showed one line above the save footer). The reveal measures the scroll
  // viewport, which already ends at the footer and the keyboard. A body that is not scrollable has nothing to scroll.
  const bodyScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const focusedInputReveal = useFocusedInputReveal(bodyScrollRef, { enabled: scrollable && keyboardAvoidance, mode: "focus" });
  const focusedInputRevealRef = useRef(focusedInputReveal);
  focusedInputRevealRef.current = focusedInputReveal;
  // The keyboard lift cuts the body's viewport in this commit (keyboardInset → the panel's maxHeight); the body follows
  // in the same commit's layout effect, not in the ScrollView's onLayout, which arrives a frame or more after the cut was
  // drawn. 2026-12-17 Utilverse iOS 27 QA: a 레시피 적기 sheet that fit its fields showed its top with the tapped 순서
  // field cut off for about 0.6 s before the body slid down to it.
  useLayoutEffect(() => { focusedInputRevealRef.current.onViewportChange(); }, [keyboardInset, availableHeight, bottomInset]);
  const measureMoreBelowRef = useRef(measureMoreBelow);
  measureMoreBelowRef.current = measureMoreBelow;
  // One scroll wiring moves the sheet: the Sheet's own scrollable body, or, when the body is not scrollable, the one
  // nested scroller that adopts it through SheetBodyScrollContext (an embedded SearchScreen, 2026-10-30).
  const [onBodyScroll] = useState(() => Animated.event([{ nativeEvent: { contentOffset: { y: bodyPull.offsetY } } }], {
    useNativeDriver: true,
    listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      bodyScrollY.current = y;
      measureMoreBelowRef.current();
      focusedInputRevealRef.current.onScroll(event);
      if (keyboardPull.current && bodyUserDragging.current && y < 0) {
        keyboardPull.current = false;
        dismissKeyboardForTouch();
      }
      // The released pull has bounced back: later momentum bounces stay inside the content.
      if (pullOpen.current && (bodyUserDragging.current ? y > 0 : y >= 0)) setPullOpen(false);
    },
  }));
  const bodyScrollProps: SheetBodyScroll["scrollProps"] = {
    onLayout: (event) => { bodyViewportHeight.current = event.nativeEvent.layout.height; measureMoreBelow(); },
    onScroll: onBodyScroll,
    scrollEventThrottle: 16,
    scrollEnabled: !bodyDragging,
    onScrollBeginDrag: (event) => {
      bodyUserDragging.current = true;
      // Only a drag that starts at the top may move the sheet; one that scrolls up to it does not.
      if (!pullFromOverscroll) return;
      const fromTop = scrollTouchAllowed.current && canSwipeRef.current && event.nativeEvent.contentOffset.y <= 0;
      setPullOpen(fromTop && !keyboardTouch.current);
      keyboardPull.current = fromTop && keyboardTouch.current;
    },
    onScrollEndDrag: (event) => {
      bodyUserDragging.current = false;
      if (keyboardPull.current && event.nativeEvent.contentOffset.y < 0) dismissKeyboardForTouch();
      keyboardPull.current = false;
      if (!pullOpen.current) return;
      const pull = -event.nativeEvent.contentOffset.y;
      const downwardVelocity = -(event.nativeEvent.velocity?.y ?? 0);
      if (pull <= 0 || !canSwipeRef.current) return;
      if (pull > overscrollForFinger(sheetHeight.current * sheetDragRecipe.dismissDistanceRatio) || downwardVelocity > sheetDragRecipe.dismissVelocity) {
        // The gate stays open through the exit: the content stays pinned while UIKit bounces it back,
        // and the shrinking pull is far slower than the exit motion, so the sheet keeps moving down.
        releaseVelocity.current = Math.max(0, downwardVelocity);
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
  const nestedBodyScroll: SheetBodyScroll | null = scrollable ? null : {
    scrollProps: bodyScrollProps,
    contentStyle: { transform: [{ translateY: bodyPull.pin }] },
    wrapperProps: { ...bodyScrollWrapper, onTouchStart: startBodyTouch },
  };
  useEffect(() => {
    // Reopened during its exit, or busy under the finger: back to its place from where it is. A fresh opening has
    // already been reset.
    if (visible || !canSwipe) settleDrag();
  }, [visible, canSwipe, settleDrag]);
  useEffect(() => {
    if (visible) return;
    bodyScrollY.current = 0;
    pullOpen.current = false;
    bodyPull.gate.setValue(0);
  }, [visible, bodyPull]);
  const [dragged] = useState(() => Animated.add(dragOffset, bodyPull.pull));
  const [scrimOpacity] = useState(() => Animated.multiply(
    motionProgress,
    Animated.divide(dragged, panelHeight).interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: "clamp" }),
  ));
  // A fixed-height sheet (side, or a `size` step) gives the body the height left after header and footer,
  // as Web `.hjm-sheet__body { flex: 1 1 auto }` does, so a `flex: 1` child (a SearchScreen, a list) fills it.
  // The content-sized body collapsed such a child to 0pt and only the search field painted (utilverse chat
  // tool picker, 1.13.0 adoption 2026-10-06; the product patched it with a window-height flexBasis).
  // `auto` stays content-sized: growing there has no free space to take. The ScrollView body grows too, so the
  // footer sits at the bottom on both platforms; its content container does not, so scroll content keeps its height.
  const bodyFill = side || sizeRatio !== null || minSize !== undefined ? { flexGrow: 1, minHeight: 0 } : {};
  const sheetBodyRoom = listRowScrollRoom(sheetRecipe.content.paddingHorizontal);
  // The same room on the block axis, for what a field paints outside its frame: the focus halo (fieldRecipe.focusHalo,
  // an outline that takes no layout space). The scroll viewport's top and bottom edges were flush with its content, so
  // a field at the start or end of the body lost its halo to the clip, and the field the reveal scrolls to with the
  // keyboard up is the last one more often than not: the scroll stops at the content's end, so the reveal's margin
  // cannot apply and the focused field sat cut against the viewport's lower edge (2026-12-17 Utilverse QA, 룸메 정산 쓴 돈
  // 적기 and 기분 일기 sheets). The viewport reaches that far into the gap above and below it (sheetRecipe.body.gap,
  // the footer's padding) and pads its content the same, so nothing moves.
  const sheetBodyBlockRoom = fieldRecipe.focusHalo.width;
  const contentBackground = resolveColorReference(
    surface === "elevated" ? sheetRecipe.content.elevatedBackground : sheetRecipe.content.background,
    palette,
  );
  const contentBorderWidth = resolveOverlayEdgeWidth(sheetRecipe.content, environment.theme, surfaceShadow.opacity > 0, surface === "elevated");
  // A side panel too, while the keyboard cuts its lower end.
  const continuesBelow = !side || keyboardInset > 0;
  const underlayHeight = keyboardInset + (side ? 0 : sheetDragRecipe.overdrag.max);
  const contentBorder = resolveColorReference(
    sheetRecipe.content.border,
    palette,
  );

  // The handle takes only the height it needs to be seen; its touch area reaches the 44 minimum past both edges.
  const handleArea = { alignSelf: "center", minWidth: control.minTouchTarget, height: sheetRecipe.handle.areaHeight, alignItems: "center", justifyContent: "center" } as const;
  const handleReach = Math.max(0, (control.minTouchTarget - sheetRecipe.handle.areaHeight) / 2);

  // Overlay content is not in the screen body: a bleeding rail inside must not reach for the screen gutter.
  // The sheet pads its content inline itself, so a ScreenLayout inside adds no second gutter (HostInlineInsetContext).
  return (
    <ScreenBodyInsetContext.Provider value={0}><ScreenBodyScrollContext.Provider value={null}><BottomNavigationInsetContext.Provider value={0}><ScreenHeaderEdgeReporterContext.Provider value={null}><RaisedSurfaceContext.Provider value={surface === "elevated"}><SurfaceFrameContext.Provider value={null}><InitialFocusProvider scope={focusScope}><HostInlineInsetContext.Provider value>
    <OverlayPresenter
      {...modalProps}
      animationType="none"
      onDismiss={() => {
        nativeShownRef.current = false;
        const pending = pendingDismissals.current[0];
        if (pending) completeDismiss(pending.cycle);
      }}
      onRequestClose={() => requestClose("back")}
      onShow={(event) => {
        nativeShownRef.current = true;
        startEnter();
        setEntered(true);
        onShow?.(event);
      }}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View
          onLayout={(event) => setLayerHeight(event.nativeEvent.layout.height)}
          style={{
            alignItems: physicalPlacement === "right" ? "flex-end" : "flex-start",
            flex: 1,
            justifyContent: physicalPlacement === "bottom" ? "flex-end" : "flex-start",
            paddingTop: insets.top,
            paddingBottom: keyboardInset,
          }}
        >
          <Scrim opacity={scrimOpacity} />
          {policy.dismissible && policy.outsideDismiss ? (
            // Backdrop press closes every sheet by default (2026-10-17 user decision) through the same
            // requestClose path as the handle, so busy and dismissPolicy guards apply. Named by closeLabel.
            <Pressable
              accessibilityLabel={closeLabel}
              accessibilityRole="button"
              accessibilityState={{ disabled: closeBlocked }}
              disabled={closeBlocked}
              onPress={() => requestClose("outside")}
              style={{ bottom: 0, left: 0, position: "absolute", right: 0, top: 0 }}
            />
          ) : null}
          <Animated.View
            accessibilityLabel={[accessibleTitle, description].filter(Boolean).join(", ")}
            accessibilityState={{ busy }}
            accessibilityViewIsModal
            importantForAccessibility="yes"
            onAccessibilityEscape={() => requestClose("escape")}
            onFocus={() => { sheetField.current = focusedInput(); }}
            // Reset ownership for every new touch before a nested scroller marks its own.
            // Resetting only the body left a previous list touch blocking later handle/header drags.
            onTouchStartCapture={() => {
              dragActivationY.current = 0;
              nestedTouch.current = false;
              keyboardTouch.current = dockedKeyboardRef.current;
              keyboardDismissed.current = false;
            }}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              sheetHeight.current = height;
              if (height > 0) panelHeight.setValue(height);
              const distance = side ? width : height;
              if (distance > 0) { travel.current = distance; panelTravel.setValue(distance); }
            }}
            role="dialog"
            style={[
              {
                backgroundColor: contentBackground,
                borderColor: contentBorder,
                borderRadius: tokens.radius[sheetRecipe.content.radius],
                borderBottomLeftRadius: continuesBelow ? 0 : tokens.radius[sheetRecipe.content.radius],
                borderBottomRightRadius: continuesBelow ? 0 : tokens.radius[sheetRecipe.content.radius],
                borderWidth: contentBorderWidth,
                // A bottom sheet continues into the screen/keyboard edge; closing its outline there
                // leaves a clipped-looking horizontal rule (Utilverse calendar report, 2026-10-23).
                borderBottomWidth: continuesBelow ? 0 : contentBorderWidth,
                ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                gap: sheetRecipe.body.gap,
                // A fixed size ratio drives the height; `auto` lets the content decide
                // and the recipe's maxHeightRatio caps it.
                height: side
                  ? availableHeight
                  : sizeRatio === null
                    ? undefined
                    : Math.min(viewportHeight * sizeRatio, availableHeight),
                minHeight: side || sizeRatio !== null || minSize === undefined ? undefined : Math.min(viewportHeight * sheetRecipe.minSizes[minSize], availableHeight),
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
                // The handle's own area is the space above the content.
                paddingTop: showHandle && sheetRecipe.handle.visibleByDefault ? sheetRecipe.handle.contentGap : sheetRecipe.content.paddingTop,
                shadowColor: surfaceShadow.color,
                shadowOffset: {
                  width: 0,
                  height: surfaceShadow.offsetY,
                },
                shadowOpacity: surfaceShadow.opacity,
                shadowRadius: surfaceShadow.radius,
                // Reduced motion fades in place; the panel still follows the finger that drags it.
                ...(environment.reducedMotion ? { opacity: motionProgress } : {}),
                transform: [
                  ...(environment.reducedMotion ? [] : [side ? { translateX: enterTranslate } : { translateY: enterTranslate }]),
                  { translateY: dragged },
                ],
                width: side ? "88%" : "100%",
              },
              contentStyle,
            ]}
          >
            {/* 2026-10-17 user decision: sheets show no visible title line. The title remains the dialog's
                accessible name (accessibilityLabel above) and this off-layout header is the screen reader's first
                stop, as Web's visually hidden h2. Absolute, so it adds no height or gap. */}
            {/* What shows under the panel: when it is stretched upwards, and behind the keyboard. The panel ends where the
                keyboard's frame starts, but an iOS keyboard has rounded top corners that showed the scrim beside them
                (2026-12-23), and it is still rising when the panel is already lifted. The face therefore goes on to the
                bottom of the layer; absolute, so the panel's height, footer and drag distance stay what they were.
                It hangs from the panel's bottom edge by its own height, not from `top: "100%"`: React Native resolves an
                absolute percentage against the size inside the padding, so the face began that padding too high and
                painted over both side borders above the edge (2026-12-23 dark capture). It carries the same side borders. */}
            {(canSwipe && !side) || keyboardInset > 0 ? <View testID="hjm-sheet-underlay" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={{ position: "absolute", bottom: -underlayHeight, left: -contentBorderWidth, right: -contentBorderWidth, height: underlayHeight,
                borderColor: contentBorder, borderLeftWidth: contentBorderWidth, borderRightWidth: contentBorderWidth, backgroundColor: contentBackground }} /> : null}
            {titleVisibility === "hidden" ? (
              <View accessible accessibilityRole="header" accessibilityLabel={accessibleTitle}
                style={{ position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" }} />
            ) : null}
            <View {...(canSwipe ? dragResponder.panHandlers : {})} style={{ flexShrink: 0 }}>
            {showHandle && sheetRecipe.handle.visibleByDefault ? (
              // An explicit × owns the close command; its handle remains a drag affordance.
              closeVisible ? (
                <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
                  style={handleArea}>
                  <View style={{ width: sheetRecipe.handle.width, height: sheetRecipe.handle.height, borderRadius: tokens.radius[sheetRecipe.handle.radius], backgroundColor: resolveColorReference(sheetRecipe.handle.color, palette) }} />
                </View>
              ) : (
                <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} accessibilityState={{ disabled: closeBlocked }} disabled={closeBlocked} onPress={() => requestClose("close-action")} hitSlop={{ top: handleReach, bottom: handleReach, left: spacing.sm, right: spacing.sm }}
                  style={handleArea}>
                  <View style={{ width: sheetRecipe.handle.width, height: sheetRecipe.handle.height, borderRadius: tokens.radius[sheetRecipe.handle.radius], backgroundColor: resolveColorReference(sheetRecipe.handle.color, palette) }} />
                </Pressable>
              )
            ) : null}
            {/* The action-sheet title comes first, then the header row's description and ×. Without a description the
                title shares the × row instead: on its own line it left the × alone on a second, empty-looking row
                under it (2026-12-09 Utilverse QA, 닉네임 바꾸기). */}
            {titleVisibility === "visible" && !titleInHeaderRow ? (
              <Text
                accessibilityRole="header"
                variant={sheetRecipe.visibleTitle.textVariant}
                emphasis={sheetRecipe.visibleTitle.emphasis}
                color={resolveColorReference(sheetRecipe.visibleTitle.color, palette)}
                numberOfLines={2}
                style={{ paddingBottom: sheetRecipe.visibleTitle.paddingBottom, writingDirection: environment.direction }}
              >
                {accessibleTitle}
              </Text>
            ) : null}
            {description || (policy.dismissible && closeVisible) ? (
            <View
              style={{
                alignItems: "center",
                minHeight: sheetRecipe.header.minHeight,
                flexShrink: 0,
                direction: environment.direction,
                flexDirection: "row",
                // Without a description the × keeps its inline-end place (2026-10-17: no visible title).
                justifyContent: "flex-end",
                gap: spacing.sm,
              }}
            >
              {titleInHeaderRow ? (
                <Text
                  accessibilityRole="header"
                  variant={sheetRecipe.visibleTitle.textVariant}
                  emphasis={sheetRecipe.visibleTitle.emphasis}
                  color={resolveColorReference(sheetRecipe.visibleTitle.color, palette)}
                  numberOfLines={2}
                  style={{ flex: 1, writingDirection: environment.direction }}
                >
                  {accessibleTitle}
                </Text>
              ) : null}
              {description ? <View style={{ flex: 1 }}><Text tone="muted">{description}</Text></View> : null}
              {policy.dismissible && closeVisible ? (
                <IconButton
                  disabled={busy && !policy.dismissWhileBusy}
                  label={closeLabel}
                  onPress={() => requestClose("close-action")}
                >
                  <CloseGlyph />
                </IconButton>
              ) : null}
            </View>
            ) : null}
            </View>
            {/* Keyboard clearance belongs to the enclosing modal; UIKit must not add it again. */}
            {scrollable ? (
              <View {...bodyScrollWrapper} {...focusedInputReveal.focusProps} onTouchStartCapture={startBodyTouch} style={{ flexShrink: 1, minHeight: 0, ...bodyFill }}>
              <Animated.ScrollView
                ref={bodyScrollRef}
                // The sheet's inline padding used to sit outside this clipping viewport, so ListRows cut their surface
                // bleed. The viewport now reaches the padding edge and carries the padding inside its content (Web's
                // body scroll box does the same); content keeps its position (2026-10-17 1.27.2 adoption).
                style={{ flexShrink: 1, minHeight: 0, ...bodyFill, ...sheetBodyRoom.viewport, marginVertical: -sheetBodyBlockRoom }}
                // Fill the scroll viewport so a CompositionLayout state can center in the sheet body.
                contentContainerStyle={{ flexGrow: 1, gap: sheetRecipe.body.gap, ...sheetBodyRoom.content, paddingVertical: sheetBodyBlockRoom }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                automaticallyAdjustKeyboardInsets={false}
                {...bodyScrollProps}
                // The viewport shrinks when the keyboard lifts the panel; the content grows with a multi-line field.
                onLayout={(event) => { bodyScrollProps.onLayout?.(event); focusedInputReveal.onViewportChange(); }}
                onContentSizeChange={(_width, height) => { bodyContentHeight.current = height; measureMoreBelow(); focusedInputReveal.onViewportChange(); }}
              >
                <Animated.View style={{ flexGrow: 1, gap: sheetRecipe.body.gap, transform: [{ translateY: bodyPull.pin }] }}>
                {/* The body already scrolls; a scroller nested in it must not adopt the sheet's pull a second time. */}
                <SheetScrollOwnershipContext.Provider value={{ keepScroll }}><SheetBodyScrollContext.Provider value={null}><ScreenFooterContext.Provider value={null}><KeyboardAvoidanceContext.Provider value={keyboardAvoidance}>{children}</KeyboardAvoidanceContext.Provider></ScreenFooterContext.Provider></SheetBodyScrollContext.Provider></SheetScrollOwnershipContext.Provider>
                </Animated.View>
              </Animated.ScrollView>
              </View>
            ) : <View {...(canSwipe ? dragResponders.body.panHandlers : {})} style={{ gap: sheetRecipe.body.gap, flexShrink: 1, ...bodyFill }}><SheetScrollOwnershipContext.Provider value={{ keepScroll }}><SheetBodyScrollContext.Provider value={nestedBodyScroll}><ScreenFooterContext.Provider value={null}><KeyboardAvoidanceContext.Provider value={keyboardAvoidance}>{children}</KeyboardAvoidanceContext.Provider></ScreenFooterContext.Provider></SheetBodyScrollContext.Provider></SheetScrollOwnershipContext.Provider></View>}
            {footer ? (
              <View
                style={{
                  gap: sheetRecipe.footer.gap,
                  flexShrink: 0,
                  paddingTop: sheetRecipe.footer.paddingTop,
                }}
              >
                {/* Content cut at the viewport's edge dissolves into the sheet, so it reads as content that scrolls on. */}
                {scrollable ? <View pointerEvents="none" style={{ position: "absolute", top: 0, left: -sheetRecipe.content.paddingHorizontal, right: -sheetRecipe.content.paddingHorizontal }}>
                  <ScrollEdgeFade testID="hjm-sheet-footer-fade" visible={moreBelow} color={contentBackground} gap={sheetRecipe.body.gap - sheetBodyBlockRoom} />
                </View> : null}
                {/* The Sheet owns the inset; composing BottomCTA must not inset the action a second time. */}
                <ScreenFooterContext.Provider value={{ bottomPadding: sheetRecipe.content.paddingBottom + bottomInset }}><SheetFooterActions narrow={windowWidth < sheetRecipe.footer.fillBelow}>{footer}</SheetFooterActions></ScreenFooterContext.Provider>
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      </ModalInteractionBoundary>
    </OverlayPresenter>
    </HostInlineInsetContext.Provider></InitialFocusProvider></SurfaceFrameContext.Provider></RaisedSurfaceContext.Provider></ScreenHeaderEdgeReporterContext.Provider></BottomNavigationInsetContext.Provider></ScreenBodyScrollContext.Provider></ScreenBodyInsetContext.Provider>
  );
}

export type ImmersiveOverlayOpenChangeReason = "exit-action" | "back";

export type ImmersiveOverlayProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean, detail: Readonly<{ reason: ImmersiveOverlayOpenChangeReason }>) => void;
  /** Localized accessible name of the presentation. */
  label: string;
  /** Localized visible label of the exit action. */
  exitLabel: string;
  /** Product-drawn stage filling the window edge to edge above the control bar. */
  children: ReactNode;
  /** Tool actions placed before the exit action (pause, rotate). */
  tools?: ReactNode;
  /** Status copy above the action row (keep-awake state, a notice). */
  status?: ReactNode;
  returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
  onShow?: ModalProps["onShow"];
}>;

/**
 * Edge-to-edge presentation (Dialog companion): a full-screen Modal with the status bar hidden and rotation allowed,
 * no card, scrim or header. It joins the overlay stack (screens below keep a pending entry focus until it has torn
 * down), dismisses on back with a reason, and returns accessibility focus after the native dismissal.
 */
export function ImmersiveOverlay({ open, onOpenChange, label, exitLabel, children, tools, status, returnFocusRef, onShow }: ImmersiveOverlayProps) {
  const { palette, environment } = useHjmNativeTheme();
  const insets = useHjmNativeSafeAreaInsets();
  const recipe = dialogRecipe.immersive;
  const [layered, setLayered] = useState(open);
  const [entered, setEntered] = useState(false);
  const wasOpen = useRef(open);
  const shown = useRef(false);
  const pendingDismiss = useRef<(() => void) | null>(null);
  const focusScope = useInitialFocusScope({ mode: "none", active: open && entered, layer: useOverlayLayer(layered) });
  useEffect(() => {
    if (open) { wasOpen.current = true; pendingDismiss.current = null; setLayered(true); return undefined; }
    setEntered(false);
    if (!wasOpen.current) return undefined;
    wasOpen.current = false;
    // Leave the stack and return focus once the native window is gone, the point Dialog and Sheet use.
    const finish = () => { pendingDismiss.current = null; setLayered(false); focusNativeTarget(returnFocusRef); };
    if (shouldAwaitNativeModalDismiss(shown.current)) { pendingDismiss.current = finish; return undefined; }
    const task = scheduleAfterNativeModalTeardown(finish);
    return () => task.cancel();
  }, [open, returnFocusRef]);
  const background = resolveColorReference(recipe.background, palette);
  // The stage is not in a screen body: a bleeding rail inside must not reach for the screen gutter.
  return (
    <ScreenBodyInsetContext.Provider value={0}><ScreenBodyScrollContext.Provider value={null}><InitialFocusProvider scope={focusScope}>
    <Modal
      visible={open}
      // Animation "none": teardown completion is scheduled after removal, which assumes no built-in exit animation.
      animationType="none"
      presentationStyle="fullScreen"
      supportedOrientations={[...recipe.orientations]}
      statusBarTranslucent
      onRequestClose={() => onOpenChange(false, { reason: "back" })}
      onShow={(event) => { shown.current = true; setEntered(true); onShow?.(event); }}
      onDismiss={() => { shown.current = false; pendingDismiss.current?.(); }}
    >
      <StatusBar hidden={recipe.statusBarHidden} />
      <View
        onTouchStart={focusScope.onTouchStart}
        accessibilityViewIsModal
        accessibilityLabel={label}
        role="dialog"
        style={{ backgroundColor: background, direction: environment.direction, flex: 1 }}
      >
        {/* Edge to edge: the stage is the presentation. Products keep readable content centered or read
            useHjmNativeSafeAreaInsets for cutouts; the control bar below owns its safe-area clearance. */}
        <View style={{ flex: 1, overflow: "hidden" }}>{children}</View>
        <View style={{
          gap: recipe.controls.gap,
          paddingTop: recipe.controls.padding,
          paddingBottom: Math.max(recipe.controls.padding, insets.bottom ?? 0),
          paddingLeft: Math.max(recipe.controls.padding, insets.left ?? 0),
          paddingRight: Math.max(recipe.controls.padding, insets.right ?? 0),
        }}>
          {status}
          <View style={{ alignItems: "center", flexDirection: "row", gap: recipe.controls.actionGap }}>
            {tools}
            <Button size="large" growWithContent layoutStyle={{ flex: 1 }} onPress={() => onOpenChange(false, { reason: "exit-action" })}>{exitLabel}</Button>
          </View>
        </View>
      </View>
    </Modal>
    </InitialFocusProvider></ScreenBodyScrollContext.Provider></ScreenBodyInsetContext.Provider>
  );
}

// Public scroll host for custom Sheet content and FlatList.renderScrollComponent.
export { SheetScrollView, type SheetScrollViewProps } from "./internal/sheet-scroll-view.js";

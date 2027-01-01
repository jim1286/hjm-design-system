import type { ComponentRef } from "react";
import { OverlayGround } from "./internal/overlay-ground.js";
// An overlay is not part of the page under it: a header inside it must not move that page's top toasts.
import { ScreenFooterContext, resolveScreenBottomPadding } from "./internal/screen-footer.js";
// Overlays cover the bottom bar, so screens inside them must not pad for it.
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
  useContext,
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
  PanResponder,
  Platform,
  ScrollView,
  Pressable,
  TextInput,
  View,
  useWindowDimensions,
  type Insets,
  type ModalProps,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

import { Button, IconButton, type ButtonTone } from "./actions.js";
import { isDevelopment } from "./internal/diagnostics.js";
import { OverlayPresenter, WindowModal, useOverlayKeyboardViewport, useOverlaySafeAreaInsets } from "./internal/overlay-containment.js";
import { WindowStatusBar } from "./internal/window-status-bar.js";
import { OverlayNestingContext, ParkedQuestionsContext, type ParkedQuestions } from "./internal/overlay-nesting.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { listRowScrollRoom } from "./internal/list-row-scroll-room.js";
import { FieldErrorRevealContext } from "./internal/slot-contexts.js";
import { SheetBodyContext, SheetBodyScrollContext, SheetScrollOwnershipContext, createBodyPulls, type BodyPull, type SheetBodyScroll } from "./internal/sheet-body-scroll.js";
import { useScrollerState } from "./internal/scroller-state.js";
import { useInnerScrollYield } from "./internal/inner-scroll-yield.js";
import { signOverlayInput, useFocusedInputReveal, useRevealWithGlide, useWayBack } from "./internal/focused-input-reveal.js";
import { KeyboardGlideContext, measurePlace, useCutInset, useGlidePart, useKeyboardGlide, type KeyboardGlide, type KeyboardGlideScope, type KeyboardLift } from "./internal/keyboard-glide.js";
import { Text } from "./primitives.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "./provider.js";
import { resolveNativeShadowElevation } from "./internal/styles.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { motionCurve, releaseEasing, resolveOverlayEdgeWidth, usePopupMotion } from "./internal/overlay-motion.js";
import { ScrollEdgeFade } from "./internal/scroll-edge-fade.js";
import { DialogFrame } from "./internal/dialog-frame.js";
import { holdsOnlyActions, SheetFooterActions } from "./internal/sheet-footer-actions.js";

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
    // `pointerEvents` holds only once the native view has it. A second press on a save button that closes its sheet can
    // start before that, and saved twice (2026-12-30 Utilverse, two of two on a busy machine); this answers in the
    // render that closed it.
    onStartShouldSetResponderCapture={() => !visible}
    style={{ flex: 1 }}
  >{children}</View>;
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

const fillLayer = { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 } as const;

/**
 * Lifts a centred card with the keyboard. The card is centred between two paddings, so a taller lower one moves it by
 * half of what it takes, less whatever a card that no longer fits gives up in height.
 */
function useDialogKeyboard(active: boolean, viewportPadding: Readonly<{ paddingTop: number; paddingBottom: number }>) {
  const keyboardGlide = useRef<KeyboardGlide>(null);
  const { viewportHeight, keyboardInset, dockedKeyboard, keyboardTiming, keyboardEvent, setLayerHeight } = useOverlayKeyboardViewport(active, keyboardGlide);
  const target = useMemo<KeyboardLift>(() => ({ inset: keyboardInset, docked: dockedKeyboard }), [dockedKeyboard, keyboardInset]);
  const glide = useKeyboardGlide({ target, timing: keyboardTiming, event: keyboardEvent, viewport: viewportHeight });
  keyboardGlide.current = glide;
  const layerRef = useRef<ComponentRef<typeof View>>(null);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const paddingOf = (lift: KeyboardLift) => lift.docked ? spacing.md + lift.inset : viewportPadding.paddingBottom;
  const roomAt = (lift: KeyboardLift) => viewportHeight - viewportPadding.paddingTop - paddingOf(lift);
  const card = useGlidePart(glide.scope, {
    measure: () => measurePlace(cardRef, layerRef),
    predict: (from, to) => {
      const height = card.part.frame?.height ?? 0;
      const top = (lift: KeyboardLift) => Math.max(0, roomAt(lift) - height) / 2;
      return top(to) - top(from);
    },
  });
  const pendingCut = () => glide.pending((_from, to) => Math.max(0, (card.part.frame?.height ?? 0) - roomAt(to)));
  return { card, cardRef, layerRef, setLayerHeight, paddingBottom: paddingOf(glide.layout), frame: { glide, goal: keyboardInset, pendingCut } };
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

/**
 * `moved` comes with `programmatic` when the screen that opened the overlay now shows another target (overlay-scope.tsx).
 * An owner may refuse to close for a screen that is only covered, never for one that moved: the overlay stays hidden,
 * and an `open` left true could not open it again for the new target.
 */
type OpenChangeDetail<Reason> = Readonly<{ reason: Reason; moved?: true }>;

type ReasonedOpenProps<Reason> = Readonly<{
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, detail: OpenChangeDetail<Reason>) => void;
}>;

/**
 * A close asked for is refused when the commit that carries the ask still has the overlay open. The ask is state set in
 * the same call as `onOpenChange`, so React commits it with the owner's answer. A 0 ms timer judged it before: on React
 * Native it can run ahead of the render that closes, and a confirmed question was then reported as cancelled.
 */
function useReasonedOpenState<Reason>({
  open,
  defaultOpen = false,
  onOpenChange,
}: ReasonedOpenProps<Reason>) {
  const controlledAtMount = useRef(open !== undefined);
  const controlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const pendingClose = useRef(false);
  const [asks, setAsks] = useState(0);
  const judged = useRef(0);
  const refused = useRef(false);

  if (controlledAtMount.current !== controlled) {
    throw new Error("HJM overlays cannot switch between controlled and uncontrolled state");
  }

  const visible = controlled ? open : internalOpen;
  useEffect(() => {
    const due = judged.current !== asks;
    judged.current = asks;
    if (due && visible && pendingClose.current) refused.current = true;
    // Closed in an earlier commit (an external store) counts as an answer, also when it is open again by now.
    if (due || !visible) pendingClose.current = false;
  }, [asks, visible]);
  const changeOpen = useCallback(
    (next: boolean, detail: OpenChangeDetail<Reason>): boolean => {
      if (next === visible || (!next && pendingClose.current)) return false;
      if (!next) {
        pendingClose.current = true;
        setAsks((count) => count + 1);
      }
      if (!controlled) setInternalOpen(next);
      onOpenChange?.(next, detail);
      return true;
    },
    [controlled, onOpenChange, visible],
  );
  return [visible, changeOpen, refused] as const;
}

/** Runs after the effects declared above it, in the commit in which the owner kept the overlay open. */
function useRefusal(refused: { current: boolean }, onRefused: () => void): void {
  useEffect(() => {
    if (!refused.current) return;
    refused.current = false;
    onRefused();
  });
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

/** `programmatic`: the screen that opened the Dialog is no longer in front (overlay-scope.tsx). */
export type DialogOpenChangeReason = "close-action" | "back" | "outside" | "programmatic";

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
  // `visible` is also false while another screen is in front; `opened` stays the owner's word (as Sheet).
  const [opened, changeOpen] = useReasonedOpenState({
    ...(open === undefined ? {} : { open }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  const { shown: visible, departedRef, capture } = useOverlayGate({
    open: opened,
    keeps: !dismissible,
    busy,
    notifyLeave: (detail) => { changeOpen(false, { reason: "programmatic", ...detail }); },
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
  const lifted = useDialogKeyboard(nativeVisible, viewportPadding);
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
  const reopenAfterExitRef = useRef(false);
  const sequenceRef = useRef(0);
  const pendingExitRef = useRef<{
    token: number;
    /** Whether the opening screen has stayed in front since the exit began. */
    stillHere: () => boolean;
  } | null>(null);
  const popup = usePopupMotion(overlayMotion.dialog, environment.reducedMotion);
  const motionProgress = popup.progress;
  const reducedMotionRef = useRef(environment.reducedMotion);
  reducedMotionRef.current = environment.reducedMotion;
  // One ref for both: a callback that set two was a new one each render, and React empties such a ref until the effects
  // inside the card have run, so they could not measure against it.
  const originContentRef = lifted.cardRef;
  const signInput = () => signOverlayInput(focusedInput(), originContentRef.current);
  const originLayout = useRef<{ width: number; height: number } | null>(null);
  const originRef = useRef(motionOrigin); originRef.current = motionOrigin;
  const measurementRun = useRef(0);
  const measurementDeadline = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [originTransform, setOriginTransform] = useState<ReturnType<typeof resolveOriginTransition>>(null);
  /** An opening from `motionOrigin`: what it needs on screen first is being committed. */
  const [opening, setOpening] = useState<Readonly<{ run: number; measured?: true; scales?: boolean }> | null>(null);
  const startEnter = useCallback(() => {
    const run = ++measurementRun.current;
    if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
    if (originRef.current && !reducedMotionRef.current && originContentRef.current?.measureInWindow) setOpening({ run });
    else popup.enter();
  }, [popup]);
  useEffect(() => {
    if (!opening || opening.run !== measurementRun.current) return;
    // Starts only once the card carries the transform. Started with the state change, the native driver faded the card in
    // at its final place until the commit, which then drew it back on the trigger for a frame (2026-12-24, iOS recording).
    if (opening.measured) { popup.enter({ scales: opening.scales ?? true }); return; }
    let measured = false;
    const play = (destination?: TransitionRect) => {
      if (measured || opening.run !== measurementRun.current || !visibleRef.current) return;
      measured = true;
      if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
      measurementDeadline.current = null;
      const transform = resolveOriginTransition(originRef.current, destination, reducedMotionRef.current);
      setOriginTransform(transform);
      setOpening({ run: opening.run, measured: true, scales: transform === null });
    };
    // Measure the actual modal window, never infer its center from the app window:
    // safe areas and keyboards change the destination independently of the trigger.
    // Optional geometry must not leave an invisible modal if a host drops the callback.
    // Limit that wait to the existing enter interval; late results cannot restart it.
    measurementDeadline.current = setTimeout(() => play(), overlayMotion.dialog.enter.duration);
    try { originContentRef.current?.measureInWindow((x, y, width, height) => play({ x, y, width, height })); }
    catch { play(); }
  }, [opening, popup]);
  const completeExit = useCallback(
    (token: number) => {
      const pending = pendingExitRef.current;
      if (pending?.token !== token) return;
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
      if (!visibleRef.current) { setLayered(false); if (pending.stillHere()) focusNativeTarget(returnFocusRef); }
    },
    [popup, returnFocusRef, startEnter],
  );
  const startExit = useCallback(
    (token: number) => {
      measurementRun.current += 1;
      if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
      measurementDeadline.current = null;
      popup.exit(() => {
        if (pendingExitRef.current?.token !== token) return;
        // The next opening measures where the card stands. Still moved onto the trigger, it measured the trigger itself and
        // every other opening had nowhere to come from (2026-12-24, iOS recording).
        setOriginTransform(null);
        if (visibleRef.current && reopenAfterExitRef.current) {
          completeExit(token);
          return;
        }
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
      pendingExitRef.current = { token, stillHere: capture() };
      startExit(token);
    }
    previousVisible.current = visible;
  }, [capture, popup, startExit, visible]);

  useEffect(() => () => {
    measurementRun.current += 1;
    if (measurementDeadline.current) clearTimeout(measurementDeadline.current);
  }, []);

  const requestClose = (reason: DialogOpenChangeReason) => {
    if (dismissible && !busy && !actionRun.current) changeOpen(false, { reason });
  };
  const runAction = (action: OverlayAction) => {
    // A finger already down when the screen changed still lifts on the button.
    if (departedRef.current || busy || actionRun.current || action.disabled) return;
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

  return (
    <InitialFocusProvider scope={focusScope}>
    <OverlayPresenter
      ground={{ raised: surface === "elevated" }}
      {...modalProps}
      animationType="none"
      onDismiss={() => {
        const pending = pendingExitRef.current;
        if (pending) completeExit(pending.token);
      }}
      onRequestClose={() => requestClose("back")}
      onShow={(event) => {
        // Reported after the close began: entering now would cut off the exit, and the window would never go.
        if (!visibleRef.current) return;
        // Opened again meanwhile, the end of that exit starts the entrance.
        if (!pendingExitRef.current) startEnter();
        setEntered(true);
        onShow?.(event);
      }}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View
          ref={lifted.layerRef}
          onLayout={(event) => lifted.setLayerHeight(event.nativeEvent.layout.height)}
          style={{ flex: 1, opacity: motionProgress }}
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
          {/* The keyboard moves these two (keyboard-glide.ts), never the card, whose own transform is its entrance. The
              outer one is the backdrop's sibling, which is what keeps assistive tech inside the dialog. */}
          <View pointerEvents="box-none" collapsable={false} accessibilityViewIsModal importantForAccessibility="yes" style={[fillLayer, lifted.card.fixedStyle]}>
          <Animated.View testID="hjm-dialog-viewport" pointerEvents="box-none" collapsable={false}
            style={{ ...fillLayer, justifyContent: "center", ...viewportPadding, paddingBottom: lifted.paddingBottom, transform: [{ translateY: lifted.card.shift }] }}>
          <Animated.View ref={lifted.cardRef}
            onFocus={signInput}
            onLayout={(event) => {
              lifted.card.refresh();
              const { width, height } = event.nativeEvent.layout;
              const previous = originLayout.current;
              originLayout.current = { width, height };
              // Error copy, keyboard or rotation may change the destination after entry.
              // Fade instead of returning through stale dimensions; a later open remeasures.
              if (previous && (previous.width !== width || previous.height !== height)) setOriginTransform(null);
            }}
            accessibilityLabel={[accessibleTitle, description].filter(Boolean).join(", ")}
            accessibilityState={{ busy }}
            role="dialog"
            style={[
              {
                alignSelf: "center",
                backgroundColor: contentBackground,
                borderColor: contentBorder,
                borderRadius: tokens.radius[dialogRecipe.content.radius],
                borderWidth: contentBorderWidth,
                ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                maxWidth: sizeRecipe.maxWidth,
                maxHeight: "100%",
                flexShrink: 1,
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
            {/* The title row stays outside the body's scroll so Close remains reachable while a long body scrolls (2026-10-06
                review). The description scrolls with the body: BT-QA-027 showed that copy can exceed the window. titleGap
                keeps title->description at spacing.xs and title->body at the recipe gap. */}
            <DialogFrame
              {...lifted.frame}
              scrollEnabled={scrollEnabled}
              padding={sizeRecipe.padding}
              gap={dialogRecipe.content.gap}
              titleGap={description ? spacing.xs : dialogRecipe.content.gap}
              title={
                <View
                  style={{
                    alignItems: "flex-start",
                    direction: environment.direction,
                    flexDirection: "row",
                    gap: spacing.sm,
                  }}
                >
                  {/* The close target overhangs the row by xs on every side, as on Web, so the title's first line shares
                      its centre; a one-line title is centred on what is left of it. */}
                  <View style={{ flex: 1, ...(dismissible ? { minHeight: control.minTouchTarget - spacing.xs * 2, justifyContent: "center" as const } : {}) }}>
                    <Text accessibilityRole="header" tone="primary" variant={dialogRecipe.title.textVariant} style={{ fontWeight: dialogRecipe.title.fontWeight }}>{title}</Text>
                  </View>
                  {dismissible ? (
                    <View style={{ margin: -spacing.xs }}>
                      <IconButton
                        disabled={busy}
                        label={closeLabel}
                        onPress={() => requestClose("close-action")}
                      >
                        <CloseGlyph />
                      </IconButton>
                    </View>
                  ) : null}
                </View>
              }
              bodyGap={dialogRecipe.content.gap}
              body={description || children ? <>
                {description ? <Text tone="muted">{description}</Text> : null}
                {/* The body always scrolls, so a footer nested in it is content and is not lifted on its own. */}
                <KeyboardGlideContext.Provider value={null}><KeyboardAvoidanceContext.Provider value>{children}</KeyboardAvoidanceContext.Provider></KeyboardGlideContext.Provider>
              </> : null}
              actions={primaryAction || secondaryAction ? (
                <OverlayActions
                  busy={busy}
                  onAction={runAction}
                  pendingAction={actionPending}
                  stacked={stackActions}
                  {...(primaryAction === undefined ? {} : { primaryAction })}
                  {...(secondaryAction === undefined ? {} : { secondaryAction })}
                />
              ) : null}
            />
          </Animated.View>
          </Animated.View>
          </View>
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
    </InitialFocusProvider>
  );
}

/** `left`: the screen that asked is no longer in front, or shows another target. As Sheet `onDismissComplete`. */
export type AlertDialogResultDetail = Readonly<{ left?: true }>;

export type AlertDialogProps = NativeModalProps &
  ReasonedOpenProps<AlertDialogOpenChangeReason> &
  Readonly<{
    request: AlertDialogRequest;
    /** Product eligibility (for example a retry cooldown); cancel remains available. */
    confirmDisabled?: boolean;
    size?: DialogSize;
    returnFocusRef?: RefObject<ComponentRef<typeof View> | null>;
    /** The callback rendered when the question was answered, so a later target cannot receive its answer. */
    onResult?: (result: AlertDialogResult, detail: AlertDialogResultDetail) => void;
    /** Layout-only placement; semantic size and the recipe own appearance. */
    contentStyle?: HjmCompositionStyleProp;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground).
     */
    surface?: "canvas" | "elevated";
  }>;

type Answer = {
  onResult: AlertDialogProps["onResult"] | undefined;
  /** Closed, or its screen shows another target: the answer no longer follows what is rendered. */
  sealed: boolean;
  /** Its owner closed it. Whatever becomes of its work, it asks for no other close: another question may be open. */
  closed: boolean;
  /** Taken when it was answered. */
  stillHere: (() => boolean) | null;
  left: boolean;
  /** Its work succeeded: whoever holds the question now closes it. */
  confirmed: () => void;
  /** Reported, or never to be. */
  done: boolean;
};

/** Who gets each question's answer. Outside the component, as a question can outlive its dialog (ParkedQuestions). */
const answers = new WeakMap<AlertDialogSession, Answer>();

/**
 * Keeps a question whose dialog went with the window around it (ParkedQuestions). The work goes on and its answer is
 * still owed; an owner that must not be left with it open is asked to close it while the dialog is not there to ask.
 */
function parkQuestion(parked: ParkedQuestions, session: AlertDialogSession, answer: Answer, askClose: (reason: "confirm" | "programmatic", moved?: true) => void) {
  const end = (ask: boolean) => {
    if (!parked.questions.delete(session)) return;
    answer.sealed = answer.closed = true;
    // Nobody is left to read the error of work that fails.
    const endFailed = () => { if (session.getSnapshot().status === "error" && session.cancel("programmatic")) session.completeExit(); };
    session.subscribe(endFailed);
    if (ask) askClose("programmatic", true);
    endFailed();
  };
  answer.left = true;
  answer.confirmed = () => {
    if (parked.questions.delete(session)) askClose("confirm");
    session.completeExit();
  };
  parked.questions.set(session, end);
  // Its screen already showed another target while the work kept the gate from asking, or no dialog can come back.
  if (answer.sealed || parked.closed) end(true);
}

/** The question this dialog was asking when the window around it went, with its work still running or its error unseen. */
function findParkedQuestion(parked: ParkedQuestions | null, request: AlertDialogRequest): AlertDialogSession | undefined {
  return [...parked?.questions.keys() ?? []].find((session) => {
    const { mode, title, description, confirmLabel } = session.request;
    return !answers.get(session)?.sealed && mode === request.mode && title === request.title
      && description === request.description && confirmLabel === request.confirmLabel;
  });
}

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
  const [opened, changeOpen, refused] = useReasonedOpenState({
    ...(open === undefined ? {} : { open }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  const requestRef = useRef(request);
  requestRef.current = request;
  const nesting = useContext(OverlayNestingContext);
  const nestingRef = useRef(nesting);
  nestingRef.current = nesting;
  const parked = useContext(ParkedQuestionsContext);
  const [session, setSession] = useState<AlertDialogSession>(() =>
    (opened ? findParkedQuestion(parked, request) : undefined) ?? createAlertDialogSession(request),
  );
  const phase = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const { shown: visible, departedRef, moved, capture } = useOverlayGate({
    open: opened,
    // A confirmed session reports its own reason in the next microtask; asking in between would close it as cancelled.
    busy: phase.status === "busy" || phase.status === "closing",
    notifyLeave: (detail) => { changeOpen(false, { reason: "programmatic", ...detail }); },
  });
  const openedRef = useRef(opened);
  openedRef.current = opened;
  const previousOpened = useRef(false);
  /**
   * The session of a dialog hidden with its screen while its owner still has it open. The question is not answered by
   * leaving: a running confirmation goes on, and a failed one shows its error and retry on return.
   */
  const keptSession = useRef<AlertDialogSession | null>(null);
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
  const lifted = useDialogKeyboard(nativeVisible, viewportPadding);
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
  const reopenAfterExitRef = useRef(false);
  const popup = usePopupMotion(overlayMotion.dialog, environment.reducedMotion);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  /** The question on its way out. */
  const pendingExit = useRef<{ session: AlertDialogSession; stillHere: () => boolean } | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  /** Confirmed, or on its way out. The question on screen, its action and its `onResult` stay those that were answered. */
  const answered = phase.status !== "idle" && phase.status !== "error";
  const question = answered ? session.request : request;
  const track = useCallback((target: AlertDialogSession) => {
    answers.set(target, { onResult: onResultRef.current, sealed: false, closed: false, stillHere: null, left: false, confirmed: () => undefined, done: false });
    return target;
  }, []);
  const startSession = useCallback(() => track(createAlertDialogSession(requestRef.current)), [track]);
  useLayoutEffect(() => {
    const answer = answers.get(session);
    if (!opened || moved) {
      if (answer) { answer.sealed = true; answer.closed ||= !opened; }
      return;
    }
    if (answered || answer?.sealed) return;
    // Rendered again before it is answered: copy, action and callback all follow the new render.
    if (answer) answer.onResult = onResult;
    else track(session);
    session.update(request);
  }, [answered, moved, onResult, opened, request, session, track]);
  const cancelRef = useRef<ComponentRef<typeof View>>(null);
  const confirmRef = useRef<ComponentRef<typeof View>>(null);

  const ensurePendingExit = useCallback((target: AlertDialogSession) => {
    // Closed again during an exit that is still running: focus follows this close, not the one before.
    pendingExit.current = { session: pendingExit.current?.session ?? target, stillHere: capture() };
  }, [capture]);

  const startEnter = popup.enter;

  /** The session kept from before the screen left, or a new one for the current request. */
  const takeSession = useCallback(() => {
    if (keptSession.current) keptSession.current = null;
    else setSession(startSession());
  }, [startSession]);
  /** `left` counts from the answer: a screen that left and came back before it is in front. */
  const markAnswered = useCallback((target: AlertDialogSession) => {
    const answer = answers.get(target);
    if (answer) answer.stillHere = capture();
  }, [capture]);
  /** Closed by its owner; one already confirmed or cancelled keeps that answer. */
  const closeSession = useCallback((target: AlertDialogSession) => {
    if (target.getSnapshot().status !== "closing") markAnswered(target);
    target.cancel("programmatic");
  }, [markAnswered]);
  /** Reports the outcome. Closed by its owner before the confirmation settled: interrupted, as on Web. */
  const settleSession = useCallback((target: AlertDialogSession) => {
    const answer = answers.get(target);
    if (answer) answer.left = answer.stillHere === null ? departedRef.current : !answer.stillHere();
    if (target.getSnapshot().status === "busy") target.interrupt();
    else target.completeExit();
  }, [departedRef]);

  const completeExit = useCallback(() => {
    const pending = pendingExit.current;
    if (!pending) return;
    pendingExit.current = null;
    if (keptSession.current !== pending.session) settleSession(pending.session);

    if (visibleRef.current && reopenAfterExitRef.current) {
      reopenAfterExitRef.current = false;
      takeSession();
      popup.reset();
      const keptNativeHost = nativeVisibleRef.current;
      nativeVisibleRef.current = true;
      setNativeVisible(true);
      if (keptNativeHost) startEnter();
      return;
    }
    if (!visibleRef.current) { setLayered(false); if (pending.stillHere()) focusNativeTarget(returnFocusRef); }
  }, [popup, returnFocusRef, settleSession, startEnter, takeSession]);

  const startExit = useCallback(() => {
    popup.exit(() => {
      if (!pendingExit.current) return;
      if (visibleRef.current && reopenAfterExitRef.current) {
        completeExit();
        return;
      }
      nativeVisibleRef.current = false;
      setNativeVisible(false);
    });
  }, [completeExit, popup]);

  useEffect(() => {
    if (!previousVisible.current && visible) {
      if (pendingExit.current) reopenAfterExitRef.current = true;
      else {
        takeSession();
        popup.reset();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
      }
    } else if (previousVisible.current && !visible) {
      if (openedRef.current) keptSession.current = session;
      else closeSession(session);
      ensurePendingExit(session);
      startExit();
    }
    previousVisible.current = visible;
  }, [closeSession, ensurePendingExit, popup, session, startExit, takeSession, visible]);

  useEffect(() => {
    const wasOpened = previousOpened.current;
    previousOpened.current = opened;
    if (opened) {
      // Opened by a screen already covered. It never shows, but its result is still owed (AlertDialogQueue waits for it).
      if (!wasOpened && !visible && keptSession.current === null) {
        const next = answers.get(session)?.closed ? startSession() : session;
        keptSession.current = next;
        setSession(next);
      }
      return;
    }
    const target = keptSession.current;
    if (target === null) return;
    keptSession.current = null;
    closeSession(target);
    // Still on its way out: the end of that exit settles it.
    if (pendingExit.current?.session !== target) settleSession(target);
  }, [closeSession, opened, session, settleSession, startSession, visible]);

  useEffect(() => {
    void session.result.then((result) => {
      const answer = answers.get(session);
      // StrictMode, and a dialog that took a parked question over, subscribe again; the answer is given once.
      if (!answer || answer.done) return;
      answer.done = true;
      answer.onResult?.(result, answer.left ? { left: true } : {});
    });
  }, [session]);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const mountGeneration = useRef(0);
  useEffect(() => {
    const generation = ++mountGeneration.current;
    if (openedRef.current) {
      // Back with another question than the ones left behind here. Not asked to close: their owner has this one open.
      for (const end of [...parked?.questions.values() ?? []]) end(false);
      if (sessionRef.current.getSnapshot().status === "closed") {
        // Back from a hidden Activity, whose cleanup is that of an unmount: the question is asked again.
        const next = startSession();
        if (keptSession.current) keptSession.current = next;
        setSession(next);
      }
    }
    return () => {
      const nested = nestingRef.current;
      const left: AlertDialogSession[] = [];
      for (const target of new Set([pendingExit.current?.session, sessionRef.current])) {
        if (!target) continue;
        const { status } = target.getSnapshot();
        const answer = answers.get(target);
        // Not its owner but the window around it took it away. Parked here and not in the microtask below: a window
        // raised again in the same turn mounts the next dialog first, which must find it.
        if (parked && answer && !answer.closed && (status === "busy" || status === "error") && nested?.gone()) {
          parkQuestion(parked, target, answer, (reason, moved) => onOpenChangeRef.current?.(false, { reason, ...(moved ? { moved } : {}) }));
        } else left.push(target);
      }
      // StrictMode replays this cleanup and keeps the state: an interrupted session would leave an open dialog whose
      // buttons do nothing. Only a real unmount ends it, as Toast.
      queueMicrotask(() => {
        if (mountGeneration.current !== generation) return;
        for (const target of left) {
          const { status } = target.getSnapshot();
          // Settled, its result is on the way.
          if (status === "closed") continue;
          const answer = answers.get(target);
          if (status === "closing") {
            // Answered, and taken away by the owner that heard the close: the exit that would report it never ends.
            if (answer) answer.left = true;
            target.completeExit();
          } else {
            if (answer) answer.done = true;
            target.interrupt();
          }
        }
      });
    };
  }, [parked, startSession]);

  const requestClose = (reason: AlertDialogOpenChangeReason) => {
    markAnswered(session);
    if (!answers.get(session)?.closed) changeOpen(false, { reason });
  };
  useLayoutEffect(() => {
    const answer = answers.get(session);
    if (!answer) return;
    answer.confirmed = () => requestClose("confirm");
    // Its own again, when it was taken over.
    parked?.questions.delete(session);
  });
  // Its owner kept it open after the answer: the question is asked again. A later close is a new, programmatic one.
  useRefusal(refused, () => {
    // Only its screen left; nobody answered.
    if (session.getSnapshot().status !== "closing") return;
    const next = createAlertDialogSession(requestRef.current);
    const answer = answers.get(session);
    if (answer) {
      answers.set(next, { ...answer, stillHere: null });
      answer.done = true;
    }
    // Hidden, it has no exit to settle it: the new session waits for that close.
    keptSession.current = visibleRef.current ? null : next;
    session.interrupt();
    setSession(next);
  });

  // Held until a confirmed dialog is gone: back at rest while it closed, Cancel looked live again after the action had run.
  const busy = phase.status === "busy" || ("result" in phase && phase.result.outcome === "confirmed" && session.request.onConfirm !== undefined);
  const error = phase.status === "error" ? phase.message : undefined;
  const cancel = (reason: "cancel-action" | "back") => {
    // A finger already down when the screen changed still lifts on a button.
    if (departedRef.current || !session.cancel(reason)) return;
    requestClose(reason);
  };
  const confirm = () => {
    if (departedRef.current || confirmDisabled) return;
    void session.confirm().then((closing) => {
      if (closing) answers.get(session)?.confirmed();
    });
  };
  const enterShown: NonNullable<ModalProps["onShow"]> = (event) => {
    // As Dialog.
    if (!visibleRef.current) return;
    if (!pendingExit.current) startEnter();
    const focus = getAlertDialogInitialFocus(question.mode) === "cancel" ? cancelRef : confirmRef;
    focusNativeTarget(focus);
    onShow?.(event);
    setEntered(true);
  };
  const resolvedTone = question.tone ?? alertDialogRecipe.defaults.tone;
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
      {question.confirmLabel}
    </Button>
  );

  return (
    <InitialFocusProvider scope={focusScope}>
    <OverlayPresenter
      ground={{ raised: surface === "elevated" }}
      {...modalProps}
      animationType="none"
      onDismiss={completeExit}
      onRequestClose={() => cancel("back")}
      onShow={enterShown}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View
          ref={lifted.layerRef}
          onLayout={(event) => lifted.setLayerHeight(event.nativeEvent.layout.height)}
          style={{ flex: 1, opacity: popup.progress }}
        >
          <Scrim />
          {/* The keyboard moves these two (keyboard-glide.ts), never the card, whose own transform is its entrance. The
              outer one is the backdrop's sibling, which is what keeps assistive tech inside the dialog. */}
          <View pointerEvents="box-none" collapsable={false} accessibilityViewIsModal importantForAccessibility="yes" style={[fillLayer, lifted.card.fixedStyle]}>
          <Animated.View testID="hjm-dialog-viewport" pointerEvents="box-none" collapsable={false}
            style={{ ...fillLayer, justifyContent: "center", ...viewportPadding, paddingBottom: lifted.paddingBottom, transform: [{ translateY: lifted.card.shift }] }}>
          <Animated.View
            ref={lifted.cardRef}
            onLayout={lifted.card.refresh}
            accessibilityLabel={`${question.title}, ${question.description}`}
            accessibilityState={{ busy }}
            role="alertdialog"
            style={[
              {
                alignSelf: "center",
                backgroundColor: contentBackground,
                borderColor: contentBorder,
                borderRadius: tokens.radius[alertDialogRecipe.content.radius],
                borderWidth: contentBorderWidth,
                ...resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8),
                maxWidth: sizeRecipe.maxWidth,
                maxHeight: "100%",
                flexShrink: 1,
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
            <DialogFrame
              {...lifted.frame}
              padding={sizeRecipe.padding}
              gap={alertDialogRecipe.content.gap}
              bodyGap={spacing.xs}
              body={<>
                <Text accessibilityRole="header" tone="primary" variant={alertDialogRecipe.title.textVariant} style={{ fontWeight: alertDialogRecipe.title.fontWeight }}>{question.title}</Text>
                <Text tone="muted">{question.description}</Text>
                {error ? (
                  <Text
                    accessibilityLiveRegion="assertive"
                    accessibilityRole="alert"
                    style={{ color: errorColor }}
                  >
                    {error}
                  </Text>
                ) : null}
              </>}
              actions={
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
                  {question.mode === "confirm" ? (
                    <Button
                      ref={cancelRef}
                      disabled={busy}
                      onPress={() => cancel("cancel-action")}
                      tone="secondary"
                      {...(actionLayout ? { layoutStyle: actionLayout } : {})}
                    >
                      {question.cancelLabel}
                    </Button>
                  ) : null}
                  {stackActions ? null : confirmAction}
                </View>
              }
            />
          </Animated.View>
          </Animated.View>
          </View>
        </Animated.View>
      </ModalInteractionBoundary>
    </OverlayPresenter>
    </InitialFocusProvider>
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
    /**
     * `left`: the screen that opened the Sheet was no longer in front when it finished closing (overlay-scope.tsx).
     * Clean up, but do not go on to another screen or overlay from here.
     */
    onDismissComplete?: (detail: Readonly<{ reason: SheetDismissReason; left?: true }>) => void;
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
     * Product material in place of the sheet's opaque surface, edge and shadow, such as a system glass view
     * (unreleased, 2027-01-01 Unairplane). As SheetPanel's: clipped to the top corners, and the product owns legibility
     * over it. There is no colour to fade into, so the footer's scroll fade is left out.
     */
    renderSurface?: () => ReactNode;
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
  renderSurface,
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
  // An element is still not drawn (2026-10-17); a string with a fuller spoken name keeps its own words on screen.
  const visibleTitle = typeof title === "string" ? title : accessibleTitle;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const sizeRatio = sheetRecipe.sizes[size];
  const policy: SheetDismissPolicy = resolveSheetDismissPolicy(placement, dismissPolicy);
  const closeVisible = resolveSheetCloseButton(placement, showClose);
  // A visible title with no description takes the start of the × row (see the header below).
  const titleInHeaderRow = titleVisibility === "visible" && !description && policy.dismissible && closeVisible;
  // `opened` is the owner's word and what changeOpen compares with; `visible` is also false while another screen is in
  // front, and drives everything that shows, moves and takes input.
  const [opened, changeOpen, refused] = useReasonedOpenState({
    ...(open === undefined ? {} : { open }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  const { shown: visible, capture } = useOverlayGate({
    open: opened,
    // The same question a press outside asks: a sheet that a stray touch must not close is not closed by a notification.
    keeps: !canDismissSheet("outside", false, policy),
    busy: busy && !policy.dismissWhileBusy,
    notifyLeave: (detail) => { changeOpen(false, { reason: "programmatic", ...detail }); },
  });
  const openedRef = useRef(opened);
  openedRef.current = opened;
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
  const keyboardGlide = useRef<KeyboardGlide>(null);
  const { viewportHeight, keyboardInset, dockedKeyboard, keyboardTiming, keyboardEvent, setLayerHeight } = useOverlayKeyboardViewport(nativeVisible, keyboardGlide, keyboardAvoidance);
  /** The field inside this sheet that last took focus; only its keyboard is the sheet's to put away. */
  const sheetField = useRef<unknown>(null);
  const dockedKeyboardRef = useRef(dockedKeyboard);
  dockedKeyboardRef.current = dockedKeyboard;
  const nativeVisibleRef = useRef(visible);
  nativeVisibleRef.current = nativeVisible;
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
      /** Whether the opening screen has stayed in front since the dismissal began. */
      stillHere: () => boolean;
    }>
  >([]);
  /** Hidden, but the owner has not closed it: the completion it is still owed. */
  const owedCompletion = useRef<SheetDismissReason | null>(null);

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

  // The panel follows the keyboard (keyboard-glide.ts), except while the finger that put it away still holds the panel, or
  // while the sheet is closing: following the falling keyboard would pull it out from under the finger, or drop it on
  // top of its own exit. The ref is what counts, because the hide event can come before React has rendered the drag.
  const dragHoldRef = useRef(false);
  const [, setDragHold] = useState(false);
  const releaseDragHold = useCallback(() => {
    if (!dragHoldRef.current) return;
    dragHoldRef.current = false;
    setDragHold(false);
  }, []);
  /** Puts the keyboard away if it is one of this sheet's fields that has it. */
  const putAwayOwnKeyboard = useCallback(() => {
    if (sheetField.current === null || focusedInput() !== sheetField.current) return false;
    Keyboard.dismiss();
    return true;
  }, []);
  const layerRef = useRef<ComponentRef<typeof View>>(null);
  const panelRef = useRef<ComponentRef<typeof View>>(null);
  const footerPlaceRef = useRef<ComponentRef<typeof View>>(null);
  const sheetHeight = useRef(0);
  const bodyViewportHeight = useRef(0);
  const bodyContentHeight = useRef(0);
  const availableHeightAt = (lift: KeyboardLift) => Math.max(0, viewportHeight - lift.inset - insets.top);
  const bottomInsetAt = (lift: KeyboardLift) => lift.docked ? 0 : insets.bottom;
  /** What the panel's style makes of its height for another keyboard. */
  const panelHeightChange = (from: KeyboardLift, to: KeyboardLift) => {
    const height = panel.part.frame?.height ?? sheetHeight.current;
    const available = availableHeightAt(to);
    if (placement !== "bottom") return available - height;
    if (sizeRatio !== null) return Math.min(viewportHeight * sizeRatio, available) - height;
    // A body cut by the maximum height has more to show than the panel does, so the panel can stay at the maximum.
    const hidden = scrollable && bodyViewportHeight.current > 0 ? Math.max(0, bodyContentHeight.current - bodyViewportHeight.current) : 0;
    const natural = height + hidden - (bottomInsetAt(from) - bottomInsetAt(to));
    const least = minSize === undefined ? 0 : Math.min(viewportHeight * sheetRecipe.minSizes[minSize], available);
    return Math.max(least, Math.min(natural, available, viewportHeight * sheetRecipe.content.maxHeightRatio)) - height;
  };
  /** What that takes from the body, and so how far everything under it moves up inside the panel. */
  const bodyRoomLost: KeyboardGlideScope["roomLost"] = (from, to) => -panelHeightChange(from, to) - (bottomInsetAt(from) - bottomInsetAt(to));
  const keyboardLift = useMemo<KeyboardLift>(() => ({ inset: keyboardInset, docked: dockedKeyboard }), [dockedKeyboard, keyboardInset]);
  const glide = useKeyboardGlide({ target: keyboardLift, timing: keyboardTiming, event: keyboardEvent, viewport: viewportHeight, held: () => dragHoldRef.current || !visibleRef.current, roomLost: bodyRoomLost });
  const cutInset = useCutInset(glide.layout.inset);
  keyboardGlide.current = glide;
  const { layout: laidOut, reset: resetGlide, leave: leaveWithGlide, distanceOut } = glide;
  const panel = useGlidePart(glide.scope, {
    measure: () => measurePlace(panelRef, layerRef),
    // A side panel keeps its top edge; only its lower end gives way.
    predict: (from, to) => placement === "bottom" ? -(to.inset - from.inset) - panelHeightChange(from, to) : 0,
  });
  // With the keyboard up a phone on its side leaves a sheet about 170pt. Header and footer do not shrink, so they took all
  // of it: the field being written in had no height left and stacked actions ended below the panel (2026-12-24). Where a
  // control in the body could not show whole, the footer goes to the end of the scrolled body, as a Dialog's actions do.
  // It asks for less than a Dialog (`leastBody`): a field that shows beside a pinned action is worth more than its label.
  // Worked out from the sizes of header and footer, which are the same in either place, so the answer cannot undo itself;
  // and from the keyboard on its way, so that the footer changes place in the commit that starts a rise or a fall. Without
  // one it stays pinned: a sheet that is short by its `size` would open with its actions out of sight (2026-12-24 review).
  // `docked` and not `inset`, which is 0 in an Android window that shrinks for the keyboard by itself.
  const [headHeight, setHeadHeight] = useState(0);
  const [footHeight, setFootHeight] = useState(0);
  const footerMayScroll = scrollable && Boolean(footer) && holdsOnlyActions(footer);
  const headRef = useRef<ComponentRef<typeof View>>(null);
  const measureEnds = useCallback(() => {
    const head = measurePlace(headRef, panelRef), foot = measurePlace(footerPlaceRef, panelRef);
    if (head) setHeadHeight(head.y + head.height);
    if (foot) setFootHeight(foot.height);
  }, []);
  // In the commit that brings a footer, not in the onLayout after it: drawn pinned until then, it pressed the body flat and
  // the field in it was lost from view.
  useLayoutEffect(() => { if (footerMayScroll) measureEnds(); });
  const mostHeight = Math.min(availableHeightAt(glide.goal), placement !== "bottom" ? Infinity : viewportHeight * (sizeRatio ?? sheetRecipe.content.maxHeightRatio));
  const footerCrowds = footerMayScroll && footHeight > 0 && glide.goal.docked
    && mostHeight - headHeight - footHeight - 2 * sheetRecipe.body.gap - sheetRecipe.content.paddingBottom - bottomInsetAt(glide.goal) < control.minTouchTarget;
  // `held` (useWayBack): the keyboard turned back before the panel was cut. Taken note of while rendering, so that the
  // footer is never drawn at its place for the one commit before.
  const [turn, setTurn] = useState({ crowds: footerCrowds, held: false, cut: laidOut.inset, goal: glide.goal.inset });
  if (turn.crowds !== footerCrowds || turn.cut !== laidOut.inset || turn.goal !== glide.goal.inset) setTurn({
    crowds: footerCrowds, cut: laidOut.inset, goal: glide.goal.inset,
    held: !footerCrowds && turn.cut === laidOut.inset && (turn.held || (turn.crowds && turn.goal !== glide.goal.inset)),
  });
  const footerHeld = turn.held && footerMayScroll;
  const footerScrolls = footerCrowds || footerHeld;
  const footerGlide = useGlidePart(footer && !footerScrolls ? glide.scope : null, {
    measure: () => measurePlace(footerPlaceRef, panelRef),
    predict: (from, to) => -bodyRoomLost(from, to),
  });
  const panelPart = panel.part;
  const availableHeight = availableHeightAt(laidOut);
  const bottomInset = bottomInsetAt(laidOut);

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
      // A lifted bottom sheet leaves past the keyboard's height as well as its own, or it stops where the keyboard was.
      const lift = placement === "bottom" && !reducedMotionRef.current ? distanceOut(panelPart) : 0;
      const easingCurve = velocity > 0 ? releaseEasing((velocity * duration) / (travel.current + lift)) : motionCurve(curve);
      if (lift > 0) leaveWithGlide(panelPart, (value, toValue) => Animated.timing(value, { toValue, duration, easing: easingCurve, useNativeDriver: true }));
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
        if (!pendingDismissals.current.some((candidate) => candidate.cycle === cycle)) return;
        nativeVisibleRef.current = false;
        setNativeVisible(false);
      });
    },
    [distanceOut, leaveWithGlide, motionProgress, panelPart, placement],
  );

  const completeDismiss = useCallback(
    (cycle: number) => {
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
        resetGlide();
        resetDrag();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
        return;
      }
      if (!visibleRef.current) {
        const here = pending.stillHere();
        // Owners empty the sheet here, so one that is only hidden must not hear it: it comes back with its screen.
        if (openedRef.current) owedCompletion.current = pending.reason;
        else onDismissComplete?.({ reason: pending.reason, ...(here ? {} : { left: true as const }) });
        setLayered(false);
        // The button that opened it is on a screen now covered; focus belongs to the one in front.
        if (here) focusNativeTarget(returnFocusRef);
      }
    },
    [motionProgress, onDismissComplete, resetDrag, resetGlide, returnFocusRef],
  );

  // Closed by its owner while hidden (work that succeeded after the screen had gone).
  useEffect(() => {
    const reason = owedCompletion.current;
    if (reason === null || (opened && !visible)) return;
    owedCompletion.current = null;
    if (!opened) onDismissComplete?.({ reason, left: true });
  }, [onDismissComplete, opened, visible]);

  useEffect(() => {
    if (!previousVisible.current && visible) {
      releaseDragHold();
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
        // The glide lets go with `visible` and brings the panel back from where it got to, onto the live keyboard.
        startEnter();
      } else if (pendingDismissals.current.length > 0) {
        reopenAfterDismissRef.current = true;
      } else {
        lifecycle.current.open();
        motionProgress.setValue(0);
        resetGlide();
        resetDrag();
        nativeVisibleRef.current = true;
        setNativeVisible(true);
      }
    }
    if (previousVisible.current && !visible) {
      // Every way of closing ends here once it is decided; a refused close and a drag that springs back do not. The
      // keyboard used to stay up alone for 0.3-0.5 s after the panel had gone (2026-12-23 iOS capture).
      putAwayOwnKeyboard();
      sheetField.current = null;
      pendingDismissReason.current ??= "programmatic";
      const cycle = lifecycle.current.beginDismiss();
      if (cycle !== null) {
        dismissingCycle.current = cycle;
        pendingDismissals.current.push({
          cycle,
          reason: pendingDismissReason.current,
          stillHere: capture(),
        });
        startExit(cycle);
      }
      pendingDismissReason.current = null;
    }
    previousVisible.current = visible;
  }, [capture, motionProgress, putAwayOwnKeyboard, releaseDragHold, resetDrag, resetGlide, startEnter, startExit, visible]);

  useEffect(() => () => motionProgress.stopAnimation(), [motionProgress]);

  const requestClose = (reason: SheetDismissReason) => {
    if (!canDismissSheet(reason, busy, policy)) return;
    if (!lifecycle.current.requestClose(reason, busy, policy)) return;
    pendingDismissReason.current = reason;
    changeOpen(false, { reason });
  };
  useRefusal(refused, () => {
    if (!visible) return;
    lifecycle.current = createSheetLifecycle(true);
    pendingDismissReason.current = null;
    // The owner kept the sheet open (an unsaved-input question, 2026-12-07 Utilverse leave guard). A drag that
    // asked to close was released where the finger left it, and the reset effect only runs when `visible`
    // changes, so the sheet must spring back here or it stays half dragged down.
    releaseVelocity.current = 0;
    settleDrag();
    releaseDragHold();
  });
  const physicalPlacement =
    placement === "bottom"
      ? "bottom"
      : placement === "start"
        ? environment.direction === "rtl" ? "right" : "left"
        : environment.direction === "rtl" ? "left" : "right";
  const side = physicalPlacement !== "bottom";
  const enterTranslate = useMemo(() => {
    return Animated.multiply(
      motionProgress.interpolate({ inputRange: [0, 1], outputRange: [physicalPlacement === "left" ? -1 : 1, 0] }),
      panelTravel,
    );
  }, [motionProgress, panelTravel, physicalPlacement]);
  // Drag-to-dismiss (2026-10-16 user decision; the body joined 2026-10-27): the sheet follows the finger downward;
  // release past the distance or velocity threshold closes with reason "swipe", otherwise it springs back.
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
  // The Sheet's own scroller; one nested in its body tells its offset with the touch (SheetBodyScroll.startTouch).
  const bodyScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const bodyScroll = useScrollerState(bodyScrollRef, () => ({ y: 0 }));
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
  // A finger that has pulled the sheet as far as closes it has decided about the keyboard too. Waiting for the release
  // left the keyboard standing alone while the sheet went down behind it (2026-12-23 iOS capture). A drag that comes back
  // keeps the sheet but not the keyboard: raising it again would bring it up under a "discard?" dialog.
  const keyboardLeftWithDrag = useRef(false);
  const putAwayWithDrag = (distance: number) => {
    if (keyboardLeftWithDrag.current || sheetHeight.current <= 0 || distance <= sheetHeight.current * sheetDragRecipe.dismissDistanceRatio) return;
    // Held before the keyboard is asked to go, so its hide event cannot find the panel free.
    dragHoldRef.current = true;
    if (!putAwayOwnKeyboard()) { dragHoldRef.current = false; return; }
    keyboardLeftWithDrag.current = true;
    setDragHold(true);
  };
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
      onPanResponderMove: (_: unknown, gesture: { dy: number }) => {
        if (!canSwipeRef.current) return;
        followFinger(dragActivationY.current + gesture.dy);
        putAwayWithDrag(dragActivationY.current + gesture.dy);
      },
      onPanResponderRelease: (_: unknown, gesture: { dy: number; vy: number }) => {
        const distance = dragActivationY.current + gesture.dy;
        dragActivationY.current = 0;
        setBodyDragging(false);
        if (canSwipeRef.current && (distance > sheetHeight.current * sheetDragRecipe.dismissDistanceRatio || gesture.vy > sheetDragRecipe.dismissVelocity)) {
          releaseVelocity.current = Math.max(0, gesture.vy);
          requestCloseRef.current("swipe");
        } else { settleDrag(gesture.vy); releaseDragHold(); }
      },
      onPanResponderTerminate: () => { dragActivationY.current = 0; setBodyDragging(false); settleDrag(); releaseDragHold(); },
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
  const [bodyPulls] = useState(createBodyPulls);
  // Those of the lists beside the first one, for the sheet to follow as well.
  const [joinedPulls, setJoinedPulls] = useState<readonly BodyPull[]>([]);
  const [nestedPulls] = useState((): SheetBodyScroll["pulls"] => ({
    of: bodyPulls.of,
    release: bodyPulls.release,
    join: (pull) => { if (pull !== bodyPulls.own) setJoinedPulls((joined) => joined.includes(pull) ? joined : [...joined, pull]); },
  }));
  // Whose pull moves the sheet, whose it would without the keyboard, and which scroller is under the finger.
  const pullOpen = useRef<BodyPull | null>(null);
  // iOS: a keyboard touch that started at the top, in place of the gate. Its first downward overscroll dismisses the
  // keyboard; the content bounces back on its own and the sheet stays put.
  const keyboardPull = useRef<BodyPull | null>(null);
  const bodyUserDragging = useRef<BodyPull | null>(null);
  // Whether the scrollable body has content below its viewport. The fixed footer then fades it as
  // ScreenLayout's does, so a field cut at the viewport's bottom edge reads as content that scrolls on, not as a field the footer
  // covers (2026-12-17 Utilverse draft preview: a 레시피 적기 sheet in about 375pt showed its 재료 label above the save
  // button and nothing under it, and QA read the fields as hidden behind the button).
  const [moreBelow, setMoreBelow] = useState(false);
  const measureMoreBelow = () => setMoreBelow(bodyContentHeight.current - bodyScroll().y - bodyViewportHeight.current > 1);
  const openPull = (next: BodyPull | null) => {
    if (pullOpen.current !== next) pullOpen.current?.gate.setValue(0);
    pullOpen.current = next;
    next?.gate.setValue(1);
  };
  // UIKit's rubber band (offset = (1 - 1 / (x * 0.55 / d + 1)) * d), so the overscroll that matches the
  // handle's finger distance threshold closes the sheet at the same point.
  const overscrollForFinger = (finger: number, { viewport }: BodyPull) => {
    const d = viewport.height || sheetHeight.current;
    return d > 0 ? (1 - 1 / ((finger * 0.55) / d + 1)) * d : finger;
  };
  // The keyboard this sheet avoids is its own fields' keyboard, so keeping the focused field visible is its job too: a
  // ScreenLayout inside skips its own (KeyboardAvoidanceContext), and a sheet screen's body has no ScreenLayout at all.
  // Lifting the panel alone left a field focused low in the scrollable body under the footer (2026-12-13 Utilverse
  // restaurant-log sheet: the memo TextArea showed one line above the save footer). The reveal measures the scroll
  // viewport, which already ends at the footer and the keyboard. A body that is not scrollable has nothing to scroll.
  // Where the body ends the sheet, its scroll viewport runs on to the screen's edge and its content ends with the sheet's
  // own padding. The padding used to stand under the viewport, so rows were cut in mid-air above an empty band
  // (2026-12-23 capture). A side sheet keeps it: its lower corners are round and nothing clips the body to them.
  // `reach` runs further by what an upward pull uncovers, so the rows go on there as well.
  const endInContent = scrollable && (!footer || footerScrolls) && placement === "bottom";
  const endPadding = sheetRecipe.content.paddingBottom + bottomInset;
  // And by the safe area while the keyboard stands in for it: the content keeps its height that way. Shorter at the cut, it
  // made UIKit take the scroll back before the viewport was cut as well (2026-12-24: the field sank by 74pt).
  const reach = endInContent ? sheetDragRecipe.overdrag.max + insets.bottom - bottomInset : 0;
  const focusedInputReveal = useFocusedInputReveal(bodyScrollRef, {
    enabled: scrollable && keyboardAvoidance, mode: "focus",
    pendingCut: () => glide.pending(bodyRoomLost), covered: endInContent ? bottomInset + reach : 0,
  });
  // The body scrolls with the keyboard's rise, and what is left is made up in the commit that cuts its viewport, not in
  // the ScrollView's onLayout, which arrives a frame or more after the cut was drawn. 2026-12-17 Utilverse iOS 27 QA: a
  // 레시피 적기 sheet that fit its fields showed its top with the tapped 순서 field cut off for about 0.6 s before the body
  // slid down to it.
  useRevealWithGlide(focusedInputReveal, glide, keyboardInset, `${viewportHeight}/${insets.top}/${insets.bottom}`);
  const wayBack = useWayBack(focusedInputReveal, { held: footerHeld, goal: glide.goal.inset, rising: glide.rising, end: () => setTurn(now => now.held ? { ...now, held: false } : now) });
  const wayBackRef = useRef(wayBack);
  wayBackRef.current = wayBack;
  // The footer, or the room at the end that a pinned one takes the place of, leaves the content before the viewport gives
  // way to it, and UIKit cuts the scroll to what is between.
  const roomInContent = footerScrolls || endInContent;
  const hadRoomInContent = useRef(roomInContent);
  const { carryOver } = focusedInputReveal;
  useLayoutEffect(() => {
    const left = hadRoomInContent.current && !roomInContent;
    hadRoomInContent.current = roomInContent;
    const shown = measurePlace(bodyScrollRef, panelRef), content = measurePlace({ current: bodyScrollRef.current?.getInnerViewRef?.() ?? null }, panelRef);
    if (left && shown && content) carryOver(0, content.height - shown.height);
  }, [carryOver, roomInContent]);
  const measureMoreBelowRef = useRef(measureMoreBelow);
  measureMoreBelowRef.current = measureMoreBelow;
  // One scroll wiring moves the sheet: the Sheet's own scrollable body, or, when the body is not scrollable, the
  // nested scrollers that adopt it through SheetBodyScrollContext (an embedded SearchScreen, 2026-10-30).
  // Every scroller has its own event into its own offset (SheetBodyScroll.scrollEvent).
  const [scrollEvent] = useState((): SheetBodyScroll["scrollEvent"] => (own, heard) => Animated.event([{ nativeEvent: { contentOffset: { y: own.offsetY } } }], {
    useNativeDriver: true,
    listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      bodyScroll().y = y;
      measureMoreBelowRef.current();
      wayBackRef.current.onScroll(event);
      if (keyboardPull.current === own && bodyUserDragging.current === own && y < 0) {
        keyboardPull.current = null;
        dismissKeyboardForTouch();
      }
      // The released pull has bounced back: later momentum bounces stay inside the content.
      if (pullOpen.current === own && (bodyUserDragging.current === own ? y > 0 : y >= 0)) openPull(null);
      heard?.(event);
    },
  }));
  const [onBodyScroll] = useState(() => scrollEvent(bodyPulls.own));
  const scrollPropsFor: SheetBodyScroll["scrollProps"] = (own) => ({
    onLayout: (event) => { bodyViewportHeight.current = own.viewport.height = event.nativeEvent.layout.height; measureMoreBelow(); },
    scrollEventThrottle: 16,
    scrollEnabled: !bodyDragging && !footerHeld,
    onScrollBeginDrag: (event) => {
      wayBack.onScrollBeginDrag();
      bodyUserDragging.current = own;
      // Only a drag that starts at the top may move the sheet; one that scrolls up to it does not.
      if (!pullFromOverscroll) return;
      const fromTop = scrollTouchAllowed.current && canSwipeRef.current && event.nativeEvent.contentOffset.y <= 0;
      openPull(fromTop && !keyboardTouch.current ? own : null);
      keyboardPull.current = fromTop && keyboardTouch.current ? own : null;
    },
    onScrollEndDrag: (event) => {
      if (bodyUserDragging.current === own) bodyUserDragging.current = null;
      if (keyboardPull.current === own) {
        if (event.nativeEvent.contentOffset.y < 0) dismissKeyboardForTouch();
        keyboardPull.current = null;
      }
      if (pullOpen.current !== own) return;
      const pull = -event.nativeEvent.contentOffset.y;
      const downwardVelocity = -(event.nativeEvent.velocity?.y ?? 0);
      if (pull <= 0 || !canSwipeRef.current) return;
      if (pull > overscrollForFinger(sheetHeight.current * sheetDragRecipe.dismissDistanceRatio, own) || downwardVelocity > sheetDragRecipe.dismissVelocity) {
        // The gate stays open through the exit: the content stays pinned while UIKit bounces it back,
        // and the shrinking pull is far slower than the exit motion, so the sheet keeps moving down.
        releaseVelocity.current = Math.max(0, downwardVelocity);
        requestCloseRef.current("swipe");
      }
    },
  });
  const bodyScrollProps = scrollPropsFor(bodyPulls.own);
  const innerScrollYield = useInnerScrollYield();
  const keepScroll = () => {
    nestedTouch.current = true;
    scrollTouchAllowed.current = false;
    bodyDragEligible.current = false;
    openPull(null);
  };
  const startBodyTouch = (offset: number) => {
    nestedTouch.current = true;
    scrollTouchAllowed.current = true;
    bodyDragEligible.current = offset <= 0;
    openPull(null);
  };
  const bodyScrollWrapper = canSwipe && !pullFromOverscroll ? dragResponders.scroll.panHandlers : {};
  const nestedBodyScroll: SheetBodyScroll | null = scrollable ? null : {
    pulls: nestedPulls,
    scrollProps: scrollPropsFor,
    scrollEvent,
    wrapperProps: bodyScrollWrapper,
    startTouch: startBodyTouch,
  };
  useEffect(() => {
    // Reopened during its exit, or busy under the finger: back to its place from where it is. A fresh opening has
    // already been reset.
    if (visible || !canSwipe) { settleDrag(); releaseDragHold(); }
  }, [visible, canSwipe, releaseDragHold, settleDrag]);
  useEffect(() => {
    if (visible) return;
    pullOpen.current?.gate.setValue(0);
    pullOpen.current = null;
  }, [visible]);
  // At most one gate is open, so the sum is the pull of the list under the finger.
  const dragged = useMemo(
    () => joinedPulls.reduce((sum, { pull }) => Animated.add(sum, pull), Animated.add(dragOffset, bodyPulls.own.pull)),
    [bodyPulls, dragOffset, joinedPulls],
  );
  const scrimOpacity = useMemo(() => Animated.multiply(
    motionProgress,
    Animated.divide(dragged, panelHeight).interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: "clamp" }),
  ), [dragged, motionProgress, panelHeight]);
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
  const bodyGlide = useMemo<KeyboardGlideScope>(() => ({ ...glide.scope, ground: renderSurface ? undefined : contentBackground }), [contentBackground, glide.scope, renderSurface]);
  const contentBorderWidth = renderSurface ? 0 : resolveOverlayEdgeWidth(sheetRecipe.content, environment.theme, surfaceShadow.opacity > 0, surface === "elevated");
  // A side panel too, while the keyboard cuts its lower end.
  const continuesBelow = !side || laidOut.inset > 0;
  // A lifted bottom sheet can stand anywhere above the layer's edge, whatever its layout says at that moment.
  const underlayHeight = side ? laidOut.inset : Math.max(viewportHeight, sheetDragRecipe.overdrag.max);
  const contentBorder = resolveColorReference(
    sheetRecipe.content.border,
    palette,
  );

  // The handle takes only the height it needs to be seen; its touch area reaches the 44 minimum past both edges.
  const handleArea = { alignSelf: "center", minWidth: control.minTouchTarget, height: sheetRecipe.handle.areaHeight, alignItems: "center", justifyContent: "center" } as const;
  const handleReach = Math.max(0, (control.minTouchTarget - sheetRecipe.handle.areaHeight) / 2);

  const footerStyle = { gap: sheetRecipe.footer.gap, flexShrink: 0, paddingTop: sheetRecipe.footer.paddingTop } as const;
  // The Sheet owns the inset; composing BottomCTA must not inset the action a second time.
  const footerContent = footer ? <ScreenFooterContext.Provider value={{ bottomPadding: endPadding }}><SheetFooterActions narrow={/* A side panel is at most 420 wide. */ side || windowWidth < sheetRecipe.footer.fillBelow}>{footer}</SheetFooterActions></ScreenFooterContext.Provider> : null;

  return (
    <InitialFocusProvider scope={focusScope}>
    <OverlayPresenter
      // The sheet pads its content inline itself, so a ScreenLayout inside adds no second gutter.
      ground={{ raised: surface === "elevated", padsInline: true }}
      {...modalProps}
      animationType="none"
      onDismiss={() => {
        const pending = pendingDismissals.current[0];
        if (pending) completeDismiss(pending.cycle);
      }}
      onRequestClose={() => requestClose("back")}
      onShow={(event) => {
        // As Dialog. Opened again meanwhile, it has already dropped that exit and entered.
        if (!visibleRef.current) return;
        startEnter();
        setEntered(true);
        onShow?.(event);
      }}
      statusBarTranslucent
      transparent
      visible={nativeVisible}
    >
      <ModalInteractionBoundary visible={visible} onTouchStart={focusScope.onTouchStart}>
        <Animated.View ref={layerRef} onLayout={(event) => setLayerHeight(event.nativeEvent.layout.height)} style={{ flex: 1 }}>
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
          {/* These two move, never the panel: the keyboard both (keyboard-glide.ts), the entrance and the finger the inner one.
              They fill the layer, so their size stays. iOS writes a view's transform again from its React props whenever its
              size changes, which put a panel that changed height during its exit back in its open place for a frame or two
              (2026-12-25 Unairplane, a takeoff time saved). The outer one is the backdrop's sibling, which is what keeps
              assistive tech inside the sheet. */}
          <View pointerEvents="box-none" collapsable={false} accessibilityViewIsModal importantForAccessibility="yes" style={[fillLayer, panel.fixedStyle]}>
          <Animated.View testID="hjm-sheet-viewport" pointerEvents="box-none" collapsable={false}
            style={{
              ...fillLayer,
              alignItems: physicalPlacement === "right" ? "flex-end" : "flex-start",
              justifyContent: physicalPlacement === "bottom" ? "flex-end" : "flex-start",
              paddingTop: insets.top,
              paddingBottom: laidOut.inset,
              transform: [
                { translateY: panel.shift },
                ...(environment.reducedMotion ? [] : [side ? { translateX: enterTranslate } : { translateY: enterTranslate }]),
                { translateY: dragged },
              ],
            }}
          >
          <Animated.View
            ref={panelRef}
            accessibilityLabel={[accessibleTitle, description].filter(Boolean).join(", ")}
            accessibilityState={{ busy }}
            onAccessibilityEscape={() => requestClose("escape")}
            onFocus={() => { sheetField.current = focusedInput(); signOverlayInput(sheetField.current, panelRef.current); }}
            // Reset ownership for every new touch before a nested scroller marks its own.
            // Resetting only the body left a previous list touch blocking later handle/header drags.
            onTouchStartCapture={() => {
              focusedInputReveal.onPressStart();
              dragActivationY.current = 0;
              nestedTouch.current = false;
              keyboardTouch.current = dockedKeyboardRef.current;
              keyboardDismissed.current = false;
              keyboardLeftWithDrag.current = false;
            }}
            onLayout={(event) => {
              panel.refresh();
              const { width, height } = event.nativeEvent.layout;
              sheetHeight.current = height;
              if (height > 0) panelHeight.setValue(height);
              const distance = side ? width : height;
              if (distance > 0) { travel.current = distance; panelTravel.setValue(distance); }
            }}
            role="dialog"
            style={[
              {
                backgroundColor: renderSurface ? "transparent" : contentBackground,
                borderColor: contentBorder,
                borderRadius: tokens.radius[sheetRecipe.content.radius],
                borderBottomLeftRadius: continuesBelow ? 0 : tokens.radius[sheetRecipe.content.radius],
                borderBottomRightRadius: continuesBelow ? 0 : tokens.radius[sheetRecipe.content.radius],
                borderWidth: contentBorderWidth,
                // A bottom sheet continues into the screen/keyboard edge; closing its outline there
                // leaves a clipped-looking horizontal rule (Utilverse calendar report, 2026-10-23).
                borderBottomWidth: continuesBelow ? 0 : contentBorderWidth,
                ...(renderSurface ? {} : resolveNativeShadowElevation(surfaceShadow, designProfile !== undefined, 8)),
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
                paddingBottom: endInContent ? 0 : endPadding,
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
                shadowOpacity: renderSurface ? 0 : surfaceShadow.opacity,
                shadowRadius: surfaceShadow.radius,
                // Reduced motion fades in place; the panel still follows the finger that drags it.
                ...(environment.reducedMotion ? { opacity: motionProgress } : {}),
                width: side ? "88%" : "100%",
              },
              contentStyle,
              // Owners empty or refill the sheet as they close it. Its exit goes by the height it had, which reaches the
              // native animation only after a layout, so a panel that grew meanwhile showed above the edge (2026-12-25
              // Unairplane, Android). It leaves at the height it was seen at.
              !visible && sheetHeight.current > 0 ? { height: sheetHeight.current } : null,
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
            {/* One piece with the face under the panel: two glass views would show the seam between them. */}
            {renderSurface ? <View testID="hjm-sheet-surface" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: continuesBelow ? -underlayHeight : 0, overflow: "hidden", borderTopLeftRadius: tokens.radius[sheetRecipe.content.radius], borderTopRightRadius: tokens.radius[sheetRecipe.content.radius] }}>
              {renderSurface()}</View>
            : underlayHeight > 0 ? <View testID="hjm-sheet-underlay" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
              style={{ position: "absolute", bottom: -underlayHeight, left: -contentBorderWidth, right: -contentBorderWidth, height: underlayHeight,
                borderColor: contentBorder, borderLeftWidth: contentBorderWidth, borderRightWidth: contentBorderWidth, backgroundColor: contentBackground }} /> : null}
            {titleVisibility === "hidden" ? (
              <View accessible accessibilityRole="header" accessibilityLabel={accessibleTitle}
                style={{ position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" }} />
            ) : null}
            <View {...(canSwipe ? dragResponder.panHandlers : {})} style={{ flexShrink: 0 }}
              {...(footerMayScroll ? { ref: headRef, collapsable: false, onLayout: measureEnds } : {})}>
            {/* React Native's Modal takes every touch no child asks for, and from then on only what is above the Modal is
                asked for a move. The drag above therefore heard the handle, a button, and nothing beside it: the title and the
                rest of this row did not move the sheet (2026-12-26 Unairplane). This takes such a touch below the drag and
                gives it up. */}
            <View collapsable={false} onStartShouldSetResponder={() => canSwipeRef.current}>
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
                {...(visibleTitle === accessibleTitle ? {} : { accessibilityLabel: accessibleTitle })}
                variant={sheetRecipe.visibleTitle.textVariant}
                emphasis={sheetRecipe.visibleTitle.emphasis}
                color={resolveColorReference(sheetRecipe.visibleTitle.color, palette)}
                numberOfLines={2}
                style={{ paddingBottom: sheetRecipe.visibleTitle.paddingBottom, writingDirection: environment.direction }}
              >
                {visibleTitle}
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
                  {...(visibleTitle === accessibleTitle ? {} : { accessibilityLabel: accessibleTitle })}
                  variant={sheetRecipe.visibleTitle.textVariant}
                  emphasis={sheetRecipe.visibleTitle.emphasis}
                  color={resolveColorReference(sheetRecipe.visibleTitle.color, palette)}
                  numberOfLines={2}
                  style={{ flex: 1, writingDirection: environment.direction }}
                >
                  {visibleTitle}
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
            </View>
            {/* Keyboard clearance belongs to the enclosing modal; UIKit must not add it again. */}
            {scrollable ? (
              <View {...bodyScrollWrapper} {...focusedInputReveal.focusProps} onTouchStartCapture={() => startBodyTouch(bodyScroll().y)} style={{ flexShrink: 1, minHeight: 0, ...bodyFill }}>
              <Animated.ScrollView
                ref={bodyScrollRef}
                // The sheet's inline padding used to sit outside this clipping viewport, so ListRows cut their surface
                // bleed. The viewport now reaches the padding edge and carries the padding inside its content (Web's
                // body scroll box does the same); content keeps its position (2026-10-17 1.27.2 adoption).
                style={{ flexShrink: 1, minHeight: 0, ...bodyFill, ...sheetBodyRoom.viewport, marginTop: -sheetBodyBlockRoom, marginBottom: endInContent ? -reach : -sheetBodyBlockRoom }}
                // Fill the scroll viewport so a CompositionLayout state can center in the sheet body.
                contentContainerStyle={{ flexGrow: 1, gap: sheetRecipe.body.gap, ...sheetBodyRoom.content, paddingTop: sheetBodyBlockRoom, paddingBottom: endInContent ? endPadding + reach : sheetBodyBlockRoom }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
                automaticallyAdjustKeyboardInsets={false}
                // Only while the keyboard rises: the field's place at the cut viewport can lie past the end of the taller
                // one. Left on, a product's `scrollTo` past the end would stay there.
                {...cutInset}
                scrollToOverflowEnabled={glide.rising || footerHeld}
                onTouchStart={wayBack.onTouchStart}
                // UIKit would add the safe area to the indicator itself where the viewport reaches the screen's edge.
                {...(endInContent ? { automaticallyAdjustsScrollIndicatorInsets: false, scrollIndicatorInsets: { bottom: bottomInset + reach } } : {})}
                {...bodyScrollProps}
                {...innerScrollYield}
                onScroll={onBodyScroll}
                // The viewport shrinks when the keyboard lifts the panel; the content grows with a multi-line field.
                onLayout={(event) => { bodyScrollProps.onLayout?.(event); focusedInputReveal.onLayoutChange(); }}
                onContentSizeChange={(_width, height) => { bodyContentHeight.current = height; measureMoreBelow(); focusedInputReveal.onLayoutChange(); }}
              >
                <Animated.View style={{ flexGrow: 1, gap: sheetRecipe.body.gap, transform: [{ translateY: bodyPulls.own.pin }] }}>
                {/* The body already scrolls; a scroller nested in it must not adopt the sheet's pull a second time. */}
                <SheetBodyContext.Provider value><SheetScrollOwnershipContext.Provider value={{ keepScroll }}><SheetBodyScrollContext.Provider value={null}><KeyboardGlideContext.Provider value={null}><KeyboardAvoidanceContext.Provider value={keyboardAvoidance}><FieldErrorRevealContext.Provider value={focusedInputReveal.onError}>{children}</FieldErrorRevealContext.Provider></KeyboardAvoidanceContext.Provider></KeyboardGlideContext.Provider></SheetBodyScrollContext.Provider></SheetScrollOwnershipContext.Provider></SheetBodyContext.Provider>
                {/* `auto`: at the sheet's end where the body leaves room, which is where it stood. */}
                {footerScrolls ? <View ref={footerPlaceRef} testID="hjm-sheet-footer" collapsable={false} onLayout={measureEnds} style={{ ...footerStyle, marginTop: "auto" }}>{footerContent}</View> : null}
                </Animated.View>
              </Animated.ScrollView>
              </View>
            ) : <View {...(canSwipe ? dragResponders.body.panHandlers : {})} style={{ gap: sheetRecipe.body.gap, flexShrink: 1, ...bodyFill }}><SheetBodyContext.Provider value><SheetScrollOwnershipContext.Provider value={{ keepScroll }}><SheetBodyScrollContext.Provider value={nestedBodyScroll}><KeyboardGlideContext.Provider value={bodyGlide}><KeyboardAvoidanceContext.Provider value={keyboardAvoidance}>{children}</KeyboardAvoidanceContext.Provider></KeyboardGlideContext.Provider></SheetBodyScrollContext.Provider></SheetScrollOwnershipContext.Provider></SheetBodyContext.Provider></View>}
            {footer && !footerScrolls ? (
              /* Its place is heard here: inside this wrapper the footer never moves. */
              <Animated.View pointerEvents="box-none" collapsable={false} onLayout={footerGlide.refresh} style={{ flexShrink: 0, transform: [{ translateY: footerGlide.shift }] }}>
              <View
                ref={footerPlaceRef}
                testID="hjm-sheet-footer"
                collapsable={false}
                {...(footerMayScroll ? { onLayout: measureEnds } : {})}
                style={{ ...footerStyle, ...footerGlide.fixedStyle }}
              >
                {/* On its way the footer passes over the body, which is cut only once it has arrived. */}
                {footerGlide.moving && !renderSurface ? <View testID="hjm-sheet-footer-cover" pointerEvents="none" style={{ position: "absolute", top: 0, bottom: -viewportHeight,
                  left: -(sheetRecipe.content.paddingHorizontal + insets.left), right: -(sheetRecipe.content.paddingHorizontal + insets.right), backgroundColor: contentBackground }} /> : null}
                {/* Content cut at the viewport's edge dissolves into the sheet, so it reads as content that scrolls on. */}
                {scrollable && !renderSurface ? <View pointerEvents="none" style={{ position: "absolute", top: 0, left: -sheetRecipe.content.paddingHorizontal, right: -sheetRecipe.content.paddingHorizontal }}>
                  <ScrollEdgeFade testID="hjm-sheet-footer-fade" visible={moreBelow} color={contentBackground} gap={sheetRecipe.body.gap - sheetBodyBlockRoom} />
                </View> : null}
                {footerContent}
              </View>
              </Animated.View>
            ) : null}
          </Animated.View>
          </Animated.View>
          </View>
        </Animated.View>
      </ModalInteractionBoundary>
    </OverlayPresenter>
    </InitialFocusProvider>
  );
}

/** `programmatic`: as DialogOpenChangeReason. */
export type ImmersiveOverlayOpenChangeReason = "exit-action" | "back" | "programmatic";

export type ImmersiveOverlayProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean, detail: OpenChangeDetail<ImmersiveOverlayOpenChangeReason>) => void;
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
export function ImmersiveOverlay({ open: opened, onOpenChange, label, exitLabel, children, tools, status, returnFocusRef, onShow }: ImmersiveOverlayProps) {
  const { palette, environment } = useHjmNativeTheme();
  const insets = useHjmNativeSafeAreaInsets();
  const recipe = dialogRecipe.immersive;
  const { shown: open, capture } = useOverlayGate({ open: opened, windowOnly: true, notifyLeave: (detail) => onOpenChange(false, { reason: "programmatic", ...detail }) });
  const [layered, setLayered] = useState(open);
  const [entered, setEntered] = useState(false);
  const wasOpen = useRef(open);
  const pendingDismiss = useRef<(() => void) | null>(null);
  const focusScope = useInitialFocusScope({ mode: "none", active: open && entered, layer: useOverlayLayer(layered) });
  // A layout effect: the window reports itself gone from a timer, which may run ahead of a passive one.
  useLayoutEffect(() => {
    if (open) { wasOpen.current = true; pendingDismiss.current = null; setLayered(true); return; }
    setEntered(false);
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const stillHere = capture();
    // Leave the stack and return focus once the native window is gone, the point Dialog and Sheet use.
    pendingDismiss.current = () => { pendingDismiss.current = null; setLayered(false); if (stillHere()) focusNativeTarget(returnFocusRef); };
  }, [capture, open, returnFocusRef]);
  const background = resolveColorReference(recipe.background, palette);
  return (
    <InitialFocusProvider scope={focusScope}>
    <WindowModal
      visible={open}
      animationType="none"
      presentationStyle="fullScreen"
      supportedOrientations={[...recipe.orientations]}
      statusBarTranslucent
      onRequestClose={() => onOpenChange(false, { reason: "back" })}
      onShow={(event) => { if (!open) return; setEntered(true); onShow?.(event); }}
      onDismiss={() => pendingDismiss.current?.()}
    >
      <OverlayGround><WindowStatusBar hidden={recipe.statusBarHidden} />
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
          paddingBottom: resolveScreenBottomPadding(recipe.controls.padding, insets.bottom ?? 0, false),
          paddingLeft: Math.max(recipe.controls.padding, insets.left ?? 0),
          paddingRight: Math.max(recipe.controls.padding, insets.right ?? 0),
        }}>
          {status}
          <View style={{ alignItems: "center", flexDirection: "row", gap: recipe.controls.actionGap }}>
            {tools}
            <Button size="large" growWithContent layoutStyle={{ flex: 1 }} onPress={() => onOpenChange(false, { reason: "exit-action" })}>{exitLabel}</Button>
          </View>
        </View>
      </View></OverlayGround>
    </WindowModal>
    </InitialFocusProvider>
  );
}

// Public scroll host for custom Sheet content and FlatList.renderScrollComponent.
export { SheetScrollView, type SheetScrollViewProps } from "./internal/sheet-scroll-view.js";

// Contained overlays (docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md, 2026-12-08). A mini-app's Sheet, Dialog,
// AlertDialog, Menu and ImageViewer were window-level Modals that covered the host shell's top bar, so a mini-app could
// paint a fake bar over it. A region (later `OverlayRegion`) supplies this context; overlays then present inside the
// region's layer instead of a window. Without a region nothing changes: the presenter renders the same Modal.
// This file never imports a portal library: the region injects the mechanism, so apps without it are unaffected.
import { RailChipWidthContext } from "./rail-chip.js";
import { appOrientations } from "./modal-orientations.js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import {
  Animated,
  Easing,
  Keyboard,
  Modal,
  Platform,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type KeyboardEvent,
  type KeyboardMetrics,
  type LayoutChangeEvent,
  type ModalProps,
  type NativeSyntheticEvent,
} from "react-native";
import { easing, motionPreset } from "@hjmds/design-contracts/foundations";

import { focusAccessibleHost } from "./accessible-focus.js";
import { keyboardTimingOf, type KeyboardTiming } from "./keyboard-glide.js";
import { scheduleAfterNativeModalTeardown, type NativeModalTeardownTask } from "./modal-lifecycle.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme, type HjmNativeSafeAreaInsets } from "../provider.js";
import { OverlayGround, type OverlayGroundProps } from "./overlay-ground.js";
import { useOverlayContainment, type OverlayContainment, type OverlayContainmentEntry } from "./overlay-region-context.js";

// The contained overlay whose content this is, with its region's `register` as that region's identity (the context
// value itself changes with insets and layer frame).
const ContainingOverlayContext = createContext<Readonly<{
  register: OverlayContainment["register"];
  entry: OverlayContainmentEntry;
}> | null>(null);

/**
 * Safe-area insets in the overlay's own coordinate space: the window's (provider) for a Modal, the region's for a
 * contained overlay. Window insets inside a region would pad for a status bar the host's top bar already clears.
 */
export function useOverlaySafeAreaInsets(): HjmNativeSafeAreaInsets {
  const windowInsets = useHjmNativeSafeAreaInsets();
  return useOverlayContainment()?.safeAreaInsets ?? windowInsets;
}

type OverlayKeyboard = Readonly<{ frame: KeyboardMetrics | null; timing: KeyboardTiming }>;
const noKeyboard: OverlayKeyboard = { frame: null, timing: null };
const sameFrame = (a: KeyboardMetrics | null, b: KeyboardMetrics) =>
  a !== null && a.screenX === b.screenX && a.screenY === b.screenY && a.width === b.width && a.height === b.height;

// Dialog input QA on iOS 26.5 exposed a Save action behind the keyboard.
// Share Sheet's measured viewport math so centered modals also avoid double
// clearance on Android adjustResize and ignore undocked/floating keyboards.
export function useOverlayKeyboardViewport(active: boolean, enabled = true) {
  const containment = useOverlayContainment();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [layerHeight, setLayerHeight] = useState<number | null>(null);
  const [{ frame: keyboardFrame, timing: keyboardTiming }, setKeyboard] = useState<OverlayKeyboard>(noKeyboard);
  useEffect(() => {
    if (!active || !enabled) {
      setKeyboard(noKeyboard);
      return;
    }
    // A modal may open over a keyboard React Native cannot blur (a WebView field; a TextInput under the overlay is
    // blurred by OverlayPresenter). Event-only tracking misses that case; metrics also restores the correct state on reopen.
    // RN Web has no metrics() API; its keyboard events can still update the frame.
    // It already stands there, so the overlay opens on it without a motion of its own (timing null).
    const open = Keyboard.metrics?.() ?? null;
    setKeyboard(open === null ? noKeyboard : { frame: open, timing: null });
    // On iOS the Will events carry the motion. The Did event of the same frame keeps the state it finds, or it would
    // start that motion over.
    const change = (event: KeyboardEvent) => setKeyboard(previous => sameFrame(previous.frame, event.endCoordinates) ? previous
      : { frame: event.endCoordinates, timing: keyboardTimingOf(event) });
    const hide = (event: KeyboardEvent) => setKeyboard(previous => previous.frame === null ? previous : { frame: null, timing: keyboardTimingOf(event) });
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", change),
      Keyboard.addListener("keyboardDidHide", hide),
      ...(Platform.OS === "ios" ? [
        Keyboard.addListener("keyboardWillChangeFrame", change),
        Keyboard.addListener("keyboardWillHide", hide),
      ] : []),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [enabled, active]);

  // A Modal owns a full-screen coordinate space (statusBarTranslucent) whose top is the window's; a region's layer
  // starts below the host's chrome and may end above the window bottom. Measure the actual layer height so Android
  // adjustResize (which shrinks the window, and the layer with it) does not subtract the keyboard twice, and compare
  // the keyboard's window-space top with the layer's window-space bottom.
  const viewportHeight = layerHeight ?? containment?.layerFrame?.height ?? windowHeight;
  const viewportBottom = (containment?.layerFrame?.y ?? 0) + viewportHeight;
  const dockedKeyboard = enabled && keyboardFrame !== null
    // Android converts IME pixels to float dp independently from window dimensions;
    // exact width comparison rejected a full-width keyboard by 0.000013 dp on API 36.
    && keyboardFrame.height > 0 && Math.abs(keyboardFrame.screenX) <= 1
    && keyboardFrame.width >= windowWidth - 1;
  const keyboardInset = dockedKeyboard
    ? Math.max(0, viewportBottom - keyboardFrame.screenY)
    : 0;
  return { viewportHeight, keyboardInset, dockedKeyboard, keyboardTiming, setLayerHeight };
}

/**
 * The `onShow` event of a contained overlay: a new plain object shaped like Modal's (no payload, `nativeEvent` null).
 * The layout event that triggers it is React Native's own, whose `nativeEvent` is a getter-only property; deriving
 * from it and overwriting that field threw on device (2026-12-08 simulator). Only its targets are read, never written.
 */
function presentedEvent(source: LayoutChangeEvent): NativeSyntheticEvent<null> {
  let defaultPrevented = false;
  let propagationStopped = false;
  return {
    nativeEvent: null,
    currentTarget: source.currentTarget,
    target: source.target,
    type: "show",
    dispatchConfig: { registrationName: "onShow" },
    bubbles: false,
    cancelable: false,
    defaultPrevented: false,
    eventPhase: 0,
    isTrusted: true,
    timeStamp: Date.now(),
    preventDefault: () => { defaultPrevented = true; },
    isDefaultPrevented: () => defaultPrevented,
    stopPropagation: () => { propagationStopped = true; },
    isPropagationStopped: () => propagationStopped,
    persist: () => undefined,
  };
}

// Every HJM overlay ignores the close request's event, and a region's back press or escape has no native one to give.
export type OverlayPresenterProps = Omit<ModalProps, "onRequestClose"> & Readonly<{
  onRequestClose?: () => void;
  ground?: OverlayGroundProps;
  /** useWindowHold: the window was asked to go and stays up for one inside it. */
  onHeld?: (held: boolean) => void;
}>;

type ModalShowEvent = Parameters<NonNullable<ModalProps["onShow"]>>[0];

/** For the windows presented from inside this one: `hold` keeps it up until they are down; `closing`, they go first. */
const NestedWindowContext = createContext<Readonly<{ hold: () => () => void; closing: boolean }> | null>(null);

/**
 * How long an outer window waits for the one inside it. The inner `onDismiss` normally ends the wait; it is not
 * guaranteed when react-native-screens has already taken the window down for a modal route, and a wait without an end
 * would leave an invisible window over the new screen that takes every touch.
 */
export const nestedTeardownLimit = 400;

/**
 * For an overlay that reports its own dismissal: whether its window is still up, waiting for one inside it. An owner
 * told too early may unmount the overlay, and with it the wait that takes both windows down in order.
 */
export function useWindowHold() {
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);
  const onHeld = useCallback((next: boolean) => {
    heldRef.current = next;
    setHeld(next);
  }, []);
  return { held, heldRef, onHeld } as const;
}

/**
 * iOS: the order in which nested windows go. React Native dismisses its own view controller, and UIKit reads that, while
 * another window is presented from it, as dismissing the inner one only: the outer window would stay, empty, over the
 * app and take every touch. So a window that is asked to go takes the ones inside it down first, whether or not their
 * owners close them, and follows once they are down. `onHeld` tells the overlay, whose dismissal is complete when its
 * window goes and not before.
 */
function useNestedWindowOrder({ visible: own = true, onShow, onDismiss, onHeld }: Pick<OverlayPresenterProps, "visible" | "onShow" | "onDismiss" | "onHeld">) {
  const outer = useContext(NestedWindowContext);
  // Not asked by its own overlay, which still counts itself open.
  const forced = own && outer !== null && outer.closing;
  const requested = own && !forced;
  const [, rerender] = useState(0);
  const nested = useRef(0);
  const [hold] = useState(() => () => {
    let held = true;
    nested.current += 1;
    return () => {
      if (!held) return;
      held = false;
      nested.current -= 1;
      if (nested.current === 0) rerender((count) => count + 1);
    };
  });
  const presented = useRef(false);
  const waiting = useRef(false);
  const waits = !requested && presented.current && nested.current > 0;
  const visible = requested || waits;
  const callbacks = useRef({ onShow, onDismiss, onHeld });
  callbacks.current = { onShow, onDismiss, onHeld };
  const forcedRef = useRef(forced);
  forcedRef.current = forced;
  /** Down before its own overlay asked: that overlay hears of it when it does, as its exit expects. */
  const early = useRef(false);
  useEffect(() => {
    if (own || !early.current) return;
    early.current = false;
    callbacks.current.onDismiss?.();
  }, [own]);
  const shown = useRef<ModalShowEvent | null>(null);
  const releaseOuter = useRef<(() => void) | null>(null);
  const release = () => {
    releaseOuter.current?.();
    releaseOuter.current = null;
  };
  useLayoutEffect(() => {
    const resumed = waiting.current && requested;
    presented.current = visible;
    if (waiting.current !== waits) callbacks.current.onHeld?.(waits);
    waiting.current = waits;
    // Back on its screen before the window went down: it never left, so no native onShow follows to start the entrance.
    if (resumed && shown.current) callbacks.current.onShow?.(shown.current);
  }, [requested, visible, waits]);
  useEffect(() => {
    if (visible || releaseOuter.current === null) return;
    const timer = setTimeout(release, nestedTeardownLimit);
    return () => clearTimeout(timer);
  }, [visible]);
  // Unmounted by its owner with its window up, React Native still animates the window out and reports nothing.
  useEffect(() => () => { if (releaseOuter.current) setTimeout(release, nestedTeardownLimit); }, []);
  const nesting = useMemo(() => ({ hold, closing: !requested }), [hold, requested]);
  // Android removes the window with its host view, inner ones included.
  if (Platform.OS !== "ios") return null;
  return {
    nesting,
    modal: {
      visible,
      onShow: (event: ModalShowEvent) => {
        shown.current = event;
        early.current = false;
        releaseOuter.current ??= outer?.hold() ?? null;
        callbacks.current.onShow?.(event);
      },
      onDismiss: () => {
        release();
        if (forcedRef.current) early.current = true;
        else callbacks.current.onDismiss?.();
      },
    },
  };
}

export type WindowModalProps = ModalProps & Readonly<{
  onHeld?: (held: boolean) => void;
}>;

/** The one place that draws a React Native `Modal`: every window of HJM takes its turn in useNestedWindowOrder. */
export function WindowModal({ onHeld, children, ...props }: WindowModalProps) {
  const order = useNestedWindowOrder({ visible: props.visible, onShow: props.onShow, onDismiss: props.onDismiss, ...(onHeld ? { onHeld } : {}) });
  return (
    <Modal {...props} {...order?.modal} supportedOrientations={props.supportedOrientations ?? appOrientations}>
      <NestedWindowContext.Provider value={order?.nesting ?? null}>{children}</NestedWindowContext.Provider>
    </Modal>
  );
}

/**
 * Where an HJM overlay presents. Outside a region it is the very same React Native `Modal` with the same props, so
 * existing behaviour is untouched. Inside one it re-supplies the Modal signals the overlays' state machines rely on
 * (`onShow`, `onDismiss`, `onRequestClose`) in the same order, so those machines stay as they are.
 */
export function OverlayPresenter({ ground, onHeld, ...props }: OverlayPresenterProps) {
  const containment = useOverlayContainment();
  const visible = props.visible ?? true;
  // Presenting a modal overlay is a focus change: a text input under it gives up focus before it shows (2026-12-13).
  // iOS otherwise keeps the input as the window's first responder and, when a Modal is dismissed, restores it and its
  // keyboard (a DatePicker opened from a focused field brought the keyboard back on close; Combobox carried a timed
  // guard for the same restore). In a region nothing resigns it at all, so typing went to a field under the scrim. A
  // layout effect runs before React Native mounts the commit that presents the overlay, so the blur reaches the input
  // before the Modal is presented; focus then returns to the overlay's returnFocusRef as each overlay already does.
  useLayoutEffect(() => {
    if (visible) Keyboard.dismiss();
  }, [visible]);
  // The overlay is laid out on its own, not on the sideways row its trigger sits in.
  const children = <RailChipWidthContext.Provider value={null}><OverlayGround {...ground}>{props.children}</OverlayGround></RailChipWidthContext.Provider>;
  if (!containment) return <WindowModal {...props} {...(onHeld ? { onHeld } : {})}><View style={layerBoundaryStyle} {...scrollResponderBoundary}>{children}</View></WindowModal>;
  return <ContainedOverlay {...props} containment={containment}>{children}</ContainedOverlay>;
}

/**
 * An overlay is its own touch layer: a scroll inside it never hands the touch to a scroller of the screen it covers.
 * React Native negotiates the responder along the React tree, and a Modal or a teleported region keeps its content a
 * React child of the screen that declared it, usually inside that screen's body ScrollView. On iOS the first scroll of a
 * Sheet body asked that ScrollView, which took the responder (its `_isTouching` is set by the bubbled touch start), never
 * saw a scroll of its own and, as a `keyboardShouldPersistTaps="handled"` scroller, blurred the focused field on release:
 * pushing a Sheet body up to reach a lower field put the keyboard away (2026-12-16 Utilverse QA, 맛집 기록장).
 * Stopping the scroll negotiation at the layer leaves the scrollers inside the overlay to settle it among themselves.
 * `onScrollShouldSetResponder` is a responder prop React Native reads from any host view, but its View type omits it.
 *
 * That stop holds only in the legacy responder plugin. React Native 0.88 dispatches through EventTarget by default
 * (`enableNativeEventTargetEventDispatching`), and its `negotiateResponder` asks every ancestor in turn without checking
 * `stopPropagation` (ReactNativeResponder.js lists it as a TODO). The screen's ScrollView was asked again, answered with
 * its `_isTouching`, took the scroll and blurred on release: the same keyboard drop returned (2026-12-19 Utilverse QA
 * round 33, 혈압 기록장 sheet on iOS 27, traced to that ScrollView's onScrollShouldSetResponder → grant → release).
 * So the layer also keeps its touches to itself: the touch events stop here, and an outer scroller never marks itself
 * touched by a finger that is in the overlay. EventTarget dispatch honours `stopPropagation` for these, and the
 * responder negotiation, which runs before them, is unaffected. Nothing above an overlay listens to its touches on
 * purpose: a screen's entry-focus scope ignores touches while an overlay is above it (initial-focus.tsx).
 */
const stopAtLayer = (event: GestureResponderEvent) => event.stopPropagation();
const scrollResponderBoundary = {
  onScrollShouldSetResponder: (event: GestureResponderEvent) => {
    event.stopPropagation();
    return false;
  },
  onTouchStart: stopAtLayer,
  onTouchMove: stopAtLayer,
  onTouchEnd: stopAtLayer,
  onTouchCancel: stopAtLayer,
};
// The Modal's own container is `flex: 1`; this boundary fills it the same way, so the overlay lays out as before.
const layerBoundaryStyle = { flex: 1 } as const;

// Window-only Modal props (presentationStyle, supportedOrientations, statusBarTranslucent, transparent, ...) are
// ignored here: a region does not own the window.
function ContainedOverlay({
  containment,
  visible = true,
  animationType,
  onShow,
  onDismiss,
  onRequestClose,
  children,
}: Omit<OverlayPresenterProps, "ground" | "onHeld"> & Readonly<{ containment: OverlayContainment }>) {
  const { environment } = useHjmNativeTheme();
  const callbacks = useRef({ onShow, onDismiss, onRequestClose });
  callbacks.current = { onShow, onDismiss, onRequestClose };
  const [entry] = useState<OverlayContainmentEntry>(() => ({ requestClose: () => callbacks.current.onRequestClose?.() }));
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const shownRef = useRef(false);
  const dismissTask = useRef<NativeModalTeardownTask | null>(null);
  // Native Modal fade has no layer equivalent; the same intent as an opacity entry, omitted for reduced motion.
  const fades = animationType === "fade" && !environment.reducedMotion;
  const [opacity] = useState(() => new Animated.Value(fades ? 0 : 1));

  // An overlay opened inside another one in this region waits until that one is on the stack. Opened in the same
  // render, the inner one's effects run first, so it registered below its container and (teleport appending portals in
  // mount order) could be drawn below it too. Waiting makes nesting the stack and drawing order; siblings keep the order
  // they opened in. The wait is one commit; a container in another region (a region inside an overlay) is not waited on.
  const { register } = containment;
  const container = useContext(ContainingOverlayContext);
  const awaited = container !== null && container.register === register ? container.entry : null;
  const containerOpen = useSyncExternalStore(
    containment.subscribe,
    () => awaited === null || containment.isOpen(awaited),
    () => awaited === null || containment.isOpen(awaited),
  );
  const present = visible && containerOpen;
  const containing = useMemo(() => ({ register, entry }), [register, entry]);

  // The portal mounts only while present, so the region receives overlays in open order (= stack order).
  // Keyed on `register`, not the context value: that value changes with the layer frame and insets (a keyboard or the
  // host's chrome resizing the region), and re-registering then moved an outer overlay above the ones opened after it.
  useEffect(() => (present ? register(entry) : undefined), [register, entry, present]);
  const topmost = useSyncExternalStore(
    containment.subscribe,
    () => containment.isTopmost(entry),
    () => containment.isTopmost(entry),
  );

  useEffect(() => {
    if (visible || !shownRef.current) return;
    shownRef.current = false;
    // A Modal reports removal only on iOS; the overlays fall back to a teardown timer on Android and drop the
    // duplicate by token. Report it on both platforms after the portal's removal, like iOS does.
    dismissTask.current?.cancel();
    dismissTask.current = scheduleAfterNativeModalTeardown(() => {
      dismissTask.current = null;
      callbacks.current.onDismiss?.();
    });
  }, [visible]);
  useEffect(() => () => dismissTask.current?.cancel(), []);
  const show = (event: LayoutChangeEvent) => {
    if (shownRef.current) return;
    shownRef.current = true;
    if (fades) {
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: motionPreset.enter.duration,
        easing: Easing.bezier(...easing[motionPreset.enter.easing]),
        useNativeDriver: true,
      }).start();
    }
    // iOS moves screen-reader focus into a presented Modal; a layer has to do it. Before onShow, so an overlay that
    // focuses a specific control on show (AlertDialog, Menu) still wins.
    focusAccessibleHost(rootRef.current);
    callbacks.current.onShow?.(presentedEvent(event));
  };

  if (!present) return null;
  const { Portal } = containment;
  return (
    <Portal>
      <Animated.View
        ref={rootRef}
        collapsable={false}
        onLayout={show}
        onAccessibilityEscape={() => callbacks.current.onRequestClose?.()}
        // Covers the whole layer so the body underneath cannot scroll or press, as the Modal window did.
        pointerEvents={topmost ? "auto" : "none"}
        accessibilityElementsHidden={!topmost}
        importantForAccessibility={topmost ? "auto" : "no-hide-descendants"}
        style={{ bottom: 0, left: 0, opacity, position: "absolute", right: 0, top: 0 }}
        {...scrollResponderBoundary}
      >
        <ContainingOverlayContext.Provider value={containing}>{children}</ContainingOverlayContext.Provider>
      </Animated.View>
    </Portal>
  );
}

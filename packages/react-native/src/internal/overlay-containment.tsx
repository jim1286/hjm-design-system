// Contained overlays (docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md, 2026-12-08). A mini-app's Sheet, Dialog,
// AlertDialog, Menu and ImageViewer were window-level Modals that covered the host shell's top bar, so a mini-app could
// paint a fake bar over it. A region (later `OverlayRegion`) supplies this context; overlays then present inside the
// region's layer instead of a window. Without a region nothing changes: the presenter renders the same Modal.
// This file never imports a portal library: the region injects the mechanism, so apps without it are unaffected.
import { RailChipWidthContext } from "./rail-chip.js";
import { appOrientations } from "./modal-orientations.js";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type RefObject,
} from "react";
import {
  Animated,
  Easing,
  Keyboard,
  Modal,
  Platform,
  TextInput,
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
import { keyboardTimingOf, type KeyboardGlide, type KeyboardLift, type KeyboardTiming } from "./keyboard-glide.js";
import { scheduleAfterNativeModalTeardown } from "./modal-lifecycle.js";
import { OverlayNestingContext, ParkedQuestionsContext, useParkedQuestions, type OverlayNesting, type ParkedQuestions } from "./overlay-nesting.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme, type HjmNativeSafeAreaInsets } from "../provider.js";
import { OverlayGround, type OverlayGroundProps } from "./overlay-ground.js";
import { createWindowStanding, WindowStandingContext } from "./window-status-bar.js";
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

type OverlayKeyboard = Readonly<{ frame: KeyboardMetrics | null; timing: KeyboardTiming; event: number }>;
const noKeyboard: OverlayKeyboard = { frame: null, timing: null, event: 0 };
const sameFrame = (a: KeyboardMetrics | null, b: KeyboardMetrics) =>
  a !== null && a.screenX === b.screenX && a.screenY === b.screenY && a.width === b.width && a.height === b.height;

const focusedInput = (): unknown => (TextInput as unknown as { State?: { currentlyFocusedInput?: () => unknown } }).State?.currentlyFocusedInput?.() ?? null;
/** The keyboard of the field an opening overlay has just blurred. It still answers `Keyboard.metrics()` until it is down. */
let leavingKeyboard: KeyboardMetrics | null = null;

// Dialog input QA on iOS 26.5 exposed a Save action behind the keyboard.
// Share Sheet's measured viewport math so centered modals also avoid double
// clearance on Android adjustResize and ignore undocked/floating keyboards.
// `glide` is the surface's, made after this hook has said how high its layer is: it hears of the keyboard in the event
// itself, before the render (keyboard-glide.ts `meet`).
export function useOverlayKeyboardViewport(active: boolean, glide: RefObject<Pick<KeyboardGlide, "meet"> | null>, enabled = true) {
  const containment = useOverlayContainment();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [layerHeight, setLayerHeight] = useState<number | null>(null);
  const [{ frame: keyboardFrame, timing: keyboardTiming, event: keyboardEvent }, setKeyboard] = useState<OverlayKeyboard>(noKeyboard);
  const liftAt = useRef<(frame: KeyboardMetrics | null) => KeyboardLift>(() => ({ inset: 0, docked: false }));
  useEffect(() => {
    let shown: KeyboardMetrics | null = null;
    const meet = (frame: KeyboardMetrics | null, timing: KeyboardTiming) => {
      shown = frame;
      const event = glide.current?.meet(liftAt.current(frame), timing) ?? 0;
      // Nothing to render for an overlay that opens or closes without a keyboard.
      setKeyboard(previous => frame === null && previous.frame === null ? previous : { frame, timing, event });
    };
    if (!active || !enabled) {
      meet(null, null);
      return;
    }
    // A modal may open over a keyboard React Native cannot blur (a WebView field; a TextInput under the overlay is
    // blurred by OverlayPresenter). Event-only tracking misses that case; metrics also restores the correct state on reopen.
    // RN Web has no metrics() API; its keyboard events can still update the frame.
    // It already stands there, so the overlay opens on it without a motion of its own (timing null).
    // Not the one on its way out: a Sheet opened from a focused message field stood up on it, fell with it and then rose
    // again (2026-12-31 Utilverse photo sheet). A field of the overlay that takes the keyboard over is heard below.
    const standing = Keyboard.metrics?.() ?? null;
    meet(standing !== null && sameFrame(leavingKeyboard, standing) ? null : standing, null);
    // On iOS the Will events carry the motion. The Did event of the same frame keeps the state it finds, or it would
    // start that motion over.
    const change = (event: KeyboardEvent) => { if (!sameFrame(shown, event.endCoordinates)) meet(event.endCoordinates, keyboardTimingOf(event)); };
    const hide = (event: KeyboardEvent) => { if (shown !== null) meet(null, keyboardTimingOf(event)); };
    const subscriptions = [
      Keyboard.addListener("keyboardDidShow", change),
      Keyboard.addListener("keyboardDidHide", hide),
      ...(Platform.OS === "ios" ? [
        Keyboard.addListener("keyboardWillChangeFrame", change),
        Keyboard.addListener("keyboardWillHide", hide),
      ] : []),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [enabled, active, glide]);

  // A Modal owns a full-screen coordinate space (statusBarTranslucent) whose top is the window's; a region's layer
  // starts below the host's chrome and may end above the window bottom. Measure the actual layer height so Android
  // adjustResize (which shrinks the window, and the layer with it) does not subtract the keyboard twice, and compare
  // the keyboard's window-space top with the layer's window-space bottom.
  const viewportHeight = layerHeight ?? containment?.layerFrame?.height ?? windowHeight;
  const viewportBottom = (containment?.layerFrame?.y ?? 0) + viewportHeight;
  const lift = (frame: KeyboardMetrics | null): KeyboardLift => {
    const docked = enabled && frame !== null
      // Android converts IME pixels to float dp independently from window dimensions;
      // exact width comparison rejected a full-width keyboard by 0.000013 dp on API 36.
      && frame.height > 0 && Math.abs(frame.screenX) <= 1
      && frame.width >= windowWidth - 1;
    return { inset: docked ? Math.max(0, viewportBottom - frame.screenY) : 0, docked };
  };
  liftAt.current = lift;
  const { inset: keyboardInset, docked: dockedKeyboard } = lift(keyboardFrame);
  return { viewportHeight, keyboardInset, dockedKeyboard, keyboardTiming, keyboardEvent, setLayerHeight };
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
  /** From a component that unmounts its window as it closes, and so keeps the questions left behind there itself. */
  parked?: ParkedQuestions;
}>;

/**
 * How long a window waits for iOS to report it gone. `onDismiss` normally does; it is not guaranteed when
 * react-native-screens has already taken the window down for a modal route, and a wait without an end would leave the
 * window around it standing, invisible, over the new screen.
 */
const dismissLimit = 400;

/**
 * The life of an overlay's window, and its place among nested ones. One rule on every platform: a window asked to go
 * first closes the overlays inside it and stays until the last of them is down and has finished its exit. On iOS a
 * window dismissed while another is presented from it takes only that one down and stays, empty, taking every touch;
 * on both platforms its content is unmounted with it, and an inner exit cut short there loses its result.
 *
 * An inner overlay counts from the commit that shows it, not from `onShow`: UIKit has it presented as soon as its fade
 * begins. `onDismiss` is reported exactly once for each time the window goes, on Android too, and releases the outer
 * window only after the overlay has heard it.
 */
function useOverlayWindow({ visible: requested, onDismiss, parked: kept, native }: Readonly<{ visible: boolean; onDismiss: (() => void) | undefined; parked: ParkedQuestions | undefined; native: boolean }>) {
  const outer = useContext(OverlayNestingContext);
  const [inside, setInside] = useState(0);
  const visible = requested || inside > 0;
  const reports = native && Platform.OS === "ios";
  const callback = useRef(onDismiss);
  callback.current = onDismiss;
  const visibleRef = useRef(false);
  const release = useRef<(() => void) | null>(null);
  const risen = useRef(false);
  /** The time it went down that nobody has heard of yet. */
  const fall = useRef<object | null>(null);
  const [end] = useState(() => (from: object | null) => {
    if (from === null || from !== fall.current) return;
    fall.current = null;
    callback.current?.();
    release.current?.();
    release.current = null;
  });
  const holdOuter = outer?.hold;
  useLayoutEffect(() => {
    visibleRef.current = visible;
    if (visible) {
      risen.current = true;
      fall.current = null;
      release.current ??= holdOuter?.() ?? null;
      return undefined;
    }
    if (risen.current) {
      risen.current = false;
      fall.current = {};
    }
    const from = fall.current;
    if (from === null) return undefined;
    if (!reports) return scheduleAfterNativeModalTeardown(() => end(from)).cancel;
    const timer = setTimeout(() => end(from), dismissLimit);
    return () => clearTimeout(timer);
  }, [end, holdOuter, reports, visible]);
  useLayoutEffect(() => () => {
    const held = release.current;
    release.current = null;
    // Unmounted by its owner with its window up, React Native still animates the window out and reports nothing.
    if (held && reports) setTimeout(held, dismissLimit);
    else held?.();
  }, [reports]);
  const [own] = useState(() => ({
    hold: () => {
      setInside((count) => count + 1);
      return () => setInside((count) => count - 1);
    },
    gone: () => !visibleRef.current,
  }));
  const windowParked = useParkedQuestions(visible);
  const parked = kept ?? windowParked;
  const nesting = useMemo<OverlayNesting>(() => ({ ...own, closing: !requested }), [own, requested]);
  return {
    visible,
    nesting,
    parked,
    onDismiss: () => {
      // Taken down by the system while it should be up: passed on, but its life has not ended.
      if (visibleRef.current) callback.current?.();
      else end(fall.current);
    },
  };
}

/** The one place that draws a React Native `Modal`: every window of HJM takes its turn in useOverlayWindow. */
export function WindowModal({ children, parked: kept, ...props }: ModalProps & Pick<OverlayPresenterProps, "parked">) {
  const { nesting, parked, ...life } = useOverlayWindow({ visible: props.visible ?? true, onDismiss: props.onDismiss, parked: kept, native: true });
  const [standing] = useState(createWindowStanding);
  const { visible } = life;
  useLayoutEffect(() => (visible ? () => standing.set(false) : undefined), [standing, visible]);
  const stands = () => { if (visible) standing.set(true); };
  return (
    <Modal {...props} {...life} supportedOrientations={props.supportedOrientations ?? appOrientations}
      // iOS lays the window out as it begins to present it and says so here; `onShow` comes only after the entry animation.
      onOrientationChange={(event) => { stands(); props.onOrientationChange?.(event); }}
      onShow={(event) => { stands(); props.onShow?.(event); }}>
      <WindowStandingContext.Provider value={Platform.OS === "ios" ? standing : null}><ParkedQuestionsContext.Provider value={parked}><OverlayNestingContext.Provider value={nesting}>{children}</OverlayNestingContext.Provider></ParkedQuestionsContext.Provider></WindowStandingContext.Provider>
    </Modal>
  );
}

/**
 * Where an HJM overlay presents. Outside a region it is the very same React Native `Modal` with the same props, so
 * existing behaviour is untouched. Inside one it re-supplies the Modal signals the overlays' state machines rely on
 * (`onShow`, `onDismiss`, `onRequestClose`) in the same order, so those machines stay as they are.
 */
export function OverlayPresenter({ ground, ...props }: OverlayPresenterProps) {
  const containment = useOverlayContainment();
  const visible = props.visible ?? true;
  // Presenting a modal overlay is a focus change: a text input under it gives up focus before it shows (2026-12-13).
  // iOS otherwise keeps the input as the window's first responder and, when a Modal is dismissed, restores it and its
  // keyboard (a DatePicker opened from a focused field brought the keyboard back on close; Combobox carried a timed
  // guard for the same restore). In a region nothing resigns it at all, so typing went to a field under the scrim. A
  // layout effect runs before React Native mounts the commit that presents the overlay, so the blur reaches the input
  // before the Modal is presented; focus then returns to the overlay's returnFocusRef as each overlay already does.
  useLayoutEffect(() => {
    if (!visible) return;
    leavingKeyboard = focusedInput() === null ? null : Keyboard.metrics?.() ?? null;
    Keyboard.dismiss();
  }, [visible]);
  // The overlay is laid out on its own, not on the sideways row its trigger sits in.
  const children = <RailChipWidthContext.Provider value={null}><OverlayGround {...ground}>{props.children}</OverlayGround></RailChipWidthContext.Provider>;
  if (!containment) return <WindowModal {...props}><View style={layerBoundaryStyle} {...scrollResponderBoundary}>{children}</View></WindowModal>;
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
  visible: requested = true,
  animationType,
  onShow,
  onDismiss,
  onRequestClose,
  parked: kept,
  children,
}: Omit<OverlayPresenterProps, "ground"> & Readonly<{ containment: OverlayContainment }>) {
  const { environment } = useHjmNativeTheme();
  // Its content is a React child of the portal and goes with it, so the same turn-taking applies as between windows.
  const { visible, nesting, parked } = useOverlayWindow({ visible: requested, onDismiss, parked: kept, native: false });
  const callbacks = useRef({ onShow, onRequestClose });
  callbacks.current = { onShow, onRequestClose };
  const [entry] = useState<OverlayContainmentEntry>(() => ({ requestClose: () => callbacks.current.onRequestClose?.() }));
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const shownRef = useRef(false);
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

  useEffect(() => { if (!visible) shownRef.current = false; }, [visible]);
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
        <ContainingOverlayContext.Provider value={containing}><ParkedQuestionsContext.Provider value={parked}><OverlayNestingContext.Provider value={nesting}>{children}</OverlayNestingContext.Provider></ParkedQuestionsContext.Provider></ContainingOverlayContext.Provider>
      </Animated.View>
    </Portal>
  );
}

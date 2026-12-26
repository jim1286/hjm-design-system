import {
  createElement,
  forwardRef,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

type HostProps = Readonly<Record<string, unknown>> &
  Readonly<{ children?: ReactNode; style?: unknown; visible?: boolean }>;

function host(name: string) {
  return forwardRef<unknown, HostProps>(function Host({ children, style, ...props }, ref) {
    const resolvedStyle =
      typeof style === "function"
        ? (style as (state: { pressed: boolean; focused: boolean; hovered: boolean }) => unknown)({
            pressed: false,
            focused: false,
            hovered: false,
          })
        : style;
    return createElement(name, { ...props, ref, style: resolvedStyle }, children as ReactNode);
  });
}

/**
 * An Animated host hands its ref over anew whenever an object or an array among its props (`style` apart) is not the one of
 * the last render: `accessibilityState={{ busy }}` or two children are enough (RN 0.88 createAnimatedPropsMemoHook). React
 * takes the ref away before the layout effects of that commit and gives it back after those of everything inside, so a
 * child's layout effect reads null there. A plain host never does. 2026-12-24: with a lasting ref here, a Dialog that
 * could not measure itself in the commit of the keyboard's rise passed.
 */
function animatedHost(name: string) {
  return forwardRef<unknown, HostProps>(function AnimatedHost({ children, style, ...props }, ref) {
    const fresh = Object.entries({ ...props, children }).filter(([, value]) => Array.isArray(value)
      || (typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype && !("$$typeof" in value))).flat();
    const known = useRef(fresh);
    if (fresh.length !== known.current.length || fresh.some((value, index) => value !== known.current[index])) known.current = fresh;
    // The host itself stays the same, whatever `createNodeMock` would make of it a second time.
    const node = useRef<unknown>(null);
    const objects = known.current;
    const attach = useCallback((next: unknown) => {
      if (next !== null) node.current ??= next;
      const value = next === null ? null : node.current;
      if (typeof ref === "function") ref(value);
      else if (ref) ref.current = value;
    }, [objects, ref]);
    return createElement(name, { ...props, ref: attach, style }, children as ReactNode);
  });
}

export const View = host("View");
export const Text = host("Text");
export const TextInput = host("TextInput");
export const Pressable = host("Pressable");
export const Switch = host("Switch");
export const ActivityIndicator = host("ActivityIndicator");
export const ScrollView = host("ScrollView");
export const RefreshControl = host("RefreshControl");
export function FlatList({ data = [], renderItem, ListEmptyComponent, ...props }: HostProps & { data?: readonly unknown[]; renderItem?: (info: { item: unknown; index: number }) => ReactNode; ListEmptyComponent?: ReactNode }) {
  return createElement("FlatList", props, data.length ? data.map((item, index) => createElement("Cell", { key: index }, renderItem?.({ item, index }))) : ListEmptyComponent);
}
export const Image = host("Image");
export const StatusBar = host("StatusBar");
/** Every Animated.timing that started, for the reduced-motion scenario proof. */
export const startedAnimatedTimings: { duration: number }[] = [];

class AnimatedValue {
  current: number;
  private listeners = new Map<string, (event: { value: number }) => void>();
  private nextListener = 0;

  constructor(value: number) {
    this.current = value;
  }

  setValue(value: number) {
    this.current = value;
    for (const listener of this.listeners.values()) listener({ value });
  }

  addListener(listener: (event: { value: number }) => void) {
    const id = String(++this.nextListener); this.listeners.set(id, listener); return id;
  }
  removeListener(id: string) { this.listeners.delete(id); }
  stopAnimation(callback?: (value: number) => void) { callback?.(this.current); }

  interpolate(configuration: Readonly<Record<string, unknown>>) {
    return { __animatedValue: this, configuration };
  }
}
type MockAnimation = Readonly<{
  start: (callback?: (result: Readonly<{ finished: boolean }>) => void) => void;
  stop: () => void;
}>;

type EventListener = (...args: unknown[]) => void;
/**
 * `Animated.event` on the native driver is one AnimatedEvent (RN 0.88 AnimatedEvent.js): a fork adds its listener to that
 * very object and an unfork takes it away, so whoever holds the event is affected. Callable here, as the handler React
 * Native hands to the host, because tests send events through the prop. Forks that wrapped it and never let go hid a list
 * that lost its listener and lists that heard each other (2026-12-24 review).
 */
const nativeEventListeners = new WeakMap<EventListener, EventListener[]>();

export const Animated = {
  Value: AnimatedValue,
  View: animatedHost("AnimatedView"),
  ScrollView: animatedHost("AnimatedScrollView"),
  add: (a: unknown, b: unknown) => ({ __animatedAdd: [a, b], interpolate: (configuration: unknown) => ({ __animatedAdd: [a, b], configuration }) }),
  divide: (a: unknown, b: unknown) => ({ __animatedDivide: [a, b], interpolate: (configuration: unknown) => ({ __animatedDivide: [a, b], configuration }) }),
  multiply: (a: unknown, b: unknown) => ({ __animatedMultiply: [a, b] }),
  // Native-driven mapping is not observable here; tests drive the JS listeners the renderer attaches.
  event: (_mapping: unknown, configuration?: Readonly<{ listener?: EventListener; useNativeDriver?: boolean }>): EventListener => {
    const listeners = configuration?.listener ? [configuration.listener] : [];
    const event: EventListener = (...args) => { for (const listener of [...listeners]) listener(...args); };
    if (configuration?.useNativeDriver) nativeEventListeners.set(event, listeners);
    return event;
  },
  forkEvent: (event: EventListener | null | undefined, listener: EventListener): EventListener => {
    if (!event) return listener;
    const listeners = nativeEventListeners.get(event);
    if (!listeners) return (...args) => { event(...args); listener(...args); };
    listeners.push(listener);
    return event;
  },
  unforkEvent: (event: EventListener | null | undefined, listener: EventListener) => {
    const listeners = event ? nativeEventListeners.get(event) : undefined;
    for (let at = listeners?.indexOf(listener) ?? -1; at >= 0; at = listeners!.indexOf(listener)) listeners!.splice(at, 1);
  },
  timing: (value: AnimatedValue, configuration: Readonly<{ toValue: number; duration?: number }>) => ({
    start: (callback?: (result: Readonly<{ finished: boolean }>) => void) => {
      // The reduced-motion scenario proof reads what actually started.
      startedAnimatedTimings.push({ duration: configuration.duration ?? 500 }); // RN defaults to 500ms
      value.setValue(configuration.toValue);
      callback?.({ finished: true });
    },
    stop: () => undefined,
  }),
  spring: (value: AnimatedValue, configuration: Readonly<{ toValue: number }>): MockAnimation => ({
    start: (callback) => { value.setValue(configuration.toValue); callback?.({ finished: true }); },
    stop: () => undefined,
  }),
  sequence: (animations: readonly MockAnimation[]): MockAnimation => ({
    start: (callback) => {
      for (const animation of animations) animation.start();
      callback?.({ finished: true });
    },
    stop: () => {
      for (const animation of animations) animation.stop();
    },
  }),
  // Like RN: the group finishes once every member reports finished (a spied, unfinished timing keeps it running).
  parallel: (animations: readonly MockAnimation[]): MockAnimation => ({
    start: (callback) => {
      let finished = 0;
      if (animations.length === 0) callback?.({ finished: true });
      for (const animation of animations) {
        animation.start((result) => { if (result.finished && ++finished === animations.length) callback?.({ finished: true }); });
      }
    },
    stop: () => {
      for (const animation of animations) animation.stop();
    },
  }),
  delay: (_duration: number): MockAnimation => ({
    start: (callback) => { callback?.({ finished: true }); },
    stop: () => undefined,
  }),
  loop: (animation: MockAnimation): MockAnimation => ({
    // Every timing in this mock settles synchronously, so replaying the inner
    // animation until it reports "unfinished" would never terminate. One
    // iteration is enough to prove the renderer started the loop.
    start: (callback) => {
      animation.start();
      callback?.({ finished: true });
    },
    stop: () => animation.stop(),
  }),
};
export const Easing = {
  in: (curve: (value: number) => number) => curve,
  out: (curve: (value: number) => number) => (value: number) => 1 - curve(1 - value),
  inOut: (curve: (value: number) => number) => (value: number) => value < 0.5 ? curve(value * 2) / 2 : 1 - curve((1 - value) * 2) / 2,
  quad: (value: number) => value ** 2,
  cubic: (value: number) => value ** 3,
  bezier: (..._coordinates: readonly number[]) => (value: number) => value,
  linear: (value: number) => value,
};
export const StyleSheet = {
  hairlineWidth: 0.5,
  absoluteFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  create: <Styles extends Readonly<Record<string, unknown>>>(styles: Styles) => styles,
  // Merge nested arrays like RN; the identity stub hid style-composition logic from tests (2026-10-17).
  flatten: function flatten(style: unknown): unknown {
    if (!Array.isArray(style)) return style;
    return style.reduce<Record<string, unknown>>((merged, part) => {
      const flat = flatten(part);
      return flat && typeof flat === "object" ? { ...merged, ...(flat as Record<string, unknown>) } : merged;
    }, {});
  },
};

export const PanResponder = {
  create: (callbacks: Readonly<Record<string, unknown>>) => ({
    panHandlers: {
      onMoveShouldSetResponder: callbacks.onMoveShouldSetPanResponder,
      onMoveShouldSetResponderCapture: callbacks.onMoveShouldSetPanResponderCapture,
      onResponderGrant: callbacks.onPanResponderGrant,
      onResponderMove: callbacks.onPanResponderMove,
      onResponderRelease: callbacks.onPanResponderRelease,
      onResponderTerminate: callbacks.onPanResponderTerminate,
      onResponderTerminationRequest: callbacks.onPanResponderTerminationRequest,
      onStartShouldSetResponder: callbacks.onStartShouldSetPanResponder,
    },
  }),
};

export const Modal = forwardRef<unknown, HostProps>(function Modal(
  { children, visible, ...props },
  ref,
) {
  return visible
    ? createElement("Modal", { ...props, ref, visible }, children as ReactNode)
    : null;
});

let windowDimensions = { width: 800, height: 600, scale: 2, fontScale: 1 };

export function __setWindowDimensions(next: typeof windowDimensions): void {
  windowDimensions = next;
}

export function useWindowDimensions() {
  return windowDimensions;
}

export function useColorScheme() {
  return "light" as const;
}

export const I18nManager = { isRTL: false };
export const PixelRatio = { get: () => 1, roundToNearestPixel: (size: number) => Math.round(size), getFontScale: () => windowDimensions.fontScale };
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => false,
  isReduceTransparencyEnabled: async () => false,
  isScreenReaderEnabled: async () => false,
  announceForAccessibility: (_announcement: string) => undefined,
  addEventListener: () => ({ remove: () => undefined }),
  announceForAccessibilityWithOptions: (
    _announcement: string,
    _options?: Readonly<{ queue?: boolean }>,
  ) => undefined,
  setAccessibilityFocus: (_nativeHandle: number) => undefined,
};
export const AppState = {
  currentState: "active",
  addEventListener: (_event: string, _listener: (state: string) => void) => ({
    remove: () => undefined,
  }),
};
export const Platform = {
  OS: "android",
  select: <Value,>(options: Readonly<Record<string, Value>> & { default?: Value }) =>
    options.android ?? options.default,
};
// ShareSheet's default system share. Tests replace `share` to observe the payload or simulate a dismissal.
export const Share = {
  sharedAction: "sharedAction" as const,
  dismissedAction: "dismissedAction" as const,
  share: async (_content: Readonly<Record<string, unknown>>, _options?: Readonly<Record<string, unknown>>): Promise<{ action: string }> => ({ action: "sharedAction" }),
};
export const InteractionManager = {
  runAfterInteractions: (callback: () => void) => {
    const timer = setTimeout(callback, 0);
    return {
      cancel: () => clearTimeout(timer),
    };
  },
};
type KeyboardEventName = "keyboardDidShow" | "keyboardDidHide" | "keyboardWillChangeFrame" | "keyboardWillHide";
type MockKeyboardMetrics = { height: number; screenY: number; screenX: number; width: number };
type MockKeyboardMotion = Readonly<{ duration: number; easing: string }>;
type MockKeyboardEvent = MockKeyboardMotion & Readonly<{ endCoordinates: MockKeyboardMetrics }>;
const keyboardListeners = new Map<
  KeyboardEventName,
  Set<(event: MockKeyboardEvent) => void>
>();
let keyboardVisible = false;
let keyboardMetrics: MockKeyboardMetrics | undefined;
export const Keyboard = {
  isVisible: () => keyboardVisible,
  // SearchScreen closes the keyboard on every commit (2026-10-06 utilverse adoption gap); tests spy on this.
  dismiss: () => { keyboardVisible = false; keyboardMetrics = undefined; },
  metrics: () => keyboardMetrics,
  addListener: (event: KeyboardEventName, listener: (event: MockKeyboardEvent) => void) => {
    const listeners = keyboardListeners.get(event) ?? new Set<(event: MockKeyboardEvent) => void>();
    listeners.add(listener);
    keyboardListeners.set(event, listeners);
    return { remove: () => listeners.delete(listener) };
  },
  __emit(event: KeyboardEventName, height = 0, coordinates: Partial<MockKeyboardMetrics> = {}, motion: Partial<MockKeyboardMotion> = {}) {
    keyboardVisible = event === "keyboardDidShow" || event === "keyboardWillChangeFrame";
    const frame = { height, screenY: windowDimensions.height - height, screenX: 0,
      width: windowDimensions.width, ...coordinates };
    keyboardMetrics = keyboardVisible ? frame : undefined;
    for (const listener of keyboardListeners.get(event) ?? []) {
      // Android reports no motion of its own: the keyboard already stands.
      listener({ endCoordinates: frame, duration: Platform.OS === "ios" ? 250 : 0, easing: "keyboard", ...motion });
    }
  },
};
export const findNodeHandle = (_target: unknown) => 1;
// No renderer code calls it for the keyboard: it would take the next commit of the whole app (keyboard-glide.ts).
export const LayoutAnimation = { configureNext: (_config: unknown) => {}, Types: { easeInEaseOut: "easeInEaseOut" } };

// Type-only compatibility placeholders used by Vitest's aliased production modules.
export type StyleProp<Value> = Value | readonly StyleProp<Value>[] | null | undefined | false;
export type ViewStyle = Record<string, unknown>;
export type TextStyle = Record<string, unknown>;
export type ViewProps = HostProps;
export type TextProps = HostProps;
export type TextInputProps = HostProps;
export type PressableProps = HostProps & Readonly<{ onPress?: () => void }>;
export type SwitchProps = HostProps;
export type ModalProps = HostProps;
export type ImageProps = HostProps & Readonly<{ source?: unknown; onError?: (event: unknown) => void }>;
export type ImageSourcePropType = unknown;
export type ImageStyle = Record<string, unknown>;
export type Insets = Readonly<{ top: number; right: number; bottom: number; left: number }>;
export type GestureResponderEvent = Readonly<{
  nativeEvent: Readonly<{ locationX: number }>;
}>;
export type LayoutChangeEvent = Readonly<{
  nativeEvent: Readonly<{ layout: Readonly<{ width: number }> }>;
}>;

/** Native back subscriptions are explicit so adapter tests can assert cleanup. */
export const BackHandler = {
  addEventListener(_event: string, _handler: () => boolean | null | undefined) {
    return { remove() {} };
  },
};

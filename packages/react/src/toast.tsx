"use client";

import { isLargeTextScale } from "@hjmds/design-contracts/components/design-system-provider";
import {
  createToastStore,
  createToastSession,
  resolveToastDescriptor,
  type ResolvedToastDescriptor,
  type ToastDescriptor,
  type ToastDismissReason,
  type ToastDuplicatePolicy,
  type ToastId,
  type ToastOverflowPolicy,
  type ToastProgressDescriptor,
  type ToastPublishOptions,
  type ToastPublishResult,
  type ToastSessionSnapshot,
  type ToastStore,
  type ToastTimerUpdatePolicy,
} from "@hjmds/design-contracts/components/toast";
import {
  toastRecipe,
  type ToastPlacement,
} from "@hjmds/design-contracts/recipes";
import { glyph } from "@hjmds/design-contracts/foundations";
import { resolveSheetOverdrag, sheetDragRecipe } from "@hjmds/design-contracts/components/sheet";
import { PortalGround } from "./internal/portal-ground.js";
import { createVelocityTracker, cssEasing, springTiming } from "./internal/motion.js";
import { exitingProps } from "./internal/overlay-origin-motion.js";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { classNames } from "./internal.js";
import { renderLucideNodes, semanticIconNodes } from "./semantic-lucide.js";
import { useOptionalHjmTheme } from "./provider.js";
import { createHjmThemeStyle } from "./theme.js";
import { Bell, Check, Info, OctagonAlert, TriangleAlert } from "lucide";

// 1.10.0: stroked SVG glyphs inside a tinted badge (toastRecipe.icon). Text glyphs ("●", "i", "!") rendered at
// font metrics, so neutral read as a stray grey dot and info/danger looked like typos. currentColor = tone accent.
// The close glyph box is the size toastRecipe.close.inlineOverhang is derived from (2026-10-17 alignment fix).
const closeGlyphSize = glyph[toastRecipe.close.glyph];

// Lucide marks; success stays a bare check and alert an octagon, as the hand-drawn paths they replaced.
const toneGlyphNodes = {
  notifications: Bell,
  info: Info,
  success: Check,
  warning: TriangleAlert,
  alert: OctagonAlert,
} as const;

function ToneGlyph({ tone }: { tone: keyof typeof toastRecipe.tones }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {renderLucideNodes(toneGlyphNodes[toastRecipe.tones[tone].mark])}
    </svg>
  );
}

// Steps read as an ordered list with `aria-current="step"`; the dots are decoration beside each label,
// so state never depends on colour alone (WCAG 1.4.1).
function ToastProgress({ progress }: { progress: ToastProgressDescriptor }) {
  return (
    <ol className="hjm-toast__progress">
      {progress.steps.map((step, index) => {
        const state = index < progress.current ? "done" : index === progress.current ? "current" : "upcoming";
        return (
          <li
            key={`${index}-${step}`}
            className="hjm-toast__progress-step"
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="hjm-toast__progress-dot" aria-hidden="true" />
            <span className="hjm-toast__progress-label">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

const { distance, web: { enter, exit } } = toastRecipe.transition;
const cardMotion = {
  "--hjm-toast-enter-duration": `${enter.duration}ms`,
  "--hjm-toast-enter-easing": cssEasing(enter.easing),
  "--hjm-toast-leave-duration": `${exit.duration}ms`,
} as CSSProperties;

/** Touch or pen pulls the card toward its edge to dismiss it; the other way it only gives a little. A mouse has the close button. */
function useToastSwipe(enabled: boolean, { onDismiss, onPause, onResume }: Readonly<{ onDismiss(): void; onPause?: (() => void) | undefined; onResume?: (() => void) | undefined }>) {
  const drag = useRef<{ id: number; x: number; y: number; edge: 1 | -1; moved: boolean } | null>(null);
  const moved = useRef(false);
  const velocity = useRef(createVelocityTracker()).current;
  const settle = (node: HTMLElement) => {
    const from = node.style.getPropertyValue("--hjm-toast-drag");
    node.removeAttribute("data-dragging");
    node.style.removeProperty("--hjm-toast-drag");
    if (from && !node.closest('[data-motion="reduced"]') && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      node.animate?.([{ transform: `translateY(${from})` }, { transform: "translateY(0)" }], springTiming("settle"));
  };
  const end = (event: PointerEvent<HTMLElement>, released: boolean) => {
    const held = drag.current;
    if (held?.id !== event.pointerId) return;
    drag.current = null;
    if (!held.moved) return;
    const node = event.currentTarget;
    const travel = (event.clientY - held.y) * held.edge;
    const speed = velocity.velocity(event.timeStamp) * held.edge;
    if (released && enabled && travel > 0 && (travel > node.offsetHeight * sheetDragRecipe.dismissDistanceRatio || speed > sheetDragRecipe.dismissVelocity)) {
      // The exit continues from the dragged offset, which stays on the node.
      node.removeAttribute("data-dragging");
      onDismiss();
    } else settle(node);
    onResume?.();
  };
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      moved.current = false;
      if (!enabled || event.pointerType === "mouse" || drag.current) return;
      const top = event.currentTarget.closest('.hjm-toast-viewport[data-placement^="top"]') !== null;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, edge: top ? -1 : 1, moved: false };
      velocity.reset();
      velocity.add(event.clientY, event.timeStamp);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const held = drag.current;
      if (held?.id !== event.pointerId) return;
      const dy = event.clientY - held.y;
      velocity.add(event.clientY, event.timeStamp);
      if (!held.moved) {
        if (Math.abs(dy) < sheetDragRecipe.activationDistance || Math.abs(dy) <= Math.abs(event.clientX - held.x)) return;
        held.moved = moved.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.setAttribute("data-dragging", "true");
        onPause?.();
      }
      const travel = dy * held.edge;
      event.currentTarget.style.setProperty("--hjm-toast-drag", `${held.edge * (travel >= 0 ? travel : -resolveSheetOverdrag(-travel))}px`);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, false),
    onClickCapture(event: MouseEvent<HTMLElement>) {
      // The click after a drag must not press the card or its action.
      if (!moved.current || event.detail === 0) return;
      moved.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}

type ToastCardProps = Readonly<{
  descriptor: ResolvedToastDescriptor;
  phase: "visible" | "closing";
  onAction(): void;
  onPress(): void;
  onDismiss(reason: ToastDismissReason): void;
  onPointerPause?(): void;
  onPointerResume?(): void;
  onFocusPause?(): void;
  onFocusResume?(): void;
  locale?: string;
  className?: string;
  /** On the front toast of a folded stack: the press opens it; the toast's own press works once it is open. */
  onExpand?: (() => void) | undefined;
  /** Lies under the front toast. */
  covered?: boolean;
  front?: boolean;
  /**
   * Remaining HTML attributes of the public controlled `Toast` (id, data-*, style, handlers).
   * Spread first so the card's role, labelling, tone and state attributes always win;
   * handlers the card also needs are composed rather than replaced.
   */
  htmlProps?: Omit<HTMLAttributes<HTMLDivElement>, "children" | "title" | "className">;
}>;

const ToastCard = forwardRef<HTMLDivElement, ToastCardProps>(function ToastCard(
  {
    descriptor,
    phase,
    onAction,
    onPress,
    onDismiss,
    onPointerPause,
    onPointerResume,
    onFocusPause,
    onFocusResume,
    locale,
    className,
    onExpand,
    covered = false,
    front,
    htmlProps,
  },
  ref,
) {
  const baseId = useId().replaceAll(":", "");
  const reduced = useOptionalHjmTheme()?.environment.reducedMotion;
  const titleId = `${baseId}-toast-title`;
  const descriptionId = `${baseId}-toast-description`;
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    htmlProps?.onKeyDown?.(event);
    if (event.key === "Escape") {
      event.preventDefault();
      onDismiss("escape");
    }
  };
  const swipe = useToastSwipe(phase === "visible", { onDismiss: () => onDismiss("swipe"), onPause: onPointerPause, onResume: onPointerResume });
  return (
    <div
      {...htmlProps}
      style={{ ...cardMotion, "--hjm-toast-distance": reduced ? "0px" : `${distance}px`, ...htmlProps?.style } as CSSProperties}
      onPointerDown={(event) => { htmlProps?.onPointerDown?.(event); swipe.onPointerDown(event); }}
      onPointerMove={(event) => { htmlProps?.onPointerMove?.(event); swipe.onPointerMove(event); }}
      onPointerUp={(event) => { htmlProps?.onPointerUp?.(event); swipe.onPointerUp(event); }}
      onPointerCancel={(event) => { htmlProps?.onPointerCancel?.(event); swipe.onPointerCancel(event); }}
      onClickCapture={(event) => { htmlProps?.onClickCapture?.(event); swipe.onClickCapture(event); }}
      ref={ref}
      className={classNames("hjm-toast", className)}
      data-tone={descriptor.tone}
      data-summary={descriptor.title ? "true" : undefined}
      data-state={phase}
      {...exitingProps(phase === "visible" && !covered)}
      data-covered={covered ? "true" : undefined}
      data-front={front ? "true" : undefined}
      lang={locale ?? htmlProps?.lang}
      role="group"
      aria-labelledby={descriptor.title ? titleId : undefined}
      aria-describedby={descriptionId}
      onPointerEnter={(event) => { htmlProps?.onPointerEnter?.(event); onPointerPause?.(); }}
      onPointerLeave={(event) => { htmlProps?.onPointerLeave?.(event); onPointerResume?.(); }}
      onFocusCapture={(event) => { htmlProps?.onFocusCapture?.(event); onFocusPause?.(); }}
      onBlurCapture={(event) => {
        htmlProps?.onBlurCapture?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) onFocusResume?.();
      }}
      onKeyDown={handleKeyDown}
    >
      <span
        className="hjm-visually-hidden"
        role={descriptor.priority === "high" ? "alert" : "status"}
      >
        {descriptor.announcement}
      </span>
      {onExpand ? (
        <button
          type="button"
          className="hjm-toast__press"
          aria-label={descriptor.announcement}
          aria-expanded={false}
          onClick={onExpand}
        />
      ) : descriptor.press ? (
        // A sibling button covers the card without nesting action/close buttons in a button.
        <button
          type="button"
          className="hjm-toast__press"
          aria-label={descriptor.press.accessibilityLabel}
          aria-describedby={descriptionId}
          disabled={phase !== "visible"}
          onClick={onPress}
        />
      ) : null}
      {descriptor.media === null ? descriptor.title ? null : (
        <span className="hjm-toast__icon" aria-hidden="true">
          <ToneGlyph tone={descriptor.tone} />
        </span>
      ) : (
        // Product media (mascot, avatar) takes the badge column; it is decorative, the copy carries meaning.
        <span className="hjm-toast__media" aria-hidden="true">{descriptor.media as ReactNode}</span>
      )}
      <span className="hjm-toast__content">
        {descriptor.title ? (
          <strong id={titleId} className="hjm-toast__title">{descriptor.title}</strong>
        ) : null}
        <span id={descriptionId} className="hjm-toast__description">
          {descriptor.description}
        </span>
        {descriptor.progress ? <ToastProgress progress={descriptor.progress} /> : null}
      </span>
      {descriptor.action ? (
        <button
          type="button"
          className="hjm-toast__action"
          aria-label={descriptor.action.accessibilityLabel}
          onClick={onAction}
        >
          {descriptor.action.label}
        </button>
      ) : null}
      <button
        type="button"
        className="hjm-toast__close"
        aria-label={descriptor.closeLabel}
        onClick={() => onDismiss("close-action")}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width={closeGlyphSize} height={closeGlyphSize} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
          {renderLucideNodes(semanticIconNodes.close)}
        </svg>
      </button>
    </div>
  );
});

// No `layoutStyle`: toasts are stacked inside the provider's fixed region, which owns their position.
export type ToastProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> &
  Readonly<{
    descriptor: ToastDescriptor;
    onDismissRequest: (reason: ToastDismissReason) => void;
  }>;

/** Controlled single-toast renderer; ToastProvider supplies the full FIFO lifecycle. */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  // Until 2026-10-06 only `className` reached the DOM although the type accepts every div attribute,
  // so `id`, `data-*` and handlers were dropped silently. Narrowing the type instead would break
  // consumers that already pass them, so the rest is forwarded (the card keeps its own role/labelling).
  { descriptor, onDismissRequest, className, ...htmlProps },
  ref,
) {
  const resolved = resolveToastDescriptor(descriptor);
  // Controlled rendering leaves timing/removal to the host, but shares the store's
  // once-per-revision invocation and callback-then-dismiss semantics.
  const session = useMemo(() => {
    const next = createToastSession(descriptor);
    next.show();
    return next;
  }, [descriptor]);
  const invoke = (kind: "action" | "press") => {
    if (session.getSnapshot().phase !== "visible") return;
    try {
      if (kind === "press") session.invokePress();
      else session.invokeAction();
    } finally {
      const snapshot = session.getSnapshot();
      if (snapshot.phase === "closing" && snapshot.dismissReason) {
        onDismissRequest(snapshot.dismissReason);
      }
    }
  };
  return (
    <ToastCard
      ref={ref}
      descriptor={resolved}
      phase="visible"
      {...(className === undefined ? {} : { className })}
      htmlProps={htmlProps}
      onDismiss={(reason) => { session.dismiss(reason); onDismissRequest(reason); }}
      onAction={() => invoke("action")}
      onPress={() => invoke("press")}
    />
  );
});

export type ToastApi = Readonly<{
  publish(descriptor: ToastDescriptor, options?: ToastPublishOptions): ToastPublishResult;
  dismiss(id: ToastId, reason: ToastDismissReason): boolean;
  close(id: ToastId): boolean;
}>;

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const value = useContext(ToastContext);
  if (value === null) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

// No `layoutStyle`: the toast region is a fixed viewport layer owned by the provider recipe.
export type ToastProviderProps = Readonly<{
  children: ReactNode;
  label: string;
  placement?: ToastPlacement;
  store?: ToastStore;
  initialToasts?: readonly ToastDescriptor[];
  maxVisible?: number;
  maxQueued?: number;
  duplicatePolicy?: ToastDuplicatePolicy;
  timerUpdatePolicy?: ToastTimerUpdatePolicy;
  overflowPolicy?: ToastOverflowPolicy;
  portalContainer?: HTMLElement;
  /** Captured per publication so already-visible localized copy keeps its language. */
  locale?: string;
  /** Extra space above a fixed product dock, in pixels or any CSS length. */
  bottomOffset?: number | string;
  /**
   * Extra space below a fixed product header for top placements, in pixels or any CSS length, as Native ToastRegion
   * `topOffset` (2026-12-07 Utilverse: a top toast under the zone header). `screenHeaderHeight` is the HJM header's.
   */
  topOffset?: number | string;
  /** Optional discoverable keyboard shortcut, for example `F8`. */
  hotkey?: string;
  /** Screen-reader help associated with the viewport when `hotkey` is supplied. */
  hotkeyHelp?: string;
}>;

type ToastPortalProps = Readonly<{
  children: ReactNode;
  container?: HTMLElement;
}>;

function ToastPortal({ children, container }: ToastPortalProps) {
  const [mounted, setMounted] = useState(false);
  const theme = useOptionalHjmTheme();
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  children = <PortalGround>{children}</PortalGround>;
  return createPortal(
    theme ? (
      <div
        className="hjm-root hjm-portal"
        data-hjm-portal="toast"
        data-motion={theme.environment.reducedMotion ? "reduced" : "full"}
        data-theme={theme.environment.theme}
        data-text-scale={theme.environment.textScale}
        data-large-text={isLargeTextScale(theme.environment.textScale) ? "true" : undefined}
        dir={theme.environment.direction}
        style={createHjmThemeStyle(theme)}
      >
        {children}
      </div>
    ) : children,
    container ?? document.body,
  );
}

function renderStoreToast(
  snapshot: ToastSessionSnapshot,
  store: ToastStore,
  stack: Readonly<{ order: number; front: boolean; covered: boolean; onExpand: (() => void) | undefined; onTouch(): void }>,
  locale?: string,
): ReactNode {
  if (snapshot.phase !== "visible" && snapshot.phase !== "closing") return null;
  const id = snapshot.descriptor.id;
  return (
    <ToastCard
      key={id}
      descriptor={snapshot.descriptor}
      phase={snapshot.phase}
      {...(locale === undefined ? {} : { locale })}
      front={stack.front}
      covered={stack.covered}
      onExpand={stack.onExpand}
      htmlProps={{ style: { zIndex: stack.order } }}
      onAction={() => store.invokeAction(id)}
      onPress={() => store.invokePress(id)}
      onDismiss={(reason) => store.dismiss(id, reason)}
      onPointerPause={() => { stack.onTouch(); store.pause(id, "pointer"); }}
      onPointerResume={() => store.resume(id, "pointer")}
      onFocusPause={() => store.pause(id, "focus")}
      onFocusResume={() => store.resume(id, "focus")}
    />
  );
}

export function ToastProvider({
  children,
  label,
  placement = toastRecipe.defaults.placement,
  store,
  initialToasts = [],
  maxVisible,
  maxQueued,
  duplicatePolicy,
  timerUpdatePolicy,
  overflowPolicy,
  portalContainer,
  locale,
  bottomOffset = 0,
  topOffset = 0,
  hotkey,
  hotkeyHelp,
}: ToastProviderProps) {
  if (label.trim().length === 0) throw new TypeError("ToastProvider label must not be empty");
  if ((hotkey === undefined) !== (hotkeyHelp === undefined)) {
    throw new TypeError("ToastProvider hotkey and hotkeyHelp must be supplied together");
  }
  if (hotkey !== undefined && !hotkey.trim()) {
    throw new TypeError("ToastProvider hotkey must not be empty");
  }
  if (hotkeyHelp !== undefined && !hotkeyHelp.trim()) {
    throw new TypeError("ToastProvider hotkeyHelp must not be empty");
  }
  if (typeof bottomOffset === "number" && (!Number.isFinite(bottomOffset) || bottomOffset < 0)) {
    throw new RangeError("ToastProvider bottomOffset must be a non-negative finite number");
  }
  if (typeof bottomOffset === "string" && !bottomOffset.trim()) {
    throw new TypeError("ToastProvider bottomOffset must not be empty");
  }
  if (typeof topOffset === "number" && (!Number.isFinite(topOffset) || topOffset < 0)) {
    throw new RangeError("ToastProvider topOffset must be a non-negative finite number");
  }
  if (typeof topOffset === "string" && !topOffset.trim()) {
    throw new TypeError("ToastProvider topOffset must not be empty");
  }
  const internalStoreRef = useRef<ToastStore | null>(null);
  const localeByIdRef = useRef(new Map<ToastId, string>());
  if (store === undefined && internalStoreRef.current === null) {
    internalStoreRef.current = createToastStore({
      ...(maxVisible === undefined ? {} : { maxVisible }),
      ...(maxQueued === undefined ? {} : { maxQueued }),
      ...(duplicatePolicy === undefined ? {} : { duplicatePolicy }),
      ...(timerUpdatePolicy === undefined ? {} : { timerUpdatePolicy }),
      ...(overflowPolicy === undefined ? {} : { overflowPolicy }),
    });
    for (const descriptor of initialToasts) {
      const result = internalStoreRef.current.publish(descriptor);
      if (
        locale !== undefined &&
        (result.outcome === "added" || result.outcome === "updated")
      ) {
        localeByIdRef.current.set(descriptor.id, locale);
      }
    }
  }
  const activeStore = store ?? internalStoreRef.current;
  if (activeStore === null) throw new Error("ToastProvider could not create a store");
  const snapshot = useSyncExternalStore(
    activeStore.subscribe,
    activeStore.getSnapshot,
    activeStore.getSnapshot,
  );
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // State too: the portal mounts one render after the provider, and the stack is arranged once its node is there.
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const attachViewport = useCallback((node: HTMLDivElement | null) => {
    viewportRef.current = node;
    setViewport(node);
  }, []);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const viewportFocusedRef = useRef(false);
  const hotkeyHelpId = useId().replaceAll(":", "");
  const api = useMemo<ToastApi>(
    () => ({
      publish: (descriptor, options) => {
        const previousLocale = localeByIdRef.current.get(descriptor.id);
        if (locale === undefined) localeByIdRef.current.delete(descriptor.id);
        else localeByIdRef.current.set(descriptor.id, locale);
        try {
          const result = activeStore.publish(descriptor, options);
          if (result.outcome === "ignored" || result.outcome === "discarded") {
            if (previousLocale === undefined) localeByIdRef.current.delete(descriptor.id);
            else localeByIdRef.current.set(descriptor.id, previousLocale);
          }
          return result;
        } catch (error) {
          if (previousLocale === undefined) localeByIdRef.current.delete(descriptor.id);
          else localeByIdRef.current.set(descriptor.id, previousLocale);
          throw error;
        }
      },
      dismiss: (id, reason) => activeStore.dismiss(id, reason),
      close: (id) => activeStore.close(id),
    }),
    [activeStore, locale],
  );

  const mountedRef = useRef(false);
  // Of all effects only this kind outlives being hidden (an Activity, a suspended child): its cleanup is the end of the
  // provider. In an ordinary one the store was over when the provider came back, and took no toast any more (2026-12-24).
  useInsertionEffect(() => {
    mountedRef.current = true;
    const ownedStore = internalStoreRef.current;
    return () => {
      mountedRef.current = false;
      // Not here, where React allows no updates and the callbacks of the toasts may ask for some. Fast Refresh sets the
      // effect up again at once.
      queueMicrotask(() => { if (!mountedRef.current) ownedStore?.dispose(); });
    };
  }, []);

  useEffect(() => {
    const activeIds = new Set(
      [...snapshot.visible, ...snapshot.queued].map((entry) => entry.descriptor.id),
    );
    for (const id of localeByIdRef.current.keys()) {
      if (!activeIds.has(id)) localeByIdRef.current.delete(id);
    }
  }, [snapshot]);

  const hasRunningTimer = snapshot.visible.some(
    (entry) => entry.timer.status === "running" || entry.timer.standRemainingMs !== null,
  );
  useEffect(() => {
    if (!hasRunningTimer) return;
    let previousTime = performance.now();
    const timer = setInterval(() => {
      const currentTime = performance.now();
      activeStore.advanceTime(currentTime - previousTime);
      previousTime = currentTime;
    }, 100);
    return () => clearInterval(timer);
  }, [activeStore, hasRunningTimer]);

  // The newest toast lies in front; a leaving one keeps the place it had.
  const live = snapshot.visible.filter((entry) => entry.phase === "visible").map((entry) => entry.descriptor.id).reverse();
  const stacked = live.length > 1;
  const [expanded, setExpanded] = useState(false);
  // Any touch on an open list starts its reading time anew.
  const [touches, setTouches] = useState(0);
  const open = expanded && stacked;
  const liveIds = live.join("\u0000");
  useEffect(() => {
    if (!expanded) return;
    const fold = () => {
      activeStore.resumeAll("stack");
      setExpanded(false);
    };
    if (!stacked) { fold(); return; }
    const timer = setTimeout(fold, toastRecipe.stack.readingMs);
    return () => clearTimeout(timer);
  }, [activeStore, expanded, stacked, touches]);
  useLayoutEffect(() => {
    if (!viewport) return;
    const arrange = () => {
      const cards = [...viewport.querySelectorAll<HTMLElement>('.hjm-toast[data-state="visible"]')];
      cards.forEach((card) => card.style.removeProperty("--hjm-toast-clip"));
      const heights = cards.map((card) => card.offsetHeight);
      const frontHeight = heights[0] ?? 0;
      const away = toastRecipe.placements[placement].blockEdge === "bottom" ? -1 : 1;
      let listed = 0;
      cards.forEach((card, depth) => {
        const height = heights[depth] ?? 0;
        // Folded, the far edges show `peek` of each, whatever the heights; a taller one is cut to the front toast.
        const offset = open ? listed : frontHeight - Math.min(height, frontHeight) + depth * toastRecipe.stack.peek;
        listed += height + toastRecipe.viewport.gap;
        card.style.setProperty("--hjm-toast-offset", `${away * offset}px`);
        card.style.setProperty("--hjm-toast-scale", String(open ? 1 : 1 - depth * toastRecipe.stack.scaleStep));
        if (!open && depth > 0) card.style.setProperty("--hjm-toast-clip", `${frontHeight}px`);
      });
    };
    arrange();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(arrange);
    observer.observe(viewport);
    return () => observer.disconnect();
    // `snapshot`: an updated toast may have grown.
  }, [liveIds, open, placement, snapshot, viewport]);

  const closingIds = snapshot.visible
    .filter((entry) => entry.phase === "closing")
    .map((entry) => entry.descriptor.id)
    .join("\u0000");
  // A closing card is inert at once, so the focus it held goes back now instead of falling to the page.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (closingIds.length === 0 || !viewport || !document.activeElement?.closest(".hjm-toast[inert]") || !viewport.contains(document.activeElement)) return;
    previousFocusRef.current?.focus();
  }, [closingIds]);
  useEffect(() => {
    if (closingIds.length === 0) return;
    const ids = closingIds.split("\u0000");
    const timer = setTimeout(
      () => ids.forEach((id) => activeStore.completeExit(id)),
      exit.duration,
    );
    return () => clearTimeout(timer);
  }, [activeStore, closingIds]);

  useEffect(() => {
    const pause = () => activeStore.pauseAll("window");
    const resume = () => {
      if (!document.hidden) activeStore.resumeAll("window");
    };
    const handleVisibility = () => (document.hidden ? pause() : resume());
    window.addEventListener("blur", pause);
    window.addEventListener("focus", resume);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", handleVisibility);
    // A provider may mount while its tab is already hidden, before any change event.
    handleVisibility();
    return () => {
      window.removeEventListener("blur", pause);
      window.removeEventListener("focus", resume);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeStore]);

  useEffect(() => {
    if (hotkey === undefined || snapshot.visible.length === 0) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== hotkey) return;
      const viewport = viewportRef.current;
      if (!viewport) return;
      if (!viewport.contains(document.activeElement)) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
      }
      event.preventDefault();
      viewport.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [hotkey, snapshot.visible.length]);

  useEffect(() => {
    if (snapshot.visible.length > 0 || !viewportFocusedRef.current) return;
    viewportFocusedRef.current = false;
    previousFocusRef.current?.focus();
    previousFocusRef.current = null;
  }, [snapshot.visible.length]);

  const handleViewportFocus = (event: FocusEvent<HTMLDivElement>) => {
    const previous = event.relatedTarget;
    if (previous instanceof HTMLElement && !event.currentTarget.contains(previous)) {
      previousFocusRef.current = previous;
    }
    viewportFocusedRef.current = true;
    activeStore.pauseAll("focus");
  };
  const handleViewportBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
      viewportFocusedRef.current = false;
      activeStore.resumeAll("focus");
    }
  };
  const viewportStyle = {
    "--hjm-toast-bottom-offset":
      typeof bottomOffset === "number" ? `${bottomOffset}px` : bottomOffset,
    "--hjm-toast-top-offset": typeof topOffset === "number" ? `${topOffset}px` : topOffset,
  } as CSSProperties;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {snapshot.visible.length > 0 ? (
        <ToastPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
          <div
            ref={attachViewport}
            className="hjm-toast-viewport"
            data-placement={placement}
            role="region"
            aria-label={label}
            aria-describedby={hotkeyHelp === undefined ? undefined : hotkeyHelpId}
            aria-keyshortcuts={hotkey}
            tabIndex={hotkey === undefined ? undefined : -1}
            onFocusCapture={handleViewportFocus}
            onBlurCapture={handleViewportBlur}
            style={viewportStyle}
          >
            {hotkeyHelp === undefined ? null : (
              <span id={hotkeyHelpId} className="hjm-visually-hidden">{hotkeyHelp}</span>
            )}
            {snapshot.visible.map((entry, order) => {
              const id = entry.descriptor.id;
              const front = stacked || live.length === 1 ? live[0] === id : order === snapshot.visible.length - 1;
              return renderStoreToast(
                entry,
                activeStore,
                {
                  order,
                  front,
                  covered: !open && live.indexOf(id) > 0,
                  onExpand: front && stacked && !open ? () => { activeStore.pauseAll("stack"); setExpanded(true); } : undefined,
                  onTouch: () => setTouches((count) => count + 1),
                },
                localeByIdRef.current.get(id),
              );
            }).reverse()}
          </div>
        </ToastPortal>
      ) : null}
    </ToastContext.Provider>
  );
}

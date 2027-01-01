"use client";

import { revealRow } from "./internal/reveal-in-scroller.js";
import { setPopupOrigin } from "./internal/popup-origin.js";
import { isBrowserChord, isDropDownChord } from "./internal/key-chord.js";
import { InitialFocusProvider, useInitialFocusScope, type ModalLayerRef } from "./internal/initial-focus.js";
import { ScreenFooterContext } from "./internal/screen-footer.js";
import { initialFocusDefaults, type InitialFocusMode } from "@hjmds/design-contracts/screen-patterns";
import type { TransitionRect } from "@hjmds/design-contracts/content-transition";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { createVelocityTracker } from "./internal/motion.js";
import { ActionRow } from "./internal/action-row.js";
import { ButtonSizeContext } from "./internal/button-size.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { useContentBelow } from "./internal/content-below.js";
import { glyph, layer } from "@hjmds/design-contracts/foundations";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import {
  createAlertDialogSession,
  getAlertDialogInitialFocus,
  validateAlertDialogRequest,
  type AlertDialogPhase,
  type AlertDialogOpenChangeReason,
  type AlertDialogRequest,
  type AlertDialogSession,
} from "@hjmds/design-contracts/components/alert-dialog";
import {
  createSheetLifecycle,
  resolveNextSheetDetent,
  resolveSheetCloseButton,
  resolveSheetDismissPolicy,
  sheetDragRecipe,
  type SheetDetent,
  type SheetDismissPolicy,
  type SheetDismissReason,
  type SheetOpenChangeDetails,
} from "@hjmds/design-contracts/components/sheet";
import {
  resolveTooltipDescriptor,
  tooltipBehaviorDefaults,
  type TooltipAlign,
  type TooltipOpenChangeDetails,
  type TooltipPlacement,
} from "@hjmds/design-contracts/components/tooltip";
import {
  actionGroupRecipe,
  alertDialogRecipe,
  dialogRecipe,
  menuRecipe,
  bottomCtaRecipe,
  sheetRecipe,
  tooltipRecipe,
  type AlertDialogTone,
  type DialogSize,
  type MenuDensity,
  type MenuPresentation,
  type MenuItemTone,
} from "@hjmds/design-contracts/recipes";
import type { MenuSectionDescriptor } from "@hjmds/design-contracts/behaviors";
import {
  cloneElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type CSSProperties,
} from "react";
import { Button } from "./actions.js";
import { classNames, composeRefs, useControllableState } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup } from "./portal.js";
import { useHjmDensityDefault, useTooltipCoordinator, useOptionalHjmTheme } from "./provider.js";
import {
  containsEventTarget,
  getFocusable,
  getModalLayer,
  HjmPortal,
  renderTrigger,
  useModalFocus,
  useOpenState,
  type ModalOpenState,
  type OpenState,
  type OverlayTrigger,
} from "./modal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { OctagonAlert, TriangleAlert, X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { pointerTravelled, trackPointerTravel } from "./internal/pointer-travel.js";

export type { OverlayTrigger } from "./modal.js";

export type DialogOpenChangeReason =
  | "trigger"
  | "close-action"
  | "escape"
  | "outside";

// No `layoutStyle`: rendered in a modal portal centred by the recipe; there is no in-flow root to place.
export type DialogProps = ModalOpenState<Readonly<{ reason: DialogOpenChangeReason }>> &
  Readonly<{
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    footer?: ReactNode;
    /**
     * Decorative layer over the whole viewport, outside the card frame (a drag ghost following the pointer, a
     * highlight anchored to an element). Children are positioned in viewport coordinates, never receive pointer
     * input, and are hidden from assistive technology; interactive content belongs in `children`.
     */
    overlayLayer?: ReactNode;
    /**
     * Whether the user can scroll the dialog (default true). `false` locks the current scroll position while a
     * gesture inside the body owns pointer movement, e.g. dragging an item in a folder popup (BurnTok, 2026-10-18);
     * turn it back on when the gesture ends. Content stays reachable: it is a temporary lock, not a clip.
     */
    scrollEnabled?: boolean;
    /** Optional measured trigger bounds in viewport coordinates; keeps canonical modal behavior. */
    motionOrigin?: TransitionRect;
    size?: DialogSize;
    dismissible?: boolean;
    busy?: boolean;
    /** Localized accessible name for the close action. */
    closeLabel: string;
    initialFocusRef?: React.RefObject<HTMLElement | null>;
    /**
     * Text field focused when it opens and no `initialFocusRef` is given: by default only a lone text entry
     * (`single-input`); `first-input` prefers the field marked `initialFocusTarget`; `none` keeps the first focusable
     * element (2026-10-18, screen-patterns rules shared with Native).
     */
    initialFocus?: InitialFocusMode;
    returnFocusRef?: React.RefObject<HTMLElement | null>;
    /**
     * Fires once per visible cycle, after the portal is gone and focus has been
     * restored — the signal a product needs before opening the next overlay.
     * Sheet already owns this split; Dialog kept only the request side, which is
     * why products reached for a 0ms timer to guess when cleanup had finished.
     */
    onDismissComplete?: (detail: Readonly<{ reason: Exclude<DialogOpenChangeReason, "trigger"> | "programmatic" }>) => void;
    /** Higher-priority modals remain interactive above later lower-priority modals. */
    modalPriority?: number;
    portalContainer?: HTMLElement;
    className?: string;
    /**
     * `canvas` (default) paints the page colour with the floating outline. `elevated` paints the theme surface without
     * an outline, for a dialog over a page whose background is the canvas colour in a dark theme
     * (dialogRecipe.content.elevatedBackground), as on Native.
     */
    surface?: "canvas" | "elevated";
  }>;

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(
  {
    trigger,
    title,
    description,
    children,
    footer,
    overlayLayer,
    scrollEnabled = true,
    size = dialogRecipe.defaults.size,
    motionOrigin,
    dismissible = dialogRecipe.defaults.dismissible,
    busy = false,
    closeLabel,
    initialFocusRef,
    initialFocus = initialFocusDefaults.overlay,
    returnFocusRef,
    onDismissComplete,
    modalPriority = 0,
    portalContainer,
    open: openProp,
    defaultOpen,
    onOpenChange,
    className,
    surface = "canvas",
  },
  forwardedRef,
) {
  const modalLayer = getModalLayer(modalPriority);
  const [open, changeOpen, asks] = useOpenState({
    ...(openProp === undefined ? {} : { open: openProp }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, { origin: motionOrigin, reduced: theme?.environment.reducedMotion });
  const shown = useRetained(open, { title, description, children, footer, overlayLayer, busy });
  const triggerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const mergedContentRef = composeRefs(contentRef, forwardedRef, setMotionNode);
  const id = useId().replaceAll(":", "");
  const contentId = `${id}-dialog`;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  type DialogSettleReason = Exclude<DialogOpenChangeReason, "trigger"> | "programmatic";
  const dismissReasonRef = useRef<DialogSettleReason | undefined>(undefined);
  const wasOpenRef = useRef(visible);
  const completeRef = useRef(onDismissComplete);
  completeRef.current = onDismissComplete;
  const openRef = useRef(visible);
  openRef.current = visible;
  const requestClose = (reason: Exclude<DialogOpenChangeReason, "trigger">) => {
    if (!dismissible || busy) return;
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
    if (visible) { wasOpenRef.current = true; if (open) dismissReasonRef.current = undefined; return; }
    if (!wasOpenRef.current) return;
    wasOpenRef.current = false;
    settle();
    // `asks`: still open when a close asked for commits, its owner refused, and that reason is not the next close's.
  }, [asks, open, visible]);
  const epochRef = useRef(0);
  useEffect(() => {
    const epoch = epochRef.current + 1;
    epochRef.current = epoch;
    return () => {
      queueMicrotask(() => {
        // StrictMode re-runs setup right after its probe cleanup; only a real
        // unmount has no later epoch. An open Dialog torn down that way still
        // settles exactly once.
        if (epochRef.current !== epoch || !openRef.current || !wasOpenRef.current) return;
        wasOpenRef.current = false;
        settle();
      });
    };
  }, []);
  const focusLayer = useRef<ModalLayerRef["current"]>(null);
  const focusScope = useInitialFocusScope({ mode: initialFocus, active: open, layer: focusLayer });
  useModalFocus({
    // From `open`, not `visible`: the page and its focus come back with the close request, not after the exit.
    active: open,
    priority: modalPriority,
    contentRef,
    ...(initialFocusRef === undefined ? {} : { initialFocusRef }),
    resolveInitialFocus: focusScope.enter,
    layerRef: focusLayer,
    ...(returnFocusRef === undefined ? {} : { returnFocusRef }),
    ...(trigger === undefined ? {} : { fallbackReturnRef: triggerRef }),
    onEscape: () => requestClose("escape"),
  });

  return (
    <>
      {trigger === undefined ? null : renderTrigger(
        trigger,
        triggerRef,
        open,
        contentId,
        "dialog",
        () => changeOpen(true, { reason: "trigger" }),
      )}
      {visible ? (
        <HjmPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
          <div
            ref={scrimRef}
            className="hjm-overlay"
            data-kind="dialog"
            data-modal-priority={modalPriority}
            data-state={open ? "open" : "closed"}
            style={{ zIndex: modalLayer }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                // Diairy QA W16: Chrome's default backdrop blur can run after focus
                // cleanup and undo its return target. Cancel that default, not the modal's dismissal.
                event.preventDefault();
                requestClose("outside");
              }
            }}
          >
            <div
              ref={mergedContentRef}
              id={contentId}
              role="dialog"
              aria-modal={open || undefined}
              aria-labelledby={titleId}
              aria-describedby={shown.description ? descriptionId : undefined}
              aria-busy={shown.busy || undefined}
              {...exitingProps(open)}
              tabIndex={-1}
              className={classNames("hjm-dialog", className)}
              data-hjm-modal-content=""
              data-surface={surface === "elevated" ? "elevated" : undefined}
              data-size={size}
              data-state={shown.busy ? "busy" : "idle"}
              data-scroll={scrollEnabled ? undefined : "locked"}
            >
              <header className="hjm-dialog__header">
                <h2 id={titleId} className="hjm-dialog__title">{shown.title}</h2>
                {dismissible ? (
                  <button
                    type="button"
                    className="hjm-dialog__close"
                    aria-label={closeLabel}
                    disabled={shown.busy}
                    onClick={() => requestClose("close-action")}
                  >
                    <LucideGlyph node={X} />
                  </button>
                ) : null}
              </header>
              {shown.description ? <p id={descriptionId} className="hjm-dialog__description">{shown.description}</p> : null}
              {shown.children ? <div className="hjm-dialog__body"><InitialFocusProvider scope={focusScope}>{shown.children}</InitialFocusProvider></div> : null}
              {shown.footer ? <footer className="hjm-dialog__footer">{shown.footer}</footer> : null}
            </div>
            {/* A sibling of the card, not a child: the card scrolls, clips and runs the origin transform, any of
                which would trap or offset viewport-positioned content (BurnTok folder drag ghost, 2026-10-18). */}
            {shown.overlayLayer ? <div className="hjm-dialog__overlay-layer" aria-hidden="true" inert>{shown.overlayLayer}</div> : null}
          </div>
        </HjmPortal>
      ) : null}
    </>
  );
});

// No `layoutStyle`: rendered in a modal portal centred by the recipe; there is no in-flow root to place.
export type AlertDialogProps = ModalOpenState<
  Readonly<{ reason: AlertDialogOpenChangeReason }>
> &
  Readonly<{
    request: AlertDialogRequest;
    /** Product eligibility (for example a retry cooldown); cancel remains available. */
    confirmDisabled?: boolean;
    /**
     * The action's own glyph (trash, log out) in the tinted circle above the title. Decorative: the title says it. Left
     * out, `danger` shows an alert mark; `null` shows none.
     */
    icon?: ReactNode;
    size?: DialogSize;
    returnFocusRef?: React.RefObject<HTMLElement | null>;
    /** Higher-priority modals remain interactive above later lower-priority modals. */
    modalPriority?: number;
    portalContainer?: HTMLElement;
    className?: string;
    /** As Dialog `surface`: `elevated` paints the theme surface without an outline (alertDialogRecipe.content). */
    surface?: "canvas" | "elevated";
  }>;

export const AlertDialog = forwardRef<HTMLDivElement, AlertDialogProps>(
  function AlertDialog(
    {
      trigger,
      request,
      confirmDisabled = false,
      icon,
      size = alertDialogRecipe.defaults.size,
      returnFocusRef,
      modalPriority = 0,
      portalContainer,
      open: openProp,
      defaultOpen,
      onOpenChange,
      className,
      surface = "canvas",
    },
    forwardedRef,
  ) {
    const modalLayer = getModalLayer(modalPriority);
    validateAlertDialogRequest(request);
    const [open, changeOpen, asks] = useOpenState({
      ...(openProp === undefined ? {} : { open: openProp }),
      ...(defaultOpen === undefined ? {} : { defaultOpen }),
      ...(onOpenChange === undefined ? {} : { onOpenChange }),
    });
    const sessionRef = useRef<AlertDialogSession | null>(null);
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, { reduced: theme?.environment.reducedMotion });
    const [sessionGeneration, setSessionGeneration] = useState(0);
    if (open && sessionRef.current === null) {
      sessionRef.current = createAlertDialogSession(request);
    }
    const idleSnapshot = useRef<AlertDialogPhase>({ status: "idle" });
    const phase = useSyncExternalStore(
      (listener) => sessionRef.current?.subscribe(listener) ?? (() => undefined),
      () => sessionRef.current?.getSnapshot() ?? idleSnapshot.current,
      () => idleSnapshot.current,
    );
    const busy = phase.status === "busy";
    const closing = phase.status === "closing" || phase.status === "closed";
    // From confirming on, the copy stays that of the question whose action runs; before it, both follow the render.
    const question = busy || closing ? sessionRef.current?.request ?? request : request;
    useEffect(() => { if (open) sessionRef.current?.update(request); }, [open, phase, request]);
    const shown = useRetained(open, { request: question, icon, confirmDisabled, error: phase.status === "error" ? phase.message : undefined,
      // Held until a confirmed dialog is gone: back at rest while it closed, Cancel looked live again after the action had run.
      busy: busy || ("result" in phase && phase.result.outcome === "confirmed" && question.onConfirm !== undefined) });
    const { error } = shown;
    const triggerRef = useRef<HTMLElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const confirmRef = useRef<HTMLButtonElement>(null);
    const initialFocusRef = getAlertDialogInitialFocus(question.mode) === "cancel"
      ? cancelRef
      : confirmRef;
    const id = useId().replaceAll(":", "");
    const contentId = `${id}-alert-dialog`;
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    const startSession = (): AlertDialogSession => {
      sessionRef.current?.interrupt();
      const session = createAlertDialogSession(request);
      sessionRef.current = session;
      setSessionGeneration((current) => current + 1);
      return session;
    };
    const cancel = (reason: "cancel-action" | "escape") => {
      const session = sessionRef.current;
      if (!session?.cancel(reason)) return;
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
      if (!session || confirmDisabled) return;
      if (await session.confirm()) changeOpen(false, { reason: "confirm" });
    };
    useEffect(() => {
      if (open) return;
      const session = sessionRef.current;
      if (!session) return;
      const snapshot = session.getSnapshot();
      if (snapshot.status === "idle" || snapshot.status === "error") {
        session.cancel("programmatic");
      }
      if (session.getSnapshot().status === "closing") session.completeExit();
      else if (session.getSnapshot().status !== "closed") session.interrupt();
      sessionRef.current = null;
    }, [open, sessionGeneration]);
    useEffect(() => {
      // StrictMode replays mount effects after a simulated unmount whose cleanup interrupted the session created in
      // render, so an AlertDialog mounted open could never confirm or cancel (BurnTok delayed its open by one task to
      // avoid it, 2026-10-23). Only that replay finds an interrupted session while still open; replace it.
      if (open && sessionRef.current?.getSnapshot().status === "closed") startSession();
      return () => {
        sessionRef.current?.interrupt();
      };
      // Mount/unmount only: later opens create their session in render or through the trigger.
    }, []);
    const judgedAsks = useRef(0);
    useEffect(() => {
      if (judgedAsks.current === asks) return;
      judgedAsks.current = asks;
      // Its owner kept it open after the answer: ask again. Left closing, every button stayed disabled.
      if (open && sessionRef.current?.getSnapshot().status === "closing") startSession();
    });
    const tone: AlertDialogTone = shown.request.tone ?? alertDialogRecipe.defaults.tone;
    const mark = shown.icon === undefined
      ? alertDialogRecipe.defaultMarks[tone] === "alert" ? <LucideGlyph node={OctagonAlert} /> : null
      : shown.icon;

    return (
      <>
        {trigger === undefined ? null : renderTrigger(
          trigger,
          triggerRef,
          open,
          contentId,
          "dialog",
          () => {
            startSession();
            changeOpen(true, { reason: "trigger" });
          },
        )}
        {visible ? (
          <HjmPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
            <div
              ref={scrimRef}
              className="hjm-overlay"
              data-kind="alert-dialog"
              data-modal-priority={modalPriority}
              data-state={open ? "open" : "closed"}
              style={{ zIndex: modalLayer }}
            >
              <div
                ref={composeRefs(contentRef, forwardedRef, setMotionNode)}
                id={contentId}
                role="alertdialog"
                aria-modal={open || undefined}
                {...exitingProps(open)}
                aria-labelledby={titleId}
                aria-describedby={`${descriptionId}${error ? ` ${errorId}` : ""}`}
                aria-busy={shown.busy || undefined}
                tabIndex={-1}
                className={classNames("hjm-alert-dialog", className)}
                data-hjm-modal-content=""
                data-surface={surface === "elevated" ? "elevated" : undefined}
                data-size={size}
                data-tone={tone}
                data-state={shown.busy ? "busy" : error ? "error" : "idle"}
                style={{
                  "--hjm-alert-dialog-width": `${alertDialogRecipe.sizes[size].maxWidth / 16}rem`,
                  "--hjm-alert-dialog-padding": `${alertDialogRecipe.sizes[size].padding}px`,
                  "--hjm-alert-dialog-gap": `${alertDialogRecipe.content.gap}px`,
                  "--hjm-alert-dialog-mark-size": `${alertDialogRecipe.icon.containerSize}px`,
                  "--hjm-alert-dialog-mark-glyph": `${glyph[alertDialogRecipe.icon.glyph]}px`,
                  "--hjm-alert-dialog-mark-gap": `${alertDialogRecipe.icon.gap}px`,
                  "--hjm-alert-dialog-mark-ink": colorReferenceCss(alertDialogRecipe.tones[tone].icon),
                  "--hjm-alert-dialog-mark-ground": `var(--hjm-status-surface-${alertDialogRecipe.surfaces[tone]})`,
                } as CSSProperties}
              >
                {mark ? <div className="hjm-alert-dialog__icon" aria-hidden="true">{mark}</div> : null}
                <h2 id={titleId} className="hjm-alert-dialog__title">{shown.request.title}</h2>
                <p id={descriptionId} className="hjm-alert-dialog__description">{shown.request.description}</p>
                {error ? <p id={errorId} className="hjm-alert-dialog__error" role="alert">{error}</p> : null}
                <ActionRow className="hjm-alert-dialog__actions" confirmFirst>
                  {shown.request.mode === "confirm" ? (
                    <Button
                      ref={cancelRef}
                      tone={actionGroupRecipe.sideBySide.dismissTone}
                      disabled={shown.busy}
                      aria-disabled={closing || undefined}
                      onClick={() => cancel("cancel-action")}
                    >
                      {shown.request.cancelLabel}
                    </Button>
                  ) : null}
                  <Button
                    ref={confirmRef}
                    tone={tone === "danger" ? "danger" : "primary"}
                    loading={shown.busy}
                    disabled={shown.confirmDisabled}
                    // Not `disabled`, which drops focus: a refused close asks again from the same button.
                    aria-disabled={closing || undefined}
                    onClick={() => void confirm()}
                  >
                    {shown.request.confirmLabel}
                  </Button>
                </ActionRow>
              </div>
            </div>
          </HjmPortal>
        ) : null}
      </>
    );
  },
);

export type SheetPlacement = "bottom" | "start" | "end";

export type SheetSize = keyof typeof sheetRecipe.sizes;
export type SheetMinSize = keyof typeof sheetRecipe.minSizes;

// No `layoutStyle`: an edge-attached modal portal; its geometry is the recipe's.
export type SheetProps = ModalOpenState<SheetOpenChangeDetails> &
  Readonly<{
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    footer?: ReactNode;
    placement?: SheetPlacement;
    /**
     * Height the product opens the sheet at (`sheetRecipe.sizes`); `auto` keeps
     * the content height capped by the recipe. Native has had this since 1.3;
     * Web only had user-adjustable `detents` until 1.5.0. `activeDetent` wins
     * when both are given.
     */
    size?: SheetSize;
    /**
     * Least height of a content-sized sheet (`sheetRecipe.minSizes`), for a body whose height changes while it is open,
     * such as filtered results: the sheet does not jump under the finger. Without it a sheet is as tall as its content.
     */
    minSize?: SheetMinSize;
    /**
     * Heights the user may step between while the sheet is open, smallest
     * first. `sheetRecipe.sizes` is what the *product* opens at; this is what
     * the *user* can change afterwards.
     * @deprecated Use `size` (2027-01-01): a Web-only step between heights that no product used. Kept until the next major.
     */
    detents?: readonly SheetDetent[];
    /** @deprecated Use `size` (2027-01-01). */
    activeDetent?: SheetDetent;
    /** @deprecated See `detents` (2027-01-01). */
    onDetentChange?: (detent: SheetDetent) => void;
    /**
     * Localized names for the handle in each direction; required with detents.
     * @deprecated See `detents` (2027-01-01).
     */
    detentLabels?: Readonly<{ expand: string; collapse: string }>;
    busy?: boolean;
    dismissPolicy?: Partial<SheetDismissPolicy>;
    /** Downward handle dismissal. Bottom sheets enable it by default; side sheets opt in for a reading panel. */
    swipeDirection?: "down";
    /** Localized accessible name for the close action. */
    closeLabel: string;
    /** Side sheets only. Bottom sheets focus their modal container, never an input on opening. */
    initialFocusRef?: React.RefObject<HTMLElement | null>;
    /**
     * Side sheets only: same text-entry selection as Dialog. Bottom sheets disable automatic input focus,
     * including nested screens and marked fields (2026-10-18 page-entry policy).
     */
    initialFocus?: InitialFocusMode;
    returnFocusRef?: React.RefObject<HTMLElement | null>;
    /** Fires once per visible cycle, after the Sheet portal has been removed. */
    onDismissComplete?: (detail: Readonly<{ reason: SheetDismissReason }>) => void;
    /** Higher-priority modals remain interactive above later lower-priority modals. */
    modalPriority?: number;
    portalContainer?: HTMLElement;
    className?: string;
    /** Visible × in the header. Off by default for bottom sheets, which close by dragging (2026-10-16). */
    showClose?: boolean;
    /**
     * `canvas` (default) paints the page colour. `elevated` paints the theme surface, for a sheet over a page whose own
     * colour is the canvas in a dark theme, where no shadow can separate the two (sheetRecipe.content rationale).
     */
    surface?: "canvas" | "elevated";
    /**
     * `hidden` (default) keeps the 2026-10-17 rule: the title is the accessible name only. `visible` draws it as a small
     * start-aligned muted line under the handle (sheetRecipe.visibleTitle), the action-sheet title, as on Native.
     */
    titleVisibility?: "hidden" | "visible";
    /** The product's own material (glass, paper) behind the content, replacing the fill, edge and shadow. The product owns contrast, as on Native. */
    renderSurface?: () => ReactNode;
  }>;

export const Sheet = forwardRef<HTMLDivElement, SheetProps>(function Sheet(
  {
    trigger,
    title,
    description,
    children,
    footer,
    placement = sheetRecipe.defaults.placement,
    size = sheetRecipe.defaults.size,
    minSize,
    detents,
    activeDetent,
    onDetentChange,
    detentLabels,
    busy = false,
    dismissPolicy,
    swipeDirection,
    closeLabel,
    initialFocusRef,
    initialFocus = initialFocusDefaults.overlay,
    returnFocusRef,
    onDismissComplete,
    modalPriority = 0,
    portalContainer,
    open: openProp,
    defaultOpen,
    onOpenChange,
    className,
    showClose,
    surface = "canvas",
    titleVisibility = "hidden",
    renderSurface,
  },
  forwardedRef,
) {
  const modalLayer = getModalLayer(modalPriority);
  const [open, changeOpen, asks] = useOpenState({
    ...(openProp === undefined ? {} : { open: openProp }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  const policy: SheetDismissPolicy = resolveSheetDismissPolicy(placement, dismissPolicy);
  const closeVisible = resolveSheetCloseButton(placement, showClose);
  // A visible title with no description takes the start of the × row, as on native (2026-12-09 Utilverse QA: alone on
  // its own line it left the × on a second, empty-looking row under it).
  const titleInHeaderRow = titleVisibility === "visible" && !description && policy.dismissible && closeVisible;
  // Drag-to-dismiss (2026-10-16 user decision; body touch pull-downs joined 2026-10-27): the sheet follows the pointer downward and a
  // release past the distance or velocity threshold closes with reason "swipe".
  const showHandle = (placement === "bottom" || swipeDirection === "down") && policy.dismissible && policy.swipeDismiss;
  const closeBlocked = busy && !policy.dismissWhileBusy;
  const canSwipe = showHandle && !closeBlocked;
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode, scrimRef, drag: sheetDrag } = useOverlayMotion(open, {
    kind: "sheet", edge: placement, reduced: theme?.environment.reducedMotion,
  });
  const shown = useRetained(open, { title, description, children, footer, busy });
  const dragRef = useRef<{ pointerId: number; x: number; y: number; moved: boolean; offset: number } | null>(null);
  const [dragVelocity] = useState(createVelocityTracker);
  const suppressDragClick = useRef(false);
  const cancelDrag = (pointerId: number) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== pointerId) return;
    suppressDragClick.current = drag.moved;
    dragRef.current = null;
    if (drag.moved) sheetDrag.settle(0);
  };
  const releasedVelocity = useRef<number | null>(null);
  const finishDrag = (offset: number, at: number) => {
    const velocity = dragVelocity.velocity(at);
    const height = contentRef.current?.offsetHeight ?? 0;
    if (offset <= height * sheetDragRecipe.dismissDistanceRatio && velocity <= sheetDragRecipe.dismissVelocity) {
      sheetDrag.settle(velocity);
      return;
    }
    sheetDrag.release(velocity);
    releasedVelocity.current = velocity;
    if (requestClose("swipe")) return;
    // Nobody was asked, so no answer will bring it back.
    releasedVelocity.current = null;
    sheetDrag.settle(velocity);
  };
  const finishDragRef = useRef(finishDrag);
  finishDragRef.current = finishDrag;
  useEffect(() => {
    // Retire a held gesture when its modal closes or becomes busy/non-dismissible.
    if (open && canSwipe) return;
    const held = dragRef.current?.moved === true;
    dragRef.current = null;
    suppressDragClick.current = false;
    if (open && held) sheetDrag.settle(0);
  }, [open, canSwipe, sheetDrag]);
  // State, not a ref: the portal mounts the body after this component's first commit.
  const [bodyElement, setBodyElement] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    // Body drag-to-dismiss (2026-10-27 user decision): a touch pull-down on the body closes like the handle,
    // but only while the body, and any scroller between the finger and it, is already at the top. Otherwise
    // the same pull scrolls the content back first. Touch only: a mouse keeps text selection and uses the handle.
    // Native listeners because React's touch handlers are passive and cannot stop the browser's own pan.
    const body = bodyElement;
    if (!open || !canSwipe || !body) return undefined;
    let drag: { x: number; y: number; offset: number; state: "pending" | "dragging" | "rejected" } | null = null;
    const atTop = (target: EventTarget | null) => {
      for (let node = target instanceof Element ? target : null; node && body.contains(node); node = node.parentElement) {
        if (node.scrollTop > 0) return false;
        if (node === body) break;
      }
      return body.scrollTop <= 0;
    };
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      const editable = event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable='false'])");
      drag = event.touches.length !== 1 || !touch || editable || !atTop(event.target)
        ? null
        : { x: touch.clientX, y: touch.clientY, offset: 0, state: "pending" };
      dragVelocity.reset();
      if (drag && touch) dragVelocity.add(touch.clientY, event.timeStamp);
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!drag || !touch || drag.state === "rejected") return;
      const dy = touch.clientY - drag.y;
      const dx = Math.abs(touch.clientX - drag.x);
      if (drag.state === "pending") {
        // Upward or sideways movement belongs to scrolling, rails and swipe rows inside the body.
        if (dy < 0 || dx > dy) { if (dy < 0 || dx > sheetDragRecipe.activationDistance) drag.state = "rejected"; return; }
        // Hold the browser's pan from the first downward move so the pull is still cancelable once it activates.
        if (event.cancelable) event.preventDefault();
        if (dy < sheetDragRecipe.activationDistance) return;
        drag.state = "dragging";
      }
      if (event.cancelable) event.preventDefault();
      dragVelocity.add(touch.clientY, event.timeStamp);
      drag.offset = sheetDrag.move(Math.max(0, dy));
    };
    const onEnd = (event: TouchEvent) => {
      const current = drag;
      drag = null;
      if (current?.state !== "dragging") return;
      if (event.type === "touchcancel") { sheetDrag.settle(0); return; }
      finishDragRef.current(current.offset, event.timeStamp);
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
  }, [open, canSwipe, bodyElement, sheetDrag, dragVelocity]);
  const lifecycleRef = useRef(createSheetLifecycle(open));
  const previousOpenRef = useRef(open);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const dismissReasonRef = useRef<SheetDismissReason | undefined>(undefined);
  const dismissCompleteRef = useRef(onDismissComplete);
  dismissCompleteRef.current = onDismissComplete;
  const settleDismissRef = useRef<(reason: SheetDismissReason) => void>(() => undefined);
  settleDismissRef.current = (reason) => {
    const cycle = lifecycleRef.current.beginDismiss();
    if (cycle !== null && lifecycleRef.current.completeDismiss(cycle)) {
      dismissReasonRef.current = undefined;
      previousOpenRef.current = false;
      dismissCompleteRef.current?.({ reason });
    }
  };
  const triggerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const id = useId().replaceAll(":", "");
  const contentId = `${id}-sheet`;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const requestClose = (reason: SheetDismissReason) => {
    if (!lifecycleRef.current.requestClose(reason, busy, policy)) return false;
    dismissReasonRef.current = reason;
    changeOpen(false, { reason });
    return true;
  };
  useEffect(() => {
    if (open) {
      lifecycleRef.current.open();
      previousOpenRef.current = true;
      dismissReasonRef.current = undefined;
      return;
    }
    if (visible || !previousOpenRef.current) return;
    settleDismissRef.current(dismissReasonRef.current ?? "programmatic");
  }, [open, visible]);
  const judgedAsks = useRef(0);
  useEffect(() => {
    if (judgedAsks.current === asks) return;
    judgedAsks.current = asks;
    const velocity = releasedVelocity.current;
    releasedVelocity.current = null;
    if (!open) return;
    // Its owner refused the close: allow a later attempt, and bring a dragged sheet back from where the finger left it.
    lifecycleRef.current = createSheetLifecycle(true);
    dismissReasonRef.current = undefined;
    if (velocity !== null) sheetDrag.settle(velocity);
  }, [asks, open, sheetDrag]);
  const mountEpochRef = useRef(0);
  useEffect(() => {
    const epoch = mountEpochRef.current + 1;
    mountEpochRef.current = epoch;
    return () => {
      queueMicrotask(() => {
        // React StrictMode immediately runs the setup again after its probe
        // cleanup. A real unmount has no later epoch and is settled here,
        // after the portal and focus-lock cleanups have completed.
        if (mountEpochRef.current !== epoch || !visibleRef.current) return;
        settleDismissRef.current(dismissReasonRef.current ?? "programmatic");
      });
    };
  }, []);
  const focusLayer = useRef<ModalLayerRef["current"]>(null);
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

  const bodyRef = useRef<HTMLElement | null>(null);
  bodyRef.current = bodyElement;
  const footerRef = useRef<HTMLElement>(null);
  useContentBelow(bodyRef, footerRef, bodyElement !== null && Boolean(shown.footer));

  return (
    <>
      {trigger === undefined ? null : renderTrigger(
        trigger,
        triggerRef,
        open,
        contentId,
        "dialog",
        () => changeOpen(true, { reason: "trigger" }),
      )}
      {visible ? (
        <HjmPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
          <div
            ref={scrimRef}
            className="hjm-overlay hjm-sheet-positioner"
            data-kind="sheet"
            data-modal-priority={modalPriority}
            data-placement={placement}
            // Mirrors the content's detent so a `full` sheet can drop the positioner's top gutter (sheetRecipe.sizes.full).
            data-detent={activeDetent ?? (size === "auto" ? undefined : size)}
            data-state={open ? "open" : "closed"}
            style={{ zIndex: modalLayer }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                // Match Dialog: a real backdrop click must not undo return focus or
                // move focus to body when busy/outside-dismiss policy keeps the sheet open.
                event.preventDefault();
                requestClose("outside");
              }
            }}
          >
            <div
              ref={composeRefs(contentRef, forwardedRef, setMotionNode)}
              id={contentId}
              role="dialog"
              aria-modal={open || undefined}
              {...exitingProps(open)}
              aria-labelledby={titleId}
              aria-describedby={shown.description ? descriptionId : undefined}
              aria-busy={shown.busy || undefined}
              tabIndex={-1}
              className={classNames("hjm-sheet", className)}
              data-hjm-modal-content=""
              data-surface={surface === "elevated" ? "elevated" : undefined}
              data-material={renderSurface ? "product" : undefined}
              data-placement={placement}
              data-detent={activeDetent ?? (size === "auto" ? undefined : size)}
              data-has-footer={shown.footer ? true : undefined}
              data-state={shown.busy ? "busy" : "idle"}
              data-min-size={minSize}
              data-handle={(detents && detentLabels && activeDetent) || showHandle ? true : undefined}
              style={{
                "--hjm-sheet-handle-area": `${sheetRecipe.handle.areaHeight}px`,
                "--hjm-sheet-handle-gap": `${sheetRecipe.handle.contentGap}px`,
                ...(minSize ? { minBlockSize: `min(${sheetRecipe.minSizes[minSize] * 100}dvh, var(--hjm-sheet-max-height))` } : {}),
              } as CSSProperties}
            >
              {/* 2026-10-17 user decision: sheets show no visible title line. The title stays the dialog's
                  accessible name (aria-labelledby) and a screen-reader heading. */}
              {titleVisibility === "visible" ? null : <h2 id={titleId} className="hjm-visually-hidden">{shown.title}</h2>}
              {renderSurface ? <div aria-hidden="true" className="hjm-sheet__material">{renderSurface()}</div> : null}
              {/*
                The handle is a real control, not a drag-only affordance: a
                keyboard or switch user must be able to change the height too.
                Pointer ownership and gesture physics belong to this shared Sheet.
              */}
              <div className="hjm-sheet__drag" data-swipe={canSwipe || undefined}
                onPointerDown={(event) => {
                  if (!canSwipe || dragRef.current || event.button !== 0 || (event.target as HTMLElement).closest("a,input,textarea,select,.hjm-dialog__close")) return;
                  suppressDragClick.current = false;
                  dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false, offset: 0 };
                  dragVelocity.reset();
                  dragVelocity.add(event.clientY, event.timeStamp);
                  // Capture from the start so a release outside cannot strand ownership. Preserve the
                  // originating handle button as the click target for tap/keyboard/detent behavior.
                  ((event.target as HTMLElement).closest<HTMLElement>("button") ?? event.currentTarget).setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const drag = dragRef.current;
                  if (!canSwipe || !drag || drag.pointerId !== event.pointerId) return;
                  const dy = event.clientY - drag.y;
                  // Upward too: a sheet already at its height answers with resistance instead of nothing.
                  if (!drag.moved && (Math.abs(dy) < sheetDragRecipe.activationDistance || Math.abs(dy) <= Math.abs(event.clientX - drag.x))) return;
                  drag.moved = true;
                  dragVelocity.add(event.clientY, event.timeStamp);
                  drag.offset = sheetDrag.move(dy);
                }}
                onPointerUp={(event) => {
                  const drag = dragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  dragRef.current = null;
                  suppressDragClick.current = drag.moved;
                  if (!drag.moved) return;
                  if (canSwipe) drag.offset = sheetDrag.move(event.clientY - drag.y);
                  if (canSwipe) finishDrag(drag.offset, event.timeStamp);
                  else sheetDrag.settle(0);
                }}
                onPointerCancel={(event) => cancelDrag(event.pointerId)}
                onLostPointerCapture={(event) => cancelDrag(event.pointerId)}
                onClickCapture={(event) => {
                  // The browser emits click after a released drag; it must not turn a short drag into a close.
                  if (!suppressDragClick.current || event.detail === 0) return;
                  suppressDragClick.current = false;
                  event.preventDefault();
                  event.stopPropagation();
                }}
              >
              {detents && detentLabels && activeDetent ? (
                <div className="hjm-sheet__handle-row">
                  <button
                    type="button"
                    className="hjm-sheet__handle"
                    aria-label={
                      resolveNextSheetDetent(detents, activeDetent, "expand") === null
                        ? detentLabels.collapse
                        : detentLabels.expand
                    }
                    onClick={() => {
                      const expand = resolveNextSheetDetent(detents, activeDetent, "expand");
                      const next = expand ?? resolveNextSheetDetent(detents, activeDetent, "collapse");
                      if (next !== null) onDetentChange?.(next);
                    }}
                  >
                    <span aria-hidden="true" className="hjm-sheet__handle-bar" />
                  </button>
                </div>
              ) : showHandle ? (
                // Keep one close command: an explicit × owns it; otherwise the handle supports keyboard and switch users.
                <div className="hjm-sheet__handle-row">
                  {closeVisible ? (
                    <div className="hjm-sheet__handle" aria-hidden="true">
                      <span className="hjm-sheet__handle-bar" />
                    </div>
                  ) : (
                    <button type="button" className="hjm-sheet__handle" aria-label={closeLabel} disabled={closeBlocked} onClick={() => requestClose("close-action")}>
                      <span aria-hidden="true" className="hjm-sheet__handle-bar" />
                    </button>
                  )}
                </div>
              ) : null}
              {/* The action-sheet title comes first under the handle, then the header row's description and ×. */}
              {titleVisibility === "visible" && !titleInHeaderRow ? <h2 id={titleId} className="hjm-sheet__title">{shown.title}</h2> : null}
              {shown.description || (policy.dismissible && closeVisible) ? <header className="hjm-sheet__header">
                {titleInHeaderRow ? <h2 id={titleId} className="hjm-sheet__title">{shown.title}</h2> : null}
                {shown.description ? <div><p id={descriptionId} className="hjm-sheet__description">{shown.description}</p></div> : null}
                {policy.dismissible && closeVisible ? (
                  <button
                    type="button"
                    className="hjm-dialog__close"
                    aria-label={closeLabel}
                    disabled={shown.busy && !policy.dismissWhileBusy}
                    onClick={() => requestClose("close-action")}
                  >
                    <LucideGlyph node={X} />
                  </button>
                ) : null}
              </header> : null}
              </div>
              {shown.children ? <div ref={setBodyElement} className="hjm-sheet__body"><ScreenFooterContext.Provider value={null}><InitialFocusProvider scope={focusScope}>{shown.children}</InitialFocusProvider></ScreenFooterContext.Provider></div> : null}
              {/* The Sheet owns the footer inset. A nested BottomCTA must not draw a second bar (Choose Window, 2026-10-20). */}
              {shown.footer ? <footer ref={footerRef} className="hjm-sheet__footer" style={{ "--hjm-bottom-cta-fade": `${bottomCtaRecipe.fade.height}px` } as CSSProperties}><ScreenFooterContext.Provider value={{ bottomPadding: placement === "bottom" ? "calc(var(--hjm-space-sm) + env(safe-area-inset-bottom, 0px))" : "var(--hjm-space-sm)" }}><ButtonSizeContext.Provider value={sheetRecipe.footer.button.size}><InitialFocusProvider scope={focusScope}>{shown.footer}</InitialFocusProvider></ButtonSizeContext.Provider></ScreenFooterContext.Provider></footer> : null}
            </div>
          </div>
        </HjmPortal>
      ) : null}
    </>
  );
});

export type TooltipProps = OpenState<TooltipOpenChangeDetails> &
  Readonly<{
    trigger: OverlayTrigger;
    content: string;
    placement?: TooltipPlacement;
    align?: TooltipAlign;
    pointerOpenDelayMs?: number;
    focusOpenDelayMs?: number;
    portalContainer?: HTMLElement;
    className?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const Tooltip = forwardRef<HTMLSpanElement, TooltipProps>(function Tooltip(
  {
    trigger,
    content,
    placement,
    align,
    pointerOpenDelayMs = tooltipBehaviorDefaults.pointerOpenDelayMs,
    focusOpenDelayMs = tooltipBehaviorDefaults.focusOpenDelayMs,
    portalContainer,
    open: openProp,
    defaultOpen,
    onOpenChange,
    className,
    layoutStyle,
  },
  ref,
) {
  const theme = useOptionalHjmTheme();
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
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const suppressedRef = useRef(false);
  const touchTapRef = useRef<{ wasVisible: boolean } | null>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const [tooltipNode, setTooltipNode] = useState<HTMLSpanElement | null>(null);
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
    if (timerRef.current !== undefined) clearTimeout(timerRef.current);
    timerRef.current = undefined;
  };
  useEffect(() => clearTimer, []);
  const schedule = (
    nextOpen: boolean,
    delay: number,
    detail: TooltipOpenChangeDetails,
  ) => {
    clearTimer();
    if (nextOpen && suppressedRef.current) return;
    if (delay <= 0) {
      if (nextOpen) activateTooltip?.(id);
      changeOpen(nextOpen, detail);
      return;
    }
    timerRef.current = setTimeout(() => {
      if (nextOpen) activateTooltip?.(id);
      changeOpen(nextOpen, detail);
    }, delay);
  };
  useEffect(() => {
    if (open) activateTooltip?.(id);
    else deactivateTooltip?.(id);
  }, [activateTooltip, deactivateTooltip, id, open]);
  useEffect(() => {
    if (
      open &&
      activeTooltipId !== null &&
      activeTooltipId !== id
    ) {
      clearTimer();
      changeOpen(false, { reason: "another-tooltip" });
    }
  }, [activeTooltipId, changeOpen, id, open]);
  useEffect(
    () => () => deactivateTooltip?.(id),
    [deactivateTooltip, id],
  );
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
      if (event.pointerType === "touch") return;
      schedule(
        true,
        shouldSkipTooltipDelay?.() ? 0 : pointerOpenDelayMs,
        { reason: "pointer" },
      );
    },
    onPointerLeave: (event) => {
      triggerProps.onPointerLeave?.(event);
      if (event.pointerType === "touch") return;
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
      if (event.defaultPrevented) return;
      // Touch has no hover, so a tap is the only way to show the hint. The tap's
      // own focus already opened it; closing here (the mouse/keyboard path) made it
      // flash for 1ms (2026-09-30 audit WR-0930-1). A second tap closes instead.
      if (touchTap !== null && !touchTap.wasVisible) {
        if (!visible) schedule(true, 0, { reason: "pointer" });
        return;
      }
      if (visible) changeOpen(false, { reason: "trigger-activation" });
    },
  });
  useEffect(() => {
    if (!visible) return;
    // Tap-opened tooltips have no pointer-leave; an outside press dismisses them.
    // Mobile Safari does not focus buttons on tap, so blur alone is not enough.
    const onOutsidePress = (event: PointerEvent) => {
      if (
        containsEventTarget(triggerRef.current, event.target) ||
        containsEventTarget(tooltipNode, event.target)
      ) return;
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
  const { visible: mounted, setNode: setMotionNode } = useOverlayMotion(visible, {
    kind: "tooltip", reduced: theme?.environment.reducedMotion, ready: popupPosition.style.visibility === "visible",
  });
  const setTooltipRef = useCallback((node: HTMLSpanElement | null) => {
    setTooltipNode(node);
    setMotionNode(node);
  }, [setMotionNode]);

  return (
    <span
      ref={ref}
      style={layoutStyle}
      className={classNames("hjm-tooltip", className)}
      data-placement={descriptor.placement}
      data-align={descriptor.align}
      data-state={visible ? "open" : "closed"}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") clearTimer();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "touch") return;
        suppressedRef.current = false;
        if (containsEventTarget(tooltipNode, event.relatedTarget)) {
          clearTimer();
          return;
        }
        schedule(false, 0, { reason: "pointer-leave" });
      }}
    >
      {renderedTrigger}
      {mounted ? (
        <AnchoredPortal
          anchorRef={triggerRef}
          ssrFallback="inline"
          {...(portalContainer === undefined ? {} : { container: portalContainer })}
        >
          <span
            ref={setTooltipRef}
            id={id}
            role="tooltip"
            {...exitingProps(visible)}
            className="hjm-tooltip__content"
            data-placement={popupPosition.placement}
            data-align={popupPosition.align}
            // The positioner's inline maxWidth (space left in the viewport) would override the stylesheet cap,
            // so tooltipRecipe.content.maxWidth (280) is applied here too (2026-10-06; Web had grown to 320).
            style={{
              ...popupPosition.style,
              maxWidth: typeof popupPosition.style.maxWidth === "number"
                ? Math.min(popupPosition.style.maxWidth, tooltipRecipe.content.maxWidth)
                : tooltipRecipe.content.maxWidth,
            }}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") clearTimer();
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "touch") return;
              suppressedRef.current = false;
              if (containsEventTarget(triggerRef.current, event.relatedTarget)) {
                clearTimer();
                return;
              }
              schedule(false, 0, { reason: "pointer-leave" });
            }}
          >
            {descriptor.content}
          </span>
        </AnchoredPortal>
      ) : null}
    </span>
  );
});

export type MenuItem = Readonly<{
  id: string;
  label: ReactNode;
  /** Required for typeahead when label is not plain text. */
  textValue?: string;
  description?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  tone?: MenuItemTone;
  disabled?: boolean;
}>;

export type MenuSection = Omit<MenuSectionDescriptor<string, string>, "items"> &
  Readonly<{ items: readonly MenuItem[] }>;

export type MenuOpenChangeReason =
  | "trigger"
  | "selection"
  | "escape"
  | "outside"
  | "tab"
  | "programmatic";

export type MenuAsyncState =
  | Readonly<{ status: "idle" }>
  | Readonly<{
      status: "loading" | "loadingMore" | "empty" | "error";
      message: ReactNode;
    }>;

type MenuActionSelection = Readonly<{
  selectionMode?: "action";
  value?: never;
  defaultValue?: never;
  onValueChange?: never;
}>;

type MenuSingleSelection =
  | Readonly<{
      selectionMode: "single";
      value: string | null;
      defaultValue?: never;
      onValueChange(value: string): void;
    }>
  | Readonly<{
      selectionMode: "single";
      value?: never;
      defaultValue?: string | null;
      onValueChange?: (value: string) => void;
    }>;

type MenuMultipleSelection =
  | Readonly<{
      selectionMode: "multiple";
      value: ReadonlySet<string>;
      defaultValue?: never;
      onValueChange(value: ReadonlySet<string>): void;
    }>
  | Readonly<{
      selectionMode: "multiple";
      value?: never;
      defaultValue?: ReadonlySet<string>;
      onValueChange?: (value: ReadonlySet<string>) => void;
    }>;

type MenuSourceProps =
  | Readonly<{
      items: readonly MenuItem[];
      sections?: never;
    }>
  | Readonly<{
      items?: never;
      sections: readonly MenuSection[];
    }>;

type MenuBaseProps = Readonly<{
  trigger: OverlayTrigger;
  label: string;
  density?: MenuDensity;
  presentation?: MenuPresentation;
  /** Required for grouped/bottom; accessible and visible dismiss label. */
  dismissLabel?: string;
  title?: string;
  description?: string;
  /** Modal menus may put the close command beside a compact heading. */
  dismissPlacement?: "header" | "footer" | "none";
  /** Logical alignment against the trigger; automatically mirrors in RTL. */
  align?: "start" | "end";
  disabled?: boolean;
  asyncState?: MenuAsyncState;
  onAction?: (id: string) => void;
  /** Runs only once the owner actually closes the menu. */
  onActionAfterDismiss?: (id: string) => void;
  portalContainer?: HTMLElement;
  className?: string;
  /** Canonical layout-only placement on the in-flow wrapper around the trigger; the popup stays anchored. */
  layoutStyle?: HjmCompositionStyleProp;
}> & MenuSourceProps;

export type MenuProps = OpenState<Readonly<{ reason: MenuOpenChangeReason }>> &
  MenuBaseProps &
  (MenuActionSelection | MenuSingleSelection | MenuMultipleSelection);

function menuTextValue(item: MenuItem): string {
  const value = item.textValue ?? (typeof item.label === "string" ? item.label : undefined);
  if (value === undefined || value.trim().length === 0) {
    throw new TypeError(`Menu item ${item.id} needs textValue for typeahead`);
  }
  return value.trim();
}

function validateMenuItems(
  items: readonly MenuItem[],
  sections: readonly MenuSection[] | undefined,
  asyncState: MenuAsyncState,
): void {
  if (items.length === 0 && (asyncState.status === "idle" || asyncState.status === "loadingMore")) {
    throw new TypeError("Menu requires at least one item");
  }
  const ids = new Set<string>();
  for (const item of items) {
    if (item.id.trim().length === 0) throw new TypeError("Menu item id must not be empty");
    if (ids.has(item.id)) throw new TypeError(`Duplicate Menu item id: ${item.id}`);
    ids.add(item.id);
    menuTextValue(item);
  }
  if (sections !== undefined) {
    const sectionIds = new Set<string>();
    for (const section of sections) {
      if (section.id.trim().length === 0) throw new TypeError("Menu section id must not be empty");
      if (sectionIds.has(section.id)) throw new TypeError(`Duplicate Menu section id: ${section.id}`);
      sectionIds.add(section.id);
      if (section.items.length === 0) throw new TypeError(`Menu section ${section.id} must not be empty`);
      if ((section.label?.trim().length ?? 0) === 0 &&
        (section.accessibilityLabel?.trim().length ?? 0) === 0) {
        throw new TypeError(`Menu section ${section.id} needs a label or accessibilityLabel`);
      }
    }
  }
  if (
    (asyncState.status === "idle" || asyncState.status === "loadingMore") &&
    !items.some((item) => !item.disabled)
  ) {
    throw new TypeError("Menu requires at least one enabled item");
  }
}

export const Menu = forwardRef<HTMLDivElement, MenuProps>(function Menu(props, ref) {
  // Unconditional: `??` on the hook call would break the rules of hooks.
  const densityDefault = useHjmDensityDefault({
    comfortable: menuRecipe.defaults.density,
    compact: "compact",
  });
  const {
    trigger,
    label,
    density: densityProp,
    presentation = "anchored",
    dismissLabel,
    title,
    description,
    dismissPlacement = "footer",
    align = "start",
    disabled = false,
    asyncState = { status: "idle" },
    onAction,
    onActionAfterDismiss,
    portalContainer,
    open: openProp,
    defaultOpen,
    onOpenChange,
    className,
    layoutStyle,
  } = props;
  const density = densityProp ?? densityDefault;
  if (presentation !== "anchored" && !dismissLabel?.trim()) throw new TypeError("Modal Menu requires dismissLabel");
  const sections = props.sections;
  const items = sections === undefined ? props.items : sections.flatMap((section) => section.items);
  if (label.trim().length === 0) throw new TypeError("Menu label must not be empty");
  validateMenuItems(items, sections, asyncState);
  const selectionMode = props.selectionMode ?? "action";
  const [open, changeOpen] = useOpenState({
    ...(openProp === undefined ? {} : { open: openProp }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  });
  // The item the roving focus is on, by id: items may come and go around it while the menu is open. `null` is a menu just
  // opened, which starts at its first or last item, whenever that item appears.
  const [roving, setRoving] = useState<Readonly<{ id: string | null; entry: "first" | "last" }>>({ id: null, entry: "first" });
  const singleSelection = selectionMode === "single"
    ? (props as MenuSingleSelection)
    : undefined;
  const multipleSelection = selectionMode === "multiple"
    ? (props as MenuMultipleSelection)
    : undefined;
  const [singleValue, setSingleValue] = useControllableState<string | null>({
    ...(singleSelection?.value !== undefined
      ? { value: singleSelection.value }
      : {}),
    defaultValue: singleSelection?.defaultValue ?? null,
    ...(singleSelection?.onValueChange !== undefined
      ? {
          onChange: (next: string | null) => {
            if (next !== null) singleSelection.onValueChange?.(next);
          },
        }
      : {}),
  });
  const [multipleValue, setMultipleValue] = useControllableState<ReadonlySet<string>>({
    ...(multipleSelection?.value !== undefined
      ? { value: multipleSelection.value }
      : {}),
    defaultValue: multipleSelection?.defaultValue ?? new Set<string>(),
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
      if (!knownIds.has(selectedId)) throw new RangeError(`Unknown Menu multiple value: ${selectedId}`);
    }
  }
  useEffect(trackPointerTravel, []);
  const triggerRef = useRef<HTMLElement>(null);
  const itemRefs = useRef(new Map<string, HTMLButtonElement>());
  /** Item ids in the order of the last commit, to find the neighbour of an item that is gone. */
  const orderRef = useRef<readonly string[]>([]);
  /** The panel is open and nothing in it has been focused yet (an anchored panel is hidden until it is placed). */
  const enteringRef = useRef(true);
  /** Where the menu put focus itself for want of an item; the reader's own move clears it. */
  const parkedRef = useRef<HTMLElement | null>(null);
  const focusOnItemRef = useRef(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentNode, setContentNode] = useState<HTMLDivElement | null>(null);
  const restoreFocusRef = useRef(false);
  const afterDismissIdRef = useRef<string | undefined>(undefined);
  const leavingRef = useRef(false);
  const typeaheadRef = useRef({ value: "", time: 0 });
  const id = `${useId().replaceAll(":", "")}-menu`;
  // menuRecipe offset/edge padding (2026-10-06 follow-up; helper default edge padding was 16).
  const popupPosition = useAnchoredPopup(triggerRef, presentation === "anchored" ? contentNode : null, {
    align, gap: menuRecipe.sideOffset, viewportPadding: menuRecipe.collisionPadding, zIndex: layer.dropdown,
  });
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, {
    kind: presentation === "bottom" ? "sheet" : presentation === "grouped" ? "dialog" : "menu",
    reduced: theme?.environment.reducedMotion,
    ready: presentation !== "anchored" || popupPosition.style.visibility === "visible",
  });
  const setMenuContentRef = useCallback((node: HTMLDivElement | null) => {
    if (node) setPopupOrigin(node, () => triggerRef.current);
    contentRef.current = node;
    setContentNode(node);
    setMotionNode(node);
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }, [ref, setMotionNode]);

  // The chosen action waits for the exit: it may open a Dialog or leave the page. Reopening ends that wait too, so a
  // choice is never dropped.
  useEffect(() => {
    const leaving = !open && contentNode !== null;
    const reopened = open && leavingRef.current;
    leavingRef.current = leaving;
    if (leaving || (open && !reopened)) return;
    const completedId = afterDismissIdRef.current;
    if (completedId === undefined) return;
    afterDismissIdRef.current = undefined;
    queueMicrotask(() => onActionAfterDismiss?.(completedId));
  }, [contentNode, onActionAfterDismiss, open]);

  const itemIsDisabled = (item: MenuItem) =>
    disabled || asyncState.status === "loading" || Boolean(item.disabled);
  const showItems = asyncState.status !== "empty" && asyncState.status !== "error";
  const hasLeading = items.some((item) => Boolean(item.leading));
  const canFocus = (item: MenuItem | undefined) => item !== undefined && showItems && !itemIsDisabled(item);
  const firstEnabled = () => items.findIndex(canFocus);
  const lastEnabled = () => {
    for (let index = items.length - 1; index >= 0; index -= 1) {
      if (canFocus(items[index])) return index;
    }
    return -1;
  };
  const indexOfRoving = () => {
    const at = items.findIndex((item) => item.id === roving.id);
    if (canFocus(items[at])) return at;
    // A disabled item still has its neighbours in the list; one that is gone had them in the last commit.
    const order = at < 0 ? orderRef.current : items.map((item) => item.id);
    const was = roving.id === null ? -1 : order.indexOf(roving.id);
    for (let distance = 1; was >= 0 && distance < order.length; distance += 1) {
      for (const id of [order[was + distance], order[was - distance]]) {
        const near = id === undefined ? -1 : items.findIndex((item) => item.id === id);
        if (canFocus(items[near])) return near;
      }
    }
    return roving.entry === "last" ? lastEnabled() : firstEnabled();
  };
  const focusIndex = indexOfRoving();
  const focusId = items[focusIndex]?.id ?? null;
  // Without dependencies: what it repairs (an item removed, disabled or moved to another section with the focus on it, a
  // panel that has just become visible) has no single value to depend on. It moves focus in those cases only.
  useEffect(() => {
    if (!open) {
      enteringRef.current = true;
      parkedRef.current = null;
      focusOnItemRef.current = false;
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        queueMicrotask(() => triggerRef.current?.focus());
      }
      return;
    }
    const panel = contentRef.current;
    if (!panel) return;
    if (focusId !== null) {
      orderRef.current = items.map((item) => item.id);
      if (roving.id !== focusId) setRoving({ ...roving, id: focusId });
    }
    const focused = document.activeElement;
    // Chrome drops the focus of a removed or disabled button to the body, other engines leave it on the disabled one.
    const lost = focusOnItemRef.current &&
      (focused === null || focused === document.body || (focused instanceof HTMLButtonElement && focused.disabled && panel.contains(focused)));
    const parked = parkedRef.current !== null && (focused === parkedRef.current || (!parkedRef.current.isConnected && focused === document.body));
    if (!enteringRef.current && !lost && !parked) return;
    const item = focusId === null ? undefined : itemRefs.current.get(focusId);
    if (item) {
      item.focus();
      if (document.activeElement !== item) return;
      parkedRef.current = null;
    } else {
      if (parked && focused === parkedRef.current) return;
      const rest = enteringRef.current && presentation !== "anchored" ? getFocusable(panel)[0] ?? panel : panel;
      rest.focus();
      if (document.activeElement !== rest) return;
      parkedRef.current = rest;
      focusOnItemRef.current = false;
    }
    enteringRef.current = false;
  });

  const focusAt = (index: number) => {
    const item = items[index];
    if (!item) return;
    setRoving((current) => ({ ...current, id: item.id }));
    itemRefs.current.get(item.id)?.focus();
  };
  /** Focusing the item that has the focus scrolls nothing, yet the reader may have scrolled it away since. */
  const focusByKey = (index: number) => {
    focusAt(index);
    const row = document.activeElement;
    const viewport = row?.closest<HTMLElement>(".hjm-menu__viewport");
    if (!row || !viewport || !contentRef.current?.contains(row)) return;
    // The bottom panel scrolls its list, the others scroll whole.
    revealRow(/auto|scroll/.test(getComputedStyle(viewport).overflowY) ? viewport : contentRef.current, row);
  };
  const moveFocus = (step: 1 | -1) => {
    // From the close button or the panel itself the list is entered at its near end, not one past the roving item.
    const from = items.findIndex((item) => itemRefs.current.get(item.id) === document.activeElement);
    if (from < 0) {
      focusByKey(step === 1 ? firstEnabled() : lastEnabled());
      return;
    }
    for (let offset = 1; offset <= items.length; offset += 1) {
      const next = (from + step * offset + items.length) % items.length;
      if (canFocus(items[next])) {
        focusByKey(next);
        return;
      }
    }
  };
  const close = (reason: MenuOpenChangeReason, restore: boolean) => {
    if (restore) restoreFocusRef.current = true;
    changeOpen(false, { reason });
  };
  const openMenu = (focus: "first" | "last" = "first") => {
    if (disabled) return;
    setRoving({ id: null, entry: focus });
    changeOpen(true, { reason: "trigger" });
  };

  const itemSelected = (id: string) =>
    selectionMode === "single"
      ? singleValue === id
      : selectionMode === "multiple"
        ? multipleValue.has(id)
        : false;

  const activateItem = (item: MenuItem, index: number) => {
    if (itemIsDisabled(item)) return;
    onAction?.(item.id);
    if (selectionMode === "multiple") {
      const next = new Set(multipleValue);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      setMultipleValue(next);
      focusAt(index);
      return;
    }
    if (selectionMode === "single") setSingleValue(item.id);
    afterDismissIdRef.current = item.id;
    close("selection", true);
  };

  const runTypeahead = (key: string) => {
    const result = resolveMenuTypeahead(
      items.map((item) => ({ textValue: menuTextValue(item), disabled: !canFocus(item) })),
      focusIndex, key, typeaheadRef.current, Date.now(),
    );
    typeaheadRef.current = result.state;
    if (result.index !== undefined) focusByKey(result.index);
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !wrapperRef.current?.contains(event.target) &&
        !contentRef.current?.contains(event.target)
      ) {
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
      if (event.defaultPrevented || triggerProps.disabled || disabled) return;
      if (open) close("trigger", false);
      else openMenu();
    },
    onKeyDown: (event) => {
      triggerProps.onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key.startsWith("Arrow") && isBrowserChord(event) && !isDropDownChord(event)) return;
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMenu("first");
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        openMenu("last");
      } else if (event.key === "Escape" && open) {
        // Focus is still here until the panel is placed.
        event.preventDefault();
        close("escape", true);
      }
    },
  });

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // An arrow with no item to go to moves nothing, so only a move of focus (onFocus) or Tab ends the parked place.
    if (event.key === "Tab") parkedRef.current = null;
    if (event.key !== "Tab" && event.key !== "Escape" && isBrowserChord(event)) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusByKey(firstEnabled());
    } else if (event.key === "End") {
      event.preventDefault();
      focusByKey(lastEnabled());
    } else if (event.key === "Escape") {
      event.preventDefault();
      close("escape", true);
    } else if (event.key === "Tab" && presentation === "anchored") {
      // The panel is portalled to the end of the page; the browser takes the step from the trigger instead, as in Menubar.
      // A modal at its last or first stop has already taken it.
      if (!event.defaultPrevented) triggerRef.current?.focus();
      close("tab", false);
    } else if (event.key.length === 1 && event.key !== " ") {
      event.preventDefault();
      runTypeahead(event.key);
    }
  };

  useModalFocus({ active: open && presentation !== "anchored", contentRef,
    fallbackReturnRef: triggerRef, onEscape: () => close("escape", true),
    // A menu opens on its item. The modal default is the first control, which is the close button when that is in the
    // header; it stays the answer when no item can take focus (loading, empty, error).
    resolveInitialFocus: () => {
      return focusId === null ? parkedRef.current : itemRefs.current.get(focusId) ?? null;
    } });

  const hasHeading = presentation !== "anchored" && Boolean(title || description);
  // Without a header close the bottom panel is only the frame around the list and its close button. Everything the menu
  // says stands on the list's card: a heading left on the frame was drawn on the scrim (2026-12-24, 2.50:1).
  const cardIsPlate = presentation === "bottom" && dismissPlacement !== "header";
  const list = (
          <>
            {presentation !== "anchored" && (hasHeading || dismissPlacement === "header") ? (
              <div className="hjm-menu__header">
                <div className="hjm-menu__heading">
                  {title ? <div id={`${id}-title`} className="hjm-menu__title">{title}</div> : null}
                  {description ? <div id={`${id}-description`} className="hjm-menu__subtitle">{description}</div> : null}
                </div>
                {dismissPlacement === "header" ? <button type="button" className="hjm-dialog__close" aria-label={dismissLabel} onClick={() => close("programmatic", true)}><LucideGlyph node={X} /></button> : null}
              </div>
            ) : null}
            {asyncState.status !== "idle" ? (
              <div
                className="hjm-menu__state-message"
                role={asyncState.status === "error" ? "alert" : "status"}
              >
                {asyncState.message}
              </div>
            ) : null}
            <div className="hjm-menu__viewport">
            {showItems ? (sections === undefined ? items.map((item, index) => {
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
              return (
                <div key={section.id} className="hjm-menu__section-boundary">
                  {sectionIndex > 0 ? <div role="separator" className="hjm-menu__separator" /> : null}
                  <div
                    role="group"
                    aria-labelledby={section.label ? sectionLabelId : undefined}
                    aria-label={section.label ? undefined : section.accessibilityLabel}
                    className="hjm-menu__section"
                  >
                    {section.label ? (
                      <div id={sectionLabelId} className="hjm-menu__section-label">
                        {section.label}
                      </div>
                    ) : null}
                    {section.items.map((item, itemIndex) => {
                      const index = firstIndex + itemIndex;
                      const selected = itemSelected(item.id);
                      const itemDisabled = itemIsDisabled(item);
                      const role = selectionMode === "single"
                        ? "menuitemradio"
                        : selectionMode === "multiple"
                          ? "menuitemcheckbox"
                          : "menuitem";
                      return renderMenuItem(item, index, role, selected, itemDisabled);
                    })}
                  </div>
                </div>
              );
            })) : null}
            </div>
          </>
  );

  const content = (
          <div
            ref={setMenuContentRef}
            id={id}
            role="menu"
            {...(hasHeading && title ? { "aria-labelledby": `${id}-title` } : { "aria-label": label })}
            aria-describedby={hasHeading && description ? `${id}-description` : undefined}
            {...exitingProps(open)}
            className={classNames("hjm-menu__content", className)}
            data-presentation={presentation}
            data-dismiss-placement={dismissPlacement}
            data-density={density}
            data-async-state={asyncState.status}
            data-placement={popupPosition.placement}
            data-align={popupPosition.align}
            aria-busy={
              asyncState.status === "loading" || asyncState.status === "loadingMore" || undefined
            }
            style={presentation === "anchored" ? popupPosition.style : undefined}
            tabIndex={-1}
            onKeyDown={handleMenuKeyDown}
            onPointerDown={() => { parkedRef.current = null; }}
            onFocus={(event) => {
              if (event.target !== parkedRef.current) parkedRef.current = null;
              if (!event.target.classList.contains("hjm-menu__item")) focusOnItemRef.current = false;
            }}
          >
            {cardIsPlate ? <div className="hjm-menu__card" data-titled={hasHeading || undefined}>{list}</div> : list}
            {presentation !== "anchored" && dismissPlacement === "footer" ? <Button tone="secondary" role="menuitem" onClick={() => close("programmatic", true)}>{dismissLabel}</Button> : null}
          </div>
  );
  return (
    <span ref={wrapperRef} className="hjm-menu" style={layoutStyle} data-state={open ? "open" : "closed"}>
      {renderedTrigger}
      {visible ? presentation === "anchored" ? (
        <AnchoredPortal anchorRef={triggerRef} ssrFallback="inline"
          {...(portalContainer === undefined ? {} : { container: portalContainer })}>
          {content}
        </AnchoredPortal>
      ) : (
        <HjmPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
          <div ref={scrimRef} className="hjm-overlay hjm-menu-positioner" data-state={open ? "open" : "closed"} data-presentation={presentation} style={{ zIndex: getModalLayer(0) }}
            onPointerDown={event => { if (event.target === event.currentTarget) close("outside", true); }}>
            {content}
          </div>
        </HjmPortal>
      ) : null}
    </span>
  );

  function renderMenuItem(
    item: MenuItem,
    index: number,
    role: "menuitem" | "menuitemradio" | "menuitemcheckbox",
    selected: boolean,
    itemDisabled: boolean,
  ) {
    return (
      <button
        key={item.id}
        ref={(node) => {
          if (node) itemRefs.current.set(item.id, node);
          else itemRefs.current.delete(item.id);
        }}
        type="button"
        role={role}
        aria-checked={selectionMode === "action" ? undefined : selected}
        // Shared selection treatments (selectionTreatmentContract): a chosen item is the trailing check only (as
        // Native), and the roving focus / hover position (`data-active`) draws the brand inset ring.
        className="hjm-menu__item hjm-selection-row"
        data-tone={item.tone ?? menuRecipe.defaults.itemTone}
        data-state={itemDisabled ? "disabled" : selected ? "selected" : "idle"}
        data-focus={index === focusIndex || undefined}
        data-active={index === focusIndex || undefined}
        disabled={itemDisabled}
        tabIndex={!itemDisabled && index === focusIndex ? 0 : -1}
        onFocus={() => {
          focusOnItemRef.current = true;
          setRoving((current) => current.id === item.id ? current : { ...current, id: item.id });
        }}
        // The pointed item takes the one active place, as in Select; hover alone drew a second ring beside the first item's
        // (2026-12-24). A leaving menu no longer takes focus from its trigger.
        onMouseMove={(event) => {
          if (pointerTravelled(event) && open && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
        }}
        onClick={() => activateItem(item, index)}
      >
        {/* The triangle only fills the column of a danger item without a glyph; it never opens the column (menuRecipe.dangerIndicator). */}
        {hasLeading ? (
          <span className="hjm-menu__leading" aria-hidden="true">
            {item.leading || (item.tone === "danger" ? <LucideGlyph node={TriangleAlert} size={glyph[menuRecipe.dangerIndicator.glyph]} /> : null)}
          </span>
        ) : null}
        <span className="hjm-menu__copy">
          <span>{item.label}</span>
          {item.description ? <span className="hjm-menu__description">{item.description}</span> : null}
        </span>
        {item.trailing ? <span className="hjm-menu__trailing">{item.trailing}</span> : null}
        {/* Every item of a selectable menu keeps the check's box, so choosing never shifts a label or trailing value. */}
        {selectionMode === "action" ? null : <ChosenMark selected={selected} />}
      </button>
    );
  }
});

export type ImmersiveOverlayOpenChangeReason = "exit-action" | "escape";

// No `layoutStyle`: a viewport-filling modal layer; there is no in-flow root to place.
export type ImmersiveOverlayProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean, detail: Readonly<{ reason: ImmersiveOverlayOpenChangeReason }>) => void;
  /** Localized accessible name of the presentation. */
  label: string;
  /** Localized visible label of the exit action. */
  exitLabel: string;
  /** Product-drawn stage filling the viewport edge to edge above the control bar. */
  children: ReactNode;
  /** Tool actions placed before the exit action (pause, rotate). */
  tools?: ReactNode;
  /** Status copy above the action row (keep-awake state, a notice). */
  status?: ReactNode;
  /** Defaults to the exit action. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** Higher-priority modals remain interactive above later lower-priority modals. */
  modalPriority?: number;
  portalContainer?: HTMLElement;
  className?: string;
}>;

/**
 * Edge-to-edge presentation (Dialog companion): no card, scrim or header, on the shared modal stack with its focus
 * trap, Escape dismissal, background isolation and focus return. The browser Fullscreen API is deliberately not
 * requested: it needs a fresh user activation, its Escape exits fullscreen before the page sees the key (leaving the
 * overlay open in a window), and iOS Safari does not grant it to elements.
 */
export const ImmersiveOverlay = forwardRef<HTMLDivElement, ImmersiveOverlayProps>(function ImmersiveOverlay(
  { open, onOpenChange, label, exitLabel, children, tools, status, initialFocusRef, returnFocusRef, modalPriority = 0, portalContainer, className },
  forwardedRef,
) {
  const contentRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const focusLayer = useRef<ModalLayerRef["current"]>(null);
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
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode, scrimRef } = useOverlayMotion(open, { kind: "fade", reduced: theme?.environment.reducedMotion });
  const shown = useRetained(open, { children, tools, status });
  const { controls } = dialogRecipe.immersive;
  if (!visible) return null;
  return (
    <HjmPortal {...(portalContainer === undefined ? {} : { container: portalContainer })}>
      <div ref={scrimRef} className="hjm-overlay hjm-immersive-positioner" data-kind="immersive" data-modal-priority={modalPriority} data-state={open ? "open" : "closed"} style={{ zIndex: getModalLayer(modalPriority) }}>
        <div
          ref={composeRefs(contentRef, forwardedRef, setMotionNode)}
          role="dialog"
          aria-modal={open || undefined}
          {...exitingProps(open)}
          aria-label={label}
          tabIndex={-1}
          className={classNames("hjm-immersive", className)}
          data-hjm-modal-content=""
          style={{
            "--hjm-immersive-padding": `${controls.padding}px`,
            "--hjm-immersive-gap": `${controls.gap}px`,
            "--hjm-immersive-action-gap": `${controls.actionGap}px`,
          } as React.CSSProperties}
        >
          <div className="hjm-immersive__stage"><InitialFocusProvider scope={focusScope}>{shown.children}</InitialFocusProvider></div>
          <div className="hjm-immersive__controls">
            {shown.status ? <div className="hjm-immersive__status">{shown.status}</div> : null}
            <div className="hjm-immersive__actions">
              {shown.tools}
              <Button ref={exitRef} size="large" layoutStyle={{ flex: 1 }} onClick={() => onOpenChange(false, { reason: "exit-action" })}>{exitLabel}</Button>
            </div>
          </div>
        </div>
      </div>
    </HjmPortal>
  );
});

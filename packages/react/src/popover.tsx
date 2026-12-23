"use client";

import { cloneElement, createContext, forwardRef, useCallback, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { canDismissPopover, popoverBehaviorDefaults, popoverHoverDelay, popoverRecipe, resolvePopoverDescriptor, validatePopoverOpenState, type PopoverDescriptor, type PopoverDismissPolicy, type PopoverDismissReason, type PopoverOpenChangeDetails, type PopoverOpenOn, type PopoverOpenState } from "@hjmds/design-contracts/components/popover";
import { layer } from "@hjmds/design-contracts/foundations";
import type { TransitionRect } from "@hjmds/design-contracts/content-transition";
import { listenForEscape, settleEscape } from "./internal/escape.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { Button, IconButton } from "./actions.js";
import { classNames, composeRefs } from "./internal.js";
import { AnchoredPortal, getPopoverOwner, useAnchoredPopup } from "./portal.js";
import { useOptionalHjmTheme } from "./provider.js";
import type { OverlayTrigger } from "./overlays.js";

export type PopoverContentActions = Readonly<{ close(): void }>;
// No `layoutStyle`: renders the caller's trigger plus an anchored portal; place the trigger instead.
export type PopoverProps = PopoverOpenState & Readonly<{
  trigger: OverlayTrigger;
  title: string;
  closeLabel: string;
  /**
   * Product-supplied glyph for the header close. When present it renders an IconButton named by
   * `closeLabel` (tool actions use icons, 2026-10-17 usage rule in docs/usage/components/icon-button.md);
   * omitted keeps the text close for existing products.
   */
  closeIcon?: ReactNode;
  description?: string;
  descriptor?: PopoverDescriptor;
  children?: ReactNode | ((actions: PopoverContentActions) => ReactNode);
  dismissPolicy?: Partial<PopoverDismissPolicy>;
  /**
   * `"hover"` adds pointer enter/leave on top of the click path; it never
   * replaces it, because hover does not exist on touch or for a keyboard.
   */
  openOn?: PopoverOpenOn;
  /** Optional trigger bounds in viewport coordinates; state and focus remain non-modal. */
  motionOrigin?: TransitionRect;
  initialFocusRef?: RefObject<HTMLElement | null>;
  portalContainer?: HTMLElement;
  className?: string;
}>;
const ParentPopoverOpen = createContext(true);
const focusable = 'a[href],button,input,select,textarea,[tabindex]';
function tabStops(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(focusable)].filter((node) =>
    node.tabIndex >= 0 && !node.matches(":disabled") && !node.closest('[inert],[hidden],[aria-hidden="true"]') && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden",
  ).sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity));
}
function contains(content: HTMLElement, target: Node): boolean {
  if (content.contains(target)) return true;
  const visited = new Set<HTMLElement>(); let owner = getPopoverOwner(target);
  while (owner && !visited.has(owner)) {
    if (owner === content) return true;
    visited.add(owner); owner = getPopoverOwner(owner.parentElement);
  }
  return false;
}

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover({ trigger, title, closeLabel, closeIcon,
  description, descriptor = {}, children, dismissPolicy, openOn = popoverBehaviorDefaults.openOn, initialFocusRef, portalContainer, className, motionOrigin,
  open: controlledOpen, defaultOpen, onOpenChange }, ref) {
  if (!title.trim() || !closeLabel.trim()) throw new TypeError("Popover title and closeLabel must not be empty");
  const resolved = resolvePopoverDescriptor(descriptor);
  validatePopoverOpenState({ ...(controlledOpen === undefined ? {} : { open: controlledOpen }), ...(defaultOpen === undefined ? {} : { defaultOpen }), ...(onOpenChange ? { onOpenChange } : {}) } as PopoverOpenState);
  const policy = { ...popoverBehaviorDefaults, ...dismissPolicy };
  const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false);
  const parentOpen = useContext(ParentPopoverOpen);
  const open = parentOpen && (controlledOpen ?? internalOpen);
  const previousParentOpen = useRef(parentOpen);
  useEffect(() => {
    if (!parentOpen && previousParentOpen.current && (controlledOpen ?? internalOpen)) {
      // A closed parent ends the child's session; reopening it must not resurrect
      // a stale uncontrolled submenu or leave a controlled owner uninformed.
      if (controlledOpen === undefined) setInternalOpen(false);
      onOpenChange?.(false, { reason: "programmatic" });
    }
    previousParentOpen.current = parentOpen;
  }, [parentOpen, controlledOpen, internalOpen, onOpenChange]);
  const theme = useOptionalHjmTheme();
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const closeReason = useRef<PopoverDismissReason | undefined>(undefined);
  const focusWasInside = useRef(false);
  const didFocus = useRef(false);
  const requestPending = useRef(false);
  const id = `${useId().replaceAll(":", "")}-popover`;
  const state = useRef({ open, policy, onOpenChange, controlledOpen }); state.current = { open, policy, onOpenChange, controlledOpen };
  const change = useCallback((next: boolean, reason: PopoverOpenChangeDetails["reason"]) => {
    const current = state.current;
    if (next === current.open || requestPending.current) return;
    if (!next && !canDismissPopover(reason as PopoverDismissReason, current.policy)) return;
    requestPending.current = true;
    // Deduplicate one interaction, but let a controlled owner reject it and receive a later attempt.
    queueMicrotask(() => { requestPending.current = false; });
    closeReason.current = next ? undefined : reason as PopoverDismissReason;
    if (current.controlledOpen === undefined) setInternalOpen(next);
    current.onOpenChange?.(next, { reason });
  }, []);
  const position = useAnchoredPopup(triggerRef, node, {
    placement: resolved.placement, align: resolved.align, gap: popoverRecipe.sideOffset,
    // Contextual forms share the dropdown tier with menus (DOM order puts a popover opened
    // from a menu above it) and stay below tooltips; a modal owner supplies its own layer
    // through the shared positioning helper.
    viewportPadding: popoverRecipe.collisionPadding, zIndex: layer.dropdown, fallbackAxis: true,
  });
  // A parent context closes nested popovers in the same render, including their portals.
  const motion = useOverlayMotion(open, { kind: "menu", origin: motionOrigin, reduced: theme?.environment.reducedMotion, ready: position.style.visibility === "visible" });
  const shown = useRetained(open, { title, description, children });
  const setContent = useCallback((value: HTMLDivElement | null) => { setNode(value); }, []);
  const contentRef = useCallback(composeRefs(setContent, ref, motion.setNode), [setContent, ref, motion.setNode]);
  useEffect(() => {
    if (!open) {
      if (didFocus.current) {
        didFocus.current = false;
        const reason = closeReason.current;
        if ((reason === undefined || reason === "programmatic" || reason === "escape" || reason === "close-action") && focusWasInside.current) {
          queueMicrotask(() => {
            const active = document.activeElement;
            if (active === document.body || (node && active instanceof Node && contains(node, active))) triggerRef.current?.focus({ preventScroll: true });
          });
        }
      }
      closeReason.current = undefined; return;
    }
    if (!node || position.style.visibility !== "visible" || didFocus.current) return;
    didFocus.current = true;
    const initial = initialFocusRef?.current;
    const target = initial && contains(node, initial) ? initial : tabStops(node.querySelector<HTMLElement>("[data-hjm-popover-body]")!)[0] ?? node;
    target.focus({ preventScroll: true }); focusWasInside.current = true;
  }, [open, node, position.style.visibility, initialFocusRef]);
  useEffect(() => {
    if (!open || !node) return;
    let pointerOutside = false;
    const inside = (target: EventTarget | null): target is Node => target instanceof Node && (contains(node, target) || triggerRef.current?.contains(target) === true);
    const pointer = (event: PointerEvent) => {
      pointerOutside = !inside(event.target);
      if (pointerOutside) change(false, "outside-pointer");
    };
    const pointerEnd = () => { pointerOutside = false; };
    const focus = (event: FocusEvent) => {
      focusWasInside.current = event.target instanceof Node && contains(node, event.target);
      if (!inside(event.target) && !pointerOutside) change(false, "outside-focus");
    };
    const owns = (event: KeyboardEvent) => {
      if (!inside(event.target)) return false;
      const owner = getPopoverOwner(event.target);
      return !owner || owner === node;
    };
    const releaseEscape = listenForEscape({ kind: "popup", claims: owns, contains: inside, dismiss: () => change(false, "escape") });
    const keyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !owns(event)) return;
      if (event.key !== "Tab" || !(event.target instanceof Node) || !contains(node, event.target)) return;
      const stops = tabStops(node); const first = stops[0]; const last = stops.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
        event.preventDefault(); triggerRef.current?.focus(); change(false, "outside-focus");
      } else if (!event.shiftKey && (document.activeElement === last || stops.length === 0)) {
        const all = tabStops(document.body).filter((item) => !contains(node, item));
        const index = all.indexOf(triggerRef.current!); const next = index >= 0 ? all[index + 1] : undefined;
        // Portals sit at the end of body; continue after the trigger's logical position.
        if (next) { event.preventDefault(); next.focus(); change(false, "outside-focus"); }
      }
    };
    document.addEventListener("pointerdown", pointer); document.addEventListener("pointerup", pointerEnd); document.addEventListener("pointercancel", pointerEnd);
    document.addEventListener("focusin", focus); document.addEventListener("keydown", keyboard);
    return () => { releaseEscape(); document.removeEventListener("pointerdown", pointer); document.removeEventListener("pointerup", pointerEnd); document.removeEventListener("pointercancel", pointerEnd); document.removeEventListener("focusin", focus); document.removeEventListener("keydown", keyboard); };
  }, [open, node, change]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelHover = useCallback(() => { if (hoverTimer.current !== undefined) { clearTimeout(hoverTimer.current); hoverTimer.current = undefined; } }, []);
  useEffect(() => cancelHover, [cancelHover]);
  const scheduleHover = useCallback((next: boolean) => {
    cancelHover();
    // Delays on both edges: opening instantly turns a pass-through into a flash,
    // and closing instantly makes the gap between trigger and panel untraversable.
    hoverTimer.current = setTimeout(
      () => change(next, next ? "trigger" : "outside-pointer"),
      next ? popoverHoverDelay.open : popoverHoverDelay.close,
    );
  }, [cancelHover, change]);
  const hoverHandlers = openOn === "hover"
    ? {
        onPointerEnter: (event: { pointerType?: string }) => { if (event.pointerType !== "touch") scheduleHover(true); },
        onPointerLeave: (event: { pointerType?: string }) => { if (event.pointerType !== "touch") scheduleHover(false); },
      }
    : {};
  const triggerProps = trigger.props;
  const renderedTrigger = cloneElement(trigger, {
    ref: composeRefs(triggerProps.ref, triggerRef), "aria-haspopup": "dialog", "aria-expanded": open, "aria-controls": id,
    ...hoverHandlers,
    onClick: (event) => {
      triggerProps.onClick?.(event);
      if (event.defaultPrevented || triggerProps.disabled || triggerProps["aria-disabled"] === true || triggerProps["aria-disabled"] === "true") return;
      change(!open, open ? "close-action" : "trigger");
    },
  });
  const style = { ...position.style, "--hjm-popover-max-width": `${popoverRecipe.maxWidth}px`,
    minWidth: Math.min(popoverRecipe.minWidth, Number(position.style.maxWidth ?? popoverRecipe.minWidth)),
    // Keep the legacy recipe without a profile; portal context variables follow
    // the nearest provider so an open editor cannot retain neutral elevation.
    boxShadow: theme?.designProfile ? "var(--hjm-shadow-floating)" : `0 ${popoverRecipe.surface.shadow.offsetY}px ${popoverRecipe.surface.shadow.radius}px ${popoverRecipe.surface.shadow.color}${Math.round(popoverRecipe.surface.shadow.opacity * 255).toString(16).padStart(2, "0")}`,

  } as CSSProperties;
  return <>{renderedTrigger}{motion.visible ? <AnchoredPortal anchorRef={triggerRef} ssrFallback="inline" {...(portalContainer ? { container: portalContainer } : {})}>
    <ParentPopoverOpen.Provider value={open}><div ref={contentRef} id={id} role="dialog" tabIndex={-1} onKeyDown={settleEscape} data-hjm-popover-content="" data-state={open ? "open" : "closed"}
      {...exitingProps(open)} aria-label={resolved.accessibilityLabel} aria-labelledby={resolved.accessibilityLabel ? undefined : `${id}-title`} aria-describedby={shown.description ? `${id}-description` : undefined}
      className={classNames("hjm-popover", className)} style={style} data-placement={position.placement} data-align={position.align} {...hoverHandlers}>
      <div className="hjm-popover__header"><h2 id={`${id}-title`} className="hjm-popover__title">{shown.title}</h2>{closeIcon === undefined ? <Button tone="ghost" onClick={() => change(false, "close-action")}>{closeLabel}</Button> : <IconButton label={closeLabel} tone="ghost" onClick={() => change(false, "close-action")}>{closeIcon}</IconButton>}</div>
      {shown.description ? <p id={`${id}-description`} className="hjm-popover__description">{shown.description}</p> : null}
      <div data-hjm-popover-body="" className="hjm-popover__body">{typeof shown.children === "function" ? shown.children({ close: () => change(false, "close-action") }) : shown.children}</div>
    </div></ParentPopoverOpen.Provider>
  </AnchoredPortal> : null}</>;
});

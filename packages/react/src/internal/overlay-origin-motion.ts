"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { resolveOriginTransition, type TransitionRect } from "@hjmds/design-contracts/content-transition";
import { resolveSheetOverdrag } from "@hjmds/design-contracts/components/sheet";
import { dialogRecipe, menuRecipe, sheetRecipe, tooltipRecipe } from "@hjmds/design-contracts/recipes";
import { overlayMotion, sampleSpring, spring, springSettleDuration } from "@hjmds/design-contracts/foundations";
import { cssEasing, readReducedMotion, springTiming, startedByKeyboard, subscribeReducedMotion, trackInputKind, type EasingName } from "./motion.js";

/**
 * `dialog` and `menu` grow from their recipe scale (menus out of the corner that touches their control: the stylesheet
 * sets `transform-origin` from `data-placement` / `data-align`). `sheet` slides in from the edge named by `edge` and
 * stays opaque; only its scrim fades. `fade` is for surfaces that fill the viewport.
 */
export type OverlayMotionKind = "dialog" | "menu" | "tooltip" | "sheet" | "fade";
export type OverlayEdge = "bottom" | "start" | "end";

type Phase = Readonly<{ duration: number; easing: EasingName }>;
type Timing = { duration: number; easing: string };
type OverlayMotionOptions = Readonly<{
  kind?: OverlayMotionKind;
  edge?: OverlayEdge;
  /** Measured bounds the surface expands from, instead of its recipe scale. */
  origin?: TransitionRect | undefined;
  /** Provider preference; the OS preference applies when undefined. */
  reduced?: boolean | undefined;
  /** False until an anchored surface has its final position: measured earlier, it would fly in from (0, 0). */
  ready?: boolean;
}>;

type Snapshot = Readonly<{ transform: string; opacity: string; scrim: string | null }>;

const recipes: Record<Exclude<OverlayMotionKind, "sheet" | "fade">, Readonly<{ enter: Phase & Readonly<{ scaleFrom: number }>; exit: Phase }>> = {
  dialog: dialogRecipe.transition,
  menu: menuRecipe.transition,
  tooltip: tooltipRecipe.transition,
};
const sheetSpring = spring[sheetRecipe.transition.spring];

/**
 * One transition for every overlay. The real subtree stays mounted through its exit and nothing else about the overlay
 * waits for it: owners release focus, inertness and dismissal from `open`, and unmount from `visible`.
 * An interrupted transition continues from where the surface stands; a finished one can never settle a reopened cycle.
 */
export function useOverlayMotion(open: boolean, { kind = "dialog", edge = "bottom", origin, reduced, ready = true }: OverlayMotionOptions = {}) {
  const systemReduced = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const [present, setPresent] = useState(open);
  const interrupted = useRef<Snapshot | null>(null);
  const settledOpen = useRef<HTMLElement | null>(null);
  const settling = useRef<Animation[]>([]);
  /** Entrance or exit in progress; a finger that catches the sheet takes over from it. */
  const phase = useRef<Animation | null>(null);
  /** Where the sheet stood when it was caught, and where the finger has it now (px toward the edge). */
  const grabbed = useRef<number | null>(null);
  const offset = useRef(0);
  /** Speed (px/ms, toward the edge) the finger had when it let go; the next exit starts at it. */
  const releaseVelocity = useRef(0);
  // Read when a phase starts. A changed preference or a re-measured origin must not replay an entrance.
  const latest = useRef({ kind, edge, origin, reduce: false });
  latest.current = { kind, edge, origin, reduce: reduced ?? systemReduced };
  const visible = open || present;

  useEffect(trackInputKind, []);

  const clearDrag = useCallback(() => {
    for (const animation of settling.current) animation.cancel();
    settling.current = [];
    grabbed.current = null;
    offset.current = 0;
    const scrim = scrimRef.current;
    node?.style.removeProperty("transform");
    node?.removeAttribute("data-dragging");
    scrim?.style.removeProperty("--hjm-scrim-visibility");
    scrim?.removeAttribute("data-dragging");
  }, [node]);

  useLayoutEffect(() => {
    if (!node) {
      interrupted.current = null;
      settledOpen.current = null;
      if (!open) setPresent(false);
      return;
    }
    if (open) setPresent(true);
    if (!ready) { if (!open) setPresent(false); return; }
    if (open && settledOpen.current === node) return;
    const scrim = scrimRef.current;
    const { reduce, ...shape } = latest.current;
    const start = interrupted.current ?? (open ? null : snapshot(node, scrim));
    const velocity = releaseVelocity.current;
    // Pulled down, a side sheet leaves downwards too.
    if (!open && offset.current > 0) shape.edge = "bottom";
    interrupted.current = null;
    releaseVelocity.current = 0;
    settledOpen.current = null;
    clearDrag();
    const settle = () => { if (open) settledOpen.current = node; setPresent(open); };
    if (typeof node.animate !== "function" || document.hidden || startedByKeyboard()) { settle(); return; }

    const rest = snapshot(node, scrim);
    const hidden = hiddenSnapshot(node, rest, shape, reduce);
    let from = start ?? hidden;
    let to = open ? rest : hidden;
    if (reduce || shape.kind === "fade") {
      // Opacity only: a sheet dismissed by a drag fades where the finger left it.
      const transform = open ? rest.transform : from.transform;
      from = { ...from, transform };
      to = { ...to, transform };
    }
    const timing = phaseTiming(open, shape.kind, reduce, from, node, velocity);
    const still = from.transform === "none" && to.transform === "none";
    const center = shape.origin && !reduce ? { transformOrigin: "50% 50%" } : {};
    let cancelled = false;
    const animations: Animation[] = [];
    try {
      animations.push(node.animate([
        { ...(still ? {} : { transform: from.transform }), opacity: from.opacity, ...center },
        { ...(still ? {} : { transform: to.transform }), opacity: to.opacity, ...center },
      ], { ...timing, fill: "both" }));
      if (scrim && from.scrim !== null && to.scrim !== null) {
        const fade = open && !reduce ? phaseTiming(true, "fade", false, from, node, 0) : timing;
        animations.push(scrim.animate([{ backgroundColor: from.scrim }, { backgroundColor: to.scrim }], { ...fade, fill: "both" }));
      }
    } catch {
      for (const animation of animations) animation.cancel();
      settle();
      return;
    }
    phase.current = animations[0]!;
    const [surface, scrimFade] = animations as [Animation, Animation | undefined];
    // A background tab stops its timeline: end there instead of leaving a closed overlay mounted until the tab returns.
    const onVisibility = () => { if (document.hidden) for (const animation of animations) animation.finish(); };
    document.addEventListener("visibilitychange", onVisibility);
    // A closed surface keeps its last frame until React removes it; released here it would flash back.
    surface.finished.then(() => { if (!cancelled) { settle(); if (open) surface.cancel(); } }, () => { if (!cancelled) settle(); });
    if (open) scrimFade?.finished.then(() => { if (!cancelled) scrimFade.cancel(); }, () => undefined);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      const holds = surface.playState === "running" || surface.playState === "paused" || (!open && surface.playState === "finished");
      interrupted.current = holds ? snapshot(node, scrim) : null;
      for (const animation of animations) animation.cancel();
    };
  }, [open, node, ready, clearDrag]);

  const drag = useMemo(() => ({
    /**
     * Follows the finger, `distance` px toward the bottom edge since it took hold, the scrim fading with the covered
     * height. Past the open height a bottom sheet only gives a little. Returns how far the sheet is from rest.
     */
    move(distance: number): number {
      if (!node) return 0;
      if (grabbed.current === null) {
        grabbed.current = new DOMMatrixReadOnly(getComputedStyle(node).transform).m42;
        for (const animation of settling.current) animation.cancel();
        settling.current = [];
        phase.current?.cancel();
      }
      const wanted = grabbed.current + distance;
      const next = wanted >= 0 ? wanted : latest.current.edge === "bottom" ? -resolveSheetOverdrag(-wanted) : 0;
      offset.current = next;
      const scrim = scrimRef.current;
      node.setAttribute("data-dragging", "true");
      node.style.transform = `translateY(${next}px)`;
      scrim?.setAttribute("data-dragging", "true");
      scrim?.style.setProperty("--hjm-scrim-visibility", String(Math.min(1, Math.max(0, 1 - next / Math.max(1, node.offsetHeight)))));
      return next;
    },
    /** Hands the finger's speed to the exit that is about to start. */
    release(velocity: number) { releaseVelocity.current = Math.max(0, velocity); },
    /** Returns to rest on the sheet spring from where the finger let go, at the speed it had. */
    settle(velocity: number) {
      releaseVelocity.current = 0;
      const scrim = scrimRef.current;
      const from = node ? new DOMMatrixReadOnly(getComputedStyle(node).transform).m42 : 0;
      if (!node || from === 0 || latest.current.reduce || typeof node.animate !== "function") { clearDrag(); return; }
      const duration = springSettleDuration(sheetSpring);
      const frames = 24;
      const animation = node.animate(Array.from({ length: frames + 1 }, (_, index) => ({
        transform: `translateY(${index === frames ? 0 : sampleSpring(sheetSpring, { from, to: 0, velocity }, (duration * index) / frames)}px)`,
      })), { duration, easing: "linear" });
      node.style.removeProperty("transform");
      grabbed.current = null;
      offset.current = 0;
      settling.current = [animation];
      if (scrim) {
        const backgroundColor = getComputedStyle(scrim).backgroundColor;
        scrim.style.removeProperty("--hjm-scrim-visibility");
        settling.current.push(scrim.animate([{ backgroundColor }, { backgroundColor: getComputedStyle(scrim).backgroundColor }], springTiming(sheetRecipe.transition.spring)));
      }
      // The attribute covers the gap an overshoot opens under a docked sheet, so it stays until the sheet rests.
      animation.finished.then(clearDrag, () => undefined);
    },
    /** Drops a drag without motion (the sheet became busy or closed another way). */
    cancel: clearDrag,
  }), [clearDrag, node]);

  return { visible, setNode, scrimRef, drag };
}

/** What a surface gets while it is only finishing its exit: out of the accessibility tree, focus order and hit testing. */
export function exitingProps(open: boolean) {
  return { inert: !open || undefined, "aria-hidden": !open || undefined } as const;
}

/** Owners often clear the data an overlay shows in the same update that closes it; its exit keeps the last open content. */
export function useRetained<Value>(open: boolean, value: Value): Value {
  const retained = useRef(value);
  if (open) retained.current = value;
  return open ? value : retained.current;
}

function snapshot(node: HTMLElement, scrim: HTMLElement | null): Snapshot {
  const { transform, opacity } = getComputedStyle(node);
  return { transform, opacity, scrim: scrim ? getComputedStyle(scrim).backgroundColor : null };
}

function hiddenSnapshot(
  node: HTMLElement,
  rest: Snapshot,
  { kind, edge, origin }: Readonly<{ kind: OverlayMotionKind; edge: OverlayEdge; origin: TransitionRect | undefined }>,
  reduce: boolean,
): Snapshot {
  const scrim = rest.scrim === null ? null : "transparent";
  if (reduce || kind === "fade") return { transform: rest.transform, opacity: "0", scrim };
  if (kind === "sheet") {
    if (edge === "bottom") return { transform: "translateY(100%)", opacity: rest.opacity, scrim };
    const towardRight = (edge === "end") === (getComputedStyle(node).direction !== "rtl");
    return { transform: `translateX(${towardRight ? "100%" : "-100%"})`, opacity: rest.opacity, scrim };
  }
  const expansion = resolveOriginTransition(origin, node.getBoundingClientRect(), false);
  if (expansion) return { transform: `translate(${expansion.translateX}px, ${expansion.translateY}px) scale(${expansion.scaleX}, ${expansion.scaleY})`, opacity: "0", scrim };
  return { transform: `scale(${recipes[kind].enter.scaleFrom})`, opacity: "0", scrim };
}

function phaseTiming(open: boolean, kind: OverlayMotionKind, reduce: boolean, from: Snapshot, node: HTMLElement, velocity: number): Timing {
  if (reduce) return { duration: overlayMotion.reduced.duration, easing: "linear" };
  if (kind === "sheet") {
    if (open) return springTiming(sheetRecipe.transition.spring);
    const exit = sheetRecipe.transition.exit;
    const remaining = node.offsetHeight - (from.transform === "none" ? 0 : new DOMMatrixReadOnly(from.transform).m42);
    if (velocity > 0 && remaining > 0) {
      // The curve leaves at the finger's speed: its first slope is that speed over the average one. A flick faster
      // than the timed exit simply keeps going.
      const slope = (velocity * exit.duration) / remaining;
      return slope >= 1
        ? { duration: remaining / velocity, easing: "linear" }
        : { duration: exit.duration, easing: `cubic-bezier(0.4, ${0.4 * slope}, 0.8, 0.8)` };
    }
    return { duration: exit.duration, easing: cssEasing(exit.easing) };
  }
  const phase = (kind === "fade" ? dialogRecipe.transition : recipes[kind])[open ? "enter" : "exit"];
  return { duration: phase.duration, easing: cssEasing(phase.easing) };
}

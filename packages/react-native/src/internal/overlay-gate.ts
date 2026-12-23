import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useOverlayContainment } from "./overlay-region-context.js";
import { OverlayScopeContext } from "./overlay-scope-context.js";

/** `moved`: the screen shows another target, so there is nothing to come back to and refusing would strand the owner. */
export type OverlayLeaveDetail = Readonly<{ moved?: true }>;

type OverlayGateInput = Readonly<{
  /** What the owner says, not what is on screen. */
  open: boolean;
  /** The overlay is a window even inside an OverlayRegion. */
  windowOnly?: boolean;
  /** The user cannot dismiss it: hidden without a word and shown again when its screen is back. */
  keeps?: boolean;
  /** Work is running: as `keeps`, and it is not asked to close before the work ends. */
  busy?: boolean;
  /** Ask the owner to close, with the overlay's own `programmatic` reason. Called at most once per departure, and again with `moved` when a covered
   *  screen changes its target. */
  notifyLeave: (detail: OverlayLeaveDetail) => void;
}>;

/**
 * Whether an overlay may be on screen, given the screen that declares it (overlay-scope.tsx). Decided while rendering,
 * so the commit that brings another screen to the front also takes the overlay's input away.
 *
 * `departed` compares against the target the overlay was last opened for, and keeps doing so after it has closed: a
 * choice still waiting for the exit must learn that the screen now shows something else.
 */
export function useOverlayGate({ open, windowOnly = false, keeps = false, busy = false, notifyLeave }: OverlayGateInput) {
  const useScope = useContext(OverlayScopeContext);
  const declared = useScope();
  const contained = useOverlayContainment() !== null;
  // A contained overlay is part of its screen and cannot cover another one.
  const scope = contained && !windowOnly ? null : declared;
  const active = scope?.active ?? true;
  const target = scope?.id ?? "";
  const [opening, setOpening] = useState({ open, target });
  let openedFor = opening.target;
  if (scope !== null && opening.open !== open) {
    if (open) openedFor = target;
    setOpening({ open, target: openedFor });
  }
  const moved = scope !== null && openedFor !== target;
  const departed = scope !== null && (!active || moved);
  const departedRef = useRef(departed);
  departedRef.current = departed;

  const visit = useRef(0);
  useLayoutEffect(() => () => { visit.current += 1; }, [active, target]);
  /** Answers later whether the screen has stayed in front, with the same target, since this call. */
  const capture = useCallback(() => {
    const here = !departedRef.current;
    const captured = visit.current;
    return () => here && !departedRef.current && visit.current === captured;
  }, []);

  const notify = useRef(notifyLeave);
  notify.current = notifyLeave;
  const settled = useRef<null | "covered" | "moved">(null);
  useEffect(() => {
    if (!open || !departed) { settled.current = null; return; }
    if (moved) {
      // No way back to the old target: an owner left with `open` true could never open the overlay again. So even one
      // that cannot be dismissed is asked, once nothing is running any more.
      if (settled.current === "moved" || busy) return;
      settled.current = "moved";
      notify.current({ moved: true });
      return;
    }
    // Decided once, on leaving. Asking when the work ends would drop the error a failed one has to show on return.
    if (settled.current !== null) return;
    settled.current = "covered";
    if (!keeps && !busy) notify.current({});
  }, [busy, departed, keeps, moved, open]);

  return {
    shown: open && !departed,
    departed,
    /** The screen shows another target than the one the overlay was opened for. */
    moved,
    /** For the first line of an action: a touch that began before the screen changed still ends on the overlay. */
    departedRef,
    capture,
    /** For OverlayPresenter; undefined where no scope applies, which leaves its Modal untouched. */
    leaving: scope === null ? undefined : departed,
  } as const;
}

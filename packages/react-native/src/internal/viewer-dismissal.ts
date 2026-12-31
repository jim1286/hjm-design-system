import { useCallback, useEffect, useRef } from "react";

/** `left`: the screen that opened the viewer was no longer in front when it finished closing, as Sheet `onDismissComplete`. */
export type ImageViewerDismissDetail = Readonly<{ left?: true }>;

type ViewerDismissal = Readonly<{
  /** What the owner says. */
  open: boolean;
  /** Whether it may be on screen (useOverlayGate). */
  shown: boolean;
  /** Its window is up, or still on its way down. */
  up: boolean;
  mounted: boolean;
  /** Takes the viewer out once its window is gone. */
  unmount: () => void;
  capture: () => () => boolean;
  onDismissComplete: ((detail: ImageViewerDismissDetail) => void) | undefined;
}>;

/** What the viewer's window calls when it is gone. The owner hears it once for each closing. */
export function useViewerDismissal(viewer: ViewerDismissal) {
  const { open, shown, capture, onDismissComplete } = viewer;
  const latest = useRef(viewer);
  latest.current = viewer;
  const stillHere = useRef<() => boolean>(() => true);
  useEffect(() => { if (shown) stillHere.current = capture(); }, [capture, shown]);
  /** Its screen was covered while the owner still had it open: it may come back, so nothing is complete yet. */
  const owed = useRef(false);
  useEffect(() => {
    if (!owed.current || (open && !shown)) return;
    owed.current = false;
    if (!open) onDismissComplete?.({ left: true });
  }, [onDismissComplete, open, shown]);
  return useCallback(() => {
    const now = latest.current;
    if (now.up || !now.mounted) return;
    now.unmount();
    // Opened again on its way down, it comes straight back.
    if (now.open) owed.current = !now.shown;
    else now.onDismissComplete?.(stillHere.current() ? {} : { left: true });
  }, []);
}

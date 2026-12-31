import { useCallback, useEffect, useRef } from "react";
/** What the viewer's window calls when it is gone. The owner hears it once for each closing. */
export function useViewerDismissal(viewer) {
    const { open, shown, capture, onDismissComplete } = viewer;
    const latest = useRef(viewer);
    latest.current = viewer;
    const stillHere = useRef(() => true);
    useEffect(() => { if (shown)
        stillHere.current = capture(); }, [capture, shown]);
    /** Its screen was covered while the owner still had it open: it may come back, so nothing is complete yet. */
    const owed = useRef(false);
    useEffect(() => {
        if (!owed.current || (open && !shown))
            return;
        owed.current = false;
        if (!open)
            onDismissComplete?.({ left: true });
    }, [onDismissComplete, open, shown]);
    return useCallback(() => {
        const now = latest.current;
        if (now.up || !now.mounted)
            return;
        now.unmount();
        // Opened again on its way down, it comes straight back.
        if (now.open)
            owed.current = !now.shown;
        else
            now.onDismissComplete?.(stillHere.current() ? {} : { left: true });
    }, []);
}
//# sourceMappingURL=viewer-dismissal.js.map
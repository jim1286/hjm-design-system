import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useOverlayContainment } from "./overlay-region-context.js";
import { OverlayScopeContext } from "./overlay-scope-context.js";
export const OverlayNestingContext = createContext(null);
export const ParkedQuestionsContext = createContext(null);
/** `up`: whether the content of the overlay is mounted. */
export function useParkedQuestions(up) {
    const [{ parked, endAll }] = useState(() => {
        const parked = { questions: new Map(), closed: false };
        return { parked, endAll: () => { for (const end of [...parked.questions.values()])
                end(true); } };
    });
    // The effects of the dialogs inside run first: what they went on with, or replaced, is no longer here.
    useEffect(() => { if (up)
        endAll(); }, [endAll, up]);
    const declared = useContext(OverlayScopeContext)();
    // As useOverlayGate: a contained overlay is part of its screen.
    const target = useOverlayContainment() === null ? declared?.id ?? "" : "";
    const parkedFor = useRef(target);
    // Left open for its owner, a question about the old target would be asked about the new one when the window is back.
    useEffect(() => {
        if (parkedFor.current === target)
            return;
        parkedFor.current = target;
        endAll();
    }, [endAll, target]);
    useEffect(() => {
        // Back after StrictMode's replay or a hidden Activity.
        parked.closed = false;
        return () => { parked.closed = true; endAll(); };
    }, [endAll, parked]);
    return parked;
}
//# sourceMappingURL=overlay-nesting.js.map
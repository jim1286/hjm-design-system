import { easing, overlayMotion } from "@hjmds/design-contracts/foundations";
import { resolveSurfaceEdge } from "@hjmds/design-contracts/recipes/base";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
export function motionCurve(name) {
    const [x1, y1, x2, y2] = easing[name];
    return Easing.bezier(x1, y1, x2, y2);
}
/** Entrance and exit shared by Dialog, AlertDialog, Menu and ContextMenu. Reopening midway continues from the current value. */
export function usePopupMotion(spec, reducedMotion) {
    const latest = useRef({ spec, reducedMotion });
    latest.current = { spec, reducedMotion };
    const [popup] = useState(() => {
        const progress = new Animated.Value(0);
        const scale = new Animated.Value(1);
        const run = (value, toValue, step, duration = step.duration) => Animated.timing(value, { toValue, duration, easing: motionCurve(step.easing), useNativeDriver: true });
        let fresh = true;
        return {
            progress,
            scale,
            reset() {
                progress.stopAnimation();
                scale.stopAnimation();
                progress.setValue(0);
                scale.setValue(1);
                fresh = true;
            },
            enter({ scales = true } = {}) {
                const { spec: { enter }, reducedMotion: reduced } = latest.current;
                progress.stopAnimation();
                if (fresh && scales && !reduced) {
                    scale.setValue(enter.scaleFrom);
                    run(scale, 1, enter).start();
                }
                fresh = false;
                run(progress, 1, enter, reduced ? overlayMotion.reduced.duration : enter.duration).start();
            },
            exit(done) {
                const { spec: { exit }, reducedMotion: reduced } = latest.current;
                progress.stopAnimation();
                scale.stopAnimation();
                run(progress, 0, exit, reduced ? 0 : exit.duration).start(({ finished }) => { if (finished)
                    done(); });
            },
        };
    });
    useEffect(() => () => { popup.progress.stopAnimation(); popup.scale.stopAnimation(); }, [popup]);
    return popup;
}
/**
 * Easing of a surface let go while moving: it leaves at the finger's speed instead of starting over. `slope` is that
 * speed in shares of the whole path per duration; a cubic Hermite stays monotonic up to 3.
 */
export function releaseEasing(slope) {
    const start = Math.min(3, Math.max(0, slope));
    return t => {
        const t2 = t * t, t3 = t2 * t;
        return (t3 - 2 * t2 + t) * start + (3 * t2 - 2 * t3) + (t3 - t2);
    };
}
/**
 * `usePopupMotion` for a popup without a dismissal session of its own: it stays presented until its exit has played.
 * `ready: false` holds the entrance back until the popup knows where it stands.
 */
export function usePresentedPopup(spec, visible, reducedMotion, ready = true) {
    const popup = usePopupMotion(spec, reducedMotion);
    const [presented, setPresented] = useState(visible);
    if (visible && !presented)
        setPresented(true);
    useLayoutEffect(() => {
        if (visible) {
            if (ready)
                popup.enter();
            return;
        }
        if (presented)
            popup.exit(() => { popup.reset(); setPresented(false); });
    }, [popup, presented, ready, visible]);
    return { presented: presented || visible, popup };
}
/**
 * Outline of a floating panel: a thin line only where its shadow cannot separate it (resolveSurfaceEdge), except on the `elevated` surface, which is lighter than the page by itself.
 */
export function resolveOverlayEdgeWidth(content, theme, shadowVisible, elevated = false) {
    if (elevated)
        return 0;
    return resolveSurfaceEdge({ elevated: true, shadowVisible, theme }) ? content.darkBorderWidth : content.borderWidth;
}
//# sourceMappingURL=overlay-motion.js.map
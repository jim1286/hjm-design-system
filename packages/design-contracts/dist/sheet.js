import { spring } from "./foundations.js";
export const sheetBehaviorDefaults = {
    dismissible: true,
    dismissWhileBusy: false,
    outsideDismiss: true,
    escapeOrBackDismiss: true,
    // 2026-10-16 user decision: dragging a bottom sheet down is a required way to close it.
    swipeDismiss: true,
};
/**
 * Every placement closes on a backdrop press (2026-10-17 user decision; bottom sheets had been drag-only
 * since 2026-10-16). Bottom sheets still show no × by default: drag, backdrop, Escape/system back and the
 * handle's close action cover pointer, keyboard, switch and screen-reader users. `outsideDismiss: false`
 * (with `swipeDismiss: false`) is only for flows where an accidental close loses work, such as payment
 * confirmation; unsaved-input confirmation belongs in the controlled owner's `onOpenChange`, which every
 * reason, `outside` included, passes through. `placement` stays in the signature for published callers.
 */
export function resolveSheetDismissPolicy(_placement, override = {}) {
    return { ...sheetBehaviorDefaults, ...override };
}
export function resolveSheetCloseButton(placement, showClose) {
    return showClose ?? placement !== "bottom";
}
/** Release thresholds for the drag-to-dismiss gesture shared by both renderers. */
export const sheetDragRecipe = {
    activationDistance: 6,
    dismissDistanceRatio: 0.25,
    /** px per millisecond: a quick flick closes before the distance threshold. */
    dismissVelocity: 0.5,
    /** Pulling past the open height: each point moves less than the last, at most `max` (`resolveSheetOverdrag`). */
    overdrag: { max: 24, resistance: 0.55 },
    /** The scrim fades with the dragged distance, and a release continues at the finger's speed on this spring. */
    scrimFollowsDrag: true,
    releaseSpring: "sheet",
};
/** Visible travel for a pull of `distance` past the open edge: starts at `resistance` of the finger, tends to `max`. */
export function resolveSheetOverdrag(distance) {
    const { max, resistance } = sheetDragRecipe.overdrag;
    const pull = Math.max(0, distance) * resistance;
    return (max * pull) / (max + pull);
}
/**
 * The panel lands as a released bottom Sheet does. Its own numbers named no mass, so Reanimated 4 used 4: a slow start,
 * then a stop at full speed on the clamp (2026-12-23). The clamp stays, or the edge would show the map below the panel.
 */
const sheetPanelSpring = { ...spring[sheetDragRecipe.releaseSpring], overshootClamping: true };
/**
 * A persistent map panel folds to its handle instead of dismissing. Preserve the
 * 14pt reading/paging arbitration observed in Diairy: taking a drag after native
 * scrolling starts makes both the panel and its text move (2026-10-05 recording).
 */
export const sheetPanelBehavior = {
    activationDistance: 14,
    collapseDistanceRatio: 0.5,
    collapseVelocity: 500,
    spring: sheetPanelSpring,
};
/**
 * Resolves an attempted close without platform knowledge. Programmatic close is
 * intentionally an owner override: a controlled `open={false}` cannot be vetoed
 * by a renderer, even while the Sheet is busy or not user-dismissible.
 */
export function canDismissSheet(reason, busy, policy = sheetBehaviorDefaults) {
    if (reason === "programmatic")
        return true;
    if (!policy.dismissible)
        return false;
    if (busy && !policy.dismissWhileBusy)
        return false;
    if (reason === "outside")
        return policy.outsideDismiss;
    if (reason === "escape" || reason === "back") {
        return policy.escapeOrBackDismiss;
    }
    if (reason === "swipe")
        return policy.swipeDismiss;
    return true;
}
/**
 * Makes persistent native Modal renderers settle each visible cycle once.
 * Platform adapters still decide when native dismissal has actually completed.
 */
export function createSheetLifecycle(initiallyVisible = false) {
    let sequence = initiallyVisible ? 1 : 0;
    let activeCycle = initiallyVisible ? sequence : null;
    let closeRequested = false;
    const dismissingCycles = new Set();
    return {
        open() {
            // Opened again before its exit began to dismiss it, the same cycle goes on; the close it had agreed to does not.
            closeRequested = false;
            if (activeCycle !== null)
                return activeCycle;
            sequence += 1;
            activeCycle = sequence;
            return activeCycle;
        },
        beginDismiss() {
            if (activeCycle === null)
                return null;
            const cycle = activeCycle;
            activeCycle = null;
            closeRequested = false;
            dismissingCycles.add(cycle);
            return cycle;
        },
        requestClose(reason, busy, policy = sheetBehaviorDefaults) {
            if (activeCycle === null || closeRequested)
                return false;
            if (!canDismissSheet(reason, busy, policy))
                return false;
            closeRequested = true;
            return true;
        },
        completeDismiss(cycle) {
            return dismissingCycles.delete(cycle);
        },
    };
}
export const sheetDetentOrder = ["medium", "large", "full"];
export function validateSheetDetents(detents) {
    if (detents.length === 0) {
        throw new RangeError("Sheet detents must not be empty");
    }
    const seen = new Set();
    for (const detent of detents) {
        if (!sheetDetentOrder.includes(detent)) {
            throw new TypeError(`Unsupported Sheet detent: ${String(detent)}`);
        }
        if (seen.has(detent))
            throw new TypeError(`Duplicate Sheet detent: ${detent}`);
        seen.add(detent);
    }
    const ordered = [...detents].sort((left, right) => sheetDetentOrder.indexOf(left) - sheetDetentOrder.indexOf(right));
    if (ordered.some((detent, index) => detent !== detents[index])) {
        /*
          정렬을 대신 해 주지 않는 이유: 순서가 곧 "다음 단계"의 의미라서, 제품이 적은 순서와
          실제 이동 순서가 다르면 디버깅할 수 없는 화면이 된다.
        */
        throw new TypeError("Sheet detents must be listed from smallest to largest");
    }
}
export function resolveNextSheetDetent(detents, current, direction) {
    validateSheetDetents(detents);
    const index = detents.indexOf(current);
    if (index === -1) {
        throw new RangeError(`Sheet current detent is not in the list: ${current}`);
    }
    const next = direction === "expand" ? index + 1 : index - 1;
    /** 끝에서는 `null`이다 — renderer가 "더 갈 수 없다"를 컨트롤 상태로 표현한다. */
    return next < 0 || next >= detents.length ? null : detents[next];
}
//# sourceMappingURL=sheet.js.map
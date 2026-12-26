"use client";
/*
 * Whether the pointer itself travelled. WebKit sends mousemove again to whatever a scroll, a reposition or a new popup puts
 * under a resting pointer (2026-12-24: End in a menu gave the focus to the row under the cursor), and its movementX/Y are
 * no witness. Only screen coordinates are the same for a still pointer while the list, the page or the window moves.
 */
let last = null;
let judged = null;
let travelled = false;
let tracking = false;
function judge(event) {
    if (event === judged)
        return travelled;
    // A first position is no travel: it may be a resting pointer the page had not heard of, and a real move sends more.
    travelled = last !== null && (last.x !== event.screenX || last.y !== event.screenY);
    last = { x: event.screenX, y: event.screenY };
    judged = event;
    return travelled;
}
/** Follows the pointer over the whole page, so a popup knows where it rested before opening. Run once per mounted list. */
export function trackPointerTravel() {
    if (tracking || typeof window === "undefined")
        return;
    tracking = true;
    // A press counts as known ground: the move that follows the opening click at the same place is not travel.
    for (const type of ["mousemove", "mousedown", "mouseup"])
        window.addEventListener(type, judge, { capture: true, passive: true });
}
/** For `onMouseMove` of a row: true when the reader moved the pointer, false when the row came to a resting one. */
export function pointerTravelled(event) {
    return judge(event.nativeEvent);
}
//# sourceMappingURL=pointer-travel.js.map
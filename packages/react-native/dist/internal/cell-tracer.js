import { appendCellTrace, resolveCellTraceCenter, resolveCellTraceStart, resolveCellTraceSteps } from "@hjmds/design-contracts/components/cell-trace";
const sameShape = (a, b) => a.columns === b.columns && a.cellCount === b.cellCount;
/** One trace at a time, from a finger or from a screen reader, kept outside React so a move draws nothing by itself. */
export function createCellTracer(host) {
    let trace = null;
    let finger = null;
    const close = () => {
        const done = trace, now = host.geometry();
        trace = null;
        if (done)
            host.onDone(now && sameShape(done.geometry, now) ? done.path : []);
    };
    const add = (steps, by, geometry) => {
        const before = trace?.by === by ? trace.path : [];
        const path = appendCellTrace(before, steps, host.blocked);
        if (path === before)
            return;
        // Only a finger that took a cell ends a screen reader's trace: VoiceOver answers a double tap on a cell that takes no
        // press (a wall) with a touch at its centre.
        if (trace && trace.by !== by)
            close();
        trace = { path, by, geometry };
        host.onPath(path);
    };
    const up = () => {
        finger = null;
        if (trace?.by === "finger")
            close();
    };
    return {
        down(at) {
            if (trace?.by === "finger")
                close();
            const geometry = host.geometry();
            if (geometry === null)
                return;
            finger = { at, geometry };
            const start = resolveCellTraceStart(geometry, at);
            if (start !== null)
                add([start], "finger", geometry);
        },
        move(at) {
            const geometry = host.geometry();
            if (finger === null || geometry === null)
                return;
            if (!sameShape(finger.geometry, geometry)) {
                up();
                return;
            }
            // Resized under the finger: the last point is in the old size, so no cells are joined from it.
            const resized = finger.geometry.cellWidth !== geometry.cellWidth || finger.geometry.cellHeight !== geometry.cellHeight;
            const from = resized ? at : finger.at;
            finger = { at, geometry };
            add(resolveCellTraceSteps(geometry, from, at), "finger", geometry);
        },
        /** Lifted or taken away. A screen reader's trace has no finger and stays open. */
        up,
        /** A screen reader's press: the first cell, then a straight run to each pressed cell. Whether its trace is open after it. */
        step(index) {
            const geometry = host.geometry();
            if (finger !== null || geometry === null || host.blocked(index))
                return trace?.by === "reader";
            if (trace && !sameShape(trace.geometry, geometry))
                close();
            const last = trace?.path[trace.path.length - 1];
            add(last === undefined ? [index]
                : resolveCellTraceSteps(geometry, resolveCellTraceCenter(geometry, last), resolveCellTraceCenter(geometry, index)), "reader", geometry);
            return trace?.by === "reader";
        },
        /** Ended by something other than the finger: the button, a disabled board or a board of another shape. */
        finish() {
            finger = null;
            close();
        },
        /** The board is gone; there is nobody to tell. */
        abandon() {
            finger = null;
            trace = null;
        },
    };
}
//# sourceMappingURL=cell-tracer.js.map
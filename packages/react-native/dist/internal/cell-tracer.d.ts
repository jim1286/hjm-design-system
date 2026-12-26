import { type CellTraceGeometry, type CellTracePoint } from "@hjmds/design-contracts/components/cell-trace";
/** What the tracer reads at the time of a touch: always the latest render's. */
export type CellTracerHost = Readonly<{
    geometry: () => CellTraceGeometry | null;
    blocked: (index: number) => boolean;
    /** The path grew. */
    onPath: (path: readonly number[]) => void;
    /** Once for every path that began. Empty when the board changed shape: its numbers mean other cells now. */
    onDone: (path: readonly number[]) => void;
}>;
/** One trace at a time, from a finger or from a screen reader, kept outside React so a move draws nothing by itself. */
export declare function createCellTracer(host: CellTracerHost): {
    down(at: CellTracePoint): void;
    move(at: CellTracePoint): void;
    /** Lifted or taken away. A screen reader's trace has no finger and stays open. */
    up: () => void;
    /** A screen reader's press: the first cell, then a straight run to each pressed cell. Whether its trace is open after it. */
    step(index: number): boolean;
    /** Ended by something other than the finger: the button, a disabled board or a board of another shape. */
    finish(): void;
    /** The board is gone; there is nobody to tell. */
    abandon(): void;
};
//# sourceMappingURL=cell-tracer.d.ts.map
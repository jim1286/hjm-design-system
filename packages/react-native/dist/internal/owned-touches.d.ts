import { type ReactNode } from "react";
type Point = Readonly<{
    x: number;
    y: number;
}>;
export type OwnedTouchesProps = Readonly<{
    disabled: boolean;
    /** `id` belongs to one finger until its `onUp`; a later finger may get it again. */
    onDown: (id: number, at: Point) => void;
    onMove: (id: number, at: Point) => void;
    /** Once for every finger that came down: lifted, or taken away by a call, a system gesture or `disabled`. */
    onUp: (id: number) => void;
    /** One native host View. */
    children: ReactNode;
}>;
/**
 * Every finger on this area, which belongs to it from the first one down (OwnedTouch is one finger's). A manual gesture and
 * not a pan: the iOS pan recognizer of gesture-handler 3.3.0 raises its least number of touches to 20 whenever a finger
 * joins (RNPanHandler.m), so whether it goes on when one of them lifts is UIKit's choice, and it starts only once a finger
 * moves while people here hold still. The manual one is started with the first finger, which stops a scroll view or a sheet
 * around it, and has to be ended with the last one. Neither needs Reanimated: the state is set from the JS thread.
 */
export declare function OwnedTouches({ disabled, onDown, onMove, onUp, children }: OwnedTouchesProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=owned-touches.d.ts.map
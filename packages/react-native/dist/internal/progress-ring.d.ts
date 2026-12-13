import { type Animated } from "react-native";
export type ProgressRingProps = Readonly<{
    diameter: number;
    strokeWidth: number;
    /** Filled share of the ring, 0–1, at render. With `driver`, the value the arc starts from. */
    fraction: number;
    trackColor: string;
    color: string;
    linecap: "butt" | "round";
    /**
     * Moves the arc between renders. SVG geometry cannot run on the native driver (toggle-feedback.tsx has the same
     * constraint), so a JS-driven value sets the dash offset on the arc host directly instead of re-rendering the ring.
     */
    driver?: Animated.Value;
}>;
/** Dash offset that leaves `fraction` of the circumference drawn. */
export declare function progressRingDashOffset(circumference: number, fraction: number): number;
export declare const ProgressRing: import("react").NamedExoticComponent<Readonly<{
    diameter: number;
    strokeWidth: number;
    /** Filled share of the ring, 0–1, at render. With `driver`, the value the arc starts from. */
    fraction: number;
    trackColor: string;
    color: string;
    linecap: "butt" | "round";
    /**
     * Moves the arc between renders. SVG geometry cannot run on the native driver (toggle-feedback.tsx has the same
     * constraint), so a JS-driven value sets the dash offset on the arc host directly instead of re-rendering the ring.
     */
    driver?: Animated.Value;
}>>;
//# sourceMappingURL=progress-ring.d.ts.map
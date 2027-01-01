import type { HjmNativeTheme } from "../provider.js";
/**
 * A toast leaves the page by the Card's brand lift on a light theme (2027-01-01). A dark theme or a profile's own shadow
 * keeps the `raised` step, where the caller's edge rule decides the line. Both presentations read this.
 */
export declare function resolveToastLift({ colors, designProfile, environment, tokens }: HjmNativeTheme): {
    lifted: true;
    shadow: {
        offsetY: 6;
        radius: 12;
        opacity: 0.12;
        elevation: 3;
        color: string;
    };
} | {
    lifted: false;
    shadow: {
        elevation: number | undefined;
        color: string;
        opacity: number;
        radius: number;
        offsetY: number;
    };
};
//# sourceMappingURL=toast-lift.d.ts.map
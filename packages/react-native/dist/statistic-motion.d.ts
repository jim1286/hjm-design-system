import { type StatisticProps } from "./data-display.js";
export type AnimatedStatisticProps = Omit<StatisticProps, "descriptor" | "renderValue"> & Readonly<{
    descriptor: Omit<StatisticProps["descriptor"], "value">;
    value: number;
    /** Explicit locale keeps formatting deterministic. */
    locale: string;
    format?: Intl.NumberFormatOptions;
    /** `false` for a value that changes by itself every second or so (a clock, a live price): only a result moves. */
    animated?: boolean;
}>;
/** A result whose changed digits move, as NumberFlow does on Web. Statistic owns the one spoken, final value. */
export declare function AnimatedStatistic({ descriptor, value, locale, format, animated, ...props }: AnimatedStatisticProps): import("react").JSX.Element;
//# sourceMappingURL=statistic-motion.d.ts.map
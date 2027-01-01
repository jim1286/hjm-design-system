import { type ReactNode } from "react";
import { Animated } from "react-native";
/** Progress (0 → 1) of each part of a finished flow, given to the Result that CompletionScreen draws; a plain one has none. */
export type ResultEntrance = Readonly<{
    iconOpacity: Animated.Value;
    iconScale: Animated.Value;
    title: Animated.Value;
    description: Animated.Value;
    content: Animated.Value;
    /** dp each text part rises; 0 under reduced motion. */
    distance: number;
}>;
export declare const ResultEntranceContext: import("react").Context<Readonly<{
    iconOpacity: Animated.Value;
    iconScale: Animated.Value;
    title: Animated.Value;
    description: Animated.Value;
    content: Animated.Value;
    /** dp each text part rises; 0 under reduced motion. */
    distance: number;
}> | null>;
/** Plays once when the screen mounts. An app in the background shows the end state. */
export declare function useResultEntrance(reducedMotion: boolean): ResultEntrance;
export declare function EnterRise({ progress, distance, children }: Readonly<{
    progress: Animated.Value;
    distance: number;
    children: ReactNode;
}>): import("react").JSX.Element;
//# sourceMappingURL=result-entrance.d.ts.map
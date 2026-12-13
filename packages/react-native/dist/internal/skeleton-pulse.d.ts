import { Animated } from "react-native";
/**
 * The placeholder pulse of `skeletonRecipe.animation`, shared by Skeleton and ListRow `loading` (2026-12-12). ListRow
 * drew the same fill without the pulse, so a loading screen mixing both showed a steady darker grey beside the pulsing
 * blocks (Utilverse 랭킹: rows darker than the podium covers). The recipe declares reducedMotion "static": the value is
 * pinned to the opaque end instead of running at a 0ms duration.
 */
export declare function useSkeletonOpacity(animated: boolean): Animated.AnimatedInterpolation<number> | number;
//# sourceMappingURL=skeleton-pulse.d.ts.map
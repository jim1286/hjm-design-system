import { useEffect, useState } from "react";
import { Animated, Easing } from "react-native";
import { easing } from "@hjmds/design-contracts/foundations";
import { skeletonRecipe } from "@hjmds/design-contracts/recipes";
import { useHjmNativeTheme } from "../provider.js";
import { settleValue } from "./settle-value.js";
/**
 * The placeholder pulse of `skeletonRecipe.animation`, shared by Skeleton and ListRow `loading` (2026-12-12). ListRow
 * drew the same fill without the pulse, so a loading screen mixing both showed a steady darker grey beside the pulsing
 * blocks (Utilverse 랭킹: rows darker than the podium covers). The recipe declares reducedMotion "static": the value is
 * pinned to the opaque end instead of running at a 0ms duration.
 */
export function useSkeletonOpacity(animated) {
    const { environment } = useHjmNativeTheme();
    const { duration, easing: easingName, fromOpacity, toOpacity } = skeletonRecipe.animation;
    const shouldAnimate = animated && !environment.reducedMotion;
    const [pulse] = useState(() => new Animated.Value(shouldAnimate ? 0 : 1));
    useEffect(() => {
        if (!shouldAnimate) {
            settleValue(pulse, 1);
            return undefined;
        }
        const curve = easing[easingName];
        const step = (toValue) => Animated.timing(pulse, {
            duration,
            easing: Easing.bezier(curve[0], curve[1], curve[2], curve[3]),
            toValue,
            useNativeDriver: true,
        });
        const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
        loop.start();
        return () => loop.stop();
    }, [duration, easingName, pulse, shouldAnimate]);
    return shouldAnimate ? pulse.interpolate({ inputRange: [0, 1], outputRange: [fromOpacity, toOpacity] }) : toOpacity;
}
//# sourceMappingURL=skeleton-pulse.js.map
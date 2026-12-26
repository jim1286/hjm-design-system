import { jsx as _jsx } from "react/jsx-runtime";
import { easing } from "@hjmds/design-contracts/foundations";
import { buttonRecipe } from "@hjmds/design-contracts/recipes/base";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";
import { useHjmNativeTheme } from "../provider.js";
const { progress } = buttonRecipe;
/**
 * One of several things a control shows in the same place (label → spinner → check). The outgoing layer fades out
 * while the incoming one fades in and rises. The state behind it has already changed: nothing waits for the motion.
 */
export function SwapLayer({ shown, unmountHidden = false, style, children }) {
    const { reducedMotion } = useHjmNativeTheme().environment;
    const [visibility] = useState(() => new Animated.Value(shown ? 1 : 0));
    const [present, setPresent] = useState(shown);
    const previous = useRef(shown);
    useEffect(() => {
        if (previous.current === shown)
            return;
        previous.current = shown;
        if (shown)
            setPresent(true);
        Animated.timing(visibility, {
            toValue: shown ? 1 : 0,
            duration: shown ? progress.enter : progress.exit,
            easing: shown ? Easing.bezier(...easing.enter) : Easing.bezier(...easing.exit),
            useNativeDriver: true,
        }).start(({ finished }) => { if (finished && !shown)
            setPresent(false); });
    }, [shown, visibility]);
    useEffect(() => () => visibility.stopAnimation(), [visibility]);
    if (unmountHidden && !shown && !present)
        return null;
    return (_jsx(Animated.View, { pointerEvents: shown ? "auto" : "none", style: [style, {
                opacity: visibility,
                ...(reducedMotion ? {} : { transform: [{ translateY: visibility.interpolate({ inputRange: [0, 1], outputRange: [progress.distance, 0] }) }] }),
            }], children: children }));
}
//# sourceMappingURL=swap-layer.js.map
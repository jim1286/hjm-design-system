import { jsx as _jsx } from "react/jsx-runtime";
import { completionScreenRecipe } from "@hjmds/design-contracts/components/completion-screen";
import { easing, motion, spring, stagger } from "@hjmds/design-contracts/foundations";
import { createContext, useEffect, useRef, useState } from "react";
import { Animated, AppState, Easing } from "react-native";
export const ResultEntranceContext = createContext(null);
/** Plays once when the screen mounts. An app in the background shows the end state. */
export function useResultEntrance(reducedMotion) {
    const { entrance: recipe } = completionScreenRecipe;
    const [{ play, still, entrance }] = useState(() => {
        const play = AppState.currentState === "active";
        const start = () => new Animated.Value(play ? 0 : 1);
        const entrance = {
            iconOpacity: start(),
            iconScale: new Animated.Value(play && !reducedMotion ? recipe.iconScale : 1),
            title: start(),
            description: start(),
            content: start(),
            distance: reducedMotion ? 0 : stagger.distance,
        };
        return { play, still: reducedMotion, entrance };
    });
    const finished = useRef(!play);
    useEffect(() => {
        if (finished.current)
            return undefined;
        const enter = Easing.bezier(...easing.enter);
        const parts = [entrance.title, entrance.description, entrance.content];
        // Strict Mode runs effects twice and the cleanup lands every part, so a start sets its own first frame.
        for (const value of [entrance.iconOpacity, ...parts])
            value.setValue(0);
        if (!still)
            entrance.iconScale.setValue(recipe.iconScale);
        const group = Animated.parallel([
            Animated.timing(entrance.iconOpacity, { toValue: 1, duration: recipe.iconFade, easing: enter, useNativeDriver: true }),
            ...(still ? [] : [Animated.spring(entrance.iconScale, { toValue: 1, ...spring[recipe.iconSpring], useNativeDriver: true })]),
            ...parts.map((value, index) => Animated.timing(value, {
                toValue: 1,
                duration: motion.normal,
                delay: still ? 0 : (index + 1) * stagger.step,
                easing: enter,
                useNativeDriver: true,
            })),
        ]);
        const settle = () => {
            group.stop();
            for (const value of [entrance.iconOpacity, entrance.iconScale, ...parts])
                value.setValue(1);
        };
        group.start(({ finished: done }) => { if (done)
            finished.current = true; });
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active")
                return;
            finished.current = true;
            settle();
        });
        return () => { subscription.remove(); settle(); };
        // Mount only: the entrance is never replayed.
    }, []);
    return entrance;
}
export function EnterRise({ progress, distance, children }) {
    return (_jsx(Animated.View, { style: { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }, children: children }));
}
//# sourceMappingURL=result-entrance.js.map
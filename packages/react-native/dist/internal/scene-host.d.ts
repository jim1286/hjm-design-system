import { Component, type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import { type SharedValue } from "react-native-reanimated";
export type SceneClock = Readonly<{
    /** Seconds. It starts at `stillTime` and stands still while nothing should move. */
    time: SharedValue<number>;
    /** False while the clock stands, so the scene can rest whatever else it moves. */
    moving: boolean;
    /** What to draw on, in points: the backdrop's own size, or half of it with `resolutionScale={2}`. Never zero. */
    size: Readonly<{
        width: number;
        height: number;
    }>;
}>;
export type SceneHostProps = Readonly<{
    /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
    children?: ReactNode;
    /** False stops the clock, for a tab or a screen nobody sees. */
    visible?: boolean;
    /** True stops the clock because the person asked for it. */
    paused?: boolean;
    /** True keeps a still picture. The product reads the phone's low power mode; HJM brings no battery module. */
    lowPower?: boolean;
    /** Seconds the clock starts from: the one picture shown where nothing may move. Default 4. */
    stillTime?: number;
    /** Least milliseconds between two drawings. Default 0, every frame; 50 is enough for clouds. */
    frameIntervalMs?: number;
    /** 2 draws at half size and enlarges: a quarter of the pixels, for scenes with no fine line. */
    resolutionScale?: 1 | 2;
    /** Names the scene as a picture. Without it the scene is decoration and is not read. */
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
}>;
type Draw = (clock: SceneClock, reduced: boolean) => ReactNode;
/** Ground, clock and stopping rules shared by the named scenes and a product's own. No Skia here. */
export declare function SceneHost({ children, style, ...layer }: SceneHostProps & Readonly<{
    draw: Draw;
}>): import("react").JSX.Element;
/** A scene that cannot be drawn costs the picture, not the product's content. */
export declare class SceneBoundary extends Component<{
    children: ReactNode;
}, {
    failed: boolean;
}> {
    state: {
        failed: boolean;
    };
    static getDerivedStateFromError(): {
        failed: boolean;
    };
    render(): ReactNode;
}
/** Lays its children out at `1 / by` of `size` and enlarges them back over it. */
export declare function SceneScale({ by, size, children }: Readonly<{
    by: 1 | 2;
    size: SceneClock["size"];
    children: ReactNode;
}>): import("react").JSX.Element;
type RenderScene = (clock: SceneClock) => ReactNode;
/** The product's scene. A new `sceneKey` fades the next one in over the last, which stays solid beneath it: fading both would show the ground. */
export declare function ProductScene({ render, sceneKey, resolutionScale, reduced, clock }: Readonly<{
    render: RenderScene;
    sceneKey: string | number | undefined;
    resolutionScale: 1 | 2;
    reduced: boolean;
    clock: SceneClock;
}>): import("react").JSX.Element;
export {};
//# sourceMappingURL=scene-host.d.ts.map
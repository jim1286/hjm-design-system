import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/** The clock in seconds. Native hands a Reanimated shared value over here; a page has no UI thread, so it is listened to. */
export type SceneTime = Readonly<{
    value: number;
    /** Calls `draw` at once and again on every step. Returns what an effect returns to stop it. */
    onChange: (draw: (seconds: number) => void) => () => void;
}>;
export type SceneClock = Readonly<{
    time: SceneTime;
    /** False while the clock stands, so the scene can rest whatever else it moves. */
    moving: boolean;
    /** What to draw on, in CSS pixels: the backdrop's own size, or half of it with `resolutionScale={2}`. Never zero. */
    size: Readonly<{
        width: number;
        height: number;
    }>;
}>;
type RenderScene = (clock: SceneClock) => ReactNode;
export type SceneBackdropProps = Readonly<{
    /** The product's own scene: a canvas or elements moved from `time`. React does not render on a frame. Fill `size`. */
    renderScene: RenderScene;
    /** Which scene this is. A new key fades the next scene in; the same key draws in place. */
    sceneKey?: string | number;
    /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
    children?: ReactNode;
    /** False stops the clock. Out of the viewport and in a hidden page it stops by itself. */
    visible?: boolean;
    /** True stops the clock because the person asked for it. */
    paused?: boolean;
    /** True keeps a still picture. */
    lowPower?: boolean;
    /** Seconds the clock starts from: the one picture shown where nothing may move. Default 4. */
    stillTime?: number;
    /** Least milliseconds between two drawings. Default 0, every frame. */
    frameIntervalMs?: number;
    /** 2 draws at half size and enlarges: a quarter of the pixels. */
    resolutionScale?: 1 | 2;
    /** Names the scene as a picture. Without it the scene is decoration and is not read. */
    accessibilityLabel?: string;
    className?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** SceneBackdrop (beta): the product's slow scene behind content. One a screen. The named scenes are Native only. */
export declare function SceneBackdrop({ children, className, layoutStyle, ...layer }: SceneBackdropProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=scene-backdrop.d.ts.map
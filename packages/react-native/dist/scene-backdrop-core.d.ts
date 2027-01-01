import type { ReactNode } from "react";
import { type SceneClock, type SceneHostProps } from "./internal/scene-host.js";
export type { SceneClock };
export type SceneBackdropCoreProps = SceneHostProps & Readonly<{
    /** The product's own scene. Move it from `time` on the UI thread; React does not render on a frame. Fill `size`. */
    renderScene: (clock: SceneClock) => ReactNode;
    /** Which scene this is, such as the side of the cabin. A new key fades the next scene in; the same key draws in place. */
    sceneKey?: string | number;
}>;
/**
 * SceneBackdropCore (beta): SceneBackdrop for the product's own scene, without the named ones and so without Skia. Draw with
 * Views, SVG or Skia; the clock, its stopping rules and the fade are here.
 */
export declare function SceneBackdropCore({ renderScene, sceneKey, resolutionScale, ...host }: SceneBackdropCoreProps): import("react").JSX.Element;
//# sourceMappingURL=scene-backdrop-core.d.ts.map
import { type SceneBackdropDescriptor } from "@hjmds/design-contracts/components/scene-backdrop";
import { type SceneClock, type SceneHostProps } from "./internal/scene-host.js";
import { type SceneBackdropCoreProps } from "./scene-backdrop-core.js";
export type { SceneBackdropName, SceneBackdropStrength } from "@hjmds/design-contracts/components/scene-backdrop";
export type { SceneClock };
export type SceneBackdropProps = (SceneHostProps & SceneBackdropDescriptor & Readonly<{
    renderScene?: never;
    sceneKey?: never;
}>) | (SceneBackdropCoreProps & Readonly<{
    scene?: never;
    strength?: never;
    color?: never;
}>);
/**
 * SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. Chosen by
 * name with `scene`, or drawn by the product with `renderScene`, which ./scene-backdrop-core offers without Skia.
 */
export declare function SceneBackdrop(props: SceneBackdropProps): import("react").JSX.Element;
//# sourceMappingURL=scene-backdrop.d.ts.map
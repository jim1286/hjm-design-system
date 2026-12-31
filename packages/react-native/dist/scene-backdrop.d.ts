import { type SceneBackdropDescriptor } from "@hjmds/design-contracts/components/scene-backdrop";
import { type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
export type { SceneBackdropName, SceneBackdropStrength } from "@hjmds/design-contracts/components/scene-backdrop";
export type SceneBackdropProps = SceneBackdropDescriptor & Readonly<{
    /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
    children?: ReactNode;
    /** False stops the clock, for a tab or a screen nobody sees. */
    visible?: boolean;
    style?: StyleProp<ViewStyle>;
}>;
/** SceneBackdrop (beta): a slow scene behind content, on the theme's own ground. One a screen; never in list rows. */
export declare function SceneBackdrop({ scene, strength, color, children, visible, style }: SceneBackdropProps): import("react").JSX.Element;
//# sourceMappingURL=scene-backdrop.d.ts.map
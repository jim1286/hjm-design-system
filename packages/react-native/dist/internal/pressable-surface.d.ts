import { pressScale, type PressMotion } from "@hjmds/design-contracts/foundations";
import { forwardRef, type ComponentRef, type ReactNode } from "react";
import { type PressableProps, type StyleProp, type View, type ViewStyle } from "react-native";
export type { PressMotion };
/** Which `pressScale` step the face shrinks to. `none` draws one host, without a face (rows, keypads, steppers). */
export type PressTarget = keyof typeof pressScale | "none";
type PressState = Readonly<{
    pressed: boolean;
}>;
type PressableSurfaceOwnProps = Readonly<{
    press: PressTarget;
    /** The control's paint. Placement keys found in it (width, flex, margin, position…) move to the touch target. */
    style?: StyleProp<ViewStyle> | ((state: PressState) => StyleProp<ViewStyle>);
    /** The caller's placement, always on the touch target and after `style`. */
    layoutStyle?: StyleProp<ViewStyle>;
    /** `false` while the control accepts no press but stays enabled for assistive technology (a pending button). */
    feedback?: boolean;
    /** Cards and rows that live in a scroller: answer after 70ms and let go after 8px of travel. */
    scrollAware?: boolean;
    children?: ReactNode | ((state: PressState) => ReactNode);
}>;
export type PressableSurfaceProps = Omit<PressableProps, "children" | "style" | "unstable_pressDelay"> & PressableSurfaceOwnProps;
type PressHandlers = Pick<PressableProps, "disabled" | "onPressIn" | "onPressOut" | "onTouchStart" | "onTouchMove">;
type PressHostProps = Pick<PressableProps, "onPressIn" | "onPressOut" | "onTouchStart" | "onTouchMove" | "unstable_pressDelay"> & Readonly<{
    style: () => StyleProp<ViewStyle>;
    children: ReactNode;
}>;
/**
 * The host props behind `PressableSurface`, for a control whose Pressable is created by someone else (a router's
 * `renderLink`). Spread the result over that Pressable last.
 */
export declare function usePressableSurface({ press, style, layoutStyle, children, feedback, scrollAware, }: PressableSurfaceOwnProps, { disabled, onPressIn, onPressOut, onTouchStart, onTouchMove }: PressHandlers): PressHostProps;
/**
 * The one press response of HJM Native controls. The touch target keeps its size and place; only the face inside it
 * shrinks, on the native driver, from wherever the last movement left it.
 */
export declare const PressableSurface: ReturnType<typeof forwardRef<ComponentRef<typeof View>, PressableSurfaceProps>>;
/** `pressMotion` prop → the control's own step. */
export declare function resolvePressTarget(motion: PressMotion | undefined, target: PressTarget): PressTarget;
//# sourceMappingURL=pressable-surface.d.ts.map
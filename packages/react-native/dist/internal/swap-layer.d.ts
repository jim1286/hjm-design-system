import { type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
/**
 * One of several things a control shows in the same place (label → spinner → check). The outgoing layer fades out
 * while the incoming one fades in and rises. The state behind it has already changed: nothing waits for the motion.
 */
export declare function SwapLayer({ shown, unmountHidden, style, children }: Readonly<{
    shown: boolean;
    /** Drops the layer once it has faded out; a hidden spinner would keep spinning. */
    unmountHidden?: boolean;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}>): import("react").JSX.Element | null;
//# sourceMappingURL=swap-layer.d.ts.map
import { forwardRef, type ComponentRef } from "react";
import type { View as NativeView } from "react-native";
import { type IconButtonProps } from "./actions.js";
export type LikeButtonProps = Readonly<{
    /** The product's value; show the new one at once and put it back if the request fails. */
    liked: boolean;
    onLikedChange: (liked: boolean) => void;
    /** What is liked, the same in both states: the selected state says whether it is on. */
    label: string;
    disabled?: boolean;
}> & Pick<IconButtonProps, "edge" | "layoutStyle">;
/** An icon-only heart. It bursts only when this person turns it on, never on mount or for a value from elsewhere. */
export declare const LikeButton: ReturnType<typeof forwardRef<ComponentRef<typeof NativeView>, LikeButtonProps>>;
//# sourceMappingURL=like-button.d.ts.map
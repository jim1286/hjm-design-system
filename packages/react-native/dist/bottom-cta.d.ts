import { type ComponentRef, type ReactNode, type Ref } from "react";
import { type PressableProps, type View as NativeView } from "react-native";
import { type ButtonSize, type ButtonTone } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type BottomCTAAction = Readonly<{
    label: string;
    onPress: NonNullable<PressableProps["onPress"]>;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    disabled?: boolean;
    loading?: boolean;
    loadingLabel?: ReactNode;
    /** Default `bottomCtaRecipe.button.size` (large). */
    size?: ButtonSize;
    tone?: ButtonTone;
    /** Decorative Button adornments; label remains the action name. */
    leading?: ReactNode;
    trailing?: ReactNode;
    /**
     * Ref to this action's button. Native overlays return focus only to an explicit target
     * (`ImmersiveOverlay`/`Dialog` `returnFocusRef`), so the action that opens one must expose its button
     * (2026-10-18 Utilverse display board: focus did not come back after closing the board).
     */
    buttonRef?: Ref<ComponentRef<typeof NativeView>>;
}>;
export type BottomCTAProps = Readonly<{
    primaryAction: BottomCTAAction;
    /** A second HJM action descriptor or an arbitrary product-owned action node. */
    secondaryAction?: BottomCTAAction | ReactNode;
    description?: string;
    /** Above the copy and buttons: what the user confirms with this action (a total, an agreement row, a short notice). */
    topAccessory?: ReactNode;
    /** Under the buttons: a quiet way out or a condition ("나중에 할게요", a terms link). Keep it to one line. */
    bottomAccessory?: ReactNode;
    /**
     * Whether content continues under the bar's top edge, which then dissolves into the ground (`bottomCtaRecipe.fade`).
     * Inside a ScreenLayout the screen knows and this is not needed. Outside one the default is `true`; pass `false` when
     * the page fits or is scrolled to its end.
     */
    contentBelow?: boolean;
    accessibilityLabel?: string;
    safeAreaBottom?: number;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
export declare function isBottomCTAAction(value: BottomCTAAction | ReactNode): value is BottomCTAAction;
/** Native sticky-action content; products own its screen-edge positioning. */
export declare function BottomCTA({ primaryAction, secondaryAction, description, topAccessory, bottomAccessory, contentBelow, accessibilityLabel, safeAreaBottom, layoutStyle, testID, ...removedProps }: BottomCTAProps): import("react").JSX.Element;
//# sourceMappingURL=bottom-cta.d.ts.map
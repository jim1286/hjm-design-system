import { type HTMLAttributes, type MouseEventHandler, type ReactNode, type Ref } from "react";
import { type ButtonSize, type ButtonTone } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type BottomCTAAction = Readonly<{
    label: string;
    /** A regular button requires a handler; submit/reset may use the browser's native form action. */
    onClick?: MouseEventHandler<HTMLButtonElement>;
    type?: "button" | "submit" | "reset";
    /** HTML form owner, including a form in a Sheet body while this action is in its footer. */
    form?: string;
    accessibilityLabel?: string;
    disabled?: boolean;
    loading?: boolean;
    loadingLabel?: string;
    size?: ButtonSize;
    tone?: ButtonTone;
    /** Decorative Button adornments; label remains the action name. */
    leading?: ReactNode;
    trailing?: ReactNode;
    /**
     * Ref to this action's button. The component `ref` names the bar; a dialog or overlay opened from the primary
     * action needs the button itself to return focus to on close (2026-10-18 Utilverse display board).
     */
    buttonRef?: Ref<HTMLButtonElement>;
}>;
export type BottomCTAProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & Readonly<{
    primaryAction: BottomCTAAction;
    secondaryAction?: BottomCTAAction | ReactNode;
    description?: string;
    /** Compact content above the copy and actions, for example a price line or a consent row. */
    topAccessory?: ReactNode;
    /** Compact content under the actions, for example a text button or a legal line. */
    bottomAccessory?: ReactNode;
    /**
     * Whether content continues under the bar, which then fades into it. Omitted, a sticky bar measures it and a
     * ScreenLayout footer follows its body; pass it only when the scroller is outside the bar's container.
     */
    contentBelow?: boolean;
    accessibilityLabel?: string;
    safeAreaBottom?: number;
    /** Sticky remains in document flow; fixed overlays would need a measured content spacer. */
    position?: "flow" | "sticky";
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** One primary action with optional supporting copy and a secondary action, matching Native's slots. */
export declare const BottomCTA: import("react").ForwardRefExoticComponent<Omit<HTMLAttributes<HTMLDivElement>, "children"> & Readonly<{
    primaryAction: BottomCTAAction;
    secondaryAction?: BottomCTAAction | ReactNode;
    description?: string;
    /** Compact content above the copy and actions, for example a price line or a consent row. */
    topAccessory?: ReactNode;
    /** Compact content under the actions, for example a text button or a legal line. */
    bottomAccessory?: ReactNode;
    /**
     * Whether content continues under the bar, which then fades into it. Omitted, a sticky bar measures it and a
     * ScreenLayout footer follows its body; pass it only when the scroller is outside the bar's container.
     */
    contentBelow?: boolean;
    accessibilityLabel?: string;
    safeAreaBottom?: number;
    /** Sticky remains in document flow; fixed overlays would need a measured content spacer. */
    position?: "flow" | "sticky";
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & import("react").RefAttributes<HTMLDivElement>>;
//# sourceMappingURL=bottom-cta.d.ts.map
import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type RefreshingContentProps = Readonly<{
    /** Newer data is on its way for content that is already shown. The first load is a Skeleton, a failure a notice. */
    refreshing: boolean;
    /** Announced when the wait becomes visible ("Updating match details"). */
    refreshingLabel: string;
    /** When the shown data is from ("As of 10:20 AM"). Stays at full strength. */
    asOf?: string;
    children: ReactNode;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Keeps content readable and pressable while it refreshes, only fainter; a quick reply changes nothing on screen. */
export declare function RefreshingContent({ refreshing, refreshingLabel, asOf, children, layoutStyle }: RefreshingContentProps): import("react").JSX.Element;
//# sourceMappingURL=refreshing-content.d.ts.map
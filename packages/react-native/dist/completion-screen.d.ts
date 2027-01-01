import { type CompletionScreenDescriptor } from "@hjmds/design-contracts/components/completion-screen";
import { type ReactNode } from "react";
import { type BottomCTAAction } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type ResultProps } from "./feedback.js";
import { type ScreenLayoutProps } from "./screens.js";
export type CompletionScreenProps = Omit<CompletionScreenDescriptor, "status"> & Readonly<{
    /** Names the screen; not drawn, because the outcome is the visible title. */
    screenTitle: string;
    status?: CompletionScreenDescriptor["status"];
    renderIcon?: NonNullable<ResultProps["renderIcon"]>;
    /** What the flow produced (a receipt, the new item). */
    children?: ReactNode;
    primaryAction: BottomCTAAction;
    secondaryAction?: BottomCTAAction;
    exit?: NonNullable<ScreenLayoutProps["exit"]>;
    /** A decorative layer over the screen, e.g. `<Celebration eventId={…} />`. Never pressable or spoken. */
    celebration?: ReactNode;
    safeAreaTop?: number;
    safeAreaBottom?: number;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * The end of a flow: one outcome in the middle, the next action fixed at the bottom. The outcome enters once, when the
 * screen mounts; the actions stand from the first frame.
 */
export declare function CompletionScreen({ screenTitle, status, title, description, renderIcon, children, primaryAction, secondaryAction, exit, celebration, safeAreaTop, safeAreaBottom, layoutStyle }: CompletionScreenProps): import("react").JSX.Element;
//# sourceMappingURL=completion-screen.d.ts.map
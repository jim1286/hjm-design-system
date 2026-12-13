import { type HTMLAttributes, type MouseEventHandler, type ReactNode } from "react";
import { type ScreenExit } from "./internal/screen-exit.js";
import { type TopBarActionGroupItemDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type TopBarProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & Readonly<{
    title?: string;
    /** Product control in the shared title slot; exclusive with text title affordances. */
    titleContent?: ReactNode;
    /** @deprecated Header supporting copy is no longer displayed; retained until the next major API cleanup. */
    subtitle?: string;
    titleLeading?: ReactNode;
    onTitleClick?: MouseEventHandler<HTMLButtonElement>;
    titleAccessibilityLabel?: string;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Leaving this screen: icon-only back/close fixed at the leading edge (2026-10-17). Exclusive with `leading`. */
    exit?: ScreenExit;
    leading?: ReactNode;
    trailing?: ReactNode;
    actions?: ReactNode;
    centered?: boolean;
    safeAreaTop?: number;
    /** Share a product scene behind the bar without replacing its layout or controls. */
    surface?: "default" | "transparent";
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Screen chrome stays composable inside pages and dialogs, without adding a second banner landmark. */
export declare const TopBar: import("react").ForwardRefExoticComponent<Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> & Readonly<{
    title?: string;
    /** Product control in the shared title slot; exclusive with text title affordances. */
    titleContent?: ReactNode;
    /** @deprecated Header supporting copy is no longer displayed; retained until the next major API cleanup. */
    subtitle?: string;
    titleLeading?: ReactNode;
    onTitleClick?: MouseEventHandler<HTMLButtonElement>;
    titleAccessibilityLabel?: string;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Leaving this screen: icon-only back/close fixed at the leading edge (2026-10-17). Exclusive with `leading`. */
    exit?: ScreenExit;
    leading?: ReactNode;
    trailing?: ReactNode;
    actions?: ReactNode;
    centered?: boolean;
    safeAreaTop?: number;
    /** Share a product scene behind the bar without replacing its layout or controls. */
    surface?: "default" | "transparent";
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & import("react").RefAttributes<HTMLDivElement>>;
export type TopBarActionGroupIconRenderProps = Readonly<{
    color: string;
    /** Pixel size resolved from `topBarRecipe.actionGroup.glyph`. */
    size: number;
    strokeWidth: number;
    disabled: boolean;
}>;
export type TopBarActionGroupAction = TopBarActionGroupItemDescriptor & Readonly<{
    onClick: MouseEventHandler<HTMLButtonElement>;
    /** Lucide icon for this tool; HJM supplies color, size and stroke. */
    renderIcon: (props: TopBarActionGroupIconRenderProps) => ReactNode;
}>;
export type TopBarActionGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & Readonly<{
    /** Two or three icon-only tools in reading order, e.g. more then close. */
    actions: readonly TopBarActionGroupAction[];
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export declare const TopBarActionGroup: import("react").ForwardRefExoticComponent<Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & Readonly<{
    /** Two or three icon-only tools in reading order, e.g. more then close. */
    actions: readonly TopBarActionGroupAction[];
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & import("react").RefAttributes<HTMLDivElement>>;
//# sourceMappingURL=top-bar.d.ts.map
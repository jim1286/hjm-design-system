import { type BottomNavigationActivation, type BottomNavigationConfiguration, type BottomNavigationDescriptor, type ResolvedBottomNavigationItemDescriptor } from "@hjmds/design-contracts/components/bottom-navigation";
import { type AnchorHTMLAttributes, type HTMLAttributes, type MouseEvent, type ReactElement, type ReactNode, type RefAttributes } from "react";
export { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type BottomNavigationInsetProviderProps = Readonly<{
    children: ReactNode;
}>;
/** Wrap the app shell that holds both the screens and the BottomNavigation. */
export declare function BottomNavigationInsetProvider({ children }: BottomNavigationInsetProviderProps): import("react").JSX.Element;
/**
 * Bottom height covered by the BottomNavigation inside the nearest provider; 0 outside one. For layouts that are not
 * a ScreenLayout: inside one the shell already pads by it, so adding it again doubles the space.
 */
export declare function useBottomNavigationInset(): number;
export type BottomNavigationIconRenderProps<Key extends string = string, IconName extends string = string> = Readonly<{
    item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
    name: IconName;
    selected: boolean;
    color: "currentColor";
    size: number;
    strokeWidth: number;
    scale: number;
}>;
export type BottomNavigationLinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> & Readonly<{
    href: string;
    children: ReactNode;
    "data-state": "idle" | "selected";
}>;
export type BottomNavigationProps<Key extends string = string, IconName extends string = string> = Omit<HTMLAttributes<HTMLElement>, "aria-label" | "aria-labelledby" | "children" | "dir" | "onChange" | "role"> & Readonly<{
    descriptor: BottomNavigationDescriptor<Key, IconName>;
    configuration?: BottomNavigationConfiguration;
    getHref: (item: ResolvedBottomNavigationItemDescriptor<Key, IconName>) => string;
    renderIcon: (props: BottomNavigationIconRenderProps<Key, IconName>) => ReactNode;
    /** Framework navigation adapter, for example Next.js Link. */
    renderLink?: (props: BottomNavigationLinkRenderProps) => ReactElement;
    /**
     * Centered sibling action. In a capsule it sits beside the destinations, or among them with
     * `configuration.primaryActionPlacement: "inline"`.
     */
    primaryAction?: ReactNode;
    /**
     * Capsule only: a separate round control before the capsule (for example "back to home"). HJM draws the round
     * frame in the capsule's paint and height; pass an icon-only `IconButton` or link (it carries the accessible name).
     */
    leadingAction?: ReactNode;
    /**
     * Capsule only: the material the capsule is made of, drawn behind its destinations in place of the opaque surface, its
     * line and its shadow (a blurred backdrop, for example). It fills the capsule and owns its own edge. Unreleased, as Native.
     */
    renderSurface?: () => ReactNode;
    onActivate?: (activation: BottomNavigationActivation<Key>) => void;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function isUnmodifiedPrimaryBottomNavigationClick(event: Pick<MouseEvent<HTMLAnchorElement>, "altKey" | "button" | "ctrlKey" | "defaultPrevented" | "metaKey" | "shiftKey">): boolean;
export declare function shouldHideBottomNavigationForKeyboard(input: Readonly<{
    behavior: "hide" | "remain";
    layoutViewportHeight: number;
    visualViewportHeight: number;
    visualViewportOffsetTop?: number;
    visualViewportScale?: number;
}>): boolean;
export declare function getBottomNavigationGridColumn(index: number, itemCount: number, distribution: "equal" | "center-gap"): number | undefined;
export declare const BottomNavigation: <Key extends string = string, IconName extends string = string>(props: BottomNavigationProps<Key, IconName> & RefAttributes<HTMLElement>) => ReactElement | null;
//# sourceMappingURL=bottom-navigation.d.ts.map
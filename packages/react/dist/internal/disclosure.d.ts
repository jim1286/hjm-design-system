import { type ReactNode } from "react";
export type DisclosureProps = Readonly<{
    open: boolean;
    /** Renders the region; `hidden` turns true only once it has folded away. */
    children: (state: Readonly<{
        hidden: boolean;
    }>) => ReactNode;
    /** Keep the closed region mounted. */
    keepMounted: boolean;
}>;
/**
 * Height of Collapsible and Accordion. Closing takes the region out of the accessibility tree, focus order and hit
 * testing at once; only its height is still on the way. Reversed midway, it turns around where it stands.
 */
export declare function Disclosure({ open, keepMounted, children }: DisclosureProps): import("react").JSX.Element | null;
//# sourceMappingURL=disclosure.d.ts.map
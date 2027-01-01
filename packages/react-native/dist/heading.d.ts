import { type HeadingDescriptor } from "@hjmds/design-contracts/components/heading";
import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type HeadingProps = HeadingDescriptor & Readonly<{
    children: ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    /** Text alignment inside the heading box; Web inherits it from the container's text-align. */
    align?: "start" | "center";
    /** Cut the text with an ellipsis after this many lines; wraps in full when omitted. */
    numberOfLines?: number;
}>;
export declare function Heading({ level, semanticLevel, children, layoutStyle, align, numberOfLines }: HeadingProps): import("react").JSX.Element;
//# sourceMappingURL=heading.d.ts.map
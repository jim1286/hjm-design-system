import { type ReactNode } from "react";
import type { SortableItem } from "@hjmds/design-contracts/components/interaction-adapters";
import { type ComposeCarouselAccessibleName } from "@hjmds/design-contracts/components/carousel";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/** @deprecated Use `CarouselProps` of `Carousel`. */
export type CarouselMotionProps = {
    navigation?: "buttons" | "counter";
    slides: readonly SortableItem[];
    currentKey: string;
    onCurrentKeyChange(key: string): void;
    /** Optional localized position/name composer shared with the base Carousel. */
    composeAccessibleName?: ComposeCarouselAccessibleName;
    renderSlide(item: SortableItem): ReactNode;
    label: string;
    previousLabel: string;
    nextLabel: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
};
/**
 * @deprecated Use `Carousel` from `@hjmds/react/carousel`: since 2027-01-01 it follows the finger itself, without an optional
 * peer. Retained until the next major API cleanup.
 */
export declare function CarouselMotion(props: CarouselMotionProps): import("react").JSX.Element;
//# sourceMappingURL=carousel-motion.d.ts.map
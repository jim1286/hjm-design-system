import { type HTMLAttributes, type ReactNode } from "react";
import { type CarouselSlideDescriptor, type CarouselSelection, type CarouselAutoplayConfig, type ComposeCarouselAccessibleName, type ComposePageIndicatorAccessibleName } from "@hjmds/design-contracts/components/carousel";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type CarouselLabels = Readonly<{
    previous: string;
    next: string;
    navigation: string;
    /** Name the rotation button, which only `autoplay` draws; required with it. */
    pause?: string;
    resume?: string;
}>;
export type CarouselProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & CarouselSelection & Readonly<{
    label: string;
    slides: readonly CarouselSlideDescriptor[];
    renderSlide: (slide: CarouselSlideDescriptor) => ReactNode;
    composeAccessibleName: ComposeCarouselAccessibleName;
    labels: CarouselLabels;
    autoplay?: CarouselAutoplayConfig;
    /**
     * Touch swipe between slides, as on Native (2026-12-23: the mobile Web screen is the app's screen). Default true. Turn it
     * off when a slide draws its own horizontal drag, such as an interactive map. Buttons, dots and arrow keys remain.
     */
    swipeEnabled?: boolean;
    /** Available content height in a bounded host. Navigation stays outside the scrolling slide. */
    slideMaxHeight?: number;
    /**
     * Keep the height of the tallest slide, so the controls below stay under the same finger while slides of different
     * heights change (2026-12-23). Default false: the carousel takes the current slide's height.
     */
    reserveHeight?: boolean;
    /**
     * Position dots, passed to PageIndicator. A dot keeps a 44pt target, so about six slides already wrap to a second
     * line in a card on a phone: narrow the targets with `density="compact"` or limit the dots with `maxVisibleDots`.
     */
    indicator?: Pick<PageIndicatorProps, "density" | "maxVisibleDots">;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type PageIndicatorProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & Readonly<{
    /** Name of the paged region (e.g. "Home pages"); the group's accessible name. */
    label: string;
    count: number;
    /** Zero-based current page; the product pager owns it. */
    currentIndex: number;
    /** Limit visible dots while retaining absolute page names and navigation. */
    maxVisibleDots?: number;
    /** Position-only dots when separate pager controls own navigation. Default true retains 44pt dot targets. */
    interactive?: boolean;
    /** Compact dots retain full target height with narrower, non-overlapping horizontal targets. */
    density?: "comfortable" | "compact";
    /** Requested page from a dot or an arrow key. It can repeat the current index. */
    onCurrentIndexChange: (index: number) => void;
    composeAccessibleName: ComposePageIndicatorAccessibleName;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Carousel's position dots for a product-owned pager (scroll-snap row, virtualized pager). Arrow keys on a dot move
 * one page in reading direction, as in Carousel's controls.
 */
export declare const PageIndicator: import("react").ForwardRefExoticComponent<Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & Readonly<{
    /** Name of the paged region (e.g. "Home pages"); the group's accessible name. */
    label: string;
    count: number;
    /** Zero-based current page; the product pager owns it. */
    currentIndex: number;
    /** Limit visible dots while retaining absolute page names and navigation. */
    maxVisibleDots?: number;
    /** Position-only dots when separate pager controls own navigation. Default true retains 44pt dot targets. */
    interactive?: boolean;
    /** Compact dots retain full target height with narrower, non-overlapping horizontal targets. */
    density?: "comfortable" | "compact";
    /** Requested page from a dot or an arrow key. It can repeat the current index. */
    onCurrentIndexChange: (index: number) => void;
    composeAccessibleName: ComposePageIndicatorAccessibleName;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}> & import("react").RefAttributes<HTMLDivElement>>;
/** Finite keyed cards. Hidden slides stay mounted but cannot receive focus. */
export declare const Carousel: import("react").ForwardRefExoticComponent<CarouselProps & import("react").RefAttributes<HTMLDivElement>>;
//# sourceMappingURL=carousel.d.ts.map
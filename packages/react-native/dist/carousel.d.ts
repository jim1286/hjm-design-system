import { type ReactNode } from "react";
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
export type CarouselProps = CarouselSelection & Readonly<{
    label: string;
    slides: readonly CarouselSlideDescriptor[];
    renderSlide: (slide: CarouselSlideDescriptor) => ReactNode;
    composeAccessibleName: ComposeCarouselAccessibleName;
    labels: CarouselLabels;
    autoplay?: CarouselAutoplayConfig;
    /** Available content height in a bounded host, such as a map overlay. Navigation stays outside the scrolling slide. */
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
    /** Disable the slide gesture when content owns horizontal gestures, such as an interactive map. Buttons and accessibility navigation remain available. */
    swipeEnabled?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export type PageIndicatorLabels = Readonly<{
    previous: string;
    next: string;
}>;
export type PageIndicatorProps = Readonly<{
    /** Name of the paged region, read before the current page name (e.g. "Home pages"). */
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
    /** Current-dot colour: the brand (default) or the primary ink for a pager over a launcher or wallpaper. */
    tone?: "brand" | "neutral";
    /** Requested page from a dot press or an adjustable action. It can repeat the current index. */
    onCurrentIndexChange: (index: number) => void;
    composeAccessibleName: ComposePageIndicatorAccessibleName;
    /** Localized names of the adjustable increment/decrement actions. */
    labels: PageIndicatorLabels;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
/**
 * Carousel's position dots for a product-owned pager. The row is one adjustable element, like a platform page
 * control, so a screen reader hears "label: page name" and swipes up/down to move; each dot is a 44pt target.
 */
export declare function PageIndicator({ label, count, currentIndex, maxVisibleDots, interactive, density, onCurrentIndexChange, composeAccessibleName, labels, tone, layoutStyle, testID }: PageIndicatorProps): import("react").JSX.Element;
export declare function Carousel({ label, slides, renderSlide, composeAccessibleName, labels, autoplay, currentKey, defaultCurrentKey, onCurrentKeyChange, layoutStyle, swipeEnabled, slideMaxHeight, reserveHeight, indicator }: CarouselProps): import("react").JSX.Element;
//# sourceMappingURL=carousel.d.ts.map
import { type ReactNode } from "react";
type LoadingPlaceholderOptions = Readonly<{
    /** The region is loading and has a placeholder. */
    loading: boolean;
    /** The region's own content can be drawn. Anything else (an error, an empty state) replaces the placeholder at once. */
    ready: boolean;
    /** One localized busy name for the whole placeholder. */
    label?: string | undefined;
    /**
     * The placeholder takes the whole body height, as ScreenLayout's ready body does. A screen body that fills it (a swipe
     * deck, a paged launcher, `flex: 1`) could not draw its shape at that size while the wrappers kept their content
     * height (2026-12-12 Utilverse feed card and home launcher skeletons). CompositionLayout leaves it off: its region
     * keeps its content height, so a footer after it does not move.
     */
    fill?: boolean;
    children: ReactNode;
}>;
/**
 * When a loading placeholder is seen (2026-12-23): not at all when the content arrives within `delay`, at least `minimum`
 * once it is on screen, and faded off the content that replaces it. Before that it already takes its place and announces
 * the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling
 * so that the content is neither wrapped nor mounted twice.
 */
export declare function useLoadingPlaceholder({ loading, ready, label, fill, children }: LoadingPlaceholderOptions): Readonly<{
    held: ReactNode;
    leaving: ReactNode;
}>;
export {};
//# sourceMappingURL=loading-placeholder.d.ts.map
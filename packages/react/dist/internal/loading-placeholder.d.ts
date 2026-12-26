import { type ReactNode } from "react";
type LoadingPlaceholderOptions = Readonly<{
    /** The region is loading and has a placeholder. */
    loading: boolean;
    /** The region's own content can be drawn. Anything else (an error, an empty state) replaces the placeholder at once. */
    ready: boolean;
    /** One localized busy name for the whole placeholder. */
    label: string;
    children: ReactNode;
}>;
/**
 * When a loading placeholder is seen (same rule as Native): not at all when the content arrives within `delay`, at least
 * `minimum` once it is on screen, and faded off the content that replaces it. Before that it already takes its place and
 * announces the busy region, so nothing moves when it appears.
 *
 * `held` replaces the region's body. `leaving` lies over the new body for the crossfade; render it as a stable sibling.
 */
export declare function useLoadingPlaceholder({ loading, ready, label, children }: LoadingPlaceholderOptions): Readonly<{
    held: ReactNode;
    leaving: ReactNode;
}>;
export {};
//# sourceMappingURL=loading-placeholder.d.ts.map
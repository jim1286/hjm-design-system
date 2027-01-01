/**
 * Whether content continues under the screen's footer, for a footer that draws its own bar (`contentInset="none"`);
 * `undefined` outside a ScreenLayout. A footer separates itself from content that runs under it, so with nothing
 * left to scroll it draws no edge at all.
 */
export declare const ContentBelowContext: import("react").Context<boolean | undefined>;
/** Set by a `scroll="content"` screen, whose scroller belongs to its body, so that scroller can answer instead. */
export declare const ContentBelowReporterContext: import("react").Context<((below: boolean) => void) | null>;
/** Same owner: how far that scroller has moved, for the screen's title (`screenHeaderRecipe.titleAway`). */
export declare const BodyOffsetReporterContext: import("react").Context<((y: number) => void) | null>;
export type ContentBelowTracker = Readonly<{
    onViewport: (height: number) => void;
    onContent: (height: number) => void;
    onOffset: (y: number) => void;
    /** The scroller is gone: nothing continues under the bar, and the next scroller is measured from scratch. */
    leave: () => void;
}>;
/** Follows one vertical scroller and calls `report` only when the answer changes. */
export declare function useContentBelowTracker(report: ((below: boolean) => void) | null): ContentBelowTracker;
/**
 * The scrolling content dissolving into the ground just above a pinned bar, or (`edge="top"`) just under the header. A sibling of the bar's content, placed
 * outside its top edge by `gap`, the blank distance between the scroller's lower edge and the bar. Drawn with
 * react-native-svg, the one gradient every consumer already installs (required peer): expo-linear-gradient is
 * declared by one app only and Reanimated is missing in another.
 */
export declare function ScrollEdgeFade({ visible, color, gap, edge, testID }: Readonly<{
    edge?: "top" | "bottom";
    visible: boolean;
    color: string;
    gap?: number;
    testID?: string;
}>): import("react").JSX.Element;
//# sourceMappingURL=scroll-edge-fade.d.ts.map
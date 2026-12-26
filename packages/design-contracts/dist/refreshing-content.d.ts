export declare const refreshingContentRecipe: {
    /** Lighter than settled content, still readable: people keep using it while it refreshes. */
    readonly opacity: 0.5;
    readonly delay: 200;
    readonly duration: 120;
    readonly easing: "standard";
    readonly asOf: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "caption";
    };
    readonly gap: "xs";
};
export declare function validateRefreshingContent({ refreshingLabel, asOf }: Readonly<{
    refreshingLabel: string;
    asOf?: string | undefined;
}>): void;
//# sourceMappingURL=refreshing-content.d.ts.map
export type CardHeadingLevel = 2 | 3 | 4;
/** `large`: title and description one type step up (cardRecipe.textSizes), as ListRow's. */
export type CardTextSize = "regular" | "large";
/**
 * Shared Card anatomy. Renderers own their host nodes (`article` on Web,
 * `View` on Native), while these slots and defaults stay identical.
 */
export declare const cardRecipe: {
    readonly slots: readonly ["root", "media", "backgroundMedia", "backgroundInteraction", "mediaBadges", "badges", "mediaAction", "body", "header", "leading", "title", "description", "content", "actions"];
    readonly defaults: {
        readonly tone: "default";
        readonly selected: false;
        readonly bordered: true;
        readonly headingLevel: 3;
        readonly badgesAlign: "start";
        readonly badgesPlacement: "body";
        readonly padding: "md";
        readonly textSize: "regular";
    };
    readonly selectedTone: "selected";
    readonly interaction: {
        readonly disabledOpacity: 0.5;
        readonly pressedOpacity: 0.86;
        readonly pressScale: "surface";
    };
    readonly mediaAction: {
        readonly inset: 12;
        readonly diameter: 44;
        readonly iconSize: 20;
    };
    readonly backgroundMedia: {
        readonly scrim: "rgba(0, 0, 0, 0.6)";
        readonly foreground: "#ffffff";
    };
    readonly cornerBadge: {
        readonly inset: 8;
        readonly rotation: 12;
    };
    readonly quotation: {
        readonly gap: 8;
        readonly markSize: 24;
    };
    readonly body: {
        readonly padding: 16;
        readonly gap: 8;
    };
    readonly header: {
        readonly gap: 12;
        readonly alignItems: "center";
    };
    readonly title: {
        readonly variant: "bodyLarge";
        readonly tone: "primary";
        readonly emphasis: "medium";
    };
    readonly description: {
        readonly variant: "body";
        readonly tone: "muted";
        readonly emphasis: "regular";
    };
    /**
     * `textSize`: `regular` is the `title` / `description` variants above, `large` one step up each. A Utilverse "글씨 크게"
     * raised every Text but the card titles, the names people read, because only this recipe set them (2026-12-23).
     */
    readonly textSizes: {
        readonly regular: {
            readonly title: "bodyLarge";
            readonly description: "body";
        };
        readonly large: {
            readonly title: "title";
            readonly description: "bodyLarge";
        };
    };
    readonly actions: {
        readonly gap: 8;
        readonly paddingHorizontal: 16;
        readonly paddingBottom: 16;
    };
};
//# sourceMappingURL=card.d.ts.map
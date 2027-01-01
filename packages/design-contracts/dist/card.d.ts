import type { ResolvedTheme, ThemeColors } from "./colors.js";
import { radius } from "./foundations.js";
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
        readonly tone: "raised";
        readonly selected: false;
        readonly bordered: true;
        readonly headingLevel: 3;
        readonly badgesAlign: "start";
        readonly badgesPlacement: "body";
        readonly padding: "md";
        readonly textSize: "regular";
    };
    readonly selectedTone: "selected";
    /** 20: one step rounder than the controls inside it (2027-01-01). A share of the token, so square themes stay square. */
    readonly corner: {
        readonly token: "lg";
        readonly share: number;
    };
    /**
     * The card's own lift (2027-01-01 user decision): wide, faint and in the brand colour, so a white card reads on a white
     * page without the dirty edge a black shadow leaves. `native` is the single layer iOS and Android can draw.
     * A profile that sets its own raised shadow keeps it (`resolveCardLift`).
     */
    readonly lift: {
        readonly color: "primary";
        readonly layers: readonly [{
            readonly offsetY: 8;
            readonly blur: 24;
            readonly opacity: 0.1;
        }, {
            readonly offsetY: 1;
            readonly blur: 3;
            readonly opacity: 0.06;
        }];
        readonly native: {
            readonly offsetY: 6;
            readonly radius: 12;
            readonly opacity: 0.12;
            readonly elevation: 3;
        };
        /** No shadow shows on a dark page: the card is the lighter `surface` plate there, without a line. */
        readonly darkBackground: "surface";
    };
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
export declare function resolveCardRadius(radii?: Readonly<Record<keyof typeof radius, number>>): number;
type RaisedShadow = Readonly<{
    color: string;
    opacity: number;
    radius: number;
    offsetY: number;
}>;
/**
 * How a raised card leaves the page. `own`: the profile draws its own raised shadow, which the card keeps with the usual
 * edge rule. `shadow`: the brand lift on a light theme. `plate`: the lighter fill on a dark one. `line`: the plate would
 * not show, because the card lies on a raised overlay or the theme's two grounds are one colour.
 */
export declare function resolveCardLift({ raised, theme, palette, onRaisedGround }: Readonly<{
    raised?: RaisedShadow;
    theme: ResolvedTheme;
    palette: Readonly<ThemeColors>;
    onRaisedGround?: boolean;
}>): "own" | "shadow" | "plate" | "line";
export {};
//# sourceMappingURL=card.d.ts.map
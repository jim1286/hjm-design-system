/** `estimated`: computed from time, not observed. It is drawn dashed and never as arrived. */
export type JourneyCertainty = "confirmed" | "estimated";
export type JourneyMarkerSize = "compact" | "regular";
export type JourneyEnd = Readonly<{
    label: string;
    caption?: string;
}>;
export type JourneyProgressDescriptor = Readonly<{
    /** Names the journey ("서울에서 부산까지"). */
    label: string;
    /** 0–1; null while the position is unknown: the marker rests in the middle of a plain line. */
    progress: number | null;
    certainty: JourneyCertainty;
    /** Spoken position. Required unless the position is confirmed, so a guess is always said to be one ("약 60%, 예상"). */
    valueText?: string;
    /** Halted on the way: line and marker lose the brand colour. */
    stopped?: boolean;
}>;
export type ResolvedJourneyProgress = Readonly<{
    /** Where the marker stands, 0–1. */
    position: number;
    line: "none" | "solid" | "dashed";
    /** Only an observed position at the end is an arrival. */
    arrived: boolean;
    valueText: string;
    /** Whole percent for assistive tech; null when it would state a guess as a fact. */
    valueNow: number | null;
}>;
export declare const journeyProgressRecipe: {
    readonly defaults: {
        readonly markerSize: JourneyMarkerSize;
    };
    /** Box of the marker; the line runs between the centres of its two extreme positions. */
    readonly marker: {
        readonly compact: 20;
        readonly regular: 32;
    };
    readonly line: {
        readonly width: 2;
        readonly rest: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly travelled: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly stopped: Readonly<{
            source: "theme";
            key: "textSub";
            alpha?: number;
        }>;
    };
    readonly dash: {
        readonly length: 8;
        readonly gap: 4;
    };
    /** Shortest road drawn on either side of the marker. Below it that side is empty: a sliver beside the marker, or its
     *  end dot cut in half, read as a speck (2026-12-25 unairplane at 5%). */
    readonly leastRoad: 8;
    readonly endpoint: {
        readonly size: 8;
        readonly border: 2;
        readonly ground: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
    };
    readonly waypoint: {
        readonly size: 8;
    };
    readonly gap: 8;
    readonly ends: {
        readonly gap: 16;
        readonly label: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly caption: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly captionVariant: "caption";
    };
    readonly value: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly move: {
        readonly duration: 320;
        readonly easing: "standard";
    };
};
export declare function resolveJourneyProgress({ label, progress, certainty, valueText }: JourneyProgressDescriptor): ResolvedJourneyProgress;
/** Waypoints stand on the line; one outside it would be drawn off the component. */
export declare function validateJourneyWaypoints(waypoints: readonly Readonly<{
    id: string;
    progress: number;
}>[]): void;
//# sourceMappingURL=journey-progress.d.ts.map
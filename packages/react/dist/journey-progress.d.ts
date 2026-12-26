import { type JourneyEnd, type JourneyMarkerSize, type JourneyProgressDescriptor } from "@hjmds/design-contracts/components/journey-progress";
import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { JourneyCertainty, JourneyEnd, JourneyMarkerSize } from "@hjmds/design-contracts/components/journey-progress";
export type JourneyProgressProps = JourneyProgressDescriptor & Readonly<{
    /** Decorative traveller (an animal, a plane), centred on the position. */
    marker: ReactNode;
    markerSize?: JourneyMarkerSize;
    /** Visible position under the marker ("60%", "about 60%"); omitted, the position is only spoken. */
    valueLabel?: string;
    start?: JourneyEnd;
    end?: JourneyEnd;
    /** Dots at both ends of the line. */
    showEndpoints?: boolean;
    /** Decorative stops on the line; `content` replaces the dot. Their meaning belongs in `label` or `valueText`. */
    waypoints?: readonly Readonly<{
        id: string;
        progress: number;
        content?: ReactNode;
    }>[];
    className?: string;
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** Something travelling from one place to another. A guessed position is dashed, spoken as one and never "arrived". */
export declare function JourneyProgress({ label, progress, certainty, valueText, stopped, marker, markerSize, valueLabel, start, end, showEndpoints, waypoints, className, layoutStyle }: JourneyProgressProps): import("react").JSX.Element;
//# sourceMappingURL=journey-progress.d.ts.map
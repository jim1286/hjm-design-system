import type { ViewStyle } from "react-native";
import type { HjmNativeTheme } from "../provider.js";
export type NativeCardLift = Readonly<{
    /** The shadow, when this theme draws one. */
    style: ViewStyle | undefined;
    /** The lift alone tells the card from its ground, so no line is needed. */
    separates: boolean;
    /** Fill of the lighter plate on a dark theme; `null` keeps the surface's own fill. */
    plate: string | null;
}>;
/**
 * Room below a clipping horizontal scroller for the lift of the cards it holds, given back as margin so nothing moves
 * (2027-01-01: a rail cut the shadow along its bottom edge). Sideways the rail reaches into the screen body's gutter.
 */
export declare function cardLiftRoom({ spacing }: HjmNativeTheme["tokens"]): {
    viewport: {
        marginBottom: number;
    };
    paddingBottom: 16;
};
/** The `raised` step of Surface, Card and a `filled` List, so neighbouring cards lift alike. */
export declare function resolveNativeCardLift({ colors, designProfile, environment, tokens }: HjmNativeTheme, onRaisedGround: boolean): NativeCardLift;
//# sourceMappingURL=card-lift.d.ts.map
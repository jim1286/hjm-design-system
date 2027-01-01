import { cardRecipe, resolveCardLift } from "@hjmds/design-contracts/components/card";
import { resolveNativeElevationStyle, resolveNativeThumbStyle } from "./styles.js";
import { shadowSeparates } from "./surface-frame.js";
/**
 * Room below a clipping horizontal scroller for the lift of the cards it holds, given back as margin so nothing moves
 * (2027-01-01: a rail cut the shadow along its bottom edge). Sideways the rail reaches into the screen body's gutter.
 */
export function cardLiftRoom({ spacing }) {
    return { viewport: { marginBottom: -spacing.md }, paddingBottom: spacing.md };
}
/** The `raised` step of Surface, Card and a `filled` List, so neighbouring cards lift alike. */
export function resolveNativeCardLift({ colors, designProfile, environment, tokens }, onRaisedGround) {
    const kind = resolveCardLift({ raised: tokens.shadow.raised, theme: environment.theme, palette: colors, onRaisedGround });
    if (kind === "own") {
        return {
            style: resolveNativeElevationStyle("raised", tokens.shadow, designProfile !== undefined),
            separates: shadowSeparates(tokens.shadow.raised, environment.theme),
            plate: null,
        };
    }
    return {
        // iOS and Android draw one shadow layer, so Native takes the recipe's single one.
        style: kind === "shadow" ? resolveNativeThumbStyle({ color: colors[cardRecipe.lift.color], ...cardRecipe.lift.native }) : undefined,
        separates: kind !== "line",
        plate: kind === "plate" ? colors[cardRecipe.lift.darkBackground] : null,
    };
}
//# sourceMappingURL=card-lift.js.map
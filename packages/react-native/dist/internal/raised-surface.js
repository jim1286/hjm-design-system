import { createContext } from "react";
/**
 * True inside an overlay that paints the theme's `surface` (Sheet or Dialog `surface="elevated"`). A card drawn in it
 * (List `appearance="filled"`, a QuickActions tile, Surface `tone="filled"`) is set off by a hairline border
 * (`listRecipe.appearances.*.edge`, `quickActionsRecipe.tile.edge`, `cardEdge`), so it is not lost in the sheet's own colour (2026-12-07 Utilverse profile
 * photo sheet: rows floated with no card around them; 2026-12-08 no grey fill, FLOW_QA_UX_IMPROVEMENTS C13 H1).
 * Internal: the overlay sets it from its own `surface` prop, so products never pass it.
 */
export const RaisedSurfaceContext = createContext(false);
//# sourceMappingURL=raised-surface.js.map
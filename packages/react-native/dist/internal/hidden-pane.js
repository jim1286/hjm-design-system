import { createContext } from "react";
/** True under a pane kept mounted with `display: "none"` (ListDetailScreen's list behind its detail). iOS announcements
 * are not tied to a visible view the way an Android live region is, so what is under it must stay quiet itself. */
export const HiddenPaneContext = createContext(false);
//# sourceMappingURL=hidden-pane.js.map
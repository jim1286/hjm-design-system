import { createContext } from "react";
const useNoOverlayScope = () => null;
// The value is the hook, not its result: each overlay reads the route it is declared in, through any number of
// navigators, with one provider outside all of them. It is a context of its own because products nest
// HjmNativeProvider to restyle a part of a screen, which must not drop the scope.
export const OverlayScopeContext = createContext(useNoOverlayScope);
//# sourceMappingURL=overlay-scope-context.js.map
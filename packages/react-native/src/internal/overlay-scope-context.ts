import { createContext } from "react";

export type OverlayScope = Readonly<{
  /** Whether the screen that declares the overlay is in front. */
  active: boolean;
  /** What that screen shows. An overlay opened for one id has left once the id changes. */
  id?: string;
}>;

export type UseOverlayScope = () => OverlayScope | null;

const useNoOverlayScope: UseOverlayScope = () => null;

// The value is the hook, not its result: each overlay reads the route it is declared in, through any number of
// navigators, with one provider outside all of them. It is a context of its own because products nest
// HjmNativeProvider to restyle a part of a screen, which must not drop the scope.
export const OverlayScopeContext = createContext<UseOverlayScope>(useNoOverlayScope);

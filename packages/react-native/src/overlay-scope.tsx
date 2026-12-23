// A window-level overlay outlives the screen that opened it: an iOS stack push leaves a presented Modal where it is, so
// a menu opened on one letter stood over the next one a notification brought up, and its "block" row meant the wrong
// person (2026-12-23 Diairy, on device). HJM cannot see navigation, and expo-router and @react-navigation carry
// different context objects, so neither is imported here: the product hands its router's own context and focus hook in.
import { useContext, type Context, type ReactElement, type ReactNode } from "react";

import { OverlayScopeContext, type OverlayScope, type UseOverlayScope } from "./internal/overlay-scope-context.js";

export type { OverlayScope, UseOverlayScope } from "./internal/overlay-scope-context.js";

export type OverlayScopeProviderProps = Readonly<{
  /** Called as a hook by every overlay, where it is declared. Must be a module constant. */
  useScope: UseOverlayScope;
  children: ReactNode;
}>;

/** Once, outside the navigator. Without it overlays never close on their own when the screen changes. */
export function OverlayScopeProvider({ useScope, children }: OverlayScopeProviderProps): ReactElement {
  return <OverlayScopeContext.Provider value={useScope}>{children}</OverlayScopeContext.Provider>;
}

type RouteLike = { key: string; name: string; params?: object | undefined } | undefined;

export type RouteOverlayScopeHost = Readonly<{
  /** The router's route context: `NavigationRouteContext`. */
  RouteContext: Context<RouteLike>;
  /** The same router's focus hook. */
  useIsFocused: () => boolean;
  /**
   * Search params that name what a route shows, per route name: `{ "a/[id]": ["group"] }`. Others are left out,
   * because a filter changed with `setParams` inside an open Sheet must not close that Sheet.
   */
  targetParams?: Readonly<Record<string, readonly string[]>>;
}>;

/** `letter/[letterId]` → `["letterId"]`, `files/[...path]` → `["path"]`. */
const pathParams = (name: string) => [...name.matchAll(/\[(?:\.\.\.)?([^[\]]+)\]/g)].map((match) => match[1]!);

/** A `useScope` for a route-based navigator: in front while the route is focused, one id per path target. */
export function createRouteOverlayScope({ RouteContext, useIsFocused, targetParams }: RouteOverlayScopeHost): UseOverlayScope {
  return function useRouteOverlayScope(): OverlayScope | null {
    const route = useContext(RouteContext);
    // An overlay of the root layout belongs to no screen, and the router's focus hook throws there. Whether an instance
    // is inside a route cannot change while it is mounted, so the hooks keep their order.
    if (route === undefined) return null;
    const active = useIsFocused();
    const params = (route.params ?? {}) as Readonly<Record<string, unknown>>;
    const names = [...pathParams(route.name), ...(targetParams?.[route.name] ?? [])];
    return { active, id: JSON.stringify([route.key, ...names.map((name) => params[name] ?? null)]) };
  };
}

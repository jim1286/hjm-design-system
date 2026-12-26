import { type Context, type ReactElement, type ReactNode } from "react";
import { type UseOverlayScope } from "./internal/overlay-scope-context.js";
export type { OverlayScope, UseOverlayScope } from "./internal/overlay-scope-context.js";
export type OverlayScopeProviderProps = Readonly<{
    /** Called as a hook by every overlay, where it is declared. Must be a module constant. */
    useScope: UseOverlayScope;
    children: ReactNode;
}>;
/** Once, outside the navigator. Without it overlays never close on their own when the screen changes. */
export declare function OverlayScopeProvider({ useScope, children }: OverlayScopeProviderProps): ReactElement;
type RouteLike = {
    key: string;
    name: string;
    params?: object | undefined;
} | undefined;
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
/** A `useScope` for a route-based navigator: in front while the route is focused, one id per path target. */
export declare function createRouteOverlayScope({ RouteContext, useIsFocused, targetParams }: RouteOverlayScopeHost): UseOverlayScope;
//# sourceMappingURL=overlay-scope.d.ts.map
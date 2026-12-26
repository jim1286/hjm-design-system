import { jsx as _jsx } from "react/jsx-runtime";
// A window-level overlay outlives the screen that opened it: an iOS stack push leaves a presented Modal where it is, so
// a menu opened on one letter stood over the next one a notification brought up, and its "block" row meant the wrong
// person (2026-12-23 Diairy, on device). HJM cannot see navigation, and expo-router and @react-navigation carry
// different context objects, so neither is imported here: the product hands its router's own context and focus hook in.
import { useContext } from "react";
import { OverlayScopeContext } from "./internal/overlay-scope-context.js";
/** Once, outside the navigator. Without it overlays never close on their own when the screen changes. */
export function OverlayScopeProvider({ useScope, children }) {
    return _jsx(OverlayScopeContext.Provider, { value: useScope, children: children });
}
/** `letter/[letterId]` → `["letterId"]`, `files/[...path]` → `["path"]`. */
const pathParams = (name) => [...name.matchAll(/\[(?:\.\.\.)?([^[\]]+)\]/g)].map((match) => match[1]);
/** A `useScope` for a route-based navigator: in front while the route is focused, one id per path target. */
export function createRouteOverlayScope({ RouteContext, useIsFocused, targetParams }) {
    return function useRouteOverlayScope() {
        const route = useContext(RouteContext);
        // An overlay of the root layout belongs to no screen, and the router's focus hook throws there. Whether an instance
        // is inside a route cannot change while it is mounted, so the hooks keep their order.
        if (route === undefined)
            return null;
        const active = useIsFocused();
        const params = (route.params ?? {});
        const names = [...pathParams(route.name), ...(targetParams?.[route.name] ?? [])];
        return { active, id: JSON.stringify([route.key, ...names.map((name) => params[name] ?? null)]) };
    };
}
//# sourceMappingURL=overlay-scope.js.map
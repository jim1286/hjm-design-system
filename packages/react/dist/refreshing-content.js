"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { refreshingContentRecipe, validateRefreshingContent } from "@hjmds/design-contracts/components/refreshing-content";
import { easing } from "@hjmds/design-contracts/foundations";
import { useEffect, useState } from "react";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Stack, Text } from "./layout.js";
/** Keeps content readable and pressable while it refreshes, only fainter; a quick reply changes nothing on screen. */
export function RefreshingContent({ refreshing, refreshingLabel, asOf, children, layoutStyle }) {
    validateRefreshingContent({ refreshingLabel, asOf });
    const recipe = refreshingContentRecipe;
    const [waiting, setWaiting] = useState(false);
    useEffect(() => {
        if (!refreshing)
            return;
        const timer = setTimeout(() => setWaiting(true), recipe.delay);
        return () => { clearTimeout(timer); setWaiting(false); };
    }, [refreshing, recipe.delay]);
    return (_jsxs(Stack, { gap: recipe.gap, ...(layoutStyle === undefined ? {} : { layoutStyle }), children: [asOf === undefined ? null : _jsx(Text, { variant: recipe.asOf.textVariant, color: colorReferenceCss(recipe.asOf.color), children: asOf }), _jsx("span", { role: "status", className: "hjm-visually-hidden", children: waiting ? refreshingLabel : "" }), _jsx("div", { className: "hjm-refreshing-content", "aria-busy": refreshing, "data-waiting": waiting || undefined, style: { "--hjm-refreshing-opacity": recipe.opacity, "--hjm-refreshing-easing": `cubic-bezier(${easing[recipe.easing].join(", ")})` }, children: children })] }));
}
//# sourceMappingURL=refreshing-content.js.map
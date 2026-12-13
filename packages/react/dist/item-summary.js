"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { itemSummaryRecipe } from "@hjmds/design-contracts/recipes";
import { validateItemSummary } from "@hjmds/design-contracts/screen-patterns";
export function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, titleAs: Title = "h1", layoutStyle }) {
    validateItemSummary(title, origin);
    return (_jsxs("div", { className: "hjm-item-summary", style: layoutStyle, children: [_jsxs("div", { className: "hjm-item-summary__head", children: [_jsx("span", { className: "hjm-item-summary__artwork", "aria-hidden": "true", children: renderArtwork({ size: itemSummaryRecipe.artworkSize }) }), _jsxs("div", { className: "hjm-item-summary__title-block", children: [owner, _jsxs("div", { className: "hjm-item-summary__title-row", children: [_jsx(Title, { className: "hjm-item-summary__title", children: title }), badge] })] })] }), description ? _jsx("p", { className: "hjm-item-summary__description", children: description }) : null, origin ? (_jsxs("button", { type: "button", className: "hjm-item-summary__origin", "aria-label": origin.accessibilityLabel ?? origin.label, onClick: origin.onPress, children: [_jsx("span", { "aria-hidden": "true", className: "hjm-item-summary__origin-icon", children: origin.renderIcon({ size: itemSummaryRecipe.origin.iconSize, color: "currentColor" }) }), _jsx("span", { "aria-hidden": "true", className: "hjm-item-summary__origin-label", children: origin.label })] })) : null, statistics] }));
}
//# sourceMappingURL=item-summary.js.map
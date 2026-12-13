"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { identityLinkRecipe } from "@hjmds/design-contracts/recipes";
import { validateIdentityLink } from "@hjmds/design-contracts/screen-patterns";
export function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }) {
    validateIdentityLink({ name, accessibilityLabel: action.label, ...(suffix === undefined ? {} : { suffix }) });
    return (_jsxs("span", { className: "hjm-identity-link", style: layoutStyle, children: [_jsxs("button", { type: "button", className: "hjm-identity-link__target", "aria-label": action.label, disabled: action.disabled, onClick: (event) => { event.stopPropagation(); action.onPress(); }, children: [_jsx("span", { className: "hjm-identity-link__avatar", "aria-hidden": "true", children: renderAvatar({ size: identityLinkRecipe.avatarSize }) }), _jsx("span", { className: "hjm-identity-link__name", "aria-hidden": "true", children: name })] }), suffix === undefined ? null : _jsx("span", { className: "hjm-identity-link__suffix", children: `${identityLinkRecipe.suffix.separator} ${suffix}` })] }));
}
//# sourceMappingURL=identity-link.js.map
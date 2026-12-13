"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { quickActionsRecipe } from "@hjmds/design-contracts/recipes";
import { validateQuickActions } from "@hjmds/design-contracts/screen-patterns";
export function QuickActions({ label, actions, layoutStyle }) {
    validateQuickActions(actions, label);
    const { icon } = quickActionsRecipe;
    return (_jsx("div", { className: "hjm-quick-actions", role: "toolbar", "aria-label": label, style: layoutStyle, children: actions.map((action) => {
            const busy = action.loading === true;
            return (_jsxs("button", { type: "button", className: "hjm-quick-actions__tile", "aria-label": action.accessibilityLabel ?? action.label, "aria-busy": busy || undefined, "aria-pressed": action.selected, "aria-disabled": busy || undefined, disabled: action.disabled, onClick: () => { if (!busy)
                    action.onPress(); }, children: [_jsx("span", { className: "hjm-quick-actions__icon", "aria-hidden": "true", children: action.renderIcon({ size: icon.size, strokeWidth: icon.strokeWidth, color: "currentColor" }) }), _jsx("span", { className: "hjm-quick-actions__label", "aria-hidden": "true", children: action.label })] }, action.id));
        }) }));
}
//# sourceMappingURL=quick-actions.js.map
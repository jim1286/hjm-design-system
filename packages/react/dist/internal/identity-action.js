"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
// Interactive identity marks reserve the standard control target; navigation stays outside bubble gestures.
// `visibleSize`: laid out at the mark's drawn size in a row built around it (chat runs, comment rows); a ::before
// reaches the 44 target (styles.css `[data-visible-size]`), as Native's hitSlop does (2026-12-08 Utilverse device QA:
// the 44 box inset the avatar and made a run's first row taller than its bubble). A minimum, so a ListRow leading that
// composes a rank beside the portrait keeps its own width.
export function IdentityAction({ action, children, layoutStyle, visibleSize }) {
    if (!action.label.trim())
        throw new TypeError("Member profile action requires a localized label");
    const target = iconButtonRecipe.sizes.medium.diameter;
    const box = visibleSize === undefined ? { minInlineSize: target, minBlockSize: target } : { minInlineSize: visibleSize, minBlockSize: visibleSize };
    return _jsx("button", { type: "button", className: "hjm-identity-action", "data-visible-size": visibleSize === undefined ? undefined : "", style: { ...layoutStyle, ...box, opacity: action.disabled ? iconButtonRecipe.states.disabledOpacity : undefined, "--hjm-identity-pressed-opacity": iconButtonRecipe.states.pressedOpacity, "--hjm-identity-target": `${iconButtonRecipe.sizes.medium.diameter}px` }, disabled: action.disabled, "aria-label": action.label, title: action.label, onClick: event => { event.stopPropagation(); if (!action.disabled)
            action.onPress(); }, children: _jsx("span", { "aria-hidden": "true", children: children }) });
}
/**
 * The member's name as the same profile action as their picture (2026-10-25 avatar rule extended to names on
 * 2026-10-29: Spint users tapped the nickname and nothing happened). The name keeps its text styling; the button
 * only carries the action and its focus ring.
 */
export function IdentityNameAction({ action, children }) {
    if (!action.label.trim())
        throw new TypeError("Member profile action requires a localized label");
    return _jsx("button", { type: "button", className: "hjm-identity-name-action", disabled: action.disabled, "aria-label": action.label, onClick: event => { event.stopPropagation(); if (!action.disabled)
            action.onPress(); }, children: children });
}
//# sourceMappingURL=identity-action.js.map
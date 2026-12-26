"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { completionScreenRecipe, validateCompletionScreen } from "@hjmds/design-contracts/components/completion-screen";
import { BottomCTA } from "./bottom-cta.js";
import { Result } from "./feedback.js";
import { Stack } from "./layout.js";
import { ScreenLayout } from "./screens.js";
/** The end of a flow: one outcome in the middle, the next action fixed at the bottom. */
export function CompletionScreen({ screenTitle, status = completionScreenRecipe.defaults.status, title, description, icon, children, primaryAction, secondaryAction, exit, celebration, as, layoutStyle }) {
    const outcome = { status, title, ...(description === undefined ? {} : { description }) };
    validateCompletionScreen(outcome);
    return (_jsxs("div", { className: "hjm-completion-screen", style: layoutStyle, children: [_jsx(ScreenLayout, { title: screenTitle, titleVisibility: "hidden", contentAlignment: "center", ...(exit === undefined ? {} : { exit }), ...(as === undefined ? {} : { as }), footer: _jsx(BottomCTA, { primaryAction: primaryAction, ...(secondaryAction === undefined ? {} : { secondaryAction }) }), children: _jsxs(Stack, { gap: completionScreenRecipe.gap, children: [_jsx(Result, { ...outcome, ...(icon === undefined ? {} : { icon }) }), children] }) }), celebration === undefined ? null : _jsx("div", { className: "hjm-completion-screen__celebration", "aria-hidden": "true", inert: true, children: celebration })] }));
}
//# sourceMappingURL=completion-screen.js.map
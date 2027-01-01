"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { completionScreenRecipe, validateCompletionScreen } from "@hjmds/design-contracts/components/completion-screen";
import { motion, spring, springSettleDuration, stagger } from "@hjmds/design-contracts/foundations";
import { BottomCTA } from "./bottom-cta.js";
import { Result } from "./feedback.js";
import { useEntering, useEntranceStyle } from "./internal/entrance.js";
import { Stack } from "./layout.js";
import { ScreenLayout } from "./screens.js";
const { entrance } = completionScreenRecipe;
// Until the icon's spring rests or the content, third after the icon, has risen.
const entranceDuration = Math.max(springSettleDuration(spring[entrance.iconSpring]), motion.normal + 3 * stagger.step);
/**
 * The end of a flow: one outcome in the middle, the next action fixed at the bottom. The outcome enters once, when the
 * screen mounts; the actions stand from the first frame.
 */
export function CompletionScreen({ screenTitle, status = completionScreenRecipe.defaults.status, title, description, icon, children, primaryAction, secondaryAction, exit, celebration, as, layoutStyle }) {
    const outcome = { status, title, ...(description === undefined ? {} : { description }) };
    validateCompletionScreen(outcome);
    const entering = useEntering(true, entranceDuration);
    const entranceStyle = useEntranceStyle();
    return (_jsxs("div", { className: "hjm-completion-screen", "data-entering": entering || undefined, style: entering
            ? { ...entranceStyle, "--hjm-enter-icon-fade": `${entrance.iconFade}ms`, "--hjm-enter-icon-scale": entrance.iconScale, ...layoutStyle }
            : layoutStyle, children: [_jsx(ScreenLayout, { title: screenTitle, titleVisibility: "hidden", contentAlignment: "center", ...(exit === undefined ? {} : { exit }), ...(as === undefined ? {} : { as }), footer: _jsx(BottomCTA, { primaryAction: primaryAction, ...(secondaryAction === undefined ? {} : { secondaryAction }) }), children: _jsxs(Stack, { gap: completionScreenRecipe.gap, children: [_jsx(Result, { ...outcome, className: "hjm-completion-screen__outcome", ...(icon === undefined ? {} : { icon }) }), children] }) }), celebration === undefined ? null : _jsx("div", { className: "hjm-completion-screen__celebration", "aria-hidden": "true", inert: true, children: celebration })] }));
}
//# sourceMappingURL=completion-screen.js.map
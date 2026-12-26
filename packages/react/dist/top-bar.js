"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { iconRecipe, topBarRecipe } from "@hjmds/design-contracts/recipes";
import { Fragment, forwardRef } from "react";
import { Button } from "./actions.js";
import { ScreenExitButton } from "./internal/screen-exit.js";
import { validateScreenExit, validateTopBarActionGroup } from "@hjmds/design-contracts/screen-patterns";
import { classNames } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
/** Screen chrome stays composable inside pages and dialogs, without adding a second banner landmark. */
export const TopBar = forwardRef(function TopBar({ title, titleContent, subtitle, titleLeading, onTitleClick, titleAccessibilityLabel, headingLevel = 1, exit, leading: leadingSlot, trailing, actions, centered = topBarRecipe.defaults.centered, safeAreaTop = 0, surface = "default", className, style, layoutStyle, ...props }, ref) {
    const theme = useOptionalHjmTheme();
    if (exit)
        validateScreenExit(exit, leadingSlot !== undefined);
    const leading = exit ? _jsx(ScreenExitButton, { ...exit }) : leadingSlot;
    if (titleContent !== undefined && (title !== undefined || subtitle !== undefined || titleLeading !== undefined || onTitleClick !== undefined || titleAccessibilityLabel !== undefined)) {
        throw new TypeError("TopBar titleContent is exclusive with title affordances");
    }
    if (subtitle !== undefined && !subtitle.trim())
        throw new TypeError("TopBar subtitle must not be empty");
    if (!Number.isFinite(safeAreaTop) || safeAreaTop < 0)
        throw new RangeError("TopBar safeAreaTop must be non-negative");
    if (title !== undefined && !title.trim())
        throw new TypeError("TopBar title must not be empty");
    if (titleAccessibilityLabel !== undefined && !titleAccessibilityLabel.trim())
        throw new TypeError("TopBar titleAccessibilityLabel must not be empty");
    if (actions !== undefined && trailing !== undefined)
        throw new TypeError("TopBar accepts either trailing or actions");
    if (title === undefined && (subtitle !== undefined || titleLeading !== undefined || onTitleClick !== undefined || titleAccessibilityLabel !== undefined)) {
        throw new TypeError("TopBar title affordances require a title");
    }
    const Heading = `h${headingLevel}`;
    return _jsxs("div", { ...props, ref: ref, className: classNames("hjm-top-bar", className), "data-surface": surface, "data-centered": centered, "data-large-text": (theme?.environment.textScale ?? 1) >= topBarRecipe.largeTextThreshold, style: {
            "--hjm-top-bar-min-height": `${topBarRecipe.minHeight}px`,
            "--hjm-top-bar-padding": `${topBarRecipe.paddingHorizontal}px`,
            "--hjm-top-bar-gap": `${topBarRecipe.gap}px`,
            "--hjm-top-bar-safe-area": `${safeAreaTop}px`, ...style, ...layoutStyle,
        }, children: [_jsx("div", { className: "hjm-top-bar__leading", children: leading }), _jsx("div", { className: "hjm-top-bar__title", children: titleContent ?? (title === undefined ? null : _jsx(Heading, { className: "hjm-top-bar__heading", children: onTitleClick ? _jsx(Button, { tone: "ghost", onClick: onTitleClick, "aria-label": titleAccessibilityLabel, leading: titleLeading, children: title })
                        : _jsxs("span", { "aria-label": titleAccessibilityLabel, children: [titleLeading, title] }) })) }), _jsx("div", { className: "hjm-top-bar__trailing", children: actions ?? trailing })] });
});
/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export const TopBarActionGroup = forwardRef(function TopBarActionGroup({ actions, className, style, layoutStyle, ...props }, ref) {
    validateTopBarActionGroup(actions);
    const recipe = topBarRecipe.actionGroup;
    return _jsx("div", { ...props, ref: ref, role: "group", className: classNames("hjm-top-bar-action-group", className), style: {
            "--hjm-top-bar-action-group-height": `${recipe.height}px`,
            "--hjm-top-bar-action-group-segment": `${recipe.segmentMinWidth}px`,
            "--hjm-top-bar-action-group-padding": `${recipe.paddingHorizontal}px`,
            "--hjm-top-bar-action-group-divider-height": `${recipe.divider.height}px`,
            "--hjm-top-bar-action-group-labeled-padding": `${recipe.labeledSegment.paddingHorizontal}px`,
            "--hjm-top-bar-action-group-labeled-gap": `${recipe.labeledSegment.gap}px`,
            ...style, ...layoutStyle,
        }, children: actions.map((action, index) => _jsxs(Fragment, { children: [index > 0 ? _jsx("span", { "aria-hidden": "true", className: "hjm-top-bar-action-group__divider" }) : null, _jsxs("button", { type: "button", className: "hjm-top-bar-action-group__action", "aria-label": action.accessibilityLabel, "data-labeled": action.label !== undefined ? "" : undefined, disabled: action.disabled, onClick: action.onClick, children: [action.renderIcon({ color: "currentColor", size: iconRecipe.sizes[recipe.glyph], strokeWidth: recipe.iconStrokeWidth, disabled: action.disabled === true }), action.label !== undefined ? _jsx("span", { "aria-hidden": "true", className: "hjm-top-bar-action-group__label", children: action.label }) : null] })] }, action.id)) });
});
//# sourceMappingURL=top-bar.js.map
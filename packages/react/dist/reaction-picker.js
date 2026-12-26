"use client";
import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { revealFocused } from "./internal/reveal-focused.js";
import { useLayoutEffect, useRef, useState } from "react";
import { nextReaction, validateReactions, resolveReactionOptions } from "@hjmds/design-contracts/reactions";
import { Button } from "./actions.js";
import { Minus, Plus } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
/** Controlled single reaction; counts and persistence belong to the product. */
export function ReactionPicker({ label, options, value, onValueChange, disabled = false, layout = "wrap", more, layoutStyle }) {
    const [expanded, setExpanded] = useState(false);
    const root = useRef(null);
    const toggle = useRef(null);
    const refocus = useRef(false);
    const all = resolveReactionOptions(options, more);
    validateReactions(all, value);
    const showingAll = expanded && !!more;
    // Wrap reactions keep Chip's compact frame for counted emoji; strip reactions use ghost Buttons.
    // Both resolve the same neutral selected surface because emoji cannot communicate a text-color change.
    const chips = layout === "wrap";
    const visible = showingAll ? all : options;
    const choose = (id) => { if (!disabled) {
        refocus.current = !!root.current?.contains(document.activeElement);
        onValueChange(nextReaction(all, value, id));
        setExpanded(false);
    } };
    // A catalog-only button unmounts on collapse: refocus the toggle, not <body>. Inert hosts restore their own trigger.
    useLayoutEffect(() => { const node = root.current; if (refocus.current && !showingAll && node && !node.closest("[inert]") && !node.contains(document.activeElement))
        toggle.current?.focus(); refocus.current = false; });
    return _jsxs("div", { ref: root, role: "group", "aria-label": label, className: "hjm-reaction-picker", "data-layout": layout, "data-expanded": showingAll || undefined, style: layoutStyle, children: [_jsx("div", { className: "hjm-reaction-picker__options", onFocus: revealFocused, children: visible.map(option => {
                    const glyph = _jsxs("span", { "aria-hidden": "true", className: "hjm-reaction-picker__glyph", children: [option.emoji, option.count === undefined ? null : ` ${option.count}`] });
                    const selected = value === option.id;
                    return chips
                        ? _jsx("button", { type: "button", className: "hjm-chip hjm-reaction-picker__chip", "data-size": "small", "data-selected": selected || undefined, "aria-pressed": selected, disabled: disabled || option.disabled, "aria-label": option.label, onClick: () => choose(option.id), children: glyph }, option.id)
                        : _jsx(Button, { tone: "ghost", shape: "pill", selected: selected, disabled: disabled || option.disabled, "aria-label": option.label, onClick: () => choose(option.id), children: glyph }, option.id);
                }) }), _jsx("div", { children: more ? chips
                    ? _jsx("button", { ref: toggle, type: "button", className: "hjm-chip hjm-reaction-picker__chip", "data-size": "small", "aria-label": more.label, "aria-expanded": showingAll, disabled: disabled, onClick: () => setExpanded(current => !current), children: _jsx("span", { "aria-hidden": "true", className: "hjm-reaction-picker__glyph", children: _jsx(LucideGlyph, { node: showingAll ? Minus : Plus }) }) })
                    : _jsx(Button, { ref: toggle, tone: "ghost", shape: "pill", "aria-label": more.label, "aria-expanded": showingAll, disabled: disabled, onClick: () => setExpanded(current => !current), children: _jsx("span", { "aria-hidden": "true", className: "hjm-reaction-picker__glyph", children: _jsx(LucideGlyph, { node: showingAll ? Minus : Plus }) }) }) : null })] });
}
//# sourceMappingURL=reaction-picker.js.map
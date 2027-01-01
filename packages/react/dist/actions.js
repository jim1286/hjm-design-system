"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { ButtonSizeContext } from "./internal/button-size.js";
import { buttonRecipe, resolveButtonDepth, resolveDefaultButtonShape, } from "@hjmds/design-contracts/recipes/base";
import { iconButtonRecipe, linkRecipe, resolveDefaultIconButtonShape, validateIconButtonElevation, } from "@hjmds/design-contracts/recipes";
import { Children, useContext, forwardRef, } from "react";
import { Check } from "lucide";
import { DesignProfileContext, classNames } from "./internal.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
// Both semantic hosts use the same recipe and product profile; navigation must not
// recreate button paint in a product or turn an anchor into a nested button.
function useButtonSize(size) {
    const regionSize = useContext(ButtonSizeContext);
    return size ?? regionSize ?? buttonRecipe.defaults.size;
}
function useButtonPaint(tone, size, suppliedShape, suppliedAppearance) {
    const profile = useContext(DesignProfileContext);
    const shape = suppliedShape ?? profile?.controls?.button?.shape ?? resolveDefaultButtonShape(profile?.tokens.radius);
    const appearance = suppliedAppearance ?? profile?.controls?.button?.appearance ?? buttonRecipe.defaults.appearance;
    const depth = resolveButtonDepth(appearance, tone, size);
    const side = tone === "secondary" ? "var(--hjm-color-border-control)" : tone === "outline" ? "var(--hjm-color-border)" : tone === "danger" ? "var(--hjm-color-danger-fill)" : "var(--hjm-color-primary)";
    return { shape, appearance, depth, style: {
            "--hjm-button-label-lines": buttonRecipe.label.maxLines,
            "--hjm-button-depth": `${depth}px`, "--hjm-button-side": side,
            "--hjm-button-side-shade": `${buttonRecipe.raised.sideShade * 100}%`,
            "--hjm-button-face-padding": `${buttonRecipe.sizes[size].paddingHorizontal}px`,
            "--hjm-button-progress-exit": `${buttonRecipe.progress.exit}ms`,
            "--hjm-button-progress-enter": `${buttonRecipe.progress.enter}ms`,
            "--hjm-button-progress-distance": `${buttonRecipe.progress.distance}px`,
            "--hjm-button-settle": `${buttonRecipe.raised.settleDuration}ms`,
        } };
}
export const Button = forwardRef(function Button({ tone = buttonRecipe.defaults.tone, size: sizeProp, hitSlop, shape: suppliedShape, appearance: suppliedAppearance, fullWidth = false, align = buttonRecipe.defaults.align, selected, loading = false, completion, leading, trailing, edge, pressMotion = buttonRecipe.defaults.pressMotion, disabled, onClick, type = "button", className, children, layoutStyle, style, ...props }, ref) {
    const size = useButtonSize(sizeProp);
    const { shape, appearance, depth, style: paintStyle } = useButtonPaint(tone, size, suppliedShape, suppliedAppearance);
    const textParts = completion ? Children.toArray(children) : [];
    if (completion && (!completion.label.trim() || typeof completion.confirmed !== "boolean" || textParts.length === 0 || !textParts.every(part => typeof part === "string" || typeof part === "number"))) {
        throw new TypeError("Button completion requires a nonempty label, a boolean confirmed value and text-only children");
    }
    const idleLabel = completion ? textParts.join("") : children;
    const showDone = completion?.confirmed === true && !loading;
    // Preserve a focusable disabled action (e.g. a Carousel boundary).
    const ariaDisabled = props["aria-disabled"] === true || props["aria-disabled"] === "true";
    const unavailable = disabled === true || loading || ariaDisabled;
    const handleClick = (event) => {
        if (unavailable) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onClick?.(event);
    };
    const doneLabel = completion ? _jsxs(_Fragment, { children: [_jsx(LucideGlyph, { node: Check, size: "1.25em", strokeWidth: 2.5 }), completion.label] }) : null;
    const content = _jsxs(_Fragment, { children: [_jsxs("span", { className: "hjm-button__content", children: [leading, completion ? _jsxs("span", { style: { display: "inline-grid", minWidth: 0 }, children: [_jsx("span", { "aria-hidden": "true", className: "hjm-button__label", style: { gridArea: "1 / 1", visibility: "hidden" }, children: idleLabel }), _jsx("span", { "aria-hidden": "true", className: "hjm-button__label", style: { gridArea: "1 / 1", visibility: "hidden" }, children: doneLabel }), _jsx("span", { className: "hjm-button__label", "data-progress": showDone ? "done" : undefined, style: { gridArea: "1 / 1", alignSelf: "center" }, children: showDone ? doneLabel : idleLabel }, showDone ? "done" : "idle")] }) : _jsx("span", { className: "hjm-button__label", children: children }), trailing] }), loading ? _jsx("span", { className: "hjm-button__loading-indicator", "aria-hidden": "true", children: _jsx("span", { className: "hjm-button__spinner" }) }) : null] });
    return (_jsx("button", { ...props, 
        // The cap lives in the recipe, not in the stylesheet: one number, one place.
        style: { ...paintStyle, ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle }, ref: ref, type: type, className: classNames("hjm-button", className), "data-tone": tone, "data-size": size, "data-shape": shape, "data-appearance": appearance, "data-raised": depth > 0 || undefined, "data-full-width": fullWidth || undefined, "data-align": align, "data-press-motion": pressMotion === "none" ? "none" : undefined, "data-edge": edge, ...(selected === undefined ? {} : { "data-selected": selected, "aria-pressed": selected }), "data-state": loading ? "loading" : unavailable ? "disabled" : "idle", "aria-busy": loading || props["aria-busy"], "aria-disabled": unavailable || undefined, disabled: disabled && !loading, onClick: handleClick, children: depth > 0 ? _jsx("span", { className: "hjm-button__face", children: content }) : content }));
});
export const ButtonLink = forwardRef(function ButtonLink({ href, disabled = false, tone = buttonRecipe.defaults.tone, size: sizeProp, shape: suppliedShape, appearance: suppliedAppearance, fullWidth = false, align = buttonRecipe.defaults.align, leading, trailing, edge, pressMotion = buttonRecipe.defaults.pressMotion, layoutStyle, children, className, style, onClick, onAuxClick, tabIndex, renderAnchor, ...props }, ref) {
    const size = useButtonSize(sizeProp);
    const { shape, appearance, depth, style: paintStyle } = useButtonPaint(tone, size, suppliedShape, suppliedAppearance);
    const unavailable = disabled || props["aria-disabled"] === true || props["aria-disabled"] === "true";
    const activate = (callback) => (event) => {
        if (unavailable) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        callback?.(event);
    };
    const content = _jsxs("span", { className: "hjm-button__content", children: [leading, _jsx("span", { className: "hjm-button__label", children: children }), trailing] });
    const anchorProps = {
        ...props,
        ref,
        // Adapters must also receive no href while unavailable, including their framework's navigation path.
        href: unavailable ? undefined : href,
        role: unavailable ? "link" : props.role,
        "aria-disabled": unavailable || undefined,
        tabIndex: unavailable ? -1 : tabIndex,
        onClick: activate(onClick),
        onAuxClick: activate(onAuxClick),
        className: classNames("hjm-button", className),
        style: { ...paintStyle, ...style, ...layoutStyle },
        "data-tone": tone,
        "data-size": size,
        "data-shape": shape,
        "data-appearance": appearance,
        "data-raised": depth > 0 || undefined,
        "data-full-width": fullWidth || undefined,
        "data-align": align,
        "data-press-motion": pressMotion === "none" ? "none" : undefined,
        "data-edge": edge,
        "data-state": unavailable ? "disabled" : "idle",
        children: depth > 0 ? _jsx("span", { className: "hjm-button__face", children: content }) : content,
    };
    return renderAnchor ? renderAnchor(anchorProps) : _jsx("a", { ...anchorProps });
});
function useIconButtonShape(supplied) {
    const profile = useContext(DesignProfileContext);
    return supplied ?? resolveDefaultIconButtonShape(profile?.tokens.radius);
}
export const IconButton = forwardRef(function IconButton({ label, tone = iconButtonRecipe.defaults.tone, size = iconButtonRecipe.defaults.size, hitSlop, shape: suppliedShape, selected, loading = false, edge, elevation = iconButtonRecipe.elevation.default, pressMotion = buttonRecipe.defaults.pressMotion, disabled, onClick, type = "button", className, children, layoutStyle, style, ...props }, ref) {
    validateIconButtonElevation(elevation, tone);
    const shape = useIconButtonShape(suppliedShape);
    // Preserve a focusable disabled action (e.g. a Carousel boundary).
    const ariaDisabled = props["aria-disabled"] === true || props["aria-disabled"] === "true";
    const unavailable = disabled === true || loading || ariaDisabled;
    const handleClick = (event) => {
        if (unavailable) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        onClick?.(event);
    };
    return (_jsx("button", { ...props, style: { ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle }, ref: ref, type: type, className: classNames("hjm-icon-button", className), "data-tone": tone, "data-size": size, "data-shape": shape, "data-edge": edge, "data-press-motion": pressMotion === "none" ? "none" : undefined, "data-elevation": elevation === "none" ? undefined : elevation, ...(selected === undefined ? {} : { "data-selected": selected, "aria-pressed": selected }), "data-state": loading ? "loading" : unavailable ? "disabled" : "idle", "aria-label": label, "aria-busy": loading || undefined, "aria-disabled": unavailable || undefined, disabled: disabled, onClick: handleClick, children: loading ? _jsx("span", { className: "hjm-button__spinner", "aria-hidden": "true" }) : children }));
});
export const IconButtonLink = forwardRef(function IconButtonLink({ href, label, tone = iconButtonRecipe.defaults.tone, size = iconButtonRecipe.defaults.size, hitSlop, shape: suppliedShape, edge, pressMotion = buttonRecipe.defaults.pressMotion, current = false, disabled = false, layoutStyle, children, className, style, onClick, onAuxClick, tabIndex, renderAnchor, ...props }, ref) {
    if (!label.trim())
        throw new TypeError("IconButtonLink label must not be empty");
    const shape = useIconButtonShape(suppliedShape);
    const unavailable = disabled || props["aria-disabled"] === true || props["aria-disabled"] === "true";
    const activate = (callback) => (event) => {
        if (unavailable) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        callback?.(event);
    };
    const anchorProps = {
        ...props,
        ref,
        // Same guard as ButtonLink: an unavailable link gives adapters no href, so no framework can navigate it.
        href: unavailable ? undefined : href,
        role: unavailable ? "link" : props.role,
        "aria-label": label,
        "aria-current": current ? "page" : undefined,
        "aria-disabled": unavailable || undefined,
        tabIndex: unavailable ? -1 : tabIndex,
        onClick: activate(onClick),
        onAuxClick: activate(onAuxClick),
        className: classNames("hjm-icon-button", className),
        style: { ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle },
        "data-tone": tone,
        "data-size": size,
        "data-shape": shape,
        "data-edge": edge,
        "data-press-motion": pressMotion === "none" ? "none" : undefined,
        "data-state": unavailable ? "disabled" : "idle",
        children,
    };
    return renderAnchor ? renderAnchor(anchorProps) : _jsx("a", { ...anchorProps });
});
export const Link = forwardRef(function Link({ tone = linkRecipe.defaults.tone, variant = linkRecipe.defaults.variant, size = "medium", disabled = false, leading, trailing, renderAnchor, target, rel, tabIndex, onClick, className, children, layoutStyle, ...props }, ref) {
    const handleClick = (event) => {
        if (disabled) {
            event.preventDefault();
            return;
        }
        onClick?.(event);
    };
    const anchorProps = {
        ...props,
        // `renderAnchor` adapters receive the merged placement, so a framework Link
        // gets the same position as the plain <a>.
        ...(props.style === undefined && layoutStyle === undefined ? {} : { style: { ...props.style, ...layoutStyle } }),
        ref,
        className: classNames("hjm-link", className),
        "data-tone": tone,
        "data-variant": variant,
        ...(size === "small" ? { "data-size": "small" } : {}),
        "data-state": disabled ? "disabled" : "idle",
        "aria-disabled": disabled || undefined,
        tabIndex: disabled ? -1 : tabIndex,
        target,
        rel: rel ?? (target === "_blank" ? "noreferrer noopener" : undefined),
        onClick: handleClick,
        children: (_jsxs(_Fragment, { children: [leading, _jsx("span", { className: "hjm-link__text", children: children }), trailing] })),
    };
    return renderAnchor ? renderAnchor(anchorProps) : _jsx("a", { ...anchorProps });
});
//# sourceMappingURL=actions.js.map
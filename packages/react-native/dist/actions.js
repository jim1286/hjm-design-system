import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { resolveLinkDescriptor, } from "@hjmds/design-contracts/components/link";
import { glyph, opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { linkRecipe, iconButtonRecipe, resolveDefaultIconButtonShape, resolveIconButtonPresentation, validateIconButtonElevation, } from "@hjmds/design-contracts/recipes";
import {} from "@hjmds/design-contracts/recipes/base";
import { forwardRef } from "react";
import { ActivityIndicator, Pressable, View, } from "react-native";
import { RecipeButton } from "./internal/recipe-button.js";
import { PressableSurface, resolvePressTarget, usePressableSurface } from "./internal/pressable-surface.js";
import { SwapLayer } from "./internal/swap-layer.js";
import { iconButtonEdgeMargins } from "./internal/icon-button-edge.js";
import { assertNoRemovedStyleProps, warnOnce } from "./internal/diagnostics.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./internal/glyph-appearance.js";
import { minimumTargetStyle, resolveNativeElevationStyle } from "./internal/styles.js";
import { Icon, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
// Public callers compose placement through layoutStyle; visual overrides stay inside HJM recipes.
export const Button = forwardRef(function Button(props, ref) {
    // Untyped JS callers must not reach the private recipe override through a spread.
    if ("style" in props || "labelStyle" in props) {
        throw new TypeError("Button style/labelStyle were removed; use layoutStyle and semantic props");
    }
    return _jsx(RecipeButton, { ...props, ref: ref });
});
export const IconButton = forwardRef(function IconButton({ label, children, tone = iconButtonRecipe.defaults.tone, size = iconButtonRecipe.defaults.size, shape, selected, disabled = false, loading = false, edge, elevation = iconButtonRecipe.elevation.default, disableWhileLoading = false, pressMotion, hitSlop, layoutStyle, renderLoadingIndicator, onPress, onLongPress, accessibilityState, ...props }, ref) {
    const theme = useHjmNativeTheme();
    assertNoRemovedStyleProps("IconButton", props, ["style"]);
    const resolvedLabel = label;
    const resolvedIcon = children;
    if (resolvedLabel === undefined || resolvedLabel.trim().length === 0) {
        throw new TypeError("IconButton label must not be empty");
    }
    if (resolvedIcon === undefined || resolvedIcon === null || resolvedIcon === false) {
        throw new TypeError("IconButton requires children");
    }
    validateIconButtonElevation(elevation, tone);
    const frame = iconButtonFrame(theme, { tone, size, shape, edge, selected: selected === true });
    const lift = resolveNativeElevationStyle(elevation, theme.tokens.shadow, theme.designProfile !== undefined);
    const unavailable = disabled || (loading && disableWhileLoading);
    return (_jsxs(PressableSurface, { ...props, press: resolvePressTarget(pressMotion, "icon"), feedback: !loading, ref: ref, accessibilityLabel: resolvedLabel, accessibilityRole: "button", accessibilityState: {
            ...accessibilityState,
            ...(selected === undefined ? {} : { selected }),
            disabled: disabled || loading,
            busy: loading || accessibilityState?.busy === true,
        }, disabled: unavailable, hitSlop: hitSlop ?? frame.hitSlop, onPress: loading ? () => undefined : onPress, onLongPress: loading ? () => undefined : onLongPress, style: ({ pressed }) => [frame.style(disabled ? "disabled" : loading ? "idle" : pressed ? "pressed" : "idle"), lift], layoutStyle: layoutStyle, children: [_jsx(SwapLayer, { shown: !loading, children: _jsx(IconButtonGlyph, { size: frame.glyphSize, color: frame.content, children: resolvedIcon }) }), _jsx(SwapLayer, { shown: loading, unmountHidden: true, style: { position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }, children: renderLoadingIndicator?.({ color: frame.content, size: "small" }) ?? _jsx(ActivityIndicator, { color: frame.content, size: "small" }) })] }));
});
/** One frame for IconButton and IconButtonLink: size, tone/selected paint, radius, edge overhang and press opacity. */
function iconButtonFrame(theme, { tone, size, shape, edge, selected }) {
    const presentation = resolveIconButtonPresentation(tone, theme.palette, selected);
    const sizeContract = iconButtonRecipe.sizes[size];
    // Web reads the same size through `--hjm-control-button-*`, which the axis
    // already raises. Native read `diameter` straight from the recipe, so a
    // product that turned `minimumVisualTarget` on got 44pt buttons but 36pt
    // icon buttons — the two renderers disagreed.
    const visibleDiameter = visibleControlHeight(sizeContract.diameter, theme.environment.minimumVisualTarget);
    // Edge alignment from the same contract helper Web reads, on the visible diameter actually drawn.
    const edgeMargins = iconButtonEdgeMargins(edge, tone, size, theme.environment.minimumVisualTarget);
    return {
        content: presentation.content,
        glyphSize: glyph[sizeContract.glyph],
        hitSlop: sizeContract.hitSlop > 0 ? sizeContract.hitSlop : undefined,
        style: (state) => ({
            alignItems: "center",
            backgroundColor: presentation.background ?? "transparent",
            borderColor: presentation.border ?? "transparent",
            borderRadius: theme.tokens.radius[iconButtonRecipe.shapes[shape ?? resolveDefaultIconButtonShape(theme.tokens.radius)]],
            borderWidth: 1,
            height: visibleDiameter,
            justifyContent: "center",
            minHeight: visibleDiameter,
            minWidth: visibleDiameter,
            opacity: state === "disabled"
                ? iconButtonRecipe.states.disabledOpacity
                : state === "pressed"
                    ? iconButtonRecipe.states.pressedOpacity
                    : 1,
            width: visibleDiameter,
            ...edgeMargins,
        }),
    };
}
// The slot tells a bare glyph the button's content colour and glyph edge (useGlyphAppearance), and an HJM Icon without a
// tone the same colour. It does not clone the child: a stated tone, colour or size is kept.
function IconButtonGlyph({ size, color, children }) {
    return (_jsx(GlyphAppearanceProvider, { color: color, size: size, children: _jsx(IconInkProvider, { color: color, children: _jsx(View, { accessible: false, style: {
                    alignItems: "center",
                    height: size,
                    justifyContent: "center",
                    width: size,
                }, children: children }) }) }));
}
export function IconButtonLink({ label, children, destination, onNavigate, renderLink, current = false, disabled = false, tone = iconButtonRecipe.defaults.tone, size = iconButtonRecipe.defaults.size, shape, edge, hitSlop, layoutStyle, ...props }) {
    const theme = useHjmNativeTheme();
    assertNoRemovedStyleProps("IconButtonLink", props, ["style"]);
    if (!label.trim())
        throw new TypeError("IconButtonLink label must not be empty");
    if (children === undefined || children === null || children === false) {
        throw new TypeError("IconButtonLink requires children");
    }
    if (!renderLink && !onNavigate)
        throw new TypeError("IconButtonLink requires renderLink or onNavigate");
    const frame = iconButtonFrame(theme, { tone, size, shape, edge, selected: current });
    const surface = usePressableSurface({
        press: "icon",
        style: ({ pressed }) => frame.style(disabled ? "disabled" : pressed ? "pressed" : "idle"),
        layoutStyle,
        children: _jsx(IconButtonGlyph, { size: frame.glyphSize, color: frame.content, children: children }),
    }, { ...props, disabled });
    const controlProps = {
        ...props,
        ...surface,
        accessible: true,
        accessibilityLabel: label,
        accessibilityRole: "link",
        accessibilityState: { selected: current, disabled },
        destination,
        disabled,
        hitSlop: hitSlop ?? frame.hitSlop,
        onPress: () => {
            if (!disabled)
                void onNavigate?.(destination);
        },
        role: "link",
    };
    if (renderLink)
        return renderLink(controlProps);
    const { destination: _destination, ...pressableProps } = controlProps;
    return _jsx(Pressable, { ...pressableProps });
}
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Link({ descriptor, onNavigate, leading, trailing, renderIcon, accessibilityHint, tone = linkRecipe.defaults.tone, size = "medium", layoutStyle, ...props }) {
    const { colors, environment } = useHjmNativeTheme();
    if (tone !== "brand" && tone !== "neutral")
        throw new TypeError(`Unknown Link tone: ${String(tone)}`);
    if (size !== "medium" && size !== "small")
        throw new TypeError(`Unknown Link size: ${String(size)}`);
    const resolved = resolveLinkDescriptor(descriptor);
    const labelColor = tone === "neutral" ? colors.textBody : colors.contentBrand;
    assertNoRemovedStyleProps("Link", props, ["style"]);
    // Until 1.12 the resolver validated leadingIcon/trailingIcon but Native never drew them, so a
    // descriptor shared with Web silently lost its chevron. A missing renderIcon now warns instead of
    // throwing: throwing would crash apps that already passed icons which were simply invisible.
    const renderDescriptorIcon = (icon, slot, fallback) => {
        if (icon === null)
            return fallback;
        if (fallback !== undefined && fallback !== null && fallback !== false) {
            warnOnce(`Link.${slot}.conflict`, `Link received both descriptor.${slot} and a ${slot === "leadingIcon" ? "leading" : "trailing"} node; the descriptor icon wins.`);
        }
        if (renderIcon === undefined) {
            warnOnce(`Link.${slot}.renderIcon`, `Link descriptor.${slot} needs renderIcon to draw a glyph; the icon is not rendered.`);
            return null;
        }
        return (_jsx(Icon, { descriptor: { name: icon.name, size: linkRecipe.icon.glyph, tone: tone === "neutral" ? "primary" : "brand", decorative: true }, renderGlyph: renderIcon }));
    };
    const leadingNode = renderDescriptorIcon(resolved.leadingIcon, "leadingIcon", leading);
    const trailingNode = renderDescriptorIcon(resolved.trailingIcon, "trailingIcon", trailing);
    return (_jsxs(Pressable, { ...props, accessibilityHint: accessibilityHint, accessibilityLabel: resolved.resolvedAccessibilityLabel, accessibilityRole: "link", onPress: () => void onNavigate(resolved.destination), style: ({ pressed }) => [
            minimumTargetStyle,
            {
                alignItems: "center",
                alignSelf: "flex-start",
                direction: environment.direction,
                flexDirection: "row",
                gap: spacing.xs,
                // The pressed-opacity token; 0.72 was off the scale (it is `opacity.muted`), 2026-12-08 HJM extension design §3-2-11.
                opacity: pressed ? opacityToken.pressed : 1,
            },
            layoutStyle,
        ], children: [leadingNode ? _jsx(View, { accessible: false, children: leadingNode }) : null, _jsx(Text, { fontRole: "ui", 
                // Shrink beside a leading/trailing glyph so a long label wraps inside the parent (link.md: long labels wrap);
                // at its natural width the label plus the glyph overran it (2026-10-23 flex audit).
                style: { color: labelColor, flexShrink: 1, textDecorationLine: "underline" }, variant: size === "small" ? linkRecipe.sizes.small.textVariant : "bodyLarge", children: resolved.label }), trailingNode ? _jsx(View, { accessible: false, children: trailingNode }) : null] }));
}
export { BottomCTA } from "./bottom-cta.js";
//# sourceMappingURL=actions.js.map
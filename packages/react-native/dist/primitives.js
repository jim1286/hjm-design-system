import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { resolveGridLayout, } from "@hjmds/design-contracts/grid";
import { resolveAspectRatioDescriptor, } from "@hjmds/design-contracts/components/aspect-ratio";
import { resolveContainerDescriptor, } from "@hjmds/design-contracts/components/container";
import { getIconTransform, resolveIconDescriptor, } from "@hjmds/design-contracts/components/icon";
import { validateLayoutRegions, } from "@hjmds/design-contracts/components/layout";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { withAlpha } from "@hjmds/design-contracts/colors";
import { glyph, numeric as numericVariants, resolveTextFontRole, resolveFontFamilyStack, validateElevationStep, } from "@hjmds/design-contracts/foundations";
import { surfaceDefaults, surfaceGeometry, surfaceRecipe, } from "@hjmds/design-contracts/recipes/base";
import { resolveTextDefaultWeight, sectionRecipe, stackRecipe, textRecipe, cardEdge, } from "@hjmds/design-contracts/recipes";
import { FilledSlotContext } from "./internal/filled-slot.js";
import { drawsSurfaceEdge, FrameContentContext, OpenGroundContext, resolveFrameContent, shadowSeparates, SurfaceFrameContext } from "./internal/surface-frame.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { SurfaceFillContext } from "./internal/surface-fill.js";
import { resolveNativeCardLift } from "./internal/card-lift.js";
import { resolveCardRadius } from "@hjmds/design-contracts/components/card";
import { GridCellWidthContext, useContainerWidth } from "./internal/use-measure-before-paint.js";
import { Children, Component, Fragment, forwardRef, isValidElement, useContext, useEffect, useMemo, useRef, } from "react";
import { PixelRatio, StyleSheet, Text as NativeText, View, } from "react-native";
import { useHjmNativeTheme } from "./provider.js";
import { useInheritedTextColor } from "./internal/text-colors.js";
// Public: a product glyph adapter reads the enclosing control slot's content colour and glyph edge (icon-button.md).
export { useGlyphAppearance } from "./internal/glyph-appearance.js";
import { useIconInk } from "./internal/glyph-appearance.js";
import { useInheritedTextAlign } from "./internal/text-align.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { pretendardNativeFaces, resolvePretendardNativeFace } from "@hjmds/design-contracts/foundations";
import { logicalTextAlign, resolveNativeFontStyle, resolveNativeElevationStyle, resolveNativeTextScaleProps, } from "./internal/styles.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
/** Native shell translation: ordered regions without inventing Web landmark roles. */
export const Layout = forwardRef(function Layout({ children, header, footer, sidebar, headerProps, mainProps, footerProps, mainRef, style, ...props }, ref) {
    const hasHeader = header !== undefined && header !== null && header !== false;
    const hasFooter = footer !== undefined && footer !== null && footer !== false;
    validateLayoutRegions({
        ...(hasHeader ? { hasHeader: true } : {}),
        ...(hasFooter ? { hasFooter: true } : {}),
        ...(sidebar === undefined
            ? {}
            : {
                sidebar: {
                    role: sidebar.role,
                    mode: sidebar.mode,
                    label: sidebar.label,
                },
            }),
    });
    const sidebarNode = sidebar === undefined
        ? null
        : (_jsx(View, { ...sidebar.containerProps, accessibilityLabel: sidebar.label, children: sidebar.children }));
    return (_jsxs(View, { ...props, ref: ref, style: [{ flex: 1 }, style], children: [hasHeader ? _jsx(View, { ...headerProps, children: header }) : null, sidebar?.mode === "overlay" ? sidebar.renderOverlay(sidebarNode) : sidebarNode, _jsx(View, { ...mainProps, ref: mainRef, style: [{ flex: 1 }, mainProps?.style], children: children }), hasFooter ? _jsx(View, { ...footerProps, children: footer }) : null] }));
});
export const Text = forwardRef(function Text({ children, variant = textRecipe.defaults.variant, fontRole, tone = textRecipe.defaults.tone, color, numeric, emphasis: suppliedEmphasis, align, allowFontScaling, layoutStyle, style, ...props }, ref) {
    const { colors, environment, palette, textScaling, tokens, designProfile } = useHjmNativeTheme();
    const inheritedAlign = useInheritedTextAlign();
    const inheritedColor = useInheritedTextColor();
    const emphasis = suppliedEmphasis ?? textRecipe.defaults.emphasis;
    const familyRole = resolveTextFontRole(variant, fontRole ?? (props.accessibilityRole === "header" || props.role === "heading" ? "display" : undefined));
    const toneColors = {
        primary: colors.text,
        body: colors.textBody,
        muted: colors.textMuted,
        subtle: colors.textSub,
        weak: colors.textWeak,
        danger: colors.danger,
        success: palette.statusAccents.success,
        info: palette.statusAccents.info,
        warning: palette.statusAccents.warning,
        brand: colors.contentBrand,
        inverse: colors.onPrimary,
    };
    const resolvedText = resolveNativeTextScaleProps(textScaling, [
        tokens.typography[variant],
        {
            color: color ?? (["primary", "body", "muted", "subtle", "weak"].includes(tone) ? inheritedColor : undefined) ?? toneColors[tone],
            ...(numeric === undefined ? {} : { fontVariant: [numericVariants[numeric]] }),
            fontWeight: (suppliedEmphasis === undefined ? resolveTextDefaultWeight(variant, tokens.typography, Boolean(designProfile)) : undefined) ?? textRecipe.emphasis[emphasis],
            ...resolveNativeFontStyle(resolveFontFamilyStack(tokens.fontFamily, familyRole), familyRole === "code" ? "code" : "ui"),
            textAlign: align ?? inheritedAlign ?? logicalTextAlign(environment.direction),
        },
        style,
        layoutStyle,
    ], allowFontScaling);
    return (_jsx(NativeText
    // iOS otherwise breaks Korean inside words (a word split across lines), unlike Web's word-break: keep-all (2026-10-17 review N10).
    , { 
        // iOS otherwise breaks Korean inside words (a word split across lines), unlike Web's word-break: keep-all (2026-10-17 review N10).
        lineBreakStrategyIOS: "hangul-word", ...props, allowFontScaling: resolvedText.allowFontScaling, ref: ref, style: resolveBundledFace(resolvedText.style), children: children }));
});
/**
 * Font family and weight that Text would use for this weight and role under the current Provider, for product text
 * that cannot be a Text (a figure above the HJM type scale, an SVG label host). RN does not inherit fontFamily, so a raw
 * RN Text silently fell back to the OS font even with `fonts="pretendard"` (2026-10-18 yajalal Figure). Spread the
 * result into that text's style; size, line height and color stay product decisions.
 */
export function useHjmTextFace({ weight = textRecipe.emphasis.regular, fontRole = "ui" } = {}) {
    const { tokens } = useHjmNativeTheme();
    return resolveTextFace(tokens.fontFamily, fontRole, weight);
}
function resolveTextFace(families, role, weight) {
    const face = resolveBundledFace({ fontWeight: weight, ...resolveNativeFontStyle(resolveFontFamilyStack(families, role), role === "code" ? "code" : "ui") });
    return StyleSheet.flatten(face);
}
/**
 * Bundled Pretendard registers one face per weight; RN cannot pick a weight inside a custom family on every
 * platform (Android fakes bold). Swap the family for the face of the final weight and drop fontWeight.
 */
function resolveBundledFace(style) {
    const flat = StyleSheet.flatten(style);
    if (flat?.fontFamily !== pretendardNativeFaces["400"])
        return style;
    const { fontWeight, ...rest } = flat;
    return { ...rest, fontFamily: resolvePretendardNativeFace(fontWeight) };
}
function resolveThemeColor(colors, key) {
    return colors[key];
}
export function Surface({ tone = surfaceDefaults.tone, padding = surfaceDefaults.padding, radius, bordered, elevation, layoutStyle, children, ...props }) {
    if (elevation !== undefined)
        validateElevationStep(elevation, "Surface");
    const theme = useHjmNativeTheme();
    const { colors, tokens, designProfile, environment, surfaceEffects, reducedTransparency, surfaceMaterial: material } = theme;
    const renderBackdrop = !reducedTransparency && material?.blurStrength ? surfaceEffects?.renderBackdrop : undefined;
    // The core supports RN 0.81's old architecture too: inset boxShadow must be
    // explicitly confirmed by the product host, never inferred from a theme name.
    const insetStyle = surfaceEffects?.insetShadows && material?.insetShadows.length
        ? { boxShadow: material.insetShadows.map(token => ({ inset: true, offsetX: token.offsetX, offsetY: token.offsetY, blurRadius: token.radius, color: withAlpha(token.color, token.opacity) })) }
        : undefined;
    const normalizedTone = tone;
    const contract = surfaceRecipe[normalizedTone];
    // Without a chosen radius every surface takes the card corner, so neighbouring cards line up whatever their tone and
    // choosing one does not change its shape.
    const cornerRadius = radius === undefined ? resolveCardRadius(tokens.radius) : tokens.radius[radius];
    const borderColor = resolveThemeColor(colors, contract.border);
    // A `filled` card on a ground of its own colour (a white canvas, or a raised overlay's `surface`) draws its hairline
    // so it does not vanish (surfaceRecipe.filled `edgeOnMatchingGround`, cardEdge).
    const raised = useContext(RaisedSurfaceContext);
    const fillsSlot = useContext(FilledSlotContext);
    const groundEdge = "edgeOnMatchingGround" in contract
        && cardEdge(resolveThemeColor(colors, contract.background), raised ? colors.surface : colors.bg, borderColor) !== null;
    // The raised step is the card lift; floating and overlay stay with floating controls and overlays.
    const step = elevation ?? (contract.elevated ? "raised" : "none");
    const lift = step === "raised" ? resolveNativeCardLift(theme, raised) : null;
    const separated = lift ? lift.separates : shadowSeparates(step === "none" ? null : tokens.shadow[step], environment.theme);
    const fill = contract.background === "bg" ? lift?.plate ?? colors.bg : resolveThemeColor(colors, contract.background);
    const shouldDrawBorder = drawsSurfaceEdge({
        bordered,
        edge: surfaceDefaults.bordered || contract.borderAlways || contract.elevated || groundEdge,
        meaningful: contract.border !== surfaceRecipe.default.border,
        shadowVisible: separated,
    });
    const openGround = useContext(OpenGroundContext);
    // A card inside this one keeps its own edge only when it is asked for; a `filled` List does not (SurfaceFrameContext).
    const outerFrame = useContext(SurfaceFrameContext);
    const framed = !openGround && (shouldDrawBorder || separated || fill !== (raised ? colors.surface : colors.bg));
    const innerFrame = framed ? surfaceGeometry.paddings[padding] : outerFrame;
    const outerFill = useContext(SurfaceFillContext), innerFill = openGround ? outerFill : fill;
    const extraEdge = shouldDrawBorder && "borderWidth" in contract ? contract.borderWidth - 1 : 0;
    const elevatedStyle = lift ? lift.style : resolveNativeElevationStyle(step, tokens.shadow, designProfile !== undefined);
    return (_jsxs(View, { ...props, style: [
            {
                backgroundColor: openGround || renderBackdrop ? "transparent" : fill,
                borderColor: shouldDrawBorder
                    ? contract.borderAlpha === 1
                        ? borderColor
                        : withAlpha(borderColor, contract.borderAlpha)
                    : "transparent",
                borderRadius: cornerRadius,
                borderWidth: 1,
                // A child image would otherwise spill past the rounded corner. An
                // elevated tone opts out because clipping cuts off its own shadow.
                overflow: contract.clipsContent && step === "none" ? "hidden" : "visible",
                padding: surfaceGeometry.paddings[padding],
            },
            // An open ground paints nothing; on iOS a shadow without a fill would fall behind the text instead.
            openGround ? null : elevatedStyle,
            openGround ? null : insetStyle,
            fillsSlot ? { flexGrow: 1 } : null,
            layoutStyle,
        ], children: [renderBackdrop && material && !openGround ? _jsx(View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: cornerRadius, overflow: "hidden" }, children: _jsx(SurfaceBackdropBoundary, { renderBackdrop: renderBackdrop, background: fill, children: _jsx(SurfaceBackdrop, { renderBackdrop: renderBackdrop, strength: material.blurStrength, theme: environment.theme, opacity: material.fillOpacity, background: fill }) }, `${designProfile?.id}:${material.blurStrength}:${material.fillOpacity}`) }, "material") : null, _jsx(Fragment, { children: _jsx(SurfaceFillContext.Provider, { value: innerFill, children: _jsx(SurfaceFrameContext.Provider, { value: innerFrame, children: _jsx(FrameContentContext.Provider, { value: framed ? resolveFrameContent(children, surfaceGeometry.paddings[padding]) : null, children: _jsx(OpenGroundContext.Provider, { value: false, children: fillsSlot ? _jsx(FilledSlotContext.Provider, { value: false, children: children }) : children }) }) }) }) }, "content"), extraEdge > 0 ? _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderWidth: extraEdge, borderColor, borderRadius: Math.max(0, cornerRadius - 1) } }, "edge") : null] }));
}
const surfaceBackdropFill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 };
// A whole-surface backdrop differs from EffectSurface/ProgressiveBlur's null
// failure fallback: opaque fill is required before displaying readable content.
class SurfaceBackdropBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidUpdate(previous) {
        // Retry only after a host replacement; content renders cannot loop a failure.
        if (this.state.failed && previous.renderBackdrop !== this.props.renderBackdrop)
            this.setState({ failed: false });
    }
    render() { return this.state.failed ? _jsx(View, { style: { ...surfaceBackdropFill, backgroundColor: this.props.background } }) : this.props.children; }
}
function SurfaceBackdrop({ renderBackdrop, strength, theme, opacity, background }) {
    const layer = renderBackdrop({ strength, theme });
    if (!isValidElement(layer))
        return _jsx(View, { style: { ...surfaceBackdropFill, backgroundColor: background } });
    return _jsxs(_Fragment, { children: [layer, _jsx(View, { style: { ...surfaceBackdropFill, backgroundColor: withAlpha(background, opacity) } })] });
}
const alignValues = {
    start: "flex-start",
    center: "center",
    end: "flex-end",
    stretch: "stretch",
};
const justifyValues = {
    start: "flex-start",
    center: "center",
    end: "flex-end",
    between: "space-between",
};
export function Stack({ axis, gap = stackRecipe.defaults.gap, align = stackRecipe.defaults.align, justify = stackRecipe.defaults.justify, wrap = stackRecipe.defaults.wrap, layoutStyle, style, ...props }) {
    const { environment } = useHjmNativeTheme();
    const resolvedAxis = axis ?? "block";
    const flexDirection = stackRecipe.axes[resolvedAxis];
    return (_jsx(View, { ...props, style: [
            {
                alignItems: alignValues[align],
                direction: environment.direction,
                flexDirection,
                flexWrap: wrap ? "wrap" : "nowrap",
                gap: typeof gap === "number" ? gap : stackRecipe.gaps[gap],
                justifyContent: justifyValues[justify],
            },
            style,
            layoutStyle,
        ] }));
}
/** Shared centered content boundary for phones, tablets, and desktop-sized Native windows. */
export function Container({ size, gutter, layoutStyle, ...props }) {
    assertNoRemovedStyleProps("Container", props, ["style"]);
    const resolved = resolveContainerDescriptor({
        ...(size === undefined ? {} : { size }),
        ...(gutter === undefined ? {} : { gutter }),
    });
    return (_jsx(View, { ...props, style: [
            {
                alignSelf: "center",
                maxWidth: resolved.maxWidth ?? undefined,
                paddingHorizontal: resolved.paddingInline,
                width: "100%",
            },
            layoutStyle,
        ] }));
}
/** Native translation of the same width/height contract used by Web media frames. */
export function AspectRatio({ ratio, style, ...props }) {
    const resolved = resolveAspectRatioDescriptor(ratio === undefined ? {} : { ratio });
    return (_jsx(View, { ...props, style: [{ aspectRatio: resolved.ratio, width: "100%" }, style] }));
}
export function Grid({ children, columns, gap, minColumnWidth, availableWidth, onLayoutResolved, itemStyle, style, onLayout, ...props }) {
    // The breakpoint class (and the width before the grid measures itself) comes from the nearest OverlayRegion, so a
    // mini-app body narrower than the window gets its own class rather than the window's (2026-12-08).
    const { width: windowWidth } = useRegionViewport();
    const { environment } = useHjmNativeTheme();
    // Cells sized from the window overflow a padded parent and were clipped for four or five frames until `onLayout`
    // answered (2026-12-23 iOS recordings), so the container is measured before the first paint.
    const rootRef = useRef(null);
    const { width: containerWidth, settled, onWidthLayout } = useContainerWidth(rootRef, availableWidth);
    const innerWidth = containerWidth ?? windowWidth;
    const resolvedDescriptor = useMemo(() => ({
        columns: columns,
        ...(gap === undefined ? {} : { gap }),
        ...(minColumnWidth === undefined ? {} : { minColumnWidth }),
    }), [columns, gap, minColumnWidth]);
    const layout = useMemo(() => resolveGridLayout(resolvedDescriptor, { windowWidth, availableWidth: innerWidth }), [innerWidth, resolvedDescriptor, windowWidth]);
    const handleLayout = (event) => {
        onLayout?.(event);
        onWidthLayout(event.nativeEvent.layout.width);
    };
    useEffect(
    // Before that the layout comes from the window or a pre-paint reading, not a result to report.
    () => { if (settled)
        onLayoutResolved?.(layout); }, [
        settled,
        layout.columnGap,
        layout.columns,
        layout.columnWidth,
        layout.requestedColumns,
        layout.rowGap,
        layout.windowClass,
        onLayoutResolved,
    ]);
    // Floor to a device pixel so fractional widths never wrap the last column.
    const scale = PixelRatio.get();
    const cellWidth = Math.floor(layout.columnWidth * scale) / scale;
    return (_jsx(View, { ...props, ref: rootRef, onLayout: handleLayout, style: [
            {
                direction: environment.direction,
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: layout.columnGap,
                rowGap: layout.rowGap,
            },
            style,
        ], children: _jsx(GridCellWidthContext.Provider, { value: cellWidth, children: Children.toArray(children).map((child, index) => (_jsx(View, { style: [{ width: cellWidth }, itemStyle], children: child }, isValidElement(child) && child.key !== null ? child.key : `hjm-grid-${index}`))) }) }));
}
/** Semantic Native icon frame without an Expo or third-party icon dependency. */
export function Icon({ descriptor, renderGlyph, layoutStyle, ...removedProps }) {
    assertNoRemovedStyleProps("Icon", removedProps, ["style"]);
    const resolved = resolveIconDescriptor(descriptor);
    const theme = useHjmNativeTheme();
    const slotInk = useIconInk();
    const colors = {
        primary: theme.colors.text,
        secondary: theme.colors.textMuted,
        decorative: theme.colors.textWeak,
        brand: theme.colors.contentBrand,
        info: theme.palette.statusAccents.info,
        success: theme.palette.statusAccents.success,
        warning: theme.palette.statusAccents.warning,
        danger: theme.colors.danger,
        inverse: theme.colors.onPrimary,
    };
    const size = glyph[resolved.size];
    const mirror = getIconTransform(resolved.directionality, theme.environment.direction) === "mirror-inline";
    return (_jsx(View, { ...(resolved.decorative
            ? { accessible: false }
            : {
                accessibilityLabel: resolved.accessibilityLabel,
                accessibilityRole: "image",
                accessible: true,
            }), style: [
            {
                alignItems: "center",
                height: size,
                justifyContent: "center",
                transform: mirror ? [{ scaleX: -1 }] : undefined,
                width: size,
            },
            layoutStyle,
        ], children: _jsx(View, { accessible: false, children: renderGlyph({
                name: resolved.name,
                size,
                color: descriptor.tone === undefined && slotInk !== null ? slotInk : colors[resolved.tone],
                strokeWidth: resolved.weight === "strong" ? 2.5 : 2,
            }) }) }));
}
/** A large-text-safe content section with a logical header action slot. */
export function Section({ title, titleTone, description, action, children, headerStyle, copyStyle, actionStyle, contentStyle, layoutStyle, ...props }) {
    const theme = useHjmNativeTheme();
    assertNoRemovedStyleProps("Section", props, ["style"]);
    const stackHeader = theme.environment.textScale >= 1.6;
    const hasHeader = title !== undefined || description !== undefined || action !== undefined;
    return (_jsxs(View, { ...props, style: [{ gap: sectionRecipe.gap }, layoutStyle], children: [hasHeader ? _jsxs(View, { style: [
                    {
                        alignItems: stackHeader ? "stretch" : "center",
                        direction: theme.environment.direction,
                        flexDirection: stackHeader ? "column" : "row",
                        gap: sectionRecipe.headerGap,
                    },
                    headerStyle,
                ], children: [_jsxs(View, { style: [{ flex: 1, gap: sectionRecipe.copyGap }, copyStyle], children: [title === undefined ? null : _jsx(Text, { accessibilityRole: "header", style: [
                                    {
                                        ...(titleTone === undefined ? { color: resolveColorReference(sectionRecipe.title.color, theme.palette) } : {}),
                                        fontWeight: sectionRecipe.title.fontWeight,
                                    },
                                ], ...(titleTone === undefined ? {} : { tone: titleTone }), variant: sectionRecipe.title.textVariant, children: title }), description ? (_jsx(Text, { style: [
                                    {
                                        color: resolveColorReference(sectionRecipe.description.color, theme.palette),
                                    },
                                ], variant: sectionRecipe.description.textVariant, children: description })) : null] }), action ? _jsx(View, { style: actionStyle, children: action }) : null] }) : null, _jsx(View, { style: contentStyle, children: children })] }));
}
//# sourceMappingURL=primitives.js.map
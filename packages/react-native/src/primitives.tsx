import type { ComponentRef } from "react";
import {
  resolveGridLayout,
  type GridDescriptor,
  type ResolvedGridLayout,
} from "@hjmds/design-contracts/grid";
import {
  resolveAspectRatioDescriptor,
  type AspectRatioValue,
} from "@hjmds/design-contracts/components/aspect-ratio";
import {
  resolveContainerDescriptor,
  type ContainerGutter,
  type ContainerSize,
} from "@hjmds/design-contracts/components/container";
import {
  getIconTransform,
  resolveIconDescriptor,
  type IconDescriptor,
} from "@hjmds/design-contracts/components/icon";
import {
  validateLayoutRegions,
  type LayoutSidebarDescriptor,
  type LayoutSidebarRole,
} from "@hjmds/design-contracts/components/layout";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { withAlpha, type ThemeColors } from "@hjmds/design-contracts/colors";
import {
  glyph,
  numeric as numericVariants,
  resolveTextFontRole,
  resolveFontFamilyStack,
  validateElevationStep,
  type ElevationStep,
  type FontFamilyRoles,
  type FontRole,
  type NumericVariant,
  type TextVariant,
} from "@hjmds/design-contracts/foundations";
import {
  surfaceDefaults,
  surfaceGeometry,
  surfaceRecipe,
  type SurfacePadding as ContractSurfacePadding,
  type SurfaceRadius as ContractSurfaceRadius,
  type SurfaceTone as ContractSurfaceTone,
} from "@hjmds/design-contracts/recipes/base";
import {
  resolveTextDefaultWeight,
  sectionRecipe,
  stackRecipe,
  textRecipe,
  cardEdge,
  type StackAlign,
  type StackAxis,
  type StackGap,
  type StackJustify,
  type TextEmphasis,
  type TextTone as ContractTextTone,
} from "@hjmds/design-contracts/recipes";
import { FilledSlotContext } from "./internal/filled-slot.js";
import { drawsSurfaceEdge, FrameContentContext, OpenGroundContext, resolveFrameContent, shadowSeparates, SurfaceFrameContext } from "./internal/surface-frame.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { SurfaceFillContext } from "./internal/surface-fill.js";
import { resolveNativeCardLift } from "./internal/card-lift.js";
import { resolveCardRadius } from "@hjmds/design-contracts/components/card";
import { GridCellWidthContext, useContainerWidth } from "./internal/use-measure-before-paint.js";
import {
  Children,
  Component,
  Fragment,
  forwardRef,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type Ref,
  type ReactNode,
} from "react";
import {
  PixelRatio,
  StyleSheet,
  Text as NativeText,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextProps as NativeTextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from "react-native";

import { useHjmNativeTheme, type HjmNativeTheme } from "./provider.js";
import { useInheritedTextColor } from "./internal/text-colors.js";
// Public: a product glyph adapter reads the enclosing control slot's content colour and glyph edge (icon-button.md).
export { useGlyphAppearance, type GlyphAppearance } from "./internal/glyph-appearance.js";
import { useIconInk } from "./internal/glyph-appearance.js";
import { useInheritedTextAlign } from "./internal/text-align.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { pretendardNativeFaces, resolvePretendardNativeFace } from "@hjmds/design-contracts/foundations";
import {
  logicalTextAlign,
  resolveNativeFontStyle,
  resolveNativeElevationStyle,
  resolveNativeTextScaleProps,
} from "./internal/styles.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";

export type {
  StackAlign,
  StackAxis,
  StackGap,
  StackJustify,
  TextEmphasis,
} from "@hjmds/design-contracts/recipes";

export type TextTone = ContractTextTone;

type LayoutRegionProps = Omit<ViewProps, "children">;

type LayoutSidebarBase = Readonly<{
  children: ReactNode;
  role: LayoutSidebarRole;
  label: string;
  containerProps?: LayoutRegionProps;
}>;

export type LayoutSidebar =
  | (LayoutSidebarBase & Readonly<{ mode: "persistent"; renderOverlay?: never }>)
  | (LayoutSidebarBase & Readonly<{
      mode: "overlay";
      renderOverlay(sidebar: ReactNode): ReactNode;
    }>);

export type LayoutProps = Omit<ViewProps, "children"> & Readonly<{
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  sidebar?: LayoutSidebar;
  headerProps?: LayoutRegionProps;
  mainProps?: LayoutRegionProps;
  footerProps?: LayoutRegionProps;
  mainRef?: Ref<ComponentRef<typeof View>>;
}>;

/** Native shell translation: ordered regions without inventing Web landmark roles. */
export const Layout: ReturnType<typeof forwardRef<ComponentRef<typeof View>, LayoutProps>> = forwardRef<ComponentRef<typeof View>, LayoutProps>(function Layout({
  children,
  header,
  footer,
  sidebar,
  headerProps,
  mainProps,
  footerProps,
  mainRef,
  style,
  ...props
}, ref) {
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
          } satisfies LayoutSidebarDescriptor,
        }),
  });
  const sidebarNode = sidebar === undefined
    ? null
    : (
        <View
          {...sidebar.containerProps}
          accessibilityLabel={sidebar.label}
        >
          {sidebar.children}
        </View>
      );
  return (
    <View {...props} ref={ref} style={[{ flex: 1 }, style]}>
      {hasHeader ? <View {...headerProps}>{header}</View> : null}
      {sidebar?.mode === "overlay" ? sidebar.renderOverlay(sidebarNode) : sidebarNode}
      <View {...mainProps} ref={mainRef} style={[{ flex: 1 }, mainProps?.style]}>
        {children}
      </View>
      {hasFooter ? <View {...footerProps}>{footer}</View> : null}
    </View>
  );
});

export type TextProps = Omit<NativeTextProps, "children"> &
  Readonly<{
    children: ReactNode;
    variant?: TextVariant;
    /** Overrides family role while retaining the variant metrics and text semantics. */
    fontRole?: FontRole;
    tone?: TextTone;
    /**
     * Product-owned color role (team, sentiment, chart series) that replaces the `tone` color while keeping the HJM
     * variant metrics and font face. Products dropped to RN Text for these and lost the bundled face (2026-10-18
     * yajalal stats). Contrast against the surface stays the product's responsibility.
     */
    color?: string;
    /** Digit spacing; `tabular` keeps changing numbers (scores, timers, counts) from shifting the layout. */
    numeric?: NumericVariant;
    emphasis?: TextEmphasis;
    align?: TextStyle["textAlign"];
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

export const Text: ReturnType<typeof forwardRef<ComponentRef<typeof NativeText>, TextProps>> = forwardRef<ComponentRef<typeof NativeText>, TextProps>(function Text(
  {
    children,
    variant = textRecipe.defaults.variant,
    fontRole,
    tone = textRecipe.defaults.tone,
    color,
    numeric,
    emphasis: suppliedEmphasis,
    align,
    allowFontScaling,
    layoutStyle,
    style,
    ...props
  },
  ref,
) {
  const { colors, environment, palette, textScaling, tokens, designProfile } = useHjmNativeTheme();
  const inheritedAlign = useInheritedTextAlign();
  const inheritedColor = useInheritedTextColor();
  const emphasis = suppliedEmphasis ?? textRecipe.defaults.emphasis;
  const familyRole = resolveTextFontRole(variant, fontRole ?? (props.accessibilityRole === "header" || props.role === "heading" ? "display" : undefined));
  const toneColors: Readonly<Record<TextTone, string>> = {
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
  const resolvedText = resolveNativeTextScaleProps(
    textScaling,
    [
      tokens.typography[variant],
      {
        color: color ?? ((["primary", "body", "muted", "subtle", "weak"] as readonly string[]).includes(tone) ? inheritedColor : undefined) ?? toneColors[tone],
        ...(numeric === undefined ? {} : { fontVariant: [numericVariants[numeric]] }),
        fontWeight: (suppliedEmphasis === undefined ? resolveTextDefaultWeight(variant, tokens.typography, Boolean(designProfile)) : undefined) ?? textRecipe.emphasis[emphasis],
        ...resolveNativeFontStyle(resolveFontFamilyStack(tokens.fontFamily, familyRole), familyRole === "code" ? "code" : "ui"),
        textAlign: align ?? inheritedAlign ?? logicalTextAlign(environment.direction),
      },
      style,
      layoutStyle,
    ],
    allowFontScaling,
  );
  return (
    <NativeText
      // iOS otherwise breaks Korean inside words (a word split across lines), unlike Web's word-break: keep-all (2026-10-17 review N10).
      lineBreakStrategyIOS="hangul-word"
      {...props}
      allowFontScaling={resolvedText.allowFontScaling}
      ref={ref}
      style={resolveBundledFace(resolvedText.style)}
    >
      {children}
    </NativeText>
  );
});

export type HjmTextFaceOptions = Readonly<{
  /** Final weight of the product-drawn text ("400"–"800", "normal", "bold"). */
  weight?: TextStyle["fontWeight"];
  fontRole?: FontRole;
}>;

/**
 * Font family and weight that Text would use for this weight and role under the current Provider, for product text
 * that cannot be a Text (a figure above the HJM type scale, an SVG label host). RN does not inherit fontFamily, so a raw
 * RN Text silently fell back to the OS font even with `fonts="pretendard"` (2026-10-18 yajalal Figure). Spread the
 * result into that text's style; size, line height and color stay product decisions.
 */
export function useHjmTextFace({ weight = textRecipe.emphasis.regular, fontRole = "ui" }: HjmTextFaceOptions = {}): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const { tokens } = useHjmNativeTheme();
  return resolveTextFace(tokens.fontFamily, fontRole, weight);
}

function resolveTextFace(families: FontFamilyRoles, role: FontRole, weight: TextStyle["fontWeight"]): Pick<TextStyle, "fontFamily" | "fontWeight"> {
  const face = resolveBundledFace({ fontWeight: weight, ...resolveNativeFontStyle(resolveFontFamilyStack(families, role), role === "code" ? "code" : "ui") });
  return StyleSheet.flatten(face) as Pick<TextStyle, "fontFamily" | "fontWeight">;
}

/**
 * Bundled Pretendard registers one face per weight; RN cannot pick a weight inside a custom family on every
 * platform (Android fakes bold). Swap the family for the face of the final weight and drop fontWeight.
 */
function resolveBundledFace(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style);
  if (flat?.fontFamily !== pretendardNativeFaces["400"]) return style;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: resolvePretendardNativeFace(fontWeight) };
}

export type SurfaceTone = ContractSurfaceTone;
export type SurfacePadding = ContractSurfacePadding;
export type SurfaceRadius = ContractSurfaceRadius;
export type SurfaceProps = Omit<ViewProps, "style"> &
  Readonly<{
    tone?: SurfaceTone;
    padding?: SurfacePadding;
    /** Omitted, the card corner (`cardRecipe.corner`) for every tone. */
    radius?: SurfaceRadius;
    bordered?: boolean;
    /**
     * Shadow token step. Omitted, the tone decides (raised → raised, others none); `none` removes the raised shadow.
     * An elevated surface does not clip its content, since clipping cuts off its own shadow.
     */
    elevation?: ElevationStep;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

function resolveThemeColor(colors: ThemeColors, key: keyof ThemeColors): string {
  return colors[key];
}

export function Surface({
  tone = surfaceDefaults.tone,
  padding = surfaceDefaults.padding,
  radius,
  bordered,
  elevation,
  layoutStyle,
  children,

  ...props
}: SurfaceProps) {
  if (elevation !== undefined) validateElevationStep(elevation, "Surface");
  const theme = useHjmNativeTheme();
  const { colors, tokens, designProfile, environment, surfaceEffects, reducedTransparency, surfaceMaterial: material } = theme;
  const renderBackdrop = !reducedTransparency && material?.blurStrength ? surfaceEffects?.renderBackdrop : undefined;
  // The core supports RN 0.81's old architecture too: inset boxShadow must be
  // explicitly confirmed by the product host, never inferred from a theme name.
  const insetStyle: ViewStyle | undefined = surfaceEffects?.insetShadows && material?.insetShadows.length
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
  return (
    <View
      {...props}
      style={[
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
      ]}
    >
      {renderBackdrop && material && !openGround ? <View key="material" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: cornerRadius, overflow: "hidden" }}>
        <SurfaceBackdropBoundary key={`${designProfile?.id}:${material.blurStrength}:${material.fillOpacity}`} renderBackdrop={renderBackdrop} background={fill}>
          <SurfaceBackdrop renderBackdrop={renderBackdrop} strength={material.blurStrength} theme={environment.theme} opacity={material.fillOpacity} background={fill} />
        </SurfaceBackdropBoundary>
      </View> : null}
      {/* Stable keyed content remains a sibling of optional decoration. */}
      <Fragment key="content"><SurfaceFillContext.Provider value={innerFill}><SurfaceFrameContext.Provider value={innerFrame}><FrameContentContext.Provider value={framed ? resolveFrameContent(children, surfaceGeometry.paddings[padding]) : null}><OpenGroundContext.Provider value={false}>{fillsSlot ? <FilledSlotContext.Provider value={false}>{children}</FilledSlotContext.Provider> : children}</OpenGroundContext.Provider></FrameContentContext.Provider></SurfaceFrameContext.Provider></SurfaceFillContext.Provider></Fragment>
      {/* The rest of a wider line, over the content edge: a wider `borderWidth` would move the content. */}
      {extraEdge > 0 ? <View key="edge" pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderWidth: extraEdge, borderColor, borderRadius: Math.max(0, cornerRadius - 1) }} /> : null}
    </View>
  );
}

type SurfaceBackdropRenderer = NonNullable<NonNullable<HjmNativeTheme["surfaceEffects"]>["renderBackdrop"]>;
const surfaceBackdropFill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;
// A whole-surface backdrop differs from EffectSurface/ProgressiveBlur's null
// failure fallback: opaque fill is required before displaying readable content.
class SurfaceBackdropBoundary extends Component<{ children: ReactNode; background: string; renderBackdrop: SurfaceBackdropRenderer }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidUpdate(previous: Readonly<{ renderBackdrop: SurfaceBackdropRenderer }>) {
    // Retry only after a host replacement; content renders cannot loop a failure.
    if (this.state.failed && previous.renderBackdrop !== this.props.renderBackdrop) this.setState({ failed: false });
  }
  override render() { return this.state.failed ? <View style={{ ...surfaceBackdropFill, backgroundColor: this.props.background }} /> : this.props.children; }
}
function SurfaceBackdrop({ renderBackdrop, strength, theme, opacity, background }: { renderBackdrop: SurfaceBackdropRenderer; strength: number; theme: "light" | "dark"; opacity: number; background: string }) {
  const layer = renderBackdrop({ strength, theme });
  if (!isValidElement(layer)) return <View style={{ ...surfaceBackdropFill, backgroundColor: background }} />;
  return <>{layer}<View style={{ ...surfaceBackdropFill, backgroundColor: withAlpha(background, opacity) }} /></>;
}

export type StackProps = ViewProps &
  Readonly<{
    axis?: StackAxis;
    gap?: StackGap | number;
    align?: StackAlign;
    justify?: StackJustify;
    wrap?: boolean;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

const alignValues: Readonly<Record<StackAlign, ViewStyle["alignItems"]>> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
};

const justifyValues: Readonly<Record<StackJustify, ViewStyle["justifyContent"]>> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
};

export function Stack({
  axis,
  gap = stackRecipe.defaults.gap,
  align = stackRecipe.defaults.align,
  justify = stackRecipe.defaults.justify,
  wrap = stackRecipe.defaults.wrap,
  layoutStyle,
  style,
  ...props
}: StackProps) {
  const { environment } = useHjmNativeTheme();
  const resolvedAxis = axis ?? "block";
  const flexDirection = stackRecipe.axes[resolvedAxis];
  return (
    <View
      {...props}
      style={[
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
      ]}
    />
  );
}

export type ContainerProps = Omit<ViewProps, "children" | "style"> & Readonly<{
  children?: ReactNode;
  size?: ContainerSize;
  gutter?: ContainerGutter;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Shared centered content boundary for phones, tablets, and desktop-sized Native windows. */
export function Container({ size, gutter, layoutStyle,
  ...props }: ContainerProps) {
  assertNoRemovedStyleProps("Container", props, ["style"]);
  const resolved = resolveContainerDescriptor({
    ...(size === undefined ? {} : { size }),
    ...(gutter === undefined ? {} : { gutter }),
  });
  return (
    <View
      {...props}
      style={[
        {
          alignSelf: "center",
          maxWidth: resolved.maxWidth ?? undefined,
          paddingHorizontal: resolved.paddingInline,
          width: "100%",
        },
        layoutStyle,
      ]}
    />
  );
}

export type AspectRatioProps = Omit<ViewProps, "children"> & Readonly<{
  children?: ReactNode;
  ratio?: AspectRatioValue;
}>;

/** Native translation of the same width/height contract used by Web media frames. */
export function AspectRatio({ ratio, style, ...props }: AspectRatioProps) {
  const resolved = resolveAspectRatioDescriptor(
    ratio === undefined ? {} : { ratio },
  );
  return (
    <View
      {...props}
      style={[{ aspectRatio: resolved.ratio, width: "100%" }, style]}
    />
  );
}

type GridCanonicalDescriptorProps = Pick<
  GridDescriptor,
  "columns" | "gap" | "minColumnWidth"
>;

export type GridProps = Omit<ViewProps, "children"> &
  GridCanonicalDescriptorProps &
  Readonly<{
    children?: ReactNode;
    /** Inner width after page padding. When omitted, the rendered container is measured. */
    availableWidth?: number;
    /** Called once the width is final (`availableWidth` or `onLayout`), then whenever the resolved layout changes. */
    onLayoutResolved?: (layout: ResolvedGridLayout) => void;
    itemStyle?: StyleProp<ViewStyle>;
  }>;

export function Grid({
  children,
  columns,
  gap,
  minColumnWidth,
  availableWidth,
  onLayoutResolved,
  itemStyle,
  style,
  onLayout,
  ...props
}: GridProps) {
  // The breakpoint class (and the width before the grid measures itself) comes from the nearest OverlayRegion, so a
  // mini-app body narrower than the window gets its own class rather than the window's (2026-12-08).
  const { width: windowWidth } = useRegionViewport();
  const { environment } = useHjmNativeTheme();
  // Cells sized from the window overflow a padded parent and were clipped for four or five frames until `onLayout`
  // answered (2026-12-23 iOS recordings), so the container is measured before the first paint.
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const { width: containerWidth, settled, onWidthLayout } = useContainerWidth(rootRef, availableWidth);
  const innerWidth = containerWidth ?? windowWidth;
  const resolvedDescriptor = useMemo<GridDescriptor>(
    () =>
      ({
        columns: columns!,
        ...(gap === undefined ? {} : { gap }),
        ...(minColumnWidth === undefined ? {} : { minColumnWidth }),
      }),
    [columns, gap, minColumnWidth],
  );
  const layout = useMemo(
    () => resolveGridLayout(resolvedDescriptor, { windowWidth, availableWidth: innerWidth }),
    [innerWidth, resolvedDescriptor, windowWidth],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    onLayout?.(event);
    onWidthLayout(event.nativeEvent.layout.width);
  };

  useEffect(
    // Before that the layout comes from the window or a pre-paint reading, not a result to report.
    () => { if (settled) onLayoutResolved?.(layout); },
    [
      settled,
      layout.columnGap,
      layout.columns,
      layout.columnWidth,
      layout.requestedColumns,
      layout.rowGap,
      layout.windowClass,
      onLayoutResolved,
    ],
  );

  // Floor to a device pixel so fractional widths never wrap the last column.
  const scale = PixelRatio.get();
  const cellWidth = Math.floor(layout.columnWidth * scale) / scale;

  return (
    <View
      {...props}
      ref={rootRef}
      onLayout={handleLayout}
      style={[
        {
          direction: environment.direction,
          flexDirection: "row",
          flexWrap: "wrap",
          columnGap: layout.columnGap,
          rowGap: layout.rowGap,
        },
        style,
      ]}
    >
      <GridCellWidthContext.Provider value={cellWidth}>
        {Children.toArray(children).map((child, index) => (
          <View
            key={isValidElement(child) && child.key !== null ? child.key : `hjm-grid-${index}`}
            style={[{ width: cellWidth }, itemStyle]}
          >
            {child}
          </View>
        ))}
      </GridCellWidthContext.Provider>
    </View>
  );
}

export type NativeIconRenderProps<Name extends string = string> = Readonly<{
  name: Name;
  size: number;
  color: string;
  strokeWidth: number;
}>;

export type IconProps<Name extends string = string> = Readonly<{
  descriptor: IconDescriptor<Name>;
  /** Tree-shakeable product glyph boundary; HJM owns all appearance values. */
  renderGlyph: (props: NativeIconRenderProps<Name>) => ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Semantic Native icon frame without an Expo or third-party icon dependency. */
export function Icon<Name extends string = string>({
  descriptor,
  renderGlyph,
  layoutStyle,
  ...removedProps
}: IconProps<Name>) {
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
  } as const;
  const size = glyph[resolved.size];
  const mirror =
    getIconTransform(resolved.directionality, theme.environment.direction) === "mirror-inline";
  return (
    <View
      {...(resolved.decorative
        ? { accessible: false as const }
        : {
            accessibilityLabel: resolved.accessibilityLabel,
            accessibilityRole: "image" as const,
            accessible: true as const,
          })}
      style={[
        {
          alignItems: "center",
          height: size,
          justifyContent: "center",
          transform: mirror ? [{ scaleX: -1 }] : undefined,
          width: size,
        },
        layoutStyle,
      ]}
    >
      <View accessible={false}>
        {renderGlyph({
          name: resolved.name,
          size,
          color: descriptor.tone === undefined && slotInk !== null ? slotInk : colors[resolved.tone],
          strokeWidth: resolved.weight === "strong" ? 2.5 : 2,
        })}
      </View>
    </View>
  );
}

export type SectionProps = Omit<ViewProps, "children" | "style"> &
  Readonly<{
    title?: string;
    /** Color of the title, as `Text tone`; size, weight and place stay the section's. Omitted, `sectionRecipe.title.color`. */
    titleTone?: TextTone;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    /**
     * Layout-only placement for the header row. Narrowed from a free style prop so a
     * consumer cannot move recipe-owned appearance into a slot.
     */
    headerStyle?: HjmCompositionStyleProp;
    /** Layout-only placement for the title/description column. */
    copyStyle?: HjmCompositionStyleProp;
    /** Layout-only placement for the action slot. */
    actionStyle?: HjmCompositionStyleProp;
    /** Layout-only placement for the content slot. */
    contentStyle?: HjmCompositionStyleProp;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/** A large-text-safe content section with a logical header action slot. */
export function Section({
  title,
  titleTone,
  description,
  action,
  children,
  headerStyle,
  copyStyle,

  actionStyle,
  contentStyle,
  layoutStyle,
  ...props
}: SectionProps) {
  const theme = useHjmNativeTheme();
  assertNoRemovedStyleProps("Section", props, ["style"]);
  const stackHeader = theme.environment.textScale >= 1.6;
  const hasHeader = title !== undefined || description !== undefined || action !== undefined;
  return (
    <View {...props} style={[{ gap: sectionRecipe.gap }, layoutStyle]}>
      {hasHeader ? <View
        style={[
          {
            alignItems: stackHeader ? "stretch" : "center",
            direction: theme.environment.direction,
            flexDirection: stackHeader ? "column" : "row",
            gap: sectionRecipe.headerGap,
          },
          headerStyle,
        ]}
      >
        <View style={[{ flex: 1, gap: sectionRecipe.copyGap }, copyStyle]}>
          {title === undefined ? null : <Text
            accessibilityRole="header"
            style={[
              {
                ...(titleTone === undefined ? { color: resolveColorReference(sectionRecipe.title.color, theme.palette) } : {}),
                fontWeight: sectionRecipe.title.fontWeight,
              },
                  ]}
            {...(titleTone === undefined ? {} : { tone: titleTone })}
            variant={sectionRecipe.title.textVariant}
          >
            {title}
          </Text>}
          {description ? (
            <Text
              style={[
                {
                  color: resolveColorReference(
                    sectionRecipe.description.color,
                    theme.palette,
                  ),
                },
                      ]}
              variant={sectionRecipe.description.textVariant}
            >
              {description}
            </Text>
          ) : null}
        </View>
        {action ? <View style={actionStyle}>{action}</View> : null}
      </View> : null}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

export type { AspectRatioValue, ContainerGutter, ContainerSize };

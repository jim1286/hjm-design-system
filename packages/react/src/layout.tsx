"use client";

// Layout renderers read profile context; declaring this granular entry keeps server-owned guide text outside the client graph.
// Root-barrel marking would also move unrelated exports; see docs/qa/2026-10-07-rsc-profile-boundary.md.
import { useDesignProfileDefaults } from "./internal.js";
import { isolateValue } from "./internal/isolate-value.js";
import { drawnType, typeVariable } from "./internal/word-floor.js";
import {
  resolveGridLayout,
  type GridDescriptor,
  type GridGap,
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
  layoutRecipe,
  validateLayoutWebDescriptor,
  type LayoutSidebarDescriptor,
  type LayoutSidebarRole,
} from "@hjmds/design-contracts/components/layout";
import {
  surfaceDefaults,
  surfaceGeometry,
  surfaceRecipe,
  type SurfacePadding,
  type SurfaceRadius,
  type SurfaceTone,
} from "@hjmds/design-contracts/recipes/base";
import {
  resolveTextDefaultWeight,
  stackRecipe,
  textRecipe,
  type StackAlign,
  type StackAxis,
  type StackGap,
  type StackJustify,
  type TextEmphasis,
  type TextTone,
} from "@hjmds/design-contracts/recipes";
import { numeric as numericVariants, resolveTextFontRole, typography, validateElevationStep, type ElevationStep, type FontRole, type NumericVariant, type TextVariant } from "@hjmds/design-contracts/foundations";
import {
  createElement,
  forwardRef,
  useContext,
  useId,
  useRef,
  type AnchorHTMLAttributes,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { OpenGroundContext, SurfaceFrameContext } from "./internal/surface-frame.js";
import {
  classNames,
  composeRefs,
  useElementWidth,
  useWindowWidth,
} from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type {
  SurfacePadding,
  SurfaceRadius,
  SurfaceTone,
} from "@hjmds/design-contracts/recipes/base";
export type {
  StackAlign,
  StackAxis,
  StackGap,
  StackJustify,
  TextEmphasis,
  TextTone,
} from "@hjmds/design-contracts/recipes";

type LayoutRegionProps = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "role"
>;

type LayoutSidebarBase = Readonly<{
  children: ReactNode;
  role: LayoutSidebarRole;
  label: string;
  landmarkProps?: Omit<LayoutRegionProps, "aria-label">;
  landmarkRef?: Ref<HTMLElement>;
}>;

/**
 * A persistent sidebar is rendered in the shell grid. An overlay sidebar is
 * deliberately handed to the product's SidePanel (or equivalent) through
 * `renderOverlay`; Layout never owns a second open/dismiss lifecycle.
 */
export type LayoutSidebar =
  | (LayoutSidebarBase &
      Readonly<{
        mode: "persistent";
        renderOverlay?: never;
      }>)
  | (LayoutSidebarBase &
      Readonly<{
        mode: "overlay";
        renderOverlay(sidebarLandmark: ReactElement): ReactNode;
      }>);

export type LayoutProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> &
  Readonly<{
    children: ReactNode;
    header?: ReactNode;
    footer?: ReactNode;
    sidebar?: LayoutSidebar;
    skipLinkLabel?: string;
    /** `false`: no skip link; the landmarks provide bypass (see `LayoutDescriptor.skipLink`). */
    skipLink?: false;
    /** Stable product id for deep links; a hydration-safe id is generated when omitted. */
    mainId?: string;
    mainRef?: Ref<HTMLElement>;
    headerProps?: LayoutRegionProps;
    mainProps?: Omit<LayoutRegionProps, "id" | "tabIndex">;
    footerProps?: LayoutRegionProps;
    skipLinkProps?: Omit<
      AnchorHTMLAttributes<HTMLAnchorElement>,
      "children" | "href"
    >;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

function hasRegionContent(content: ReactNode | undefined): boolean {
  return content !== undefined && content !== null && content !== false;
}

function assertMainId(id: string): void {
  if (id.trim().length === 0) {
    throw new TypeError("Layout mainId must not be empty");
  }
  if (/\s/u.test(id)) {
    throw new TypeError("Layout mainId must not contain whitespace");
  }
}

/** Accessible Web app shell with real landmarks and bypass navigation. */
export const Layout = forwardRef<HTMLDivElement, LayoutProps>(function Layout(
  {
    children,
    header,
    footer,
    sidebar,
    skipLinkLabel,
    skipLink,
    mainId: mainIdProp,
    mainRef: forwardedMainRef,
    headerProps,
    mainProps,
    footerProps,
    skipLinkProps,
    className,
    layoutStyle,
    ...props
  },
  ref,
) {
  const generatedId = `hjm-main-${useId().replaceAll(":", "")}`;
  const internalMainRef = useRef<HTMLElement>(null);
  const mainId = mainIdProp ?? generatedId;
  assertMainId(mainId);

  const hasHeader = hasRegionContent(header);
  const hasFooter = hasRegionContent(footer);
  const descriptor = {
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
    ...(skipLinkLabel === undefined ? {} : { skipLinkLabel }),
    ...(skipLink === undefined ? {} : { skipLink }),
  };
  validateLayoutWebDescriptor(descriptor);

  if (
    sidebar?.mode === "overlay" &&
    typeof sidebar.renderOverlay !== "function"
  ) {
    throw new TypeError(
      "Layout overlay sidebar requires renderOverlay so SidePanel owns its lifecycle",
    );
  }

  const {
    className: headerClassName,
    ...restHeaderProps
  } = headerProps ?? {};
  const {
    className: mainClassName,
    style: mainStyle,
    ...restMainProps
  } = mainProps ?? {};
  const {
    className: footerClassName,
    ...restFooterProps
  } = footerProps ?? {};
  const {
    className: skipLinkClassName,
    onClick: onSkipLinkClick,
    ...restSkipLinkProps
  } = skipLinkProps ?? {};

  let sidebarNode: ReactNode;
  if (sidebar !== undefined) {
    const {
      className: sidebarClassName,
      style: sidebarStyle,
      ...restSidebarProps
    } = sidebar.landmarkProps ?? {};
    const sidebarLandmark = createElement(
      sidebar.role === "navigation" ? "nav" : "aside",
      {
        ...restSidebarProps,
        ref: sidebar.landmarkRef,
        className: classNames("hjm-layout__sidebar", sidebarClassName),
        "aria-label": sidebar.label,
        "data-mode": sidebar.mode,
        // The persistent column (`auto` track) takes its content's width. Forcing 280 here left a gap beside
        // Sidebar's own 260/220 steps and a 208px strip beside its collapsed 72 rail (2026-10-30 BurnTok/Diairy).
        style: sidebarStyle,
      },
      sidebar.children,
    );
    sidebarNode = sidebar.mode === "overlay"
      ? sidebar.renderOverlay(sidebarLandmark)
      : sidebarLandmark;
  }

  const moveFocusToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    onSkipLinkClick?.(event);
    if (event.defaultPrevented) return;
    const main = internalMainRef.current;
    if (main === null) return;
    event.preventDefault();
    const url = new URL(window.location.href);
    url.hash = mainId;
    window.history.replaceState(window.history.state, "", url);
    main.focus({ preventScroll: true });
    main.scrollIntoView?.({ block: "start" });
  };

  return (
    <div
      {...props}
      style={{ ...props.style, ...layoutStyle }}
      ref={ref}
      className={classNames("hjm-layout", className)}
      data-hjm-component="Layout"
      data-sidebar-mode={sidebar?.mode ?? "none"}
    >
      {skipLinkLabel === undefined ? null : (
        <a
          {...restSkipLinkProps}
          href={`#${mainId}`}
          className={classNames(
            "hjm-layout__skip-link",
            skipLinkClassName,
          )}
          onClick={moveFocusToMain}
        >
          {skipLinkLabel}
        </a>
      )}
      {hasHeader ? (
        <header
          {...restHeaderProps}
          className={classNames("hjm-layout__header", headerClassName)}
        >
          {header}
        </header>
      ) : null}
      {sidebarNode}
      <main
        {...restMainProps}
        ref={composeRefs(internalMainRef, forwardedMainRef)}
        id={mainId}
        className={classNames("hjm-layout__main", mainClassName)}
        tabIndex={-1}
        style={{
          maxInlineSize: layoutRecipe.main.maxWidth,
          paddingInline: layoutRecipe.main.paddingHorizontal,
          ...mainStyle,
        }}
      >
        {children}
      </main>
      {hasFooter ? (
        <footer
          {...restFooterProps}
          className={classNames("hjm-layout__footer", footerClassName)}
        >
          {footer}
        </footer>
      ) : null}
    </div>
  );
});

export type TextProps = Omit<HTMLAttributes<HTMLElement>, "children" | "color"> &
  Readonly<{
    children: ReactNode;
    as?: "span" | "p" | "div" | "strong" | "small";
    variant?: TextVariant;
    /** Overrides the variant family role; never changes its semantic element or metrics. */
    fontRole?: FontRole;
    tone?: TextTone;
    /**
     * Product-owned color role (team, sentiment, chart series) replacing the `tone` color while the HJM variant
     * metrics and font face stay. Mirrors Native, where dropping to a raw text host lost the face (2026-10-18).
     * Replaces the legacy HTML `color` attribute type, which no browser applies to text. Contrast is the product's.
     */
    color?: string;
    /** Digit spacing; `tabular` keeps changing numbers (scores, timers, counts) from shifting the layout. */
    numeric?: NumericVariant;
    emphasis?: TextEmphasis;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  {
    as = "span",
    variant = textRecipe.defaults.variant,
    fontRole,
    tone = textRecipe.defaults.tone,
    color,
    numeric,
    emphasis: suppliedEmphasis,
    className,
    layoutStyle,
    style,
    ...props
  },
  ref,
) {
  const profile = useDesignProfileDefaults();
  const emphasis = suppliedEmphasis ?? textRecipe.defaults.emphasis;
  const defaultWeight = suppliedEmphasis === undefined
    ? resolveTextDefaultWeight(variant, profile?.tokens.typography ?? typography, profile !== undefined)
    : undefined;
  return createElement(as, {
    ...props,
    ref,
    className: classNames("hjm-text", className),
    "data-variant": variant,
    "data-font-role": resolveTextFontRole(variant, fontRole ?? (props.role === "heading" ? "display" : undefined)),
    "data-tone": tone,
    "data-emphasis": emphasis,
    // The variant default weight goes first so caller `style`/placement win, matching Native's style order
    // (it used to be spread last and overrode an explicit style weight under a profile).
    "data-numeric": numeric,
    style: {
      ...(defaultWeight === undefined ? {} : { fontWeight: defaultWeight }),
      ...(color === undefined ? {} : { color }),
      ...(numeric === undefined ? {} : { fontVariantNumeric: numericVariants[numeric] }),
      ...style,
      ...layoutStyle,
    },
    ...(numeric === undefined ? {} : { children: isolateValue(props.children) }),
  });
});
drawnType.set(Text, ({ variant = textRecipe.defaults.variant, emphasis, fontRole, role }: TextProps) => {
  const family = resolveTextFontRole(variant, fontRole ?? (role === "heading" ? "display" : undefined));
  return {
    size: `var(${typeVariable(variant, "size")})`,
    weight: emphasis === undefined ? `var(${typeVariable(variant, "weight")}, var(--hjm-text-emphasis-regular))` : `var(--hjm-text-emphasis-${emphasis})`,
    // The label is drawn in the ui family already.
    ...(family === "ui" ? {} : { family: `var(--hjm-font-family-${family}, ${family === "code" ? "monospace" : "var(--hjm-font-family-ui, inherit)"})` }),
  };
});

export type SurfaceProps = HTMLAttributes<HTMLElement> &
  Readonly<{
    as?: "div" | "section" | "article" | "button";
    /** Native button host used by interactive Card; passive surfaces remain divs. */
    type?: "button";
    disabled?: boolean;
    tone?: SurfaceTone;
    bordered?: boolean;
    padding?: SurfacePadding;
    radius?: SurfaceRadius;
    /**
     * Shadow token step (`--hjm-shadow-*`). Omitted, the tone decides (raised → raised, others none); `none` removes
     * the raised shadow. An elevated surface does not clip its content, as the raised tone.
     */
    elevation?: ElevationStep;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

export const Surface = forwardRef<HTMLElement, SurfaceProps>(function Surface(
  {
    as = "div",
    tone = surfaceDefaults.tone,
    bordered,
    padding = surfaceDefaults.padding,
    radius: radiusProp,
    elevation,
    className,
    layoutStyle,
    style,
    children,
    ...props
  },
  ref,
) {
  const contract = surfaceRecipe[tone];
  // The tone owns its corner when the caller omits one: `filled` is a grouped card at `xl`, the rest `lg`.
  const radius = radiusProp ?? contract.radius;
  if (elevation !== undefined) validateElevationStep(elevation, "Surface");
  const lifted = elevation === undefined ? contract.elevated : elevation !== "none";
  // A raised surface is always marked: the stylesheet draws its line only where no shadow separates it.
  // Canvas framing is the default; preserve the caller's explicit border opt-out. A `filled` card draws its hairline
  // only on a ground of its own colour (`matching-ground`, surfaceRecipe.filled `edgeOnMatchingGround`, cardEdge).
  const edge = bordered ?? (surfaceDefaults.bordered || contract.borderAlways || contract.elevated || ("edgeOnMatchingGround" in contract ? "matching-ground" : false));
  const openGround = useContext(OpenGroundContext);
  const outerFrame = useContext(SurfaceFrameContext);
  // A surface that draws nothing is only a box; its content still sits on whatever is around it.
  const frame = edge !== false || lifted || tone === "filled" ? padding === "none" ? "flush" : "padded" : outerFrame;
  return createElement(as, {
    ...props,
    children: createElement(SurfaceFrameContext.Provider, { value: frame }, createElement(OpenGroundContext.Provider, { value: false }, children)),
    ref,
    className: classNames("hjm-surface", className),
    "data-tone": tone,
    "data-bordered": edge,
    "data-open-ground": openGround || undefined,
    "data-elevated": lifted,
    "data-elevation": elevation,
    "data-clips": contract.clipsContent && !lifted,
    "data-padding": padding,
    "data-radius": radius,
    style: {
      padding: surfaceGeometry.paddings[padding],
      "--hjm-frame-inset": `${surfaceGeometry.paddings[padding]}px`,
      borderRadius: `var(--hjm-radius-${radius})`,
      ...style,
      ...layoutStyle,
    },
  });
});

export type StackProps = HTMLAttributes<HTMLDivElement> &
  Readonly<{
    axis?: StackAxis;
    gap?: StackGap;
    align?: StackAlign;
    justify?: StackJustify;
    wrap?: boolean;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

const justifyValues = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
} as const;

export const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  {
    axis = stackRecipe.defaults.axis,
    gap = stackRecipe.defaults.gap,
    align = stackRecipe.defaults.align,
    justify = stackRecipe.defaults.justify,
    wrap = stackRecipe.defaults.wrap,
    className,
    layoutStyle,
    style,
    ...props
  },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      className={classNames("hjm-stack", className)}
      data-axis={axis}
      data-gap={gap}
      style={{
        display: "flex",
        flexDirection: stackRecipe.axes[axis],
        gap: stackRecipe.gaps[gap],
        alignItems: align === "start" || align === "end" ? `flex-${align}` : align,
        justifyContent: justifyValues[justify],
        flexWrap: wrap ? "wrap" : "nowrap",
        ...style,
        ...layoutStyle,
      }}
    />
  );
});

export type ContainerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> &
  Readonly<{
    children?: ReactNode;
    size?: ContainerSize;
    gutter?: ContainerGutter;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

/** A centered, token-guttered content boundary shared with Native large screens. */
export const Container = forwardRef<HTMLDivElement, ContainerProps>(function Container(
  { size, gutter, className, layoutStyle, style, ...props },
  ref,
) {
  const resolved = resolveContainerDescriptor({
    ...(size === undefined ? {} : { size }),
    ...(gutter === undefined ? {} : { gutter }),
  });
  return (
    <div
      {...props}
      ref={ref}
      className={classNames("hjm-container", className)}
      data-size={resolved.size}
      data-gutter={resolved.gutter}
      style={{
        maxInlineSize: resolved.maxWidth ?? undefined,
        paddingInline: resolved.paddingInline,
        ...style,
        ...layoutStyle,
      }}
    />
  );
});

export type AspectRatioProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> &
  Readonly<{
    children?: ReactNode;
    ratio?: AspectRatioValue;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/** Responsive media frame. Products retain object-fit, crop, and content semantics. */
export const AspectRatio = forwardRef<HTMLDivElement, AspectRatioProps>(function AspectRatio(
  { ratio, className, layoutStyle, style, ...props },
  ref,
) {
  const resolved = resolveAspectRatioDescriptor(
    ratio === undefined ? {} : { ratio },
  );
  return (
    <div
      {...props}
      ref={ref}
      className={classNames("hjm-aspect-ratio", className)}
      data-ratio={resolved.source}
      style={{ ...layoutStyle, aspectRatio: resolved.ratio, ...style }}
    />
  );
});

// No `layoutStyle`: the element is clipped to 1px by design, so placement has no visible effect.
export type VisuallyHiddenProps = HTMLAttributes<HTMLSpanElement> &
  Readonly<{ children: ReactNode }>;

/** Keeps meaningful copy available to assistive technology without visible layout. */
export const VisuallyHidden = forwardRef<HTMLSpanElement, VisuallyHiddenProps>(
  function VisuallyHidden({ className, ...props }, ref) {
    return (
      <span
        {...props}
        ref={ref}
        className={classNames("hjm-visually-hidden", className)}
      />
    );
  },
);
drawnType.set(VisuallyHidden, null);

export type GridProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> &
  Pick<GridDescriptor, "columns" | "gap" | "minColumnWidth"> &
  Readonly<{
    children?: ReactNode;
    /** Test/SSR override. Browser renderers otherwise observe window.innerWidth. */
    windowWidth?: number;
    /** Container measurement override; ResizeObserver is used when omitted. */
    availableWidth?: number;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

export const Grid = forwardRef<HTMLDivElement, GridProps>(function Grid(
  {
    columns,
    gap,
    minColumnWidth,
    windowWidth,
    availableWidth,
    className,
    layoutStyle,
    style,
    ...props
  },
  forwardedRef,
) {
  const browserWindowWidth = useWindowWidth();
  const [measuredWidth, gridRef] = useElementWidth(forwardedRef);
  const compactSsrWidth = 320;
  const effectiveWindowWidth =
    windowWidth ??
    (browserWindowWidth > 0 ? browserWindowWidth : compactSsrWidth);
  const effectiveAvailableWidth =
    availableWidth ??
    (measuredWidth !== undefined && measuredWidth > 0
      ? measuredWidth
      : effectiveWindowWidth);
  const descriptor: GridDescriptor = {
    columns,
    ...(gap === undefined ? {} : { gap }),
    ...(minColumnWidth === undefined ? {} : { minColumnWidth }),
  };
  const layout = resolveGridLayout(descriptor, {
    windowWidth: effectiveWindowWidth,
    availableWidth: effectiveAvailableWidth,
  });

  return (
    <div
      {...props}
      ref={gridRef}
      className={classNames("hjm-grid", className)}
      data-window-class={layout.windowClass}
      data-columns={layout.columns}
      data-requested-columns={layout.requestedColumns}
      data-state={layout.columns < layout.requestedColumns ? "collapsed" : "resolved"}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
        rowGap: layout.rowGap,
        columnGap: layout.columnGap,
        ...style,
        ...layoutStyle,
      }}
    />
  );
});

export type SectionProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> &
  Readonly<{
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/** Large-text-safe semantic content section with an optional header action. */
export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
  {
    title,
    description,
    action,
    children,
    headingLevel = 2,
    className,
    layoutStyle,
    style,
    ...props
  },
  ref,
) {
  const hasHeader = title !== undefined || description !== undefined || action !== undefined;
  return (
    <section {...props} style={{ ...style, ...layoutStyle }} ref={ref} className={classNames("hjm-section", className)}>
      {hasHeader ? (
        <header className="hjm-section__header">
          <div className="hjm-section__copy">
            {title === undefined ? null : createElement(
              `h${headingLevel}`,
              { className: "hjm-section__title" },
              title,
            )}
            {description === undefined ? null : (
              <div className="hjm-section__description">{description}</div>
            )}
          </div>
          {action === undefined ? null : <div className="hjm-section__action">{action}</div>}
        </header>
      ) : null}
      <div className="hjm-section__content">{children}</div>
    </section>
  );
});

export type { GridGap };
export type { AspectRatioValue, ContainerGutter, ContainerSize };

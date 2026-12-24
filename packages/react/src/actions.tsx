"use client";

import { ButtonSizeContext } from "./internal/button-size.js";
import { drawnType, typeVariable } from "./internal/word-floor.js";
import {
  buttonRecipe,
  resolveButtonDepth,
  type ButtonAppearance,
  type ButtonAlign,
  type ButtonEdge,
  type ButtonShape,
  type ButtonSize,
  type ButtonTone,
} from "@hjmds/design-contracts/recipes/base";

export type { ButtonAlign, ButtonEdge, ButtonShape, ButtonAppearance };
import type { ElevationStep, PressMotion } from "@hjmds/design-contracts/foundations";
import {
  iconButtonRecipe,
  linkRecipe,
  validateIconButtonElevation,
  type IconButtonEdge,
  type IconButtonShape,
  type IconButtonSize,
  type IconButtonTone,
  type LinkSize,
  type LinkTone,
  type LinkVariant,
} from "@hjmds/design-contracts/recipes";
import {
  Children,
  useContext,
  forwardRef,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type ButtonHTMLAttributes,
  type ForwardedRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Check } from "lucide";
import { DesignProfileContext, classNames } from "./internal.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";

export type { ButtonSize, ButtonTone } from "@hjmds/design-contracts/recipes/base";
export type {
  IconButtonEdge,
  IconButtonShape,
  IconButtonSize,
  IconButtonTone,
} from "@hjmds/design-contracts/recipes";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  Readonly<{
    tone?: ButtonTone;
    size?: ButtonSize;
    /** Extra pointer area in pixels; compact header tools use 0. Defaults to the size recipe. */
    hitSlop?: number;
    /** Frame geometry. `pill` replaces product code that overrode `border-radius`. */
    shape?: ButtonShape;
    appearance?: ButtonAppearance;
    fullWidth?: boolean;
    /** Label placement inside the frame; `leading` suits a full-width row action. */
    align?: ButtonAlign;
    /** Toggle state. Preserves tone background and sets `aria-pressed`. */
    selected?: boolean;
    loading?: boolean;
    /** `none` answers a press by colour only: keypads, cell boards, steppers and anything tapped in quick succession. */
    pressMotion?: PressMotion;
    /** Explicit confirmed mutation result: a check and its label. Both labels remain measured in every state. */
    completion?: Readonly<{ confirmed: boolean; label: string }>;
    leading?: ReactNode;
    trailing?: ReactNode;
    /**
     * Container edge(s) this button sits on. A ghost button overhangs that edge by its inline padding so the label
     * or trailing glyph lines up with the container inset (`resolveButtonEdgeOverhang`); framed tones keep their frame.
     */
    edge?: ButtonEdge;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

// Both semantic hosts use the same recipe and product profile; navigation must not
// recreate button paint in a product or turn an anchor into a nested button.
function useButtonSize(size: ButtonSize | undefined): ButtonSize {
  const regionSize = useContext(ButtonSizeContext);
  return size ?? regionSize ?? buttonRecipe.defaults.size;
}

function useButtonPaint(tone: ButtonTone, size: ButtonSize, suppliedShape?: ButtonShape, suppliedAppearance?: ButtonAppearance) {
  const profile = useContext(DesignProfileContext);
  const shape = suppliedShape ?? profile?.controls?.button?.shape ?? buttonRecipe.defaults.shape;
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
  } as CSSProperties };
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    tone = buttonRecipe.defaults.tone,
    size: sizeProp,
    hitSlop,
    shape: suppliedShape,
    appearance: suppliedAppearance,
    fullWidth = false,
    align = buttonRecipe.defaults.align,
    selected,
    loading = false,
    completion,
    leading,
    trailing,
    edge,
    pressMotion = buttonRecipe.defaults.pressMotion,
    disabled,
    onClick,
    type = "button",
    className,
    children,
    layoutStyle,
    style,
    ...props
  },
  ref,
) {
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
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (unavailable) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };
  const doneLabel = completion ? <><LucideGlyph node={Check} size="1.25em" strokeWidth={2.5} />{completion.label}</> : null;
  const content = <>
    <span className="hjm-button__content">
      {leading}
      {completion ? <span style={{ display: "inline-grid", minWidth: 0 }}>
        {/* Both labels contribute intrinsic dimensions, including wrapping/font changes. */}
        <span aria-hidden="true" className="hjm-button__label" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{idleLabel}</span>
        <span aria-hidden="true" className="hjm-button__label" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{doneLabel}</span>
        <span key={showDone ? "done" : "idle"} className="hjm-button__label" data-progress={showDone ? "done" : undefined} style={{ gridArea: "1 / 1", alignSelf: "center" }}>{showDone ? doneLabel : idleLabel}</span>
      </span> : <span className="hjm-button__label">{children}</span>}
      {trailing}
    </span>
      {loading ? <span className="hjm-button__loading-indicator" aria-hidden="true"><span className="hjm-button__spinner" /></span> : null}
  </>;
  return (
    <button
      {...props}
      // The cap lives in the recipe, not in the stylesheet: one number, one place.
      style={{ ...paintStyle, ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle } as CSSProperties}
      ref={ref}
      type={type}
      className={classNames("hjm-button", className)}
      data-tone={tone}
      data-size={size}
      data-shape={shape}
      data-appearance={appearance}
      data-raised={depth > 0 || undefined}
      data-full-width={fullWidth || undefined}
      data-align={align}
      data-press-motion={pressMotion === "none" ? "none" : undefined}
      data-edge={edge}
      {...(selected === undefined ? {} : { "data-selected": selected, "aria-pressed": selected })}
      data-state={loading ? "loading" : unavailable ? "disabled" : "idle"}
      aria-busy={loading || undefined}
      aria-disabled={unavailable || undefined}
      disabled={disabled && !loading}
      onClick={handleClick}
    >
      {depth > 0 ? <span className="hjm-button__face">{content}</span> : content}
    </button>
  );
});

/** Web navigation with Button paint. Mutation/loading/toggle semantics belong to Button. */
export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  Pick<ButtonProps, "tone" | "size" | "shape" | "appearance" | "fullWidth" | "align" | "leading" | "trailing" | "edge" | "pressMotion" | "layoutStyle"> &
  Readonly<{
    href: string;
    disabled?: boolean;
    /** Framework routing adapter; HJM still owns the anchor destination, ref and disabled guards. */
    renderAnchor?: (props: AnchorHTMLAttributes<HTMLAnchorElement> & { ref: ForwardedRef<HTMLAnchorElement> }) => ReactElement;
  }>;

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink({
  href, disabled = false, tone = buttonRecipe.defaults.tone, size: sizeProp,
  shape: suppliedShape, appearance: suppliedAppearance, fullWidth = false,
  align = buttonRecipe.defaults.align, leading, trailing, edge, pressMotion = buttonRecipe.defaults.pressMotion, layoutStyle,
  children, className, style, onClick, onAuxClick, tabIndex, renderAnchor, ...props
}, ref) {
  const size = useButtonSize(sizeProp);
  const { shape, appearance, depth, style: paintStyle } = useButtonPaint(tone, size, suppliedShape, suppliedAppearance);
  const unavailable = disabled || props["aria-disabled"] === true || props["aria-disabled"] === "true";
  const activate = (callback: typeof onClick) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (unavailable) { event.preventDefault(); event.stopPropagation(); return; }
    callback?.(event);
  };
  const content = <span className="hjm-button__content">{leading}<span className="hjm-button__label">{children}</span>{trailing}</span>;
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
    children: depth > 0 ? <span className="hjm-button__face">{content}</span> : content,
  };
  return renderAnchor ? renderAnchor(anchorProps) : <a {...anchorProps} />;
});

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> &
  Readonly<{
    label: string;
    tone?: IconButtonTone;
    size?: IconButtonSize;
    /** Extra pointer area in pixels; compact header tools use 0. Defaults to the size recipe. */
    hitSlop?: number;
    shape?: IconButtonShape;
    /** Toggle state. Preserves tone background and sets `aria-pressed`. */
    selected?: boolean;
    loading?: boolean;
    /**
     * Container edge(s) this button sits on (logical, RTL-aware). A ghost button keeps its touch target but overhangs
     * the edge by (diameter − glyph slot) / 2 so the glyph slot lines up with the container inset
     * (`resolveIconButtonEdgeOverhang`, 2026-10-17 measured audit). Framed tones align their frame and do not move.
     */
    edge?: IconButtonEdge;
    /**
     * Shadow token step for a floating control (iconButtonRecipe.elevation, default `none`). Filled tones only;
     * an elevated ghost button throws.
     */
    elevation?: ElevationStep;
    /** `none` answers a press by colour only: keypads, cell boards, steppers and anything tapped in quick succession. */
    pressMotion?: PressMotion;
    children: ReactNode;
      /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      label,
      tone = iconButtonRecipe.defaults.tone,
      size = iconButtonRecipe.defaults.size,
      hitSlop,
      shape = iconButtonRecipe.defaults.shape,
      selected,
      loading = false,
      edge,
      elevation = iconButtonRecipe.elevation.default,
      pressMotion = buttonRecipe.defaults.pressMotion,
      disabled,
      onClick,
      type = "button",
      className,
      children,
      layoutStyle,
      style,
      ...props
    },
    ref,
  ) {
    validateIconButtonElevation(elevation, tone);
    // Preserve a focusable disabled action (e.g. a Carousel boundary).
    const ariaDisabled = props["aria-disabled"] === true || props["aria-disabled"] === "true";
    const unavailable = disabled === true || loading || ariaDisabled;
    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      if (unavailable) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      onClick?.(event);
    };
    return (
      <button
        {...props}
        style={{ ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle } as CSSProperties}
        ref={ref}
        type={type}
        className={classNames("hjm-icon-button", className)}
        data-tone={tone}
        data-size={size}
        data-shape={shape}
        data-edge={edge}
        data-press-motion={pressMotion === "none" ? "none" : undefined}
        data-elevation={elevation === "none" ? undefined : elevation}
        {...(selected === undefined ? {} : { "data-selected": selected, "aria-pressed": selected })}
        data-state={loading ? "loading" : unavailable ? "disabled" : "idle"}
        aria-label={label}
        aria-busy={loading || undefined}
        aria-disabled={unavailable || undefined}
        disabled={disabled}
        onClick={handleClick}
      >
        {loading ? <span className="hjm-button__spinner" aria-hidden="true" /> : children}
      </button>
    );
  },
);

/**
 * Web navigation with IconButton paint, as ButtonLink is to Button. A 44px icon-only destination (shell settings,
 * profile) needs the IconButton frame, `edge` and a current-page treatment; ButtonLink's padded pill and a product
 * `<a>` with its own radius/size/selected CSS both drifted from IconButton (2026-10-23 Diairy ShellSettingsLink).
 * Toggle, loading and mutation semantics stay on IconButton.
 */
export type IconButtonLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "aria-label" | "aria-current" | "children"> &
  Pick<IconButtonProps, "label" | "tone" | "size" | "hitSlop" | "shape" | "edge" | "pressMotion" | "layoutStyle"> &
  Readonly<{
    href: string;
    /** Icon only; `label` is the accessible name. */
    children: ReactNode;
    /** The link points at the current page: `aria-current="page"` without changing the tone background. */
    current?: boolean;
    disabled?: boolean;
    /** Framework routing adapter; HJM still owns the anchor destination, ref, name, current state and disabled guards. */
    renderAnchor?: (props: AnchorHTMLAttributes<HTMLAnchorElement> & { ref: ForwardedRef<HTMLAnchorElement> }) => ReactElement;
  }>;

export const IconButtonLink = forwardRef<HTMLAnchorElement, IconButtonLinkProps>(function IconButtonLink({
  href, label, tone = iconButtonRecipe.defaults.tone, size = iconButtonRecipe.defaults.size, hitSlop,
  shape = iconButtonRecipe.defaults.shape, edge, pressMotion = buttonRecipe.defaults.pressMotion, current = false, disabled = false, layoutStyle,
  children, className, style, onClick, onAuxClick, tabIndex, renderAnchor, ...props
}, ref) {
  if (!label.trim()) throw new TypeError("IconButtonLink label must not be empty");
  const unavailable = disabled || props["aria-disabled"] === true || props["aria-disabled"] === "true";
  const activate = (callback: typeof onClick) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (unavailable) { event.preventDefault(); event.stopPropagation(); return; }
    callback?.(event);
  };
  const anchorProps = {
    ...props,
    ref,
    // Same guard as ButtonLink: an unavailable link gives adapters no href, so no framework can navigate it.
    href: unavailable ? undefined : href,
    role: unavailable ? "link" : props.role,
    "aria-label": label,
    "aria-current": current ? "page" as const : undefined,
    "aria-disabled": unavailable || undefined,
    tabIndex: unavailable ? -1 : tabIndex,
    onClick: activate(onClick),
    onAuxClick: activate(onAuxClick),
    className: classNames("hjm-icon-button", className),
    style: { ...(hitSlop === undefined ? {} : { "--hjm-button-hit-slop": `${hitSlop}px` }), ...style, ...layoutStyle } as CSSProperties,
    "data-tone": tone,
    "data-size": size,
    "data-shape": shape,
    "data-edge": edge,
    "data-press-motion": pressMotion === "none" ? "none" : undefined,
    "data-state": unavailable ? "disabled" : "idle",
    children,
  };
  return renderAnchor ? renderAnchor(anchorProps) : <a {...anchorProps} />;
});

export type LinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  Readonly<{
    children: ReactNode;
    ref: ForwardedRef<HTMLAnchorElement>;
    "data-tone": LinkTone;
    "data-variant": LinkVariant;
    "data-size"?: "small";
    "data-state": "disabled" | "idle";
  }>;

export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  Readonly<{
    tone?: LinkTone;
    variant?: LinkVariant;
    /** `medium` (default) inherits the surrounding font size as before; `small` uses `label` (linkRecipe.sizes) in a metadata line. */
    size?: LinkSize;
    disabled?: boolean;
    leading?: ReactNode;
    trailing?: ReactNode;
    /** Framework adapter, for example Next.js Link, while HJM keeps link semantics and state. */
    renderAnchor?: (props: LinkRenderProps) => ReactElement;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  {
    tone = linkRecipe.defaults.tone,
    variant = linkRecipe.defaults.variant,
    size = "medium",
    disabled = false,
    leading,
    trailing,
    renderAnchor,
    target,
    rel,
    tabIndex,
    onClick,
    className,
    children,
    layoutStyle,
    ...props
  },
  ref,
) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const anchorProps: LinkRenderProps = {
    ...props,
    // `renderAnchor` adapters receive the merged placement, so a framework Link
    // gets the same position as the plain <a>.
    ...(props.style === undefined && layoutStyle === undefined ? {} : { style: { ...props.style, ...layoutStyle } }),
    ref,
    className: classNames("hjm-link", className),
    "data-tone": tone,
    "data-variant": variant,
    ...(size === "small" ? { "data-size": "small" as const } : {}),
    "data-state": disabled ? "disabled" : "idle",
    "aria-disabled": disabled || undefined,
    tabIndex: disabled ? -1 : tabIndex,
    target,
    rel: rel ?? (target === "_blank" ? "noreferrer noopener" : undefined),
    onClick: handleClick,
    children: (
      <>
      {leading}
      <span>{children}</span>
      {trailing}
      </>
    ),
  };
  return renderAnchor ? renderAnchor(anchorProps) : <a {...anchorProps} />;
});
// With an icon the link is a row of cells, and an adapter may draw anything.
drawnType.set(Link, ({ size, leading, trailing, renderAnchor }: LinkProps) => leading || trailing || renderAnchor ? undefined
  : { weight: "var(--hjm-text-emphasis-medium)", ...(size === "small" ? { size: `var(${typeVariable("label", "size")})` } : {}) });

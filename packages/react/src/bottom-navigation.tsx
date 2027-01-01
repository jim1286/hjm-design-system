"use client";

import { isolateValue } from "./internal/isolate-value.js";
import {
  resolveBottomNavigationActivation,
  resolveBottomNavigationConfiguration,
  resolveBottomNavigationDescriptor,
  validateBottomNavigationProminence,
  resolveBottomNavigationInlineActionIndex,
  validateBottomNavigationLeadingAction,
  type BottomNavigationActivation,
  type BottomNavigationConfiguration,
  type BottomNavigationDescriptor,
  type ResolvedBottomNavigationItemDescriptor,
} from "@hjmds/design-contracts/components/bottom-navigation";
import {
  bottomNavigationRecipe,
  counterBadgeRecipe,
  iconRecipe,
} from "@hjmds/design-contracts/recipes";
import {
  forwardRef,
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type ForwardedRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { BottomNavigationInsetContext, BottomNavigationInsetReporterContext } from "./internal/slot-contexts.js";
import { createNavigationReselectRegistry, NavigationReselectContext } from "./internal/navigation-reselect.js";
export { useBottomNavigationReselect } from "./internal/navigation-reselect.js";
import { assignRef, classNames } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useOptionalHjmTheme } from "./provider.js";

const virtualKeyboardMinimumOcclusion = 120;

export type BottomNavigationInsetProviderProps = Readonly<{ children: ReactNode }>;

/** Wrap the app shell that holds both the screens and the BottomNavigation. */
export function BottomNavigationInsetProvider({ children }: BottomNavigationInsetProviderProps) {
  const [inset, setInset] = useState(0);
  const [registry] = useState(createNavigationReselectRegistry);
  const report = useMemo(() => (height: number) => {
    const next = Number.isFinite(height) && height > 0 ? height : 0;
    setInset(current => current === next ? current : next);
  }, []);
  return (
    <BottomNavigationInsetReporterContext.Provider value={report}>
      <BottomNavigationInsetContext.Provider value={inset}>
        {/* `display: contents` adds no box; the custom property still inherits to every screen below. */}
        <div style={{ display: "contents", "--hjm-bottom-navigation-inset": `${inset}px` } as CSSProperties}>
          <NavigationReselectContext.Provider value={registry}>{children}</NavigationReselectContext.Provider>
        </div>
      </BottomNavigationInsetContext.Provider>
    </BottomNavigationInsetReporterContext.Provider>
  );
}

/**
 * Bottom height covered by the BottomNavigation inside the nearest provider; 0 outside one. For layouts that are not
 * a ScreenLayout: inside one the shell already pads by it, so adding it again doubles the space.
 */
export function useBottomNavigationInset(): number {
  return useContext(BottomNavigationInsetContext);
}

export type BottomNavigationIconRenderProps<
  Key extends string = string,
  IconName extends string = string,
> = Readonly<{
  item: ResolvedBottomNavigationItemDescriptor<Key, IconName>;
  name: IconName;
  selected: boolean;
  color: "currentColor";
  size: number;
  strokeWidth: number;
  scale: number;
}>;

export type BottomNavigationLinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  Readonly<{
    href: string;
    children: ReactNode;
    "data-state": "idle" | "selected";
  }>;

export type BottomNavigationProps<
  Key extends string = string,
  IconName extends string = string,
> = Omit<
  HTMLAttributes<HTMLElement>,
  "aria-label" | "aria-labelledby" | "children" | "dir" | "onChange" | "role"
> &
  Readonly<{
    descriptor: BottomNavigationDescriptor<Key, IconName>;
    configuration?: BottomNavigationConfiguration;
    getHref: (item: ResolvedBottomNavigationItemDescriptor<Key, IconName>) => string;
    renderIcon: (props: BottomNavigationIconRenderProps<Key, IconName>) => ReactNode;
    /** Framework navigation adapter, for example Next.js Link. */
    renderLink?: (props: BottomNavigationLinkRenderProps) => ReactElement;
    /**
     * Centered sibling action. In a capsule it sits beside the destinations, or among them with
     * `configuration.primaryActionPlacement: "inline"`.
     */
    primaryAction?: ReactNode;
    /**
     * Capsule only: a separate round control before the capsule (for example "back to home"). HJM draws the round
     * frame in the capsule's paint and height; pass an icon-only `IconButton` or link (it carries the accessible name).
     */
    leadingAction?: ReactNode;
    /**
     * Capsule only: the material the capsule is made of, drawn behind its destinations in place of the opaque surface, its
     * line and its shadow (a blurred backdrop, for example). It fills the capsule and owns its own edge. Unreleased, as Native.
     */
    renderSurface?: () => ReactNode;
    onActivate?: (activation: BottomNavigationActivation<Key>) => void;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

export function isUnmodifiedPrimaryBottomNavigationClick(
  event: Pick<
    MouseEvent<HTMLAnchorElement>,
    "altKey" | "button" | "ctrlKey" | "defaultPrevented" | "metaKey" | "shiftKey"
  >,
): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function shouldHideBottomNavigationForKeyboard(input: Readonly<{
  behavior: "hide" | "remain";
  layoutViewportHeight: number;
  visualViewportHeight: number;
  visualViewportOffsetTop?: number;
  visualViewportScale?: number;
}>): boolean {
  if (input.behavior !== "hide") return false;
  if ((input.visualViewportScale ?? 1) !== 1) return false;
  const visibleBottom =
    input.visualViewportHeight + (input.visualViewportOffsetTop ?? 0);
  return layoutViewportHeightIsValid(input.layoutViewportHeight) &&
    input.layoutViewportHeight - visibleBottom >= virtualKeyboardMinimumOcclusion;
}

function layoutViewportHeightIsValid(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export function getBottomNavigationGridColumn(
  index: number,
  itemCount: number,
  distribution: "equal" | "center-gap",
): number | undefined {
  if (distribution !== "center-gap") return undefined;
  const middle = itemCount / 2;
  return index < middle ? index + 1 : index + 2;
}

function useKeyboardHidden(behavior: "hide" | "remain"): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      setHidden(
        shouldHideBottomNavigationForKeyboard({
          behavior,
          layoutViewportHeight: window.innerHeight,
          visualViewportHeight: viewport.height,
          visualViewportOffsetTop: viewport.offsetTop,
          visualViewportScale: viewport.scale,
        }),
      );
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [behavior]);
  return hidden;
}

function BottomNavigationInner<
  Key extends string = string,
  IconName extends string = string,
>(
  {
    descriptor,
    configuration = {},
    getHref,
    renderIcon,
    renderLink,
    primaryAction,
    leadingAction,
    renderSurface,
    onActivate,
    className,
    style,
    layoutStyle,
    ...props
  }: BottomNavigationProps<Key, IconName>,
  ref: ForwardedRef<HTMLElement>,
) {
  const resolved = resolveBottomNavigationDescriptor(descriptor);
  const theme = useOptionalHjmTheme();
  const direction = configuration.direction ?? theme?.environment.direction;
  const presentation = resolveBottomNavigationConfiguration(
    {
      ...configuration,
      ...(direction === undefined ? {} : { direction }),
    },
    resolved.items.length,
  );
  validateBottomNavigationProminence(resolved.items, presentation);
  const hasLeadingAction = leadingAction !== undefined && leadingAction !== null && leadingAction !== false;
  validateBottomNavigationLeadingAction(hasLeadingAction, presentation);
  if (renderSurface && presentation.presentation !== "capsule") throw new TypeError("BottomNavigation renderSurface requires the capsule presentation");
  const inlinePrimaryAction = presentation.presentation === "capsule" &&
    presentation.primaryActionPlacement === "inline" && primaryAction ? primaryAction : null;
  const inlineActionIndex = resolveBottomNavigationInlineActionIndex(resolved.items.length);
  const hidden = useKeyboardHidden(presentation.keyboardBehavior);
  const density = bottomNavigationRecipe.density[presentation.density];
  const presentationRecipe =
    bottomNavigationRecipe.presentations[presentation.presentation];
  const centerGap =
    bottomNavigationRecipe.distributions[presentation.distribution].centerGap;
  const iconSize = presentation.iconSize === "standard"
    ? iconRecipe.sizes[density.icon]
    : bottomNavigationRecipe.iconSizes[presentation.iconSize];
  // `shape` reframes the floating surface (radius + inner padding); `standard` keeps the presentation recipe.
  const shapeRecipe = presentation.shape === "standard"
    ? null
    : bottomNavigationRecipe.shapes[presentation.shape];
  const liftRecipe = bottomNavigationRecipe.icon.liftEmphasis;
  const prominentRecipe = bottomNavigationRecipe.prominentDestination;
  // Lifting by (diameter - indicator height) keeps the prominent label on the other labels' line; an app-icon
  // slot taller than the indicator minimum raises that height.
  const prominentLift = prominentRecipe.diameter - Math.max(bottomNavigationRecipe.indicator.minHeight, iconSize);
  // The part of the circle above the nav box still covers content, so the reported inset includes it.
  const prominentOverflow = resolved.items.some((item) => item.prominent)
    ? Math.max(0, prominentLift - density.padding - presentationRecipe.outerPaddingTop)
    : 0;
  const navRef = useRef<HTMLElement | null>(null);
  const reportInset = useContext(BottomNavigationInsetReporterContext);
  const reselection = useContext(NavigationReselectContext);
  useEffect(() => {
    const nav = navRef.current;
    if (!reportInset) return;
    if (hidden || !nav) {
      reportInset(0);
      return;
    }
    const update = () => reportInset(nav.getBoundingClientRect().height + prominentOverflow);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    return () => {
      observer.disconnect();
      reportInset(0);
    };
  }, [reportInset, hidden, prominentOverflow]);

  if (hidden) return null;

  return (
    <nav
      {...props}
      ref={(node) => {
        navRef.current = node;
        assignRef(ref, node);
      }}
      aria-label={resolved.accessibilityLabel}
      className={classNames("hjm-bottom-navigation", className)}
      data-expanded-labels={(theme?.environment.textScale ?? 1) >= 1.5 || resolved.items.length > 4 ? "true" : "false"}
      data-density={presentation.density}
      data-distribution={presentation.distribution}
      data-keyboard-behavior={presentation.keyboardBehavior}
      data-labels={presentation.labels}
      data-selection={presentation.selection}
      data-surface={presentation.surface}
      data-tone={presentation.tone}
      data-presentation={presentation.presentation}
      data-shape={presentation.shape}
      data-icon-emphasis={presentation.iconEmphasis}
      dir={presentation.direction}
      style={{
        "--hjm-bottom-navigation-center-gap": `${centerGap}px`,
        "--hjm-bottom-navigation-columns": resolved.items.length,
        "--hjm-bottom-navigation-half-columns": resolved.items.length / 2,
        "--hjm-bottom-navigation-item-gap": `${density.gap}px`,
        "--hjm-bottom-navigation-item-min-height": `${density.itemMinHeight}px`,
        "--hjm-bottom-navigation-item-min-width": `${density.itemMinWidth}px`,
        "--hjm-bottom-navigation-item-padding": `${density.padding}px`,
        "--hjm-bottom-navigation-max-width": presentationRecipe.maxWidth
          ? `${presentationRecipe.maxWidth}px`
          : "none",
        "--hjm-bottom-navigation-content-max-width": presentationRecipe.contentMaxWidth
          ? `${presentationRecipe.contentMaxWidth}px`
          : "none",
        "--hjm-bottom-navigation-outer-inline": `${presentationRecipe.outerPaddingHorizontal}px`,
        "--hjm-bottom-navigation-outer-top": `${presentationRecipe.outerPaddingTop}px`,
        "--hjm-bottom-navigation-prominent-diameter": `${prominentRecipe.diameter}px`,
        "--hjm-bottom-navigation-prominent-lift": `${prominentLift}px`,
        ...(shapeRecipe ? {
          "--hjm-bottom-navigation-shape-radius": `var(--hjm-radius-${shapeRecipe.radius})`,
          "--hjm-bottom-navigation-shape-padding": `${shapeRecipe.surfacePadding}px`,
        } : {}),
        ...(presentation.iconEmphasis === "lift" ? {
          "--hjm-bottom-navigation-lift-offset": `${liftRecipe.translateY}px`,
          "--hjm-bottom-navigation-lift-idle-opacity": liftRecipe.idleOpacity,
        } : {}),
        ...style,
        ...layoutStyle,
      } as CSSProperties}
    >
      <div className="hjm-bottom-navigation__surface" style={renderSurface ? { background: "transparent" } : undefined}>
        {hasLeadingAction ? (
          <div className="hjm-bottom-navigation__leading-action">{leadingAction}</div>
        ) : null}
        <ul className="hjm-bottom-navigation__list" style={renderSurface ? {
          // The line's pixel goes to the padding, so the capsule keeps its height.
          position: "relative", isolation: "isolate", background: "transparent", border: "none", boxShadow: "none", padding: "calc(var(--hjm-space-xxs) + 1px)",
          // An opaque mark would be a hole in the product's material; ink at a low strength stays part of it, as on Native.
          "--hjm-color-surface-selected": `color-mix(in srgb, var(--hjm-color-text) ${theme?.environment.theme === "dark" ? 18 : 8}%, transparent)`,
        } as CSSProperties : undefined}>
          {renderSurface ? <li aria-hidden="true" data-hjm-bottom-navigation-surface="" style={{ position: "absolute", inset: 0, zIndex: -1, pointerEvents: "none", borderRadius: "inherit" }}>{renderSurface()}</li> : null}
          {resolved.items.map((item, index) => {
            const selected = item.id === resolved.selectedKey;
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className="hjm-bottom-navigation__indicator"
                  data-state={selected ? "selected" : "idle"}
                >
                  {renderIcon({
                    item,
                    name: item.icon.name,
                    selected,
                    color: "currentColor",
                    size: item.prominent ? iconRecipe.sizes[prominentRecipe.icon] : iconSize,
                    strokeWidth: selected
                      ? bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.selected
                      : bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.idle,
                    scale: selected
                      ? bottomNavigationRecipe.icon.selectedEmphasis.scale.selected
                      : bottomNavigationRecipe.icon.selectedEmphasis.scale.idle,
                  })}
                  {item.badge ? (
                    <span
                      aria-hidden="true"
                      className="hjm-bottom-navigation__badge"
                      data-dot={item.badge.dot ? "" : undefined}
                      style={item.badge.dot ? { "--hjm-counter-dot-size": `${counterBadgeRecipe.dotSize}px` } as CSSProperties : undefined}
                    >
                      {item.badge.dot ? null : isolateValue(item.badge.visibleLabel)}
                    </span>
                  ) : null}
                </span>
                {/* Hidden labels are not rendered: the item link already carries
                    resolvedAccessibilityLabel, so a visually-hidden copy would only duplicate it. */}
                {presentation.labels === "visible" ? (
                  <span className="hjm-bottom-navigation__label">{item.label}</span>
                ) : null}
              </>
            );
            const itemStyle = {
              gridColumn: getBottomNavigationGridColumn(
                index,
                resolved.items.length,
                presentation.distribution,
              ),
            };
            const inlineAction = inlinePrimaryAction && index === inlineActionIndex ? (
              <li className="hjm-bottom-navigation__primary-action" data-placement="inline">{inlinePrimaryAction}</li>
            ) : null;
            if (item.disabled) {
              return (
                <Fragment key={item.id}>
                {inlineAction}
                <li style={itemStyle} data-selected="false" data-prominent={item.prominent || undefined}>
                  <span
                    aria-disabled="true"
                    aria-label={item.resolvedAccessibilityLabel}
                    className="hjm-bottom-navigation__item"
                    data-state="disabled"
                    role="link"
                  >
                    {content}
                  </span>
                </li>
                </Fragment>
              );
            }
            const href = getHref(item);
            if (!href.trim()) {
              throw new TypeError(`BottomNavigation href must not be empty: ${item.id}`);
            }
            const linkProps: BottomNavigationLinkRenderProps = {
              "aria-current": selected ? "page" : undefined,
              "aria-label": item.resolvedAccessibilityLabel,
              className: "hjm-bottom-navigation__item",
              "data-state": selected ? "selected" : "idle",
              href,
              onClick: (event) => {
                if (!isUnmodifiedPrimaryBottomNavigationClick(event)) return;
                const activation = resolveBottomNavigationActivation(descriptor, item.id);
                if (!activation) return;
                if (activation.reason === "reselect") reselection?.reselect(String(item.id));
                onActivate?.(activation);
              },
              children: content,
            };
            return (
              <Fragment key={item.id}>
              {inlineAction}
              <li style={itemStyle} data-selected={selected} data-prominent={item.prominent || undefined}>
                {renderLink ? renderLink(linkProps) : <a {...linkProps} />}
              </li>
              </Fragment>
            );
          })}
        </ul>
        {primaryAction && !inlinePrimaryAction ? (
          <div className="hjm-bottom-navigation__primary-action">{primaryAction}</div>
        ) : null}
      </div>
    </nav>
  );
}

export const BottomNavigation = forwardRef(BottomNavigationInner) as <
  Key extends string = string,
  IconName extends string = string,
>(
  props: BottomNavigationProps<Key, IconName> & RefAttributes<HTMLElement>,
) => ReactElement | null;

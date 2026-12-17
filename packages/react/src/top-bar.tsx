"use client";

import { iconRecipe, topBarRecipe } from "@hjmds/design-contracts/recipes";
import { Fragment, forwardRef, type CSSProperties, type HTMLAttributes, type MouseEventHandler, type ReactNode } from "react";
import { Button } from "./actions.js";
import { ScreenExitButton, type ScreenExit } from "./internal/screen-exit.js";
import { validateScreenExit, validateTopBarActionGroup, type TopBarActionGroupItemDescriptor } from "@hjmds/design-contracts/screen-patterns";
import { classNames } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type TopBarProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> & Readonly<{
  title?: string;
  /** Product control in the shared title slot; exclusive with text title affordances. */
  titleContent?: ReactNode;
  /** @deprecated Header supporting copy is no longer displayed; retained until the next major API cleanup. */
  subtitle?: string;
  titleLeading?: ReactNode;
  onTitleClick?: MouseEventHandler<HTMLButtonElement>;
  titleAccessibilityLabel?: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Leaving this screen: icon-only back/close fixed at the leading edge (2026-10-17). Exclusive with `leading`. */
  exit?: ScreenExit;
  leading?: ReactNode;
  trailing?: ReactNode;
  actions?: ReactNode;
  centered?: boolean;
  safeAreaTop?: number;
  /** Share a product scene behind the bar without replacing its layout or controls. */
  surface?: "default" | "transparent";
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Screen chrome stays composable inside pages and dialogs, without adding a second banner landmark. */
export const TopBar = forwardRef<HTMLDivElement, TopBarProps>(function TopBar({
  title, titleContent, subtitle, titleLeading, onTitleClick, titleAccessibilityLabel, headingLevel = 1,
  exit, leading: leadingSlot, trailing, actions, centered = topBarRecipe.defaults.centered, safeAreaTop = 0,
  surface = "default", className, style, layoutStyle, ...props
}, ref) {
  const theme = useOptionalHjmTheme();
  if (exit) validateScreenExit(exit, leadingSlot !== undefined);
  const leading = exit ? <ScreenExitButton {...exit} /> : leadingSlot;
  if (titleContent !== undefined && (title !== undefined || subtitle !== undefined || titleLeading !== undefined || onTitleClick !== undefined || titleAccessibilityLabel !== undefined)) {
    throw new TypeError("TopBar titleContent is exclusive with title affordances");
  }
  if (subtitle !== undefined && !subtitle.trim()) throw new TypeError("TopBar subtitle must not be empty");
  if (!Number.isFinite(safeAreaTop) || safeAreaTop < 0) throw new RangeError("TopBar safeAreaTop must be non-negative");
  if (title !== undefined && !title.trim()) throw new TypeError("TopBar title must not be empty");
  if (titleAccessibilityLabel !== undefined && !titleAccessibilityLabel.trim()) throw new TypeError("TopBar titleAccessibilityLabel must not be empty");
  if (actions !== undefined && trailing !== undefined) throw new TypeError("TopBar accepts either trailing or actions");
  if (title === undefined && (subtitle !== undefined || titleLeading !== undefined || onTitleClick !== undefined || titleAccessibilityLabel !== undefined)) {
    throw new TypeError("TopBar title affordances require a title");
  }
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  return <div {...props} ref={ref} className={classNames("hjm-top-bar", className)}
    data-surface={surface} data-centered={centered} data-large-text={(theme?.environment.textScale ?? 1) >= topBarRecipe.largeTextThreshold}
    style={{
      "--hjm-top-bar-min-height": `${topBarRecipe.minHeight}px`,
      "--hjm-top-bar-padding": `${topBarRecipe.paddingHorizontal}px`,
      "--hjm-top-bar-gap": `${topBarRecipe.gap}px`,
      "--hjm-top-bar-safe-area": `${safeAreaTop}px`, ...style, ...layoutStyle,
    } as CSSProperties}>
    <div className="hjm-top-bar__leading">{leading}</div>
    <div className="hjm-top-bar__title">
      {titleContent ?? (title === undefined ? null : <Heading className="hjm-top-bar__heading">
        {onTitleClick ? <Button tone="ghost" onClick={onTitleClick} aria-label={titleAccessibilityLabel} leading={titleLeading}>{title}</Button>
          : <span aria-label={titleAccessibilityLabel}>{titleLeading}{title}</span>}
      </Heading>)}
    </div>
    <div className="hjm-top-bar__trailing">{actions ?? trailing}</div>
  </div>;
});

export type TopBarActionGroupIconRenderProps = Readonly<{
  color: string;
  /** Pixel size resolved from `topBarRecipe.actionGroup.glyph`. */
  size: number;
  strokeWidth: number;
  disabled: boolean;
}>;

export type TopBarActionGroupAction = TopBarActionGroupItemDescriptor & Readonly<{
  onClick: MouseEventHandler<HTMLButtonElement>;
  /** Lucide icon for this tool; HJM supplies color, size and stroke. */
  renderIcon: (props: TopBarActionGroupIconRenderProps) => ReactNode;
}>;

export type TopBarActionGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & Readonly<{
  /** Two or three icon-only tools in reading order, e.g. more then close. */
  actions: readonly TopBarActionGroupAction[];
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export const TopBarActionGroup = forwardRef<HTMLDivElement, TopBarActionGroupProps>(function TopBarActionGroup({
  actions, className, style, layoutStyle, ...props
}, ref) {
  validateTopBarActionGroup(actions);
  const recipe = topBarRecipe.actionGroup;
  return <div {...props} ref={ref} role="group" className={classNames("hjm-top-bar-action-group", className)}
    style={{
      "--hjm-top-bar-action-group-height": `${recipe.height}px`,
      "--hjm-top-bar-action-group-segment": `${recipe.segmentMinWidth}px`,
      "--hjm-top-bar-action-group-padding": `${recipe.paddingHorizontal}px`,
      "--hjm-top-bar-action-group-divider-height": `${recipe.divider.height}px`,
      "--hjm-top-bar-action-group-labeled-padding": `${recipe.labeledSegment.paddingHorizontal}px`,
      "--hjm-top-bar-action-group-labeled-gap": `${recipe.labeledSegment.gap}px`,
      ...style, ...layoutStyle,
    } as CSSProperties}>
    {actions.map((action, index) => <Fragment key={action.id}>
      {index > 0 ? <span aria-hidden="true" className="hjm-top-bar-action-group__divider" /> : null}
      <button type="button" className="hjm-top-bar-action-group__action" aria-label={action.accessibilityLabel}
        data-labeled={action.label !== undefined ? "" : undefined}
        disabled={action.disabled} onClick={action.onClick}>
        {action.renderIcon({ color: "currentColor", size: iconRecipe.sizes[recipe.glyph], strokeWidth: recipe.iconStrokeWidth, disabled: action.disabled === true })}
        {action.label !== undefined ? <span aria-hidden="true" className="hjm-top-bar-action-group__label">{action.label}</span> : null}
      </button>
    </Fragment>)}
  </div>;
});

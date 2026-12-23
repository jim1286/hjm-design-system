"use client";

import { bottomCtaRecipe, actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { isLargeTextScale } from "@hjmds/design-contracts/components/design-system-provider";
import { forwardRef, useContext, useImperativeHandle, useRef, type CSSProperties, type HTMLAttributes, type MouseEventHandler, type ReactNode, type Ref } from "react";
import { Button, type ButtonSize, type ButtonTone } from "./actions.js";
import { classNames } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
import { useStuckAboveContent } from "./internal/content-below.js";
import { ScreenFooterContext } from "./internal/screen-footer.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type BottomCTAAction = Readonly<{
  label: string;
  /** A regular button requires a handler; submit/reset may use the browser's native form action. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: "button" | "submit" | "reset";
  /** HTML form owner, including a form in a Sheet body while this action is in its footer. */
  form?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  size?: ButtonSize;
  tone?: ButtonTone;
  /** Decorative Button adornments; label remains the action name. */
  leading?: ReactNode;
  trailing?: ReactNode;
  /**
   * Ref to this action's button. The component `ref` names the bar; a dialog or overlay opened from the primary
   * action needs the button itself to return focus to on close (2026-10-18 Utilverse display board).
   */
  buttonRef?: Ref<HTMLButtonElement>;
}>;

export type BottomCTAProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & Readonly<{
  primaryAction: BottomCTAAction;
  secondaryAction?: BottomCTAAction | ReactNode;
  description?: string;
  /** Compact content above the copy and actions, for example a price line or a consent row. */
  topAccessory?: ReactNode;
  /** Compact content under the actions, for example a text button or a legal line. */
  bottomAccessory?: ReactNode;
  /**
   * Whether content continues under the bar, which then fades into it. Omitted, a sticky bar measures it and a
   * ScreenLayout footer follows its body; pass it only when the scroller is outside the bar's container.
   */
  contentBelow?: boolean;
  accessibilityLabel?: string;
  safeAreaBottom?: number;
  /** Sticky remains in document flow; fixed overlays would need a measured content spacer. */
  position?: "flow" | "sticky";
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

function Action({ action, tone }: { action: BottomCTAAction; tone: ButtonTone }) {
  if (!action.label.trim()) throw new TypeError("BottomCTA action label must not be empty");
  const type = action.type ?? "button";
  if (type === "button" && !action.onClick) throw new TypeError("BottomCTA button action requires onClick");
  return <Button ref={action.buttonRef} type={type} form={action.form} onClick={action.onClick} tone={action.tone ?? tone} size={action.size ?? bottomCtaRecipe.button.size}
    disabled={action.disabled} loading={action.loading ?? false} leading={action.leading} trailing={action.trailing}
    aria-label={action.loading ? action.loadingLabel ?? action.accessibilityLabel ?? action.label : action.accessibilityLabel}>
    {action.label}
  </Button>;
}

function isAction(value: BottomCTAAction | ReactNode): value is BottomCTAAction {
  return typeof value === "object" && value !== null && "label" in value && typeof value.label === "string";
}

/** One primary action with optional supporting copy and a secondary action, matching Native's slots. */
export const BottomCTA = forwardRef<HTMLDivElement, BottomCTAProps>(function BottomCTA({
  primaryAction, secondaryAction, description, topAccessory, bottomAccessory, contentBelow, accessibilityLabel, safeAreaBottom = 0,
  position = "flow", className, style, layoutStyle, ...props
}, ref) {
  const theme = useOptionalHjmTheme();
  const inScreenFooter = useContext(ScreenFooterContext);
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) throw new RangeError("BottomCTA safeAreaBottom must be non-negative");
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current!, []);
  useStuckAboveContent(rootRef, contentBelow === undefined && position === "sticky" && !inScreenFooter);
  return <div {...props} ref={rootRef} role="group" aria-label={accessibilityLabel}
    className={classNames("hjm-bottom-cta", className)} data-position={position}
    data-placement={inScreenFooter ? "screen-footer" : undefined}
    // A flow bar covers nothing, so without a statement it has nothing to fade.
    {...(contentBelow === undefined ? {} : { "data-content-below": contentBelow })}
    data-large-text={isLargeTextScale(theme?.environment.textScale ?? 1)}
    style={{
      "--hjm-bottom-cta-min-height": `${bottomCtaRecipe.minHeight}px`,
      "--hjm-bottom-cta-padding-inline": `${bottomCtaRecipe.paddingHorizontal}px`,
      "--hjm-bottom-cta-padding-top": `${bottomCtaRecipe.paddingTop}px`,
      "--hjm-bottom-cta-padding-bottom": `${bottomCtaRecipe.paddingBottom}px`,
      "--hjm-bottom-cta-fade": `${bottomCtaRecipe.fade.height}px`,
      "--hjm-bottom-cta-gap": `${bottomCtaRecipe.gap}px`,
      "--hjm-bottom-cta-actions-gap": `${actionGroupRecipe.inlineGap}px`,
      "--hjm-bottom-cta-content-max-width": `${bottomCtaRecipe.contentMaxWidth}px`,
      "--hjm-bottom-cta-safe-area": `${safeAreaBottom}px`, ...style, ...layoutStyle,
      "--hjm-bottom-cta-parent-padding": inScreenFooter?.bottomPadding ?? "0px",
    } as CSSProperties}>
    {topAccessory == null ? null : <div className="hjm-bottom-cta__accessory" data-placement="top">{topAccessory}</div>}
    {description ? <p className="hjm-bottom-cta__description">{description}</p> : null}
    <div className="hjm-bottom-cta__actions">
      {secondaryAction == null ? null : <div className="hjm-bottom-cta__secondary">{isAction(secondaryAction) ? <Action action={secondaryAction} tone="secondary" /> : secondaryAction}</div>}
      <div className="hjm-bottom-cta__primary"><Action action={primaryAction} tone="primary" /></div>
    </div>
    {bottomAccessory == null ? null : <div className="hjm-bottom-cta__accessory" data-placement="bottom">{bottomAccessory}</div>}
  </div>;
});

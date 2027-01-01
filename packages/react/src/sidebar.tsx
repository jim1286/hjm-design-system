"use client";

import { isolateValue } from "./internal/isolate-value.js";
import {
  sidebarDefaults,
  sidebarRecipe,
  validateSidebarDescriptor,
  type SidebarDescriptor,
  type SidebarItemDescriptor,
  type SidebarSize,
} from "@hjmds/design-contracts/components/sidebar";
import {
  forwardRef,
  useState,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { useOptionalHjmTheme } from "./provider.js";
import { classNames, useControllableState } from "./internal.js";
import { ChevronsLeft, ChevronsRight } from "lucide";
import { glyph } from "@hjmds/design-contracts/foundations";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

/** `bounce` and `proximity` are deprecated (2027-01-01): use `standard`; navigation people use all day does not move for show. */
export type SidebarAppearance = "standard" | "bounce" | "hook" | "proximity";
export type { SidebarSize };

/**
 * Anchor props HJM prepared for one enabled item with a destination. A router adapter spreads all of them onto its
 * own link (for example Next.js `Link`): `onClick` keeps the disabled guard, bounce and `onNavigate` before the
 * router navigates, and `aria-current`/collapsed `aria-label` stay HJM-owned.
 */
export type SidebarLinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  Readonly<{
    href: string;
    className: string;
    children: ReactNode;
  }>;

export type SidebarProps<Id extends string = string, GroupId extends string = string> = Readonly<{
  descriptor: SidebarDescriptor<Id, GroupId>;
  /** Decoration only; link hit areas and document-order keyboard navigation stay fixed. */
  appearance?: SidebarAppearance;
  /** Open width step: `regular` 260 (default) or `compact` 220 (`sidebarRecipe.sizes`). The collapsed rail stays 72. */
  size?: SidebarSize;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Localized names for the collapse control in both states. */
  collapseLabels?: Readonly<{ collapse: string; expand: string }>;
  /** Called on item activation, before a `renderLink` router navigates. A plain `href` still navigates natively. */
  onNavigate?: (id: Id) => void;
  /**
   * Framework navigation adapter (same contract as `BottomNavigation.renderLink`) for items with a destination.
   * Disabled items and items without a destination keep HJM's own anchor so the adapter never receives a dead link.
   */
  renderLink?: (props: SidebarLinkRenderProps) => ReactElement;
  /** Product-owned icon per item; required for the collapsed rail to stay usable. */
  renderIcon?: (item: SidebarItemDescriptor<Id>) => ReactNode;
  renderBadge?: (count: number, item: SidebarItemDescriptor<Id>) => ReactNode;
  /** Product slot above the groups (brand mark, primary action). Diairy and BurnTok shells drew it outside HJM. */
  header?: ReactNode;
  /** Product slot pinned to the bottom (settings, language). Stays at the end however short the groups are. */
  footer?: ReactNode;
  className?: string;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export const Sidebar = forwardRef(function Sidebar<Id extends string = string, GroupId extends string = string>(
  {
    descriptor,
    appearance = "standard",
    size = sidebarDefaults.size,
    collapsed: controlledCollapsed,
    defaultCollapsed,
    onCollapsedChange,
    collapseLabels,
    onNavigate,
    renderLink,
    renderIcon,
    renderBadge,
    header,
    footer,
    className,
    layoutStyle,
  }: SidebarProps<Id, GroupId>,
  forwardedRef: React.Ref<HTMLElement>,
) {
  validateSidebarDescriptor(descriptor);
  const theme = useOptionalHjmTheme();
  const animate = theme !== null && !theme.environment.reducedMotion;
  const [activatedId, setActivatedId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useControllableState<boolean>({
    ...(controlledCollapsed === undefined ? {} : { value: controlledCollapsed }),
    defaultValue: defaultCollapsed ?? sidebarDefaults.collapsed,
    ...(onCollapsedChange === undefined ? {} : { onChange: onCollapsedChange }),
  });
  return (
    <nav
      ref={forwardedRef}
      aria-label={descriptor.accessibilityLabel}
      className={classNames("hjm-sidebar", className)}
      data-collapsed={collapsed || undefined}
      data-appearance={appearance}
      data-size={size}
      data-animate={animate || undefined}
      onPointerMove={event => {
        if (appearance !== "proximity" || !animate || event.pointerType === "touch") return;
        // Only icon decoration responds to distance; moving links would shift click/focus targets.
        for (const item of event.currentTarget.querySelectorAll<HTMLElement>(".hjm-sidebar__item")) {
          const bounds = item.getBoundingClientRect();
          const distance = Math.abs(event.clientY - (bounds.top + bounds.height / 2));
          const proximity = item.getAttribute("aria-disabled") === "true" ? 0 : Math.max(0, 1 - distance / (bounds.height * 2));
          item.style.setProperty("--hjm-sidebar-proximity", String(proximity));
        }
      }}
      onPointerLeave={event => {
        for (const item of event.currentTarget.querySelectorAll<HTMLElement>(".hjm-sidebar__item")) item.style.removeProperty("--hjm-sidebar-proximity");
      }}
      style={{ ...layoutStyle,
        "--hjm-sidebar-width": `${collapsed ? sidebarRecipe.widths.collapsed : sidebarRecipe.sizes[size]}px`,
        "--hjm-sidebar-item-height": `${sidebarRecipe.itemMinHeight}px`,
        // CSS inheritance preserves nested profiles without adding a Provider dependency.
        "--hjm-sidebar-item-radius": `var(--hjm-radius-md, ${sidebarRecipe.itemRadius}px)`,
        "--hjm-sidebar-gap": `${sidebarRecipe.gap}px`,
        "--hjm-sidebar-group-gap": `${sidebarRecipe.groupGap}px`,
      } as CSSProperties}
    >
      {collapseLabels ? (
        <button
          type="button"
          className="hjm-sidebar__toggle"
          aria-expanded={!collapsed}
          aria-label={collapsed ? collapseLabels.expand : collapseLabels.collapse}
          onClick={() => setCollapsed(!collapsed)}
        >
          <LucideGlyph node={collapsed ? ChevronsRight : ChevronsLeft} size={glyph.md} mirrored />
        </button>
      ) : null}
      {header ? <div className="hjm-sidebar__header">{header}</div> : null}
      {descriptor.groups.map((group) => (
        <div key={group.id} className="hjm-sidebar__group" role="group" aria-label={group.label}>
          {/*
            Collapsing is density, not content: the group label is hidden
            visually but the group keeps its accessible name.
          */}
          {group.label ? <p className="hjm-sidebar__group-label" aria-hidden="true">{group.label}</p> : null}
          <ul className="hjm-sidebar__list">
            {group.items.map((item) => {
              const current = descriptor.currentId === item.id;
              const href = item.destination?.href;
              const content = (
                <>
                  {renderIcon ? <span aria-hidden="true" className="hjm-sidebar__icon">{renderIcon(item)}</span> : null}
                  <span className="hjm-sidebar__label hjm-selection-label">{item.label}</span>
                  {item.badgeCount !== undefined ? (
                    <span className="hjm-sidebar__badge">{isolateValue(renderBadge?.(item.badgeCount, item) ?? item.badgeCount)}</span>
                  ) : null}
                </>
              );
              const linkProps = {
                // The page shown now is the shared `current` treatment (selectionTreatmentContract.current, 2026-12-08):
                // borderless fill and a 600 label. The brand ring it drew before was the keyboard-position picture.
                className: "hjm-sidebar__item hjm-selection-row",
                href,
                "aria-current": current ? "page" as const : undefined,
                "data-selection": current ? "current" as const : undefined,
                "data-bounce": current && activatedId === item.id || undefined,
                "aria-disabled": item.disabled || undefined,
                // Collapsed labels are hidden visually, so the name comes
                // from the attribute instead of disappearing with the text.
                "aria-label": collapsed ? item.label : undefined,
                // Router-owned destinations may omit href; role/tabIndex/Enter keep
                // their link keyboard path without inventing a URL.
                role: item.destination === undefined ? "link" : undefined,
                tabIndex: item.disabled ? -1 : item.destination === undefined ? 0 : undefined,
                onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>) => {
                  if (item.destination === undefined && !item.disabled && event.key === "Enter") {
                    event.preventDefault(); event.currentTarget.click();
                  }
                },
                onClick: (event: MouseEvent<HTMLAnchorElement>) => {
                  if (item.disabled) { event.preventDefault(); return; }
                  if (appearance === "bounce" && animate) setActivatedId(item.id);
                  onNavigate?.(item.id);
                },
                children: content,
              };
              return (
                <li key={item.id}>
                  {renderLink && href !== undefined && !item.disabled
                    ? renderLink({ ...linkProps, href })
                    : <a {...linkProps} />}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {footer ? <div className="hjm-sidebar__footer">{footer}</div> : null}
    </nav>
  );
}) as <Id extends string = string, GroupId extends string = string>(
  props: SidebarProps<Id, GroupId> & { ref?: React.Ref<HTMLElement> },
) => React.ReactElement | null;

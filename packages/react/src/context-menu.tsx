"use client";

import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { isBrowserChord } from "./internal/key-chord.js";
import { setPopupOrigin } from "./internal/popup-origin.js";
import { resolveMenuTypeahead } from "./menu-typeahead.js";
import {
  resolveContextMenuAnchor,
  type ContextMenuAnchor,
  type ContextMenuItemDescriptor,
  type ContextMenuOpenReason,
} from "@hjmds/design-contracts/components/context-menu";
import { menuRecipe } from "@hjmds/design-contracts/recipes";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { classNames } from "./internal.js";
import { listenForEscape, settleEscape } from "./internal/escape.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { AnchoredPortal } from "./portal.js";
import { useOptionalHjmTheme } from "./provider.js";
import { getModalLayer } from "./modal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

/**
 * Platform-neutral item plus an optional decorative leading icon, matching Native
 * `NativeCanonicalContextMenuItem.icon` so one product menu renders the same on both (2026-10-17 parity review).
 * The icon inherits the item color (danger tone included) through `currentColor`.
 */
export type ContextMenuItem<Key extends string = string> = ContextMenuItemDescriptor<Key> & Readonly<{ icon?: ReactNode }>;

export type ContextMenuProps<Key extends string = string> = Readonly<{
  /** The region the menu belongs to; right-click and long-press are bound here. */
  children: ReactNode;
  items: readonly ContextMenuItem<Key>[];
  accessibilityLabel: string;
  /**
   * The held thing's name, one muted line above the items (unreleased, parity with Native, 2026-12-18 Utilverse QA
   * round 15). Not an item: arrow keys and typeahead skip it, and the menu's accessible name stays `accessibilityLabel`.
   */
  title?: string;
  onAction: (id: Key) => void;
  className?: string;
  /** Canonical layout-only placement on the in-flow host; the menu popup itself is anchored, not placed. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

const longPressDelay = 500;

export function ContextMenu<Key extends string = string>({
  children,
  items,
  accessibilityLabel,
  title,
  onAction,
  className,
  layoutStyle,
}: ContextMenuProps<Key>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuMounted, setMenuMounted] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const menuId = useId();
  const [anchor, setAnchor] = useState<ContextMenuAnchor | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const longPress = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pressOrigin = useRef<ContextMenuAnchor | null>(null);
  const cancelLongPress = useCallback(() => {
    if (longPress.current !== undefined) clearTimeout(longPress.current);
    longPress.current = undefined;
    pressOrigin.current = null;
  }, []);
  useEffect(() => cancelLongPress, [cancelLongPress]);
  const typeahead = useRef({ value: "", time: 0 });
  const enabled = items.filter((item) => !item.disabled);
  const resolvedActiveIndex = Math.min(activeIndex, Math.max(0, enabled.length - 1));
  useLayoutEffect(() => {
    if (activeIndex !== resolvedActiveIndex) setActiveIndex(resolvedActiveIndex);
  }, [activeIndex, resolvedActiveIndex]);

  const open = useCallback((reason: ContextMenuOpenReason, pointer: ContextMenuAnchor | null) => {
    cancelLongPress();
    const activeElement = document.activeElement;
    returnFocusRef.current = activeElement instanceof HTMLElement && hostRef.current?.contains(activeElement)
      ? activeElement
      : hostRef.current;
    const rect = hostRef.current?.getBoundingClientRect() ?? null;
    setAnchor(resolveContextMenuAnchor(
      reason,
      pointer,
      rect === null ? null : { left: rect.left, bottom: rect.bottom },
    ));
    setActiveIndex(0);
    typeahead.current = { value: "", time: 0 };
  }, [cancelLongPress]);

  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode } = useOverlayMotion(anchor !== null, { kind: "menu", reduced: theme?.environment.reducedMotion });
  const shown = useRetained(anchor !== null, { anchor, items, title });
  const setMenuRef = useCallback((node: HTMLDivElement | null) => {
    menuRef.current = node;
    if (node) setPopupOrigin(node, () => returnFocusRef.current);
    setMenuMounted(node !== null);
    setMotionNode(node);
  }, [setMotionNode]);

  const { pointedAt, followKey } = useActiveRowInView(anchor !== null && enabled.length > 0 ? `${menuId}-item-${resolvedActiveIndex}` : undefined, menuMounted);

  useLayoutEffect(() => {
    if (anchor === null || !menuMounted || menuRef.current === null) return;
    menuRef.current.focus();
    // Layout size: the menu may still be scaling in.
    const rect = { width: menuRef.current.offsetWidth, height: menuRef.current.offsetHeight };
    const edge = menuRecipe.collisionPadding;
    const x = Math.max(edge, Math.min(anchor.x, window.innerWidth - rect.width - edge));
    const y = Math.max(edge, Math.min(anchor.y, window.innerHeight - rect.height - edge));
    // The contract promises viewport coordinates; post-render measurement keeps long labels onscreen, where guessed dimensions could not account for wrapping.
    if (x !== anchor.x || y !== anchor.y) setAnchor({ x, y });
  }, [anchor, menuMounted]);

  useEffect(() => {
    if (anchor === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const item = enabled[resolvedActiveIndex];
        if (item) { onAction(item.id as Key); setAnchor(null); returnFocusRef.current?.focus(); }
        return;
      }
      if (event.key === "Tab") {
        // The menu is portalled to the end of the page; the browser takes the step from where it was opened instead, as in
        // Menubar. A modal at its last or first stop has already taken it.
        if (!event.defaultPrevented) returnFocusRef.current?.focus();
        setAnchor(null);
        return;
      }
      if (isBrowserChord(event)) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((previous) => {
          const next = event.key === "ArrowDown" ? previous + 1 : previous - 1;
          return (next + enabled.length) % Math.max(enabled.length, 1);
        });
        followKey();
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        setActiveIndex(event.key === "Home" ? 0 : Math.max(enabled.length - 1, 0));
        followKey();
        return;
      }
      if (event.key.length === 1) {
        const result = resolveMenuTypeahead(enabled, resolvedActiveIndex, event.key, typeahead.current, Date.now());
        typeahead.current = result.state;
        if (result.index !== undefined) {
          event.preventDefault();
          setActiveIndex(result.index);
          followKey();
        }
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !menuRef.current?.contains(event.target)) {
        setAnchor(null);
      }
    };
    const releaseEscape = listenForEscape({
      kind: "popup",
      claims: () => true,
      contains: (target) => menuRef.current?.contains(target) === true,
      dismiss: () => {
        setAnchor(null);
        // Focus goes back where the menu was opened from, not to the body.
        returnFocusRef.current?.focus();
      },
    });
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      releaseEscape();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [anchor, resolvedActiveIndex, enabled, onAction, followKey]);

  // React brings the portalled menu's own events here too; a press inside an open menu must not open it again elsewhere.
  const fromMenu = (event: SyntheticEvent) => menuRef.current?.contains(event.target as Node) === true;

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      className={classNames("hjm-context-menu-host", className)}
      style={layoutStyle}
      onContextMenu={(event) => {
        event.preventDefault();
        if (fromMenu(event)) return;
        open("pointer", { x: event.clientX, y: event.clientY });
      }}
      onKeyDown={(event) => {
        // Shift+F10 and the Menu key are how a keyboard opens a context menu;
        // without them the feature does not exist without a pointer.
        if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
          event.preventDefault();
          if (!fromMenu(event)) open("keyboard", null);
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== "touch" || fromMenu(event)) return;
        cancelLongPress();
        const origin = { x: event.clientX, y: event.clientY };
        pressOrigin.current = origin;
        longPress.current = setTimeout(() => open("longPress", origin), longPressDelay);
      }}
      onPointerMove={(event) => {
        const origin = pressOrigin.current;
        // Treat a 10px move as scrolling, while tolerating small touch jitter.
        if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 10) cancelLongPress();
      }}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
    >
      {children}
      {visible && shown.anchor !== null ? (
        <AnchoredPortal anchorRef={hostRef}>
          <div
            role="menu"
            {...exitingProps(anchor !== null)}
            id={menuId}
            ref={setMenuRef}
            tabIndex={-1}
            onKeyDown={settleEscape}
            aria-activedescendant={enabled[resolvedActiveIndex] ? `${menuId}-item-${resolvedActiveIndex}` : undefined}
            aria-label={accessibilityLabel}
            className="hjm-context-menu"
            style={{
              top: shown.anchor.y,
              left: shown.anchor.x,
              zIndex: getModalLayer(0),
              minInlineSize: menuRecipe.minWidth,
            } as CSSProperties}
          >
            {/* Presentational: the menu is already named by accessibilityLabel, so the line is not read twice. */}
            {shown.title?.trim() ? <div role="presentation" aria-hidden="true" className="hjm-context-menu__title">{shown.title}</div> : null}
            {shown.items.map((item) => {
              // A newly positioned menu can enter a stationary cursor; that
              // boundary event must not undo the user's keyboard selection.
              const index = enabled.findIndex((candidate) => candidate.id === item.id);
              return (
                <div
                  key={item.id}
                  id={index >= 0 ? `${menuId}-item-${index}` : undefined}
                  role="menuitem"
                  aria-disabled={item.disabled || undefined}
                  data-active={index === resolvedActiveIndex && !item.disabled ? "" : undefined}
                  data-tone={item.tone}
                  className="hjm-context-menu__item hjm-selection-row"
                  onMouseMove={(event) => { if (index >= 0 && pointedAt(event, `${menuId}-item-${index}`)) setActiveIndex(index); }}
                  onClick={() => {
                    if (item.disabled) return;
                    onAction(item.id as Key);
                    setAnchor(null);
                    returnFocusRef.current?.focus();
                  }}
                >
                  {/* An empty slot keeps the labels on one line when only some items have a glyph. */}
                  {shown.items.some(({ icon }) => Boolean(icon)) ? <span className="hjm-context-menu__icon" aria-hidden="true">{item.icon}</span> : null}
                  <span className="hjm-context-menu__label">{item.label}</span>
                  {item.shortcut ? <kbd className="hjm-context-menu__shortcut">{item.shortcut}</kbd> : null}
                </div>
              );
            })}
          </div>
        </AnchoredPortal>
      ) : null}
    </div>
  );
}

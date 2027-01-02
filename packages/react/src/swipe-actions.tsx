"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Ellipsis } from "lucide";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { glyph, opacity } from "@hjmds/design-contracts/foundations";
import {
  resolveSwipeActionsTileTone,
  swipeActionsRecipe,
  validateActions,
  type RowAction,
  type SwipeActionsRowSurface,
} from "@hjmds/design-contracts/components/swipe-actions";
import { Button, IconButton } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Text } from "./layout.js";

export type { SwipeActionsRowSurface };

export type SwipeActionsProps = {
  children: ReactNode; label: string; actions: readonly RowAction[]; busy?: boolean;
  onAction(id: string): void | Promise<void>; onError(error: unknown): void;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  /**
   * Name of a row-end more button. Given, the actions fold behind it like the app's row (2026-12-08 HJM extension
   * design 2 §2); omitted, the row keeps the always-visible button row under it.
   */
  actionsLabel?: string;
  /** With `actionsLabel`, give all three to keep one row open across a list; omitted, each row opens on its own. */
  rowId?: string; openRowId?: string | null; onOpenRowChange?(id: string | null): void;
  /** With `actionsLabel`: the surface the row sits on, painted under the row. Default `"canvas"`. */
  rowSurface?: SwipeActionsRowSurface;
};

/**
 * Row actions. Without `actionsLabel` the actions stay a button row under the row: making `actionsLabel` required
 * would break every current caller, so the folded row is opt-in until the user orders the next major, when
 * `actionsLabel` becomes required and the always-visible row goes. The Web has no drag: a pointer drag would compete
 * with text selection and horizontal scroll, and the more button does the same thing.
 */
export function SwipeActions(props: SwipeActionsProps) {
  validateActions(props.actions);
  const controlled = [props.rowId !== undefined, props.openRowId !== undefined, props.onOpenRowChange !== undefined];
  if (controlled.some(Boolean) && !controlled.every(Boolean)) {
    throw new TypeError("SwipeActions takes rowId, openRowId and onOpenRowChange together or none of them");
  }
  if (props.actionsLabel !== undefined && !props.actionsLabel.trim()) throw new TypeError("SwipeActions actionsLabel must not be empty");
  return props.actionsLabel === undefined ? <ActionRow {...props} /> : <FoldedRow {...props} actionsLabel={props.actionsLabel} />;
}

/**
 * One action at a time, and `after` when it finishes. The row can leave while its action is pending: the action removed
 * it, or an index-keyed list gave this instance another rowId. That finish must not close or unlock whichever row now
 * holds the instance, so `leave` gets the departed rowId at that moment instead (the Native row's generation; 2026-12-13
 * device QA: an undo restoring the same id drew it open).
 */
function useRun(props: SwipeActionsProps, after: () => void, leave: (rowId: string | undefined) => void = () => undefined) {
  const pending = useRef(false);
  const generation = useMemo(() => ({}), [props.rowId]);
  const activeGeneration = useRef<object | null>(generation);
  const release = useRef(leave); release.current = leave;
  useLayoutEffect(() => {
    activeGeneration.current = generation;
    pending.current = false;
    const rowId = props.rowId;
    return () => {
      activeGeneration.current = null;
      if (pending.current) release.current(rowId);
    };
  }, [generation]);
  return async function run(action: RowAction) {
    if (props.busy || pending.current || action.disabled) return;
    pending.current = true;
    try { await props.onAction(action.id); } catch (error) { props.onError(error); } finally {
      if (activeGeneration.current === generation) { pending.current = false; after(); }
    }
  };
}

/** Desktop exposes the same actions directly; no hidden swipe-only functionality. */
function ActionRow(props: SwipeActionsProps) {
  const { children, label, actions, busy, layoutStyle } = props;
  const run = useRun(props, () => undefined);
  return <div role="group" aria-label={label} aria-busy={busy} style={layoutStyle}>
    {children}<div style={{ display: "flex", gap: "var(--hjm-space-xs)", flexWrap: "wrap" }}>
      {actions.map(action => <Button key={action.id} tone={action.intent === "danger" ? "danger" : "ghost"}
        disabled={Boolean(busy || action.disabled)} onClick={() => void run(action)}>{action.label}</Button>)}
    </div>
  </div>;
}

function FoldedRow(props: SwipeActionsProps & Readonly<{ actionsLabel: string }>) {
  const { children, label, actions, busy, layoutStyle, actionsLabel } = props;
  const [ownOpen, setOwnOpen] = useState(false);
  const open = props.rowId !== undefined ? props.openRowId === props.rowId : ownOpen;
  const groupId = useId();
  const more = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const latest = useRef(props); latest.current = props;
  const setOpen = (next: boolean) => {
    const current = latest.current;
    if (current.rowId !== undefined) current.onOpenRowChange?.(next ? current.rowId : null);
    else setOwnOpen(next);
  };
  const close = () => {
    // The group is hidden on close; focus inside it would be lost, so it returns to the more button.
    const focusInside = group.current?.contains(document.activeElement) === true;
    const current = latest.current;
    if (current.rowId === undefined) setOwnOpen(false);
    else if (current.openRowId === current.rowId) current.onOpenRowChange?.(null);
    if (focusInside) more.current?.focus();
  };
  // A row that left mid-action: release the list's open row if it still names that row. `latest` holds the last props
  // a removed row saw, or the new render's (the list's current openRowId) when the instance took another rowId.
  const run = useRun(props, close, (rowId) => {
    const current = latest.current;
    if (rowId !== undefined && current.openRowId === rowId) current.onOpenRowChange?.(null);
  });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || !open || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    more.current?.focus();
  };
  const rowSurface = props.rowSurface ?? swipeActionsRecipe.defaults.rowSurface;
  const tile = swipeActionsRecipe.tile;
  return <div aria-busy={busy} onKeyDown={onKeyDown}
    style={{ ...layoutStyle, display: "flex", alignItems: "stretch", background: colorReferenceCss(swipeActionsRecipe.rowSurfaces[rowSurface]) }}>
    <div style={{ flex: "1 1 auto", minWidth: 0 }}>{children}</div>
    <div style={{ display: "flex", alignItems: "center" }}>
      <IconButton ref={more} label={actionsLabel} edge="end" tone={swipeActionsRecipe.more.tone} size={swipeActionsRecipe.more.size}
        aria-expanded={open} aria-controls={groupId} onClick={() => setOpen(!open)}>
        <LucideGlyph node={Ellipsis} size={glyph[iconButtonRecipe.sizes[swipeActionsRecipe.more.size].glyph]} />
      </IconButton>
    </div>
    <div ref={group} id={groupId} role="group" aria-label={label} hidden={!open}
      style={{ display: open ? "flex" : "none", alignItems: "stretch", maxWidth: `${swipeActionsRecipe.maxPanelRatio * 100}%` }}>
      {actions.map(action => {
        const tone = resolveSwipeActionsTileTone(action.intent);
        const disabled = Boolean(busy || action.disabled);
        return <button key={action.id} type="button" className="hjm-swipe-actions__tile" disabled={disabled} onClick={() => void run(action)}
          style={{
            flex: "0 1 auto", minWidth: tile.minWidth, paddingInline: tile.paddingHorizontal, border: 0, borderRadius: 0, margin: 0,
            background: colorReferenceCss(tone.background), color: colorReferenceCss(tone.content), cursor: disabled ? "default" : "pointer",
            opacity: disabled ? opacity.disabled : 1, overflow: "hidden",
          }}>
          <Text variant={tile.textVariant} color="inherit" style={{ display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{action.label}</Text>
        </button>;
      })}
    </div>
  </div>;
}

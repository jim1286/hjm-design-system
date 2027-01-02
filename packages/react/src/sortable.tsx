"use client";

import { control, easing } from "@hjmds/design-contracts/foundations";
import { sortableRecipe } from "@hjmds/design-contracts/components/sortable";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useMemo, type ReactNode } from "react";
import { Accessibility, Feedback, type DragStartEvent, type DragEndEvent } from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable, isSortable } from "@dnd-kit/react/sortable";
import { reorderIntent, validateItems, type SortableItem, type SortableLabels, type ReorderIntent } from "@hjmds/design-contracts/components/interaction-adapters";
import { Button, IconButton } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { useHjmTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { GripVertical } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { listenForEscape } from "./internal/escape.js";

export type SortableCollectionProps = {
  items: readonly SortableItem[]; label: string; labels: SortableLabels;
  renderItem(item: SortableItem): ReactNode;
  onCommit(intent: ReorderIntent): void; onCancel?(): void; disabled?: boolean;
  /** Canonical layout-only placement on the list (DragDropProvider has no box of its own). */
  layoutStyle?: HjmCompositionStyleProp;
};
const curve = `cubic-bezier(${easing.standard.join(", ")})`;
const drop = { duration: sortableRecipe.drop, easing: curve };
function Row({ item, index, children, disabled, reduced, labels, move, count }: {
  item: SortableItem; index: number; children: ReactNode; disabled: boolean; reduced: boolean;
  labels: SortableLabels; move(to: number): void; count: number;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.id, index, disabled: disabled || item.disabled === true,
    transition: reduced ? null : { duration: sortableRecipe.shift, easing: curve } });
  // One row: [handle | item | move]. The move pair is a tool, so it is two named icon buttons side by side at the trailing
  // edge, one row high (stacked, they made every row 112 tall, 2027-01-02); the old text buttons on their own line made every item take three lines (2026-10-17 review).
  // dnd-kit owns the transition and transform of the row it drags, so the lift is on a box inside it.
  const lift = reduced ? {} : { scale: isDragging ? sortableRecipe.liftedScale : "none", transition: `scale ${isDragging ? sortableRecipe.pickUp : sortableRecipe.drop}ms ${curve}` };
  return <li ref={ref} data-item-id={item.id}><div style={{ ...lift, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto", alignItems: "center", gap: "var(--hjm-space-sm)", paddingBlock: "var(--hjm-space-xs)" }}>
    <Button ref={handleRef} tone="ghost" type="button" disabled={disabled || item.disabled} aria-label={labels.handle(item)}
      style={{ minWidth: control.minTouchTarget, minHeight: control.minTouchTarget, touchAction: "none", cursor: "grab" }}><LucideGlyph node={GripVertical} /></Button>
    <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</div>
    <div style={{ display: "flex", flexDirection: "row", gap: "var(--hjm-space-xs)" }}>
      <IconButton tone="ghost" data-sortable-move="previous" label={labels.previous(item)} disabled={disabled || item.disabled || index === 0} onClick={() => move(index - 1)}><Icon name="chevronUp" /></IconButton>
      <IconButton tone="ghost" edge="end" data-sortable-move="next" label={labels.next(item)} disabled={disabled || item.disabled || index === count - 1} onClick={() => move(index + 1)}><Icon name="chevronDown" /></IconButton>
    </div>
  </div></li>;
}
/** Small controlled collections only; persistence and rollback belong to the host. */
export function SortableCollection(props: SortableCollectionProps) {
  validateItems(props.items);
  if (!props.label.trim()) throw new TypeError("SortableCollection needs a label");
  const { environment } = useHjmTheme();
  const [announcement, setAnnouncement] = useState("");
  const latest = useRef(props); latest.current = props;
  const accessibility = useMemo(() => Accessibility.configure({
    screenReaderInstructions: { draggable: props.labels.instructions },
    announcements: {
      dragstart: ({ operation }: DragStartEvent) => {
        const item = latest.current.items.find(i => i.id === operation.source?.id);
        return item ? latest.current.labels.dragStart(item) : undefined;
      },
      dragend: ({ canceled }: DragEndEvent) => canceled ? latest.current.labels.dragCancel : undefined,
      // HJM emits the accepted controlled position, never raw upstream IDs.
      dragover: () => undefined, dragmove: () => undefined,
    },
  }), [props.labels.instructions]);
  const dropAnimation = environment.reducedMotion ? null : drop;
  const plugins = useCallback((defaults: readonly unknown[]) => defaults.map(plugin => plugin === Accessibility ? accessibility : plugin === Feedback ? Feedback.configure({ dropAnimation }) : plugin),
    // A fresh function every render made the provider reassign manager.plugins on each render (2026-09-30 review).
    [accessibility, dropAnimation]) as unknown as NonNullable<Parameters<typeof DragDropProvider>[0]["plugins"]>;
  const list = useRef<HTMLUListElement>(null);
  // Moving a row re-parents its DOM node, and an edge move disables the pressed button: both dropped focus to
  // <body> after a keyboard reorder. Refocus the moved row once the host has accepted the new order.
  const refocus = useRef<{ id: string; direction: "previous" | "next" } | null>(null);
  const snapshot = useRef("");
  const signature = JSON.stringify(props.items);
  useLayoutEffect(() => {
    const pending = refocus.current;
    if (!pending) return;
    const row = list.current?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(pending.id)}"]`);
    if (!row) return;
    refocus.current = null;
    // Query by role: the item content may hold its own buttons (TaskList's delete action) between handle and moves.
    const handle = row.querySelector<HTMLButtonElement>("button");
    const previous = row.querySelector<HTMLButtonElement>('[data-sortable-move="previous"]');
    const next = row.querySelector<HTMLButtonElement>('[data-sortable-move="next"]');
    const preferred = pending.direction === "previous" ? previous : next;
    const fallback = pending.direction === "previous" ? next : previous;
    (preferred && !preferred.disabled ? preferred : fallback && !fallback.disabled ? fallback : handle)?.focus();
    // Announce only once the controlled order reflects the move, never a proposed position.
    const index = props.items.findIndex(item => item.id === pending.id);
    if (index >= 0) setAnnouncement(props.labels.position(props.items[index]!, index + 1, props.items.length));
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  const commit = (id: string, to: number, source: ReorderIntent["source"]) => {
    if (props.disabled) return;
    const intent = reorderIntent(props.items, id, to, source);
    if (!intent) {
      // A rejected drag (fixed row in range, same index) must still end the host's drag session.
      if (source === "drag") props.onCancel?.();
      return;
    }
    if (source === "keyboard") refocus.current = { id, direction: intent.toIndex < intent.fromIndex ? "previous" : "next" };
    else refocus.current = { id, direction: "next" };
    props.onCommit(intent);
  };
  // A pointer drag is cancelled by the sensor's own listeners, which a dialog around the list would come before: the key
  // may start at the body (Safari does not focus a pressed handle).
  const releaseEscape = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => releaseEscape.current?.(), []);
  return <DragDropProvider plugins={plugins} onDragStart={() => {
    snapshot.current = signature;
    releaseEscape.current?.();
    releaseEscape.current = listenForEscape({ kind: "popup", claims: () => true, contains: () => true });
  }} onDragEnd={event => {
    releaseEscape.current?.();
    if (event.canceled || snapshot.current !== signature) { props.onCancel?.(); return; }
    const source = event.operation.source;
    if (source && isSortable(source)) commit(String(source.id), source.index, "drag");
  }}>
    <ul ref={list} aria-label={props.label} style={{ listStyle: "none", margin: 0, padding: 0, ...props.layoutStyle }}>
      {props.items.map((item, index) => <Row key={item.id} item={item} index={index} count={props.items.length}
        disabled={props.disabled ?? false} reduced={environment.reducedMotion} labels={props.labels}
        move={to => commit(item.id, to, "keyboard")}>{props.renderItem(item)}</Row>)}
    </ul>
    <span role="status" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{announcement}</span>
  </DragDropProvider>;
}

"use client";

import { listMotionRecipe, resolveListMotionChange } from "@hjmds/design-contracts/components/list-motion";
import { easing } from "@hjmds/design-contracts/foundations";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, type FocusEvent, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTheme } from "./provider.js";

/** `box` is measured, `body` moves: a row in motion still reports its real place. */
type Row = Readonly<{ box: HTMLElement; body: HTMLElement }>;
type Place = Readonly<{ left: number; top: number; width: number; height: number }>;
const RowsContext = createContext<Map<string, Row> | null>(null);

const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const curve = (name: keyof typeof easing) => `cubic-bezier(${easing[name].join(", ")})`;

export type ListMotionProps = Readonly<{
  /** Row ids in display order, the same ids the `ListMotionRow`s carry. */
  ids: readonly string[];
  /** A List (or other column) whose rows are wrapped in `ListMotionRow`. */
  children: ReactNode;
  motion?: "system" | "none";
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Slides the rows of a short list to their new places after one row is added, removed or moved. Data changes at once; only
 * the picture follows, so a click during the motion acts on the real rows.
 */
export function ListMotion({ ids, children, motion = "system", layoutStyle }: ListMotionProps) {
  const { environment } = useHjmTheme();
  const rows = useRef(new Map<string, Row>()).current;
  const frame = useRef<HTMLDivElement>(null);
  const places = useRef<Readonly<{ rows: ReadonlyMap<string, Place>; height: number }>>({ rows: new Map(), height: 0 });
  const previous = useRef(ids);
  const focused = useRef<Readonly<{ id: string; index: number }> | null>(null);
  const settle = useRef<() => void>(() => {});

  const measure = () => {
    const origin = frame.current!.getBoundingClientRect();
    return {
      height: origin.height,
      rows: new Map([...rows].map(([id, { box }]) => {
        const { left, top, width, height } = box.getBoundingClientRect();
        return [id, { left: left - origin.left, top: top - origin.top, width, height }] as const;
      })),
    };
  };

  useLayoutEffect(() => {
    const host = frame.current!;
    const change = resolveListMotionChange(previous.current, ids);
    const before = places.current;
    previous.current = ids;
    const removed = change.kind === "remove" ? rows.get(change.id) : undefined;
    for (const id of [...rows.keys()]) if (!ids.includes(id)) rows.delete(id);
    // A new change ends the previous removal, whose held height would be measured as the list's own.
    settle.current();
    const after = measure();
    places.current = after;
    if (change.kind === "remove" && focused.current?.id === change.id && (document.activeElement === document.body || document.activeElement === null)) {
      // The pressed delete button went with its row; keyboard users continue on the same control of the row that took its place.
      const next = rows.get(ids[Math.min(change.index, ids.length - 1)] ?? "");
      const controls = next ? [...next.box.querySelectorAll<HTMLElement>(focusable)] : [];
      controls[Math.min(focused.current.index, controls.length - 1)]?.focus();
    }
    if (change.kind === "none" || motion === "none" || environment.reducedMotion || document.hidden || typeof host.animate !== "function") return;
    const { move, insert, remove } = listMotionRecipe;
    const delay = change.kind === "remove" ? remove.closeDelay : 0;
    for (const [id, place] of after.rows) {
      const body = rows.get(id)!.body;
      const from = before.rows.get(id);
      if (change.kind === "insert" && change.id === id) {
        body.animate([{ opacity: 0, transform: `translateY(${insert.distance}px)` }, { opacity: 1, transform: "translateY(0)" }], { duration: insert.duration, easing: curve(insert.easing) });
      } else if (from && Math.abs(from.top - place.top) >= 1) {
        // Added to whatever is still running, so a second change continues from where the row is on screen.
        body.animate([{ transform: `translateY(${from.top - place.top}px)` }, { transform: "translateY(0)" }], { duration: move.duration, delay, fill: "backwards", easing: curve(move.easing), composite: "add" });
      }
    }
    const place = change.kind === "remove" ? before.rows.get(change.id) : undefined;
    if (!removed || !place) return;
    const ghost = removed.box.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    ghost.dataset.leaving = "";
    // A copy must not answer to the row's id, label target or radio group.
    for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>("[id], [name]")]) { node.removeAttribute("id"); node.removeAttribute("name"); }
    Object.assign(ghost.style, { position: "absolute", left: `${place.left}px`, top: `${place.top}px`, width: `${place.width}px`, height: `${place.height}px`, margin: "0", pointerEvents: "none" });
    host.append(ghost);
    const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: remove.duration, easing: curve(remove.easing), fill: "forwards" });
    // Hold the old height until the rows have closed the gap, or the last row would slide over what follows the list.
    const hold = host.animate([{ minHeight: `${before.height}px` }, { minHeight: `${after.height}px` }], { duration: move.duration, delay, fill: "backwards", easing: curve(move.easing) });
    const finish = () => { settle.current = () => {}; hold.cancel(); fade.cancel(); ghost.remove(); };
    settle.current = finish;
    hold.onfinish = finish;
  }, [ids.join("\u0000")]);

  useEffect(() => {
    // A row that grows by itself (a long name saved) changes the frame; later distances start from the measured places.
    const observer = new ResizeObserver(() => { places.current = measure(); });
    observer.observe(frame.current!);
    return () => { observer.disconnect(); settle.current(); };
  }, []);

  const track = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    const entry = [...rows].find(([, { box }]) => box.contains(target));
    focused.current = entry ? { id: entry[0], index: [...entry[1].box.querySelectorAll(focusable)].indexOf(target) } : null;
  };
  return (
    <div ref={frame} className="hjm-list-motion" style={layoutStyle} onFocusCapture={track} onBlurCapture={() => { focused.current = null; }}>
      <RowsContext.Provider value={rows}>{children}</RowsContext.Provider>
    </div>
  );
}

export type ListMotionRowProps = Readonly<{ id: string; children: ReactNode }>;

export function ListMotionRow({ id, children }: ListMotionRowProps) {
  const rows = useContext(RowsContext);
  if (rows === null) throw new TypeError("ListMotionRow must render inside ListMotion");
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // Not removed on unmount: ListMotion copies the leaving row's element and then drops the entry itself.
  useLayoutEffect(() => { rows.set(id, { box: box.current!, body: body.current! }); }, [rows, id]);
  return <div ref={box}><div ref={body}>{children}</div></div>;
}

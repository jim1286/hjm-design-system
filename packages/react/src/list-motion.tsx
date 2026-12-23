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
  const moving = useRef(new Set<Animation>()).current;
  const holds = useRef(new Set<Animation>()).current;

  const measure = () => {
    const origin = frame.current!.getBoundingClientRect();
    return {
      height: origin.height,
      rows: new Map([...rows].map(([id, { box, body }]) => {
        const { left, top, width } = box.getBoundingClientRect();
        // The last row's box also carries the held height; the body is the row itself.
        return [id, { left: left - origin.left, top: top - origin.top, width, height: body.getBoundingClientRect().height }] as const;
      })),
    };
  };
  const run = (group: Set<Animation>, animation: Animation) => {
    group.add(animation);
    animation.onfinish = () => { group.delete(animation); };
  };
  const stop = () => {
    settle.current();
    for (const group of [moving, holds]) { for (const animation of group) animation.cancel(); group.clear(); }
  };

  useLayoutEffect(() => {
    const host = frame.current!;
    const change = resolveListMotionChange(previous.current, ids);
    const before = places.current;
    previous.current = ids;
    const removed = change.kind === "remove" ? rows.get(change.id) : undefined;
    for (const id of [...rows.keys()]) if (!ids.includes(id)) rows.delete(id);
    // Only one leaving copy is shown; the rows and the held height of an earlier change run on under the new one.
    settle.current();
    const animates = change.kind !== "none" && motion !== "none" && !environment.reducedMotion && !document.hidden && typeof host.animate === "function";
    if (!animates) stop();
    // The height is held under whichever row is last now, before measuring: left where it was, it would push the rows that
    // moved below it. The row that held it may also just have left.
    const last = rows.get(ids.at(-1) ?? "")?.box;
    if (last) for (const hold of holds) (hold.effect as KeyframeEffect).target = last;
    const after = measure();
    places.current = after;
    if (change.kind === "remove" && focused.current?.id === change.id && (document.activeElement === document.body || document.activeElement === null)) {
      // The pressed delete button went with its row; keyboard users continue on the same control of the row that took its place.
      const next = rows.get(ids[Math.min(change.index, ids.length - 1)] ?? "");
      const controls = next ? [...next.box.querySelectorAll<HTMLElement>(focusable)] : [];
      controls[Math.min(focused.current.index, controls.length - 1)]?.focus();
    }
    if (!animates) return;
    const { move, insert, remove } = listMotionRecipe;
    const delay = change.kind === "remove" ? remove.closeDelay : 0;
    for (const [id, place] of after.rows) {
      const body = rows.get(id)!.body;
      const from = before.rows.get(id);
      if (change.kind === "insert" && change.id === id) {
        run(moving, body.animate([{ opacity: 0, transform: `translateY(${insert.distance}px)` }, { opacity: 1, transform: "translateY(0)" }], { duration: insert.duration, easing: curve(insert.easing) }));
      } else if (from && Math.abs(from.top - place.top) >= 1) {
        // Added to whatever is still running, so a second change continues from where the row is on screen.
        run(moving, body.animate([{ transform: `translateY(${from.top - place.top}px)` }, { transform: "translateY(0)" }], { duration: move.duration, delay, fill: "backwards", easing: curve(move.easing), composite: "add" }));
      }
    }
    const place = change.kind === "remove" ? before.rows.get(change.id) : undefined;
    if (change.kind !== "remove" || !removed || !place) return;
    const ghost = removed.box.cloneNode(true) as HTMLElement;
    ghost.inert = true;
    ghost.setAttribute("aria-hidden", "true");
    ghost.dataset.leaving = "";
    // A copy must not answer to the row's id, label target or radio group.
    for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>("[id], [name]")]) { node.removeAttribute("id"); node.removeAttribute("name"); }
    Object.assign(ghost.style, { position: "absolute", left: `${place.left}px`, top: `${place.top}px`, width: `${place.width}px`, height: `${place.height}px`, margin: "0", pointerEvents: "none" });
    host.append(ghost);
    // The clone has none of the row's running animations, so they move over to it: the copy goes on from where the row was
    // on screen, not from its place in the layout. A row still fading in stops there and fades out from that opacity.
    const copy = ghost.firstElementChild as HTMLElement;
    const carried = [...moving].filter((animation) => (animation.effect as KeyframeEffect).target === removed.body);
    for (const animation of carried) {
      const effect = animation.effect as KeyframeEffect;
      effect.target = copy;
      if (effect.composite === "replace") animation.pause();
    }
    const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: remove.duration, easing: curve(remove.easing), fill: "forwards" });
    const drop = () => {
      settle.current = () => {};
      for (const animation of [...carried, fade]) { moving.delete(animation); animation.cancel(); }
      ghost.remove();
    };
    settle.current = drop;
    fade.onfinish = drop;
    const timing = { duration: move.duration, delay, fill: "backwards", easing: curve(move.easing) } as const;
    if (!last) {
      // Nothing is left to hold the height inside the list, so its frame gives up all it showed.
      run(holds, host.animate([{ minHeight: `${before.height}px` }, { minHeight: `${after.height}px` }], timing));
      return;
    }
    // Hold the old height until the rows have closed the gap, inside the last row: a card clips to its own height, so held
    // around the list it cut off the last row, which still stood below the shrunken card. Each removal adds its own part.
    const following = before.rows.get(ids[change.index] ?? ""), preceding = before.rows.get(ids[change.index - 1] ?? "");
    const amount = following ? following.top - place.top : preceding ? place.top + place.height - preceding.top - preceding.height : 0;
    if (amount > 0) run(holds, last.animate([{ paddingBottom: `${amount}px` }, { paddingBottom: "0px" }], { ...timing, composite: "add" }));
    // An emptied list starts from the height on screen, held parts included.
    places.current = { rows: after.rows, height: host.getBoundingClientRect().height };
  }, [ids.join("\u0000")]);

  useEffect(() => {
    // A row that grows by itself (a long name saved) changes the frame; later distances start from the measured places.
    const observer = new ResizeObserver(() => { places.current = measure(); });
    observer.observe(frame.current!);
    return () => { observer.disconnect(); stop(); };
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

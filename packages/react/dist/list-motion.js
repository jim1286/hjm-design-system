"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { listMotionRecipe, resolveListMotionChange, resolveListMotionCrossing, resolveListMotionLines, resolveListMotionMoved } from "@hjmds/design-contracts/components/list-motion";
import { easing } from "@hjmds/design-contracts/foundations";
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { useHjmTheme } from "./provider.js";
const RowsContext = createContext(null);
const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const target = (animation) => animation.effect.target;
/** The List item around a row draws the separator above it as `::before`. */
const itemOf = (row) => row?.box.parentElement?.matches(".hjm-list__item") ? row.box.parentElement : null;
/** Fades are filters, not `opacity`: added filters multiply, so a second one goes on from the ink on screen. */
const ink = (offset, opacity) => ({ offset, filter: `opacity(${opacity})` });
const curve = (name) => `cubic-bezier(${easing[name].join(", ")})`;
/**
 * Slides the rows of a short list to their new places after one row is added, removed or moved. Data changes at once; only
 * the picture follows, so a click during the motion acts on the real rows.
 */
export function ListMotion({ ids, children, motion = "system", layoutStyle }) {
    const { environment } = useHjmTheme();
    const rows = useRef(new Map()).current;
    const frame = useRef(null);
    const places = useRef({ rows: new Map(), height: 0 });
    const previous = useRef(ids);
    const focused = useRef(null);
    const settle = useRef(() => { });
    const moving = useRef(new Set()).current;
    const holds = useRef(new Set()).current;
    const lines = useRef(new Set()).current;
    /** The row last pressed or focused: it tells which of two swapped neighbours was moved. */
    const handled = useRef(null);
    const raised = useRef(null);
    const measure = () => {
        const origin = frame.current.getBoundingClientRect();
        return {
            height: origin.height,
            rows: new Map([...rows].map(([id, { box, body }]) => {
                const { left, top, width } = box.getBoundingClientRect();
                // The last row's box also carries the held height; the body is the row itself.
                return [id, { left: left - origin.left, top: top - origin.top, width, height: body.getBoundingClientRect().height }];
            })),
        };
    };
    const mark = () => {
        const bodies = new Set([...moving].map(target));
        if (bodies.size === 0)
            raised.current = null;
        frame.current?.toggleAttribute("data-moving", bodies.size > 0);
        for (const [id, { body }] of rows) {
            if (bodies.has(body))
                body.dataset.moving = id === raised.current ? "raised" : "";
            else
                delete body.dataset.moving;
        }
    };
    const run = (group, animation) => {
        group.add(animation);
        animation.onfinish = () => { group.delete(animation); mark(); };
    };
    const stop = () => {
        settle.current();
        for (const group of [moving, holds, lines]) {
            for (const animation of group)
                animation.cancel();
            group.clear();
        }
        mark();
    };
    useLayoutEffect(() => {
        const host = frame.current;
        const change = resolveListMotionChange(previous.current, ids);
        const before = places.current, order = previous.current;
        const items = order.map((id) => itemOf(rows.get(id)));
        previous.current = ids;
        const removed = change.kind === "remove" ? rows.get(change.id) : undefined;
        for (const id of [...rows.keys()])
            if (!ids.includes(id))
                rows.delete(id);
        // Only one leaving copy is shown; the rows and the held height of an earlier change run on under the new one.
        settle.current();
        const animates = change.kind !== "none" && motion !== "none" && !environment.reducedMotion && !document.hidden && typeof host.animate === "function";
        if (!animates)
            stop();
        // The height is held under whichever row is last now, before measuring: left where it was, it would push the rows that
        // moved below it. The row that held it may also just have left.
        const last = rows.get(ids.at(-1) ?? "")?.box;
        if (last)
            for (const hold of holds)
                hold.effect.target = last;
        const after = measure();
        places.current = after;
        if (change.kind === "remove" && focused.current?.id === change.id && (document.activeElement === document.body || document.activeElement === null)) {
            // The pressed delete button went with its row; keyboard users continue on the same control of the row that took its place.
            const next = rows.get(ids[Math.min(change.index, ids.length - 1)] ?? "");
            const controls = next ? [...next.box.querySelectorAll(focusable)] : [];
            controls[Math.min(focused.current.index, controls.length - 1)]?.focus();
        }
        if (!animates)
            return;
        const { move, insert, remove, passed } = listMotionRecipe;
        const timing = { duration: move.duration, delay: change.kind === "remove" ? remove.closeDelay : 0, fill: "backwards", easing: curve(move.easing), composite: "add" };
        const moved = change.kind === "move" ? resolveListMotionMoved(order, ids, handled.current) : null;
        if (change.kind === "move")
            raised.current = moved;
        const travel = (id) => ({ from: before.rows.get(id)?.top ?? after.rows.get(id).top, to: after.rows.get(id).top, height: after.rows.get(id).height });
        for (const [id, place] of after.rows) {
            const body = rows.get(id).body;
            const from = before.rows.get(id);
            if (change.kind === "insert" && change.id === id) {
                run(moving, body.animate([{ opacity: 0, transform: `translateY(${insert.distance}px)` }, { opacity: 1, transform: "translateY(0)" }], { duration: insert.duration, delay: insert.delay, fill: "backwards", easing: curve(insert.easing) }));
            }
            else if (from && Math.abs(from.top - place.top) >= 1) {
                // Added to whatever is still running, so a second change continues from where the row is on screen.
                run(moving, body.animate([{ transform: `translateY(${from.top - place.top}px)` }, { transform: "translateY(0)" }], timing));
            }
            const crossing = change.kind === "move" && id !== moved ? resolveListMotionCrossing(moved === null ? null : travel(moved), travel(id)) : null;
            if (crossing)
                run(moving, body.animate([ink(0, 1), ink(crossing[0], 1), ink(crossing[1], passed.opacity), ink(crossing[2], passed.opacity), ink(crossing[3], 1), ink(1, 1)], timing));
        }
        const plan = resolveListMotionLines(change, order, ids);
        // A line that is still moving belongs to its place in the list, which another row's item may draw now.
        for (const animation of lines) {
            const at = items.indexOf(target(animation));
            const item = itemOf(rows.get(ids[plan.findIndex((line) => line !== null && line.from === at)] ?? ""));
            if (item)
                animation.effect.target = item;
            else {
                animation.cancel();
                lines.delete(animation);
            }
        }
        plan.forEach((line, index) => {
            const id = ids[index], item = itemOf(rows.get(id));
            if (!line || !item)
                return;
            const draw = (keyframes) => run(lines, item.animate(keyframes, { ...timing, pseudoElement: "::before" }));
            const from = before.rows.get(line.from === null ? id : order[line.from]), distance = from ? from.top - after.rows.get(id).top : 0;
            if (Math.abs(distance) >= 1)
                draw([{ transform: `translateY(${distance}px)` }, { transform: "translateY(0)" }]);
            if (line.hidden)
                draw([ink(0, line.hidden[0] > 0 ? 1 : 0), ink(line.hidden[0], 0), ink(line.hidden[1], 0), ink(1, 1)]);
        });
        mark();
        const place = change.kind === "remove" ? before.rows.get(change.id) : undefined;
        if (change.kind !== "remove" || !removed || !place)
            return;
        const ghost = removed.box.cloneNode(true);
        ghost.inert = true;
        ghost.setAttribute("aria-hidden", "true");
        ghost.dataset.leaving = "";
        // A copy must not answer to the row's id, label target or radio group.
        for (const node of [ghost, ...ghost.querySelectorAll("[id], [name]")]) {
            node.removeAttribute("id");
            node.removeAttribute("name");
        }
        Object.assign(ghost.style, { position: "absolute", left: `${place.left}px`, top: `${place.top}px`, width: `${place.width}px`, height: `${place.height}px`, margin: "0", pointerEvents: "none" });
        host.append(ghost);
        // The clone has none of the row's running animations, so they move over to it: the copy goes on from where the row was
        // on screen, not from its place in the layout. A row still fading in stops there and fades out from that opacity.
        const copy = ghost.firstElementChild;
        const carried = [...moving].filter((animation) => target(animation) === removed.body);
        for (const animation of carried) {
            const effect = animation.effect;
            effect.target = copy;
            if (effect.composite === "replace" || effect.getKeyframes()[0].filter !== undefined)
                animation.pause();
        }
        const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: remove.duration, easing: curve(remove.easing), fill: "forwards" });
        const drop = () => {
            settle.current = () => { };
            for (const animation of [...carried, fade]) {
                moving.delete(animation);
                animation.cancel();
            }
            ghost.remove();
            mark();
        };
        settle.current = drop;
        fade.onfinish = drop;
        if (!last) {
            // Nothing is left to hold the height inside the list, so its frame gives up all it showed.
            run(holds, host.animate([{ minHeight: `${before.height}px` }, { minHeight: `${after.height}px` }], { ...timing, composite: "replace" }));
            return;
        }
        // Hold the old height until the rows have closed the gap, inside the last row: a card clips to its own height, so held
        // around the list it cut off the last row, which still stood below the shrunken card. Each removal adds its own part.
        const following = before.rows.get(ids[change.index] ?? ""), preceding = before.rows.get(ids[change.index - 1] ?? "");
        const amount = following ? following.top - place.top : preceding ? place.top + place.height - preceding.top - preceding.height : 0;
        if (amount > 0)
            run(holds, last.animate([{ paddingBottom: `${amount}px` }, { paddingBottom: "0px" }], timing));
        // An emptied list starts from the height on screen, held parts included.
        places.current = { rows: after.rows, height: host.getBoundingClientRect().height };
    }, [ids.join("\u0000")]);
    useEffect(() => {
        // A row that grows by itself (a long name saved) changes the frame; later distances start from the measured places.
        const observer = new ResizeObserver(() => { places.current = measure(); });
        observer.observe(frame.current);
        return () => { observer.disconnect(); stop(); };
    }, []);
    const entryAt = (node) => [...rows].find(([, { box }]) => box.contains(node));
    const track = (event) => {
        const entry = entryAt(event.target);
        if (entry)
            handled.current = entry[0];
        focused.current = entry ? { id: entry[0], index: [...entry[1].box.querySelectorAll(focusable)].indexOf(event.target) } : null;
    };
    return (_jsx("div", { ref: frame, className: "hjm-list-motion", style: layoutStyle, onPointerDownCapture: (event) => { handled.current = entryAt(event.target)?.[0] ?? handled.current; }, onFocusCapture: track, onBlurCapture: () => { focused.current = null; }, children: _jsx(RowsContext.Provider, { value: rows, children: children }) }));
}
export function ListMotionRow({ id, children }) {
    const rows = useContext(RowsContext);
    if (rows === null)
        throw new TypeError("ListMotionRow must render inside ListMotion");
    const box = useRef(null);
    const body = useRef(null);
    // Not removed on unmount: ListMotion copies the leaving row's element and then drops the entry itself.
    useLayoutEffect(() => { rows.set(id, { box: box.current, body: body.current }); }, [rows, id]);
    return _jsx("div", { ref: box, children: _jsx("div", { ref: body, className: "hjm-list-motion__row", children: children }) });
}
//# sourceMappingURL=list-motion.js.map
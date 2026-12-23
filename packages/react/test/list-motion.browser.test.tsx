import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { listMotionRecipe } from "@hjmds/design-contracts/components/list-motion";
import { IconButton } from "../src/actions.js";
import { List } from "../src/advanced-display.js";
import { ListRow } from "../src/display.js";
import { ListMotion, ListMotionRow } from "../src/list-motion.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "343px"; document.body.append(host); root = createRoot(host);
  await act(async () => root.render(<HjmProvider reducedMotion={false}><Rows /></HjmProvider>));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

let setRows: (rows: readonly string[]) => void = () => {};
let shown: readonly string[] = [];
function Rows() {
  const [rows, set] = useState<readonly string[]>(["a", "b", "c", "d"]);
  setRows = set; shown = rows;
  return <ListMotion ids={rows}><List label="이름">{rows.map((id) => <ListMotionRow key={id} id={id}>
    <ListRow title={id} trailingAction={<IconButton label={`remove-${id}`} tone="ghost" onClick={() => set((current) => current.filter((item) => item !== id))}><i /></IconButton>} />
  </ListMotionRow>)}</List></ListMotion>;
}
const button = (id: string) => host.querySelector<HTMLElement>(`.hjm-list [aria-label="remove-${id}"]`)!;
/** Puts every running motion at one moment. */
const at = (time: number) => { for (const animation of host.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = time; } };
const under = (id: string) => {
  const { left, top, width, height } = button(id).getBoundingClientRect();
  return document.elementFromPoint(left + width / 2, top + height / 2)?.closest("button")?.getAttribute("aria-label") ?? null;
};
const { move, remove } = listMotionRecipe;

it("presses the button that is seen, at every moment after a row leaves", async () => {
  await act(async () => button("b").click());
  const seen = [0, 60, 120, 140, 160, 180, 200, 240, 319].map((time) => { at(time); return [time, under("c"), under("d")]; });
  expect(seen).toEqual(seen.map(([time]) => [time, "remove-c", "remove-d"]));
  at(60);
  const { left, top, width, height } = button("c").getBoundingClientRect();
  await act(async () => (document.elementFromPoint(left + width / 2, top + height / 2) as HTMLElement).click());
  expect(shown).toEqual(["a", "d"]);
});

const body = (id: string) => button(id).closest<HTMLElement>(".hjm-list-motion__row")!;
const inkOf = (style: CSSStyleDeclaration) => [...style.filter.matchAll(/opacity\(([\d.]+)\)/g)].reduce((ink, [, value]) => ink * Number(value), 1);
const line = (id: string) => {
  const item = body(id).closest(".hjm-list__item")!, style = getComputedStyle(item, "::before");
  const y = style.transform === "none" ? 0 : new DOMMatrix(style.transform).m42;
  return { shown: style.content !== "none", y: item.getBoundingClientRect().top + y, ink: inkOf(style) };
};
/** Lines that can be seen while they run through the title of a row that can be read. */
const crossed = () => shown.slice(1).flatMap((id) => {
  const { y, ink } = line(id);
  return ink < 0.05 ? [] : shown.filter((row) => {
    const title = body(row).querySelector(".hjm-list-row__title")!.getBoundingClientRect(), middle = (title.top + title.bottom) / 2;
    return Math.abs(middle - y) < 7;
  }).map((row) => `${id} line through ${row}`);
});
const way = Array.from({ length: 41 }, (_, index) => index * 8);

it("keeps the moved row whole and on top while the ones it passes fade and come back", async () => {
  for (const [next, moved, passed] of [[["a", "c", "b", "d"], "c", ["b"]], [["d", "a", "b", "c"], "d", ["a", "b", "c"]], [["b", "c", "d", "a"], "a", ["b", "c", "d"]]] as const) {
    await act(async () => setRows(["a", "b", "c", "d"]));
    for (const animation of host.getAnimations({ subtree: true })) animation.finish();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    await act(async () => setRows(next));
    const met = new Set<string>();
    for (const time of way.filter((value) => value < move.duration)) {
      at(time);
      expect(inkOf(getComputedStyle(body(moved)))).toBe(1);
      expect(under(moved)).toBe(`remove-${moved}`);
      for (const id of passed) {
        const apart = Math.abs(body(id).getBoundingClientRect().top - body(moved).getBoundingClientRect().top);
        if (apart > 20) continue;
        met.add(id);
        expect(inkOf(getComputedStyle(body(id)))).toBeLessThan(0.3);
      }
    }
    expect([...met].sort()).toEqual([...passed].sort());
    at(0);
    for (const id of passed) expect(inkOf(getComputedStyle(body(id)))).toBe(1);
  }
});
it("takes the pressed one of two neighbours as the moved row", async () => {
  button("b").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await act(async () => setRows(["a", "c", "b", "d"]));
  expect(body("b").dataset.moving).toBe("raised");
  expect(body("c").dataset.moving).toBe("");
  await act(async () => new Promise((resolve) => setTimeout(resolve, move.duration + 100)));
  // At rest nothing is lifted, so the separator is drawn over a pressed row's fill as in any other List.
  expect(host.querySelector("[data-moving]")).toBeNull();
});
it("never runs a line through a row's text and rests with every line where a List has it", async () => {
  const rest = shown.slice(1).map((id) => line(id).y);
  for (const next of [["a", "c", "b", "d"], ["b", "a", "c", "d"], ["d", "a", "b", "c"], ["b", "c", "d", "a"], ["d", "c", "b", "a"], ["b", "c", "d"], ["a", "c", "d"], ["a", "b", "c"], ["a", "x", "b", "c", "d"], ["x", "a", "b", "c", "d"], ["a", "b", "c", "d", "x"]]) {
    await act(async () => setRows(["a", "b", "c", "d"]));
    for (const animation of host.getAnimations({ subtree: true })) animation.finish();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    await act(async () => setRows(next));
    for (const time of way) { at(time); expect([next.join(""), time, crossed()]).toEqual([next.join(""), time, []]); }
    for (const animation of host.getAnimations({ subtree: true })) animation.finish();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(next.slice(1, 4).map((id) => [line(id).shown, line(id).ink, Math.round(line(id).y)])).toEqual(rest.slice(0, next.length - 1).map((y) => [true, 1, Math.round(y)]));
  }
});
it("goes on with the ink and the lines on screen when a second change comes on the way", async () => {
  const look = () => shown.map((id, index) => ({ id, top: Math.round(body(id).getBoundingClientRect().top), ink: Math.round(inkOf(getComputedStyle(body(id))) * 100), line: index > 0 ? [Math.round(line(id).y), Math.round(line(id).ink * 100)] : null }));
  const change = async (next: readonly string[]) => {
    const seen = look();
    await act(async () => setRows(next));
    for (const animation of host.getAnimations({ subtree: true })) if (animation.playState !== "paused") { animation.pause(); animation.currentTime = 0; }
    return [seen, look()] as const;
  };
  await act(async () => setRows(["a", "c", "b", "d"]));
  at(60);
  const [seen, then] = await change(["a", "c", "d", "b"]);
  expect(seen.find(({ id }) => id === "b")!.ink).toBeLessThan(40);
  expect([...then].sort((a, b) => a.id.localeCompare(b.id)).map(({ id, top, ink }) => [id, top, ink])).toEqual([...seen].sort((a, b) => a.id.localeCompare(b.id)).map(({ id, top, ink }) => [id, top, ink]));
  // The lines belong to the places, whichever row draws them now.
  expect(then.map((row) => row.line)).toEqual(seen.map((row) => row.line));
});

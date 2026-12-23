import { act, createRef, StrictMode, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { HjmProvider } from "../src/provider.js";
import { SortableCollection } from "../src/sortable.js";
import { SwipeActions } from "../src/swipe-actions.js";
import { ContentTransition, TextTransition } from "../src/content-transition.js";
import { CarouselMotion } from "../src/carousel-motion.js";
import { Celebration } from "../src/celebration.js";
const items = [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }];
const labels = { instructions: "이동 안내", dragStart: (i: { label: string }) => `${i.label} 이동 시작`, dragCancel: "이동 취소", handle: (i: { label: string }) => `Move ${i.label}`, previous: () => "Previous", next: () => "Next", position: (i: { label: string }, p: number) => `${i.label} ${p}` };
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined; let host: HTMLDivElement;
afterEach(async () => { if (root) await act(() => root!.unmount()); root = undefined; host?.remove(); vi.restoreAllMocks(); });
async function render(child: ReactNode, reduced = true) {
  if (!root) { host = document.createElement("div"); document.body.append(host); root = createRoot(host); }
  await act(() => root!.render(<StrictMode><HjmProvider reducedMotion={reduced}>{child}</HjmProvider></StrictMode>));
}
it("reorders via visible buttons and keeps ID order controlled", async () => {
  function Demo() {
    const [data, setData] = useState(items);
    return <SortableCollection items={data} label="Items" labels={labels} renderItem={i => i.label}
      onCommit={e => setData(e.orderedIds.map(id => items.find(i => i.id === id)!))} />;
  }
  await render(<Demo />);
  await act(() => // Move buttons are icon-only; the accessible name carries the label.
    [...host.querySelectorAll("button")].find(b => b.getAttribute("aria-label") === "Next")!.click());
  expect([...host.querySelectorAll("li")].map(li => li.dataset.itemId)).toEqual(["b", "a"]);
  expect(host.querySelector('[role="status"]')?.textContent).toBe("Alpha 2");
});
it("prevents duplicate pending row actions and reports rejection", async () => {
  let reject!: (e: Error) => void;
  const action = vi.fn(() => new Promise<void>((_resolve, no) => { reject = no; })); const error = vi.fn();
  await render(<SwipeActions label="Row" actions={[{ id: "save", label: "Save" }, { id: "delete", label: "Delete", disabled: true }]} onAction={action} onError={error}>Record</SwipeActions>);
  await act(() => { host.querySelector("button")!.click(); host.querySelector("button")!.click(); });
  expect(action).toHaveBeenCalledExactlyOnceWith("save");
  expect(host.querySelectorAll("button")[1]!.disabled).toBe(true);
  await act(async () => { reject(new Error("offline")); });
  expect(error).toHaveBeenCalledOnce();
});
// Design 2 §2 (2026-12-08): actionsLabel folds the actions behind a row-end more button; without it the row is unchanged.
it("keeps the always-visible action row when no actionsLabel is given", async () => {
  await render(<SwipeActions label="Row" actions={[{ id: "archive", label: "Archive" }, { id: "delete", label: "Delete", intent: "danger" }]} onAction={() => {}} onError={() => {}}>Record</SwipeActions>);
  expect(host.querySelectorAll('[role="group"]')).toHaveLength(1);
  expect(host.querySelector('[role="group"]')!.getAttribute("aria-label")).toBe("Row");
  expect([...host.querySelectorAll("button")].map(button => button.textContent)).toEqual(["Archive", "Delete"]);
  expect(host.querySelector("[aria-expanded]")).toBeNull();
});
it("folds the actions behind one more button, opens them, and closes on Escape with focus back on the button", async () => {
  const action = vi.fn();
  await render(<SwipeActions label="Row" actionsLabel="More" actions={[{ id: "archive", label: "Archive" }, { id: "delete", label: "Delete", intent: "danger" }]} onAction={action} onError={() => {}}>Record</SwipeActions>);
  const more = host.querySelector<HTMLButtonElement>('button[aria-label="More"]')!;
  const group = host.querySelector<HTMLElement>('[role="group"]')!;
  expect(host.querySelectorAll('button[aria-label="More"]')).toHaveLength(1);
  expect(more.getAttribute("aria-expanded")).toBe("false");
  expect(more.getAttribute("aria-controls")).toBe(group.id);
  expect(group.getAttribute("aria-label")).toBe("Row");
  expect(group.hidden).toBe(true);
  await act(() => more.click());
  expect(more.getAttribute("aria-expanded")).toBe("true");
  expect(group.hidden).toBe(false);
  const tiles = [...group.querySelectorAll("button")];
  expect(tiles.map(tile => tile.textContent)).toEqual(["Archive", "Delete"]);
  tiles[1]!.focus();
  await act(() => tiles[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(group.hidden).toBe(true);
  expect(document.activeElement).toBe(more);
  expect(action).not.toHaveBeenCalled();
});
it("keeps one folded row open across a list when the open row is controlled", async () => {
  function List() {
    const [openRow, setOpenRow] = useState<string | null>(null);
    return <>{["a", "b"].map(id => <SwipeActions key={id} rowId={id} openRowId={openRow} onOpenRowChange={setOpenRow} label={`Row ${id}`} actionsLabel={`More ${id}`}
      actions={[{ id: "archive", label: "Archive" }]} onAction={() => {}} onError={() => {}}>{id}</SwipeActions>)}</>;
  }
  await render(<List />);
  await act(() => host.querySelector<HTMLButtonElement>('button[aria-label="More a"]')!.click());
  await act(() => host.querySelector<HTMLButtonElement>('button[aria-label="More b"]')!.click());
  expect(host.querySelector('button[aria-label="More a"]')!.getAttribute("aria-expanded")).toBe("false");
  expect(host.querySelector('button[aria-label="More b"]')!.getAttribute("aria-expanded")).toBe("true");
});
// 2026-12-13 device QA: a row whose own action removed it must not stay open (an undo restoring the id drew it open), and
// the late finish must not close a row the person opened meanwhile.
it("releases a folded row its own action removed and leaves a row opened meanwhile open", async () => {
  let remove!: () => void; let finish!: () => void; let setRows!: (ids: string[]) => void; let openRowId: string | null = null;
  function List() {
    const [ids, setIds] = useState(["a", "b"]);
    const [openRow, setOpenRow] = useState<string | null>(null);
    setRows = setIds; openRowId = openRow;
    return <>{ids.map(id => <SwipeActions key={id} rowId={id} openRowId={openRow} onOpenRowChange={setOpenRow} label={`Row ${id}`} actionsLabel={`More ${id}`}
      actions={[{ id: "delete", label: `Delete ${id}` }]} onError={() => {}}
      onAction={() => new Promise<void>(resolve => { remove = () => setIds(previous => previous.filter(other => other !== id)); finish = resolve; })}>{id}</SwipeActions>)}</>;
  }
  const more = (id: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="More ${id}"]`)!;
  const tile = (label: string) => [...host.querySelectorAll("button")].find(button => button.textContent === label)!;
  await render(<List />);
  await act(() => more("a").click());
  await act(() => tile("Delete a").click());
  await act(() => remove());
  expect(openRowId).toBeNull();
  await act(async () => { finish(); });
  await act(() => setRows(["a", "b"]));
  expect(more("a").getAttribute("aria-expanded")).toBe("false");
  await act(() => more("a").click());
  await act(() => tile("Delete a").click());
  await act(() => remove());
  await act(() => more("b").click());
  await act(async () => { finish(); });
  expect(more("b").getAttribute("aria-expanded")).toBe("true");
});
it("renders only the current interactive panel and preserves whole graphemes", async () => {
  await render(<ContentTransition stateKey="a"><input aria-label="Old" /></ContentTransition>, false);
  await render(<ContentTransition stateKey="b"><input aria-label="New" /></ContentTransition>, false);
  expect(host.querySelectorAll("input")).toHaveLength(1);
  expect(host.querySelector("input")!.getAttribute("aria-label")).toBe("New");
  await render(<TextTransition text="가족 👨‍👩‍👧‍👦 é" />);
  expect(host.textContent).toBe("가족 👨‍👩‍👧‍👦 é");
});
it("restores focus to the host destination when replacing focused content", async () => {
  const destination = createRef<HTMLHeadingElement>();
  await render(<ContentTransition stateKey="a" focusTarget={destination}><input aria-label="Draft" /></ContentTransition>);
  host.querySelector("input")!.focus();
  await render(<ContentTransition stateKey="b" focusTarget={destination}><h2 ref={destination} tabIndex={-1}>Saved</h2></ContentTransition>);
  expect(document.activeElement).toBe(destination.current);
});
it("keeps carousel navigation explicit and inactive slides inert", async () => {
  function Demo() {
    const [key, setKey] = useState("a");
    return <CarouselMotion slides={items} currentKey={key} onCurrentKeyChange={setKey} label="Places" previousLabel="Previous" nextLabel="Next" renderSlide={i => <button>{i.label}</button>} />;
  }
  await render(<Demo />);
  expect(host.querySelector('[aria-label="Beta"]')?.hasAttribute("inert")).toBe(true);
  await act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Next"]')!.click());
  expect(host.querySelector('[aria-label="Alpha"]')?.hasAttribute("inert")).toBe(true);
  expect(host.querySelector('button[aria-label="Next"]')!.getAttribute("aria-disabled")).toBe("true");
});
it("consumes reduced-motion events once even under Strict Mode and rerenders", async () => {
  const complete = vi.fn();
  await render(<Celebration eventId="one" onComplete={complete} />);
  expect(complete).toHaveBeenCalledOnce();
  await render(<Celebration eventId="one" preset="milestone" onComplete={complete} />);
  expect(complete).toHaveBeenCalledOnce();
  await render(<Celebration eventId="two" onComplete={complete} />);
  expect(complete).toHaveBeenCalledTimes(2);
});

it("pages a counter carousel without giving inactive pictures focus", async () => {
  function Album() {
    const [key, setKey] = useState("a");
    return <CarouselMotion slides={items} currentKey={key} onCurrentKeyChange={setKey} navigation="counter"
      label="Photos" previousLabel="Previous photo" nextLabel="Next photo" renderSlide={item => <button>{item.label}</button>} />;
  }
  await render(<Album />);
  const previous = host.querySelector<HTMLButtonElement>('button[aria-label="Previous photo"]')!;
  const next = host.querySelector<HTMLButtonElement>('button[aria-label="Next photo"]')!;
  expect(previous.getAttribute("aria-disabled")).toBe("true");
  expect(host.textContent).toContain("1/2");
  next.focus();
  await act(() => next.click());
  expect(host.textContent).toContain("2/2");
  expect(next.getAttribute("aria-disabled")).toBe("true");
  // The press that reached the end keeps its focus.
  expect(document.activeElement).toBe(next);
  await act(() => next.click());
  expect(host.textContent).toContain("2/2");
  expect(host.querySelector('[aria-label="Alpha"]')?.hasAttribute("inert")).toBe(true);
  await act(() => previous.click());
  expect(previous.getAttribute("aria-disabled")).toBe("true");
});

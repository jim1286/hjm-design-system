import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { page, userEvent } from "vitest/browser";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { calendarRecipe, createCalendarMonthCells } from "@hjmds/design-contracts/components/calendar";
import { Accordion, List } from "../src/advanced-display.js";
import { Calendar } from "../src/calendar.js";
import { Collapsible } from "../src/collapsible.js";
import { Card, ListRow } from "../src/display.js";
import { Combobox } from "../src/advanced-forms.js";
import { NumberField } from "../src/number-field.js";
import { Dialog, Menu, Sheet } from "../src/overlays.js";
import { Popover } from "../src/popover.js";
import { CommentThreadRow } from "../src/screen-flows.js";
import { HjmProvider } from "../src/provider.js";
import { ScreenLayout } from "../src/screens.js";
import "../src/styles.css";
import { expectLeaving, movesOf, phasesOf, settled } from "./overlay-motion-helpers.js";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const pause = (ms: number) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });

type Render = (open: boolean, setOpen: (open: boolean) => void) => ReactNode;
const modal: readonly (readonly [string, string, Render])[] = [
  ["Dialog", ".hjm-dialog", (open, setOpen) => <Dialog open={open} onOpenChange={setOpen} title="Dialog" closeLabel="Close"><button>Inside</button></Dialog>],
  ["Sheet", ".hjm-sheet", (open, setOpen) => <Sheet open={open} onOpenChange={setOpen} title="Sheet" closeLabel="Close"><button>Inside</button></Sheet>],
];
const anchored: readonly (readonly [string, string, Render])[] = [
  ["Popover", "[data-hjm-popover-content]", (open, setOpen) => <Popover open={open} onOpenChange={setOpen} title="Popover" closeLabel="Close" trigger={<button>Trigger</button>}><button>Inside</button></Popover>],
  ["Menu", ".hjm-menu__content", (open, setOpen) => <Menu open={open} onOpenChange={setOpen} label="Menu" trigger={<button>Trigger</button>} items={[{ id: "a", label: "Inside", textValue: "Inside" }]} />],
];

for (const [name, selector, render] of [...modal, ...anchored]) {
  it(`${name}: closing leaves focus, the accessibility tree and hit testing at once, then unmounts`, async () => {
    let set: (open: boolean) => void = () => {};
    const under = vi.fn();
    function Demo() { const [open, setOpen] = useState(false); set = setOpen; return <HjmProvider reducedMotion={false}><button id="under" onClick={under} style={{ position: "fixed", inset: 0 }}>Under</button>{render(open, setOpen)}</HjmProvider>; }
    await act(async () => root.render(<Demo />));
    const under_ = document.querySelector<HTMLButtonElement>("#under")!;
    await act(async () => { under_.focus(); set(true); });
    const surface = document.querySelector<HTMLElement>(selector)!;
    await act(async () => { await settled(surface); });
    const inside = surface.getBoundingClientRect();
    const point = [inside.left + inside.width / 2, inside.top + inside.height / 2] as const;
    expect(surface.contains(document.elementFromPoint(...point))).toBe(true);
    await act(async () => set(false));
    expect(document.querySelector(selector)).toBe(surface);
    expectLeaving(surface);
    expect(surface.contains(document.activeElement)).toBe(false);
    // The exit is only a picture: the page under it already takes the click.
    const hit = document.elementFromPoint(...point)!;
    expect(surface.contains(hit)).toBe(false);
    expect(hit.id === "under" || hit.textContent === "Trigger").toBe(true);
    expect(page.getByRole("button", { name: "Inside" }).query()).toBeNull();
    await expect.poll(() => document.querySelector(selector)).toBeNull();
  });

  it(`${name}: opened and closed quickly, only the last request is left`, async () => {
    let set: (open: boolean) => void = () => {};
    function Demo() { const [open, setOpen] = useState(false); set = setOpen; return <HjmProvider reducedMotion={false}>{render(open, setOpen)}</HjmProvider>; }
    await act(async () => root.render(<Demo />));
    for (const next of [true, false, true, false, true]) { await act(async () => set(next)); await pause(30); }
    const surface = document.querySelector<HTMLElement>(selector)!;
    await act(async () => { await settled(surface); });
    await pause(30);
    expect(surface.isConnected && !surface.inert && !surface.hasAttribute("aria-hidden")).toBe(true);
    expect(phasesOf(surface)).toHaveLength(0);
    expect(getComputedStyle(surface).opacity).toBe("1");
    for (const next of [false, true, false]) { await act(async () => set(next)); await pause(30); }
    await expect.poll(() => document.querySelector(selector)).toBeNull();
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it(`${name}: reduced motion only fades`, async () => {
    let set: (open: boolean) => void = () => {};
    function Demo() { const [open, setOpen] = useState(false); set = setOpen; return <HjmProvider reducedMotion>{render(open, setOpen)}</HjmProvider>; }
    await act(async () => root.render(<Demo />));
    await act(async () => set(true));
    const surface = document.querySelector<HTMLElement>(selector)!;
    expect(movesOf(surface)).toHaveLength(0);
    for (const animation of phasesOf(surface)) expect(Number(animation.effect!.getComputedTiming().duration)).toBeLessThanOrEqual(120);
    await act(async () => set(false));
    expect(movesOf(surface)).toHaveLength(0);
    await expect.poll(() => document.querySelector(selector)).toBeNull();
  });
}

it("starts at rest when a key opened it", async () => {
  function Demo() { const [open, setOpen] = useState(false); return <HjmProvider reducedMotion={false}><button onClick={() => setOpen(true)}>Open</button><Dialog open={open} onOpenChange={setOpen} title="Dialog" closeLabel="Close">Body</Dialog></HjmProvider>; }
  await act(async () => root.render(<Demo />));
  await act(async () => host.querySelector("button")!.focus());
  await act(async () => userEvent.keyboard("{Enter}"));
  expect(phasesOf(document.querySelector(".hjm-dialog")!)).toHaveLength(0);
  await act(async () => userEvent.keyboard("{Escape}"));
  expect(document.querySelector(".hjm-dialog")).toBeNull();
});

const drag = async (target: Element, points: readonly number[], step = 16) => {
  const fire = (type: string, y: number) => act(async () => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", isPrimary: true, button: type === "pointermove" ? -1 : 0, buttons: type === "pointerup" ? 0 : 1, clientX: 100, clientY: y })); });
  await fire("pointerdown", points[0]!);
  for (const y of points.slice(1)) { await pause(step); await fire("pointermove", y); }
  return { up: () => fire("pointerup", points.at(-1)!) };
};

it("Sheet follows the finger with its scrim, resists upwards, and returns when the owner keeps it open", async () => {
  const refuse = vi.fn();
  await act(async () => root.render(<HjmProvider reducedMotion={false}><Sheet open onOpenChange={refuse} title="Sheet" closeLabel="Close"><div style={{ height: 300 }}>Body</div></Sheet></HjmProvider>));
  const sheet = document.querySelector<HTMLElement>(".hjm-sheet")!;
  const scrim = document.querySelector<HTMLElement>(".hjm-overlay")!;
  await act(async () => { await settled(sheet); await settled(scrim); });
  const full = getComputedStyle(scrim).backgroundColor;
  const handle = sheet.querySelector<HTMLElement>(".hjm-sheet__handle")!;
  const shift = () => new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;

  const up = await drag(handle, [200, 180, 100]);
  expect(shift()).toBeLessThan(0);
  expect(shift()).toBeGreaterThan(-60);
  await up.up();
  await expect.poll(shift).toBe(0);
  expect(refuse).not.toHaveBeenCalled();

  const down = await drag(handle, [200, 230, 360]);
  expect(shift()).toBeGreaterThan(120);
  expect(getComputedStyle(scrim).backgroundColor).not.toBe(full);
  await down.up();
  expect(refuse).toHaveBeenCalledTimes(1);
  await expect.poll(shift).toBe(0);
  await expect.poll(() => getComputedStyle(scrim).backgroundColor).toBe(full);
  expect(sheet.hasAttribute("data-dragging")).toBe(false);
});

it("Collapsible and Accordion fold their height, hidden from assistive tech from the first frame", async () => {
  await act(async () => root.render(<HjmProvider reducedMotion={false}>
    <Collapsible trigger="More" defaultOpen><p style={{ height: 100 }}>Copy</p></Collapsible>
    <Accordion items={[{ id: "a", title: "First", panel: <p style={{ height: 100, margin: 0 }}>Panel</p> }]} />
  </HjmProvider>));
  const [more, first] = [...host.querySelectorAll("button")];
  const region = host.querySelector<HTMLElement>(".hjm-collapsible__content")!;
  const frame = region.closest<HTMLElement>(".hjm-disclosure")!;
  const height = frame.offsetHeight;
  await act(async () => more!.click());
  expect(more!.getAttribute("aria-expanded")).toBe("false");
  expect(frame.inert).toBe(true);
  await pause(50);
  expect(frame.offsetHeight).toBeGreaterThan(0);
  expect(frame.offsetHeight).toBeLessThan(height);
  await act(async () => more!.click());
  expect(frame.inert).toBe(false);
  await expect.poll(() => frame.offsetHeight).toBe(height);
  await act(async () => more!.click());
  await expect.poll(() => host.querySelector(".hjm-collapsible__content")).toBeNull();

  const panel = host.querySelector<HTMLElement>(".hjm-accordion__panel")!;
  expect(panel.hidden).toBe(true);
  await act(async () => first!.click());
  expect(panel.hidden).toBe(false);
  await expect.poll(() => panel.offsetHeight === panel.closest<HTMLElement>(".hjm-disclosure")!.offsetHeight).toBe(true);
  await act(async () => first!.click());
  await expect.poll(() => panel.hidden).toBe(true);
});

it("reduced motion opens and closes a disclosure at once", async () => {
  await act(async () => root.render(<HjmProvider reducedMotion><Collapsible trigger="More"><p>Copy</p></Collapsible></HjmProvider>));
  await act(async () => host.querySelector("button")!.click());
  expect(host.querySelector(".hjm-disclosure")!.getAnimations()).toHaveLength(0);
  await act(async () => host.querySelector("button")!.click());
  expect(host.querySelector(".hjm-collapsible__content")).toBeNull();
});

it("shows a loading shape only when the wait is worth it, and then long enough to read", async () => {
  const render = (loading: boolean) => act(async () => root.render(<HjmProvider reducedMotion={false}><ScreenLayout title="Feed" state={loading ? { kind: "loading", title: "Loading" } : { kind: "ready" }} loadingPlaceholder={<i id="shape">Shape</i>}><p id="content">Content</p></ScreenLayout></HjmProvider>));
  await render(true);
  const status = host.querySelector<HTMLElement>(".hjm-loading-placeholder")!;
  expect(getComputedStyle(status).opacity).toBe("0");
  expect(status.getAttribute("aria-label")).toBe("Loading");
  await render(false);
  expect(host.querySelector("#content")).not.toBeNull();
  expect(host.querySelector("#shape")).toBeNull();

  await render(true);
  await pause(260);
  await render(false);
  expect(host.querySelector("#shape")).not.toBeNull();
  expect(host.querySelector("#content")).toBeNull();
  await expect.poll(() => host.querySelector("#content")).not.toBeNull();
  await expect.poll(() => host.querySelector("#shape")).toBeNull();
});

it("NumberField repeats while a stepper is held and does not step once more on release", async () => {
  const change = vi.fn();
  await act(async () => root.render(<HjmProvider><NumberField label="Count" min={0} max={100} defaultValue={0} onValueChange={change} decrementLabel="Less" incrementLabel="More" /></HjmProvider>));
  const more = host.querySelector<HTMLButtonElement>('[aria-label="More"]')!;
  const press = (type: string) => act(async () => { more.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1 })); });
  await press("pointerdown"); await press("pointerup"); await act(async () => more.click());
  expect(change).toHaveBeenLastCalledWith(1);
  // Outside act: each step renders before the next, as in a page.
  await press("pointerdown"); await expect.poll(() => change.mock.calls.at(-1)![0], { timeout: 3000 }).toBeGreaterThan(4); await press("pointerup");
  const held = change.mock.calls.at(-1)![0] as number;
  expect(held).toBeGreaterThan(2);
  // The release of a pointer clicks with `detail` 1; `click()` has 0, which is a keyboard press and steps (83dfcdce).
  await act(async () => more.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  expect(change.mock.calls.at(-1)![0]).toBe(held);
  await pause(200);
  expect(change.mock.calls.at(-1)![0]).toBe(held);
});

it("Calendar fills a phone column and marks days without growing their row", async () => {
  await page.viewport(390, 844);
  const cells = Array.from({ length: 14 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}` }));
  await act(async () => root.render(<HjmProvider><div style={{ width: 358 }}><Calendar descriptor={{ grid: { cells, weekdayLabels: ["S", "M", "T", "W", "T", "F", "S"], todayDate: "2026-09-02" }, monthLabel: "September", defaultSelectedDate: "2026-09-03" }}
    composeAccessibleName={({ date }) => date} isMarked={date => date === "2026-09-03" || date === "2026-09-04"} /></div></HjmProvider>));
  const calendar = host.querySelector<HTMLElement>(".hjm-calendar")!;
  expect(calendar.getBoundingClientRect().width).toBe(358);
  const day = (value: string) => host.querySelector<HTMLElement>(`[data-date="2026-09-${value}"]`)!;
  expect(day("07").getBoundingClientRect().right).toBeCloseTo(calendar.getBoundingClientRect().right, 0);
  const weeks = [...host.querySelectorAll<HTMLElement>(".hjm-calendar__week")].slice(1).map(week => week.offsetHeight);
  expect(weeks[0]).toBe(weeks[1]);
  const marker = day("04").querySelector<HTMLElement>(".hjm-calendar__marker")!.getBoundingClientRect();
  const label = day("04").querySelector<HTMLElement>(".hjm-calendar__day-label")!.getBoundingClientRect();
  expect([marker.width, marker.height]).toEqual([4, 4]);
  // 4 under the number's 22px line, and inside the date circle.
  expect(marker.top - (label.top + label.height / 2 + parseFloat(getComputedStyle(day("04").querySelector(".hjm-calendar__day-label")!).lineHeight) / 2)).toBeCloseTo(calendarRecipe.day.marker.gap, 0);
  expect(marker.bottom).toBeLessThanOrEqual(label.bottom);
  const color = (value: string) => getComputedStyle(day(value).querySelector(".hjm-calendar__marker")!).backgroundColor;
  expect(color("03")).not.toBe(getComputedStyle(day("03").querySelector(".hjm-calendar__day-label")!).backgroundColor);
  expect(color("03")).not.toBe(color("04"));
});

it("Combobox opens its list on the field's own edges with menu rows", async () => {
  await act(async () => root.render(<HjmProvider><div style={{ width: 324, margin: 40 }}><Combobox label="City" emptyMessage="None" loadingMessage="Loading" selectionRequiredMessage="Pick one" items={[{ value: "a", label: "Seoul" }, { value: "b", label: "Busan" }]} defaultOpen /></div></HjmProvider>));
  const control = host.querySelector(".hjm-combobox__control")!;
  if (!document.querySelector(".hjm-combobox__listbox")) await act(async () => { host.querySelector("input")!.focus(); await userEvent.keyboard("{ArrowDown}"); });
  const list = document.querySelector<HTMLElement>(".hjm-combobox__listbox")!;
  await act(async () => { await settled(list); });
  const [field, popup] = [control.getBoundingClientRect(), list.getBoundingClientRect()];
  expect(popup.left).toBeCloseTo(field.left, 0);
  expect(popup.width).toBeCloseTo(field.width, 0);
  expect(list.querySelector<HTMLElement>(".hjm-combobox__option")!.offsetHeight).toBe(48);
});

it("a List inside a Card has no second frame, and no card has both a line and a shadow", async () => {
  await act(async () => root.render(<HjmProvider theme="light"><Card title="Card"><List label="Inside"><ListRow title="Row" /></List></Card><List label="Alone"><ListRow title="Row" /></List><Card tone="raised" title="Raised">Body</Card></HjmProvider>));
  const [inside, alone] = [...host.querySelectorAll<HTMLElement>(".hjm-list")];
  expect(getComputedStyle(inside!).borderTopWidth).toBe("0px");
  expect(getComputedStyle(alone!).borderTopWidth).toBe("1px");
  for (const card of host.querySelectorAll<HTMLElement>(".hjm-card")) {
    const { boxShadow, borderTopWidth, borderTopColor } = getComputedStyle(card);
    const lined = borderTopWidth !== "0px" && !/rgba\(.*, 0\)$/.test(borderTopColor);
    expect(boxShadow !== "none" && lined).toBe(false);
  }
});

it("centres the day's circle, overlaps edge rows with the card, and lets hearts end every comment row", async () => {
  const cells = createCalendarMonthCells("2026-09", { outsideMonth: "blank" });
  const item = { parentId: null, author: "서연", body: "글", timeLabel: "방금", likeIcon: "♡", likeLabel: "좋아요", likeCountLabel: "3" };
  await act(async () => root.render(<HjmProvider theme="light"><div style={{ width: 360 }}>
    <Calendar descriptor={{ grid: { todayDate: "2026-09-16", weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"], cells }, monthLabel: "9월", focusedMonth: "2026-09", onFocusedMonthChange: () => {}, selectedDate: null, onSelectionChange: () => {} }} composeAccessibleName={(day) => day.date} />
    <Card padding="md"><List label="행"><ListRow title="하나" /><ListRow title="둘" /></List></Card>
    <Card title="제목" padding="md"><List label="제목 아래"><ListRow title="하나" /></List></Card>
    <CommentThreadRow item={{ ...item, id: "a" }} onLike={() => {}} onReply={() => {}} replyLabel="답글" />
    <CommentThreadRow item={{ ...item, id: "b" }} onLike={() => {}} onReply={() => {}} replyLabel="답글" commentMenu={{ label: () => "더보기", items: () => [{ id: "report", label: "신고" }], onAction: () => {} }} />
  </div></HjmProvider>));
  const box = (node: Element) => node.getBoundingClientRect();
  const day = host.querySelector(".hjm-calendar__day")!, circle = day.querySelector(".hjm-calendar__day-label")!;
  expect(box(circle).height).toBe(calendarRecipe.sizes.medium.indicatorDiameter);
  expect(box(circle).top - box(day).top).toBeCloseTo(box(day).bottom - box(circle).bottom, 0);
  const [card, titled] = [...host.querySelectorAll(".hjm-card")] as [Element, Element];
  const rows = [...card.querySelectorAll(".hjm-list-row")];
  // 16 of the card and 12 of the row share the same space: 4 is left outside the row, and the target keeps its height.
  expect(box(rows[0]!).top - box(card).top).toBeCloseTo(5, 0);
  expect(box(card).bottom - box(rows[1]!).bottom).toBeCloseTo(5, 0);
  expect(box(rows[0]!).height).toBeGreaterThanOrEqual(44);
  // Under the card's own header nothing overlaps at the top.
  expect(box(titled.querySelector(".hjm-list-row")!).top).toBeGreaterThan(box(titled.querySelector(".hjm-card__header")!).bottom);
  const hearts = [...host.querySelectorAll('.hjm-comment-row__like [aria-label="좋아요"]')].map(box);
  expect(hearts[0]!.right).toBeCloseTo(hearts[1]!.right, 0);
  const count = box(host.querySelector(".hjm-comment-row__like-count > *")!);
  expect(count.left + count.width / 2).toBeCloseTo(hearts[0]!.left + hearts[0]!.width / 2, 0);
});

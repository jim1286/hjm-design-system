import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Combobox } from "../src/advanced-forms.js";
import { CommandPalette } from "../src/command-palette.js";
import { ContextMenu } from "../src/context-menu.js";
import { Mentions } from "../src/mentions.js";
import { Menubar } from "../src/menubar.js";
import { Menu } from "../src/overlays.js";
import { HjmProvider } from "../src/provider.js";
import { Select } from "../src/select.js";
import { RadioGroup, SegmentedControl } from "../src/selection.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(async () => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; await page.viewport(390, 420); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); window.scrollTo(0, 0); await page.viewport(1280, 720); });

const names = Array.from({ length: 14 }, (_, index) => `Row ${index}`);
const rows = names.map(name => ({ id: name.replace(" ", ""), label: name, textValue: name }));
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
/** The page is longer than the screen, so a scroll that escapes the list shows. */
const show = async (ui: ReactNode) => { await act(async () => root.render(<HjmProvider reducedMotion><div style={{ padding: "180px 16px 1200px" }}>{ui}</div></HjmProvider>)); };
const press = async (key: string, times = 1) => { for (let index = 0; index < times; index += 1) await act(async () => { await userEvent.keyboard(`{${key}}`); }); };
/** Whole row inside the list's own padding, as at the ends of the content. */
const expectWhole = (name: string, scroller = '[role="listbox"], [role="menu"]') => {
  const row = [...document.querySelectorAll<HTMLElement>('[role="option"], [role="menuitem"]')].find(node => node.textContent!.startsWith(name))!;
  const list = row.closest<HTMLElement>(scroller)!, box = list.getBoundingClientRect(), style = getComputedStyle(list), bounds = row.getBoundingClientRect();
  expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  expect(bounds.top).toBeGreaterThanOrEqual(box.top + parseFloat(style.paddingTop) - 1);
  expect(bounds.bottom).toBeLessThanOrEqual(box.bottom - parseFloat(style.paddingBottom) + 1);
  expect(window.scrollY).toBe(0);
};

it("opens a Select on its chosen last row, whole, and follows the keys both ways without moving the page", async () => {
  await show(<Select label="Kind" placeholder="Pick" emptySelectionLabel="None" disallowEmptySelection items={rows} defaultSelectedKey="Row13" />);
  await act(async () => { document.querySelector<HTMLElement>('[role="combobox"]')!.focus({ preventScroll: true }); });
  await press("Enter"); await settle();
  expectWhole("Row 13");
  await press("ArrowUp", 9); expectWhole("Row 4");
  await press("ArrowDown", 9); expectWhole("Row 13");
  await press("Home"); expectWhole("Row 0");
});

it("does not move a Select's list under the pointer", async () => {
  await show(<Select label="Kind" placeholder="Pick" emptySelectionLabel="None" disallowEmptySelection items={rows} />);
  await act(async () => { document.querySelector<HTMLElement>('[role="combobox"]')!.click(); }); await settle();
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  list.scrollTop = 20;
  const cut = [...list.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom)!;
  await act(async () => { for (const screenX of [1, 2]) cut.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, screenX })); });
  expect(cut.hasAttribute("data-active")).toBe(true);
  expect(list.scrollTop).toBe(20);
});

it("follows the keys in a Combobox", async () => {
  await show(<Combobox label="Kind" emptyMessage="None" loadingMessage="Loading" selectionRequiredMessage="Pick one" items={rows.map(row => ({ value: row.id, label: row.label }))} />);
  await act(async () => { document.querySelector<HTMLElement>("input")!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle(); await press("End"); expectWhole("Row 13");
  await press("ArrowUp", 10); expectWhole("Row 3");
});

it("follows the keys in Mentions", async () => {
  function Example() { const [value, setValue] = useState(""); return <Mentions label="Note" value={value} onValueChange={setValue} triggers={[{ id: "person", trigger: "@" }]} candidates={rows} emptyMessage="None" listLabel="People" />; }
  await show(<Example />);
  await act(async () => { document.querySelector<HTMLElement>("textarea")!.focus({ preventScroll: true }); await userEvent.keyboard("@"); }); await settle();
  await press("ArrowUp"); expectWhole("Row 13");
  await press("ArrowUp", 8); expectWhole("Row 5");
});

it("follows the keys in a CommandPalette", async () => {
  await show(<CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }} source={{ items: rows }} query="" onQueryChange={() => {}} onActivate={() => {}} />);
  await settle(); await press("End"); expectWhole("Row 13");
  await press("ArrowUp", 10); expectWhole("Row 3");
});

it("follows the keys in a ContextMenu", async () => {
  await show(<ContextMenu accessibilityLabel="Actions" items={rows} onAction={() => {}}><p>Held</p></ContextMenu>);
  await act(async () => { document.querySelector<HTMLElement>(".hjm-context-menu-host")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 40 })); }); await settle();
  await press("End"); expectWhole("Row 13");
  await press("ArrowUp", 10); expectWhole("Row 3");
});

it("follows the keys in a Menubar panel taller than the screen", async () => {
  await show(<Menubar descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: rows }] }} onAction={() => {}} />);
  await act(async () => { document.querySelector<HTMLElement>(".hjm-menubar__label")!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle(); await press("ArrowUp"); expectWhole("Row 13");
  await press("ArrowUp", 10); expectWhole("Row 3");
});

it("follows the focus in a Menu", async () => {
  await show(<Menu label="Actions" trigger={<button type="button">Open</button>} items={rows} onAction={() => {}} />);
  await act(async () => { document.querySelector<HTMLElement>("button")!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle(); await press("End"); await settle(); expectWhole("Row 13");
});

it("opens a Menu from its trigger on the last item, whole, at its final height", async () => {
  await show(<Menu label="Actions" trigger={<button type="button">Open</button>} items={rows} onAction={() => {}} />);
  await act(async () => { document.querySelector<HTMLElement>("button")!.focus({ preventScroll: true }); });
  await press("ArrowUp"); await settle();
  expect(document.activeElement!.textContent).toBe("Row 13"); expectWhole("Row 13");
});

it.each(["ltr", "rtl"] as const)("stops a scrolling rail at the content column on both sides in %s", async direction => {
  const values = rows.map(row => ({ value: row.id, label: row.label }));
  function Example() { const [value, setValue] = useState("Row13"); return <SegmentedControl label="Place" presentation="pills" overflow="scroll" value={value} onValueChange={setValue} items={values} />; }
  await act(async () => root.render(<HjmProvider reducedMotion direction={direction}><div id="column" style={{ inlineSize: 300, marginInline: 40 }}><Example /></div></HjmProvider>));
  const column = document.getElementById("column")!.getBoundingClientRect();
  const item = (index: number) => document.querySelectorAll<HTMLElement>(".hjm-segmented__item")[index]!;
  const edges = (index: number) => { const bounds = item(index).getBoundingClientRect(); return { start: direction === "ltr" ? bounds.left - column.left : column.right - bounds.right, end: direction === "ltr" ? column.right - bounds.right : bounds.left - column.left }; };
  const choose = (index: number) => act(async () => item(index).querySelector("input")!.click());
  // Chosen from the start, one is hidden past the far edge; going back, past the near one. Neither end may overhang.
  expect(Math.abs(edges(13).end)).toBeLessThanOrEqual(1);
  await choose(5); expect(Math.abs(edges(5).start)).toBeLessThanOrEqual(1);
  await choose(9); expect(Math.abs(edges(9).end)).toBeLessThanOrEqual(1);
  await choose(0); expect(Math.abs(edges(0).start)).toBeLessThanOrEqual(1);
});

const openSelect = async (extra: object = {}) => {
  await show(<Select label="Kind" placeholder="Pick" emptySelectionLabel="None" disallowEmptySelection items={rows} {...extra} />);
  await act(async () => { document.querySelector<HTMLElement>('[role="combobox"]')!.click(); }); await settle();
  return document.querySelector<HTMLElement>('[role="listbox"]')!;
};

it("lets a moving pointer, not a resting one under a scrolled list, pick in Mentions", async () => {
  function Example() { const [value, setValue] = useState(""); return <Mentions label="Note" value={value} onValueChange={setValue} triggers={[{ id: "person", trigger: "@" }]} candidates={rows} emptyMessage="None" listLabel="People" />; }
  await show(<Example />);
  await act(async () => { document.querySelector<HTMLElement>("textarea")!.focus({ preventScroll: true }); await userEvent.keyboard("@"); }); await settle();
  const second = document.querySelectorAll<HTMLElement>('[role="option"]')[1]!;
  await act(async () => { second.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body })); });
  expect(second.hasAttribute("data-active")).toBe(false);
  // WebKit sends a move for a list scrolled under the pointer; the screen position tells that the pointer stayed.
  const move = (row: Element, screenX: number) => act(async () => { row.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, screenX })); });
  await move(document.body, 40); await move(second, 40);
  expect(second.hasAttribute("data-active")).toBe(false);
  await move(second, 41);
  expect(second.hasAttribute("data-active")).toBe(true);
});

it("keeps a list where the reader scrolled it when the screen changes height, and its scroll to itself", async () => {
  const list = await openSelect({ defaultSelectedKey: "Row0" });
  list.scrollTop = 200;
  await page.viewport(390, 380); await settle();
  expect(list.scrollTop).toBe(200);
  expect(getComputedStyle(list).overscrollBehaviorY).toBe("contain");
});

it("reopens a CommandPalette on its first command, at the top", async () => {
  const activated: string[] = [];
  const ui = (open: boolean) => <CommandPalette open={open} onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }} source={{ items: rows }} query="" onQueryChange={() => {}} onActivate={id => { activated.push(id); }} />;
  await show(ui(true)); await settle(); await press("End");
  await show(ui(false)); await settle();
  await show(ui(true)); await settle();
  expect(document.querySelector('[data-active]')!.textContent).toBe("Row 0");
  await press("Enter");
  expect(activated).toEqual(["Row0"]);
});

it("starts each Menubar menu at its own top and names the chosen item to screen readers", async () => {
  await show(<><Menubar descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: rows }, { id: "edit", label: "Edit", items: rows }] }} onAction={() => {}} /><button type="button">After</button></>);
  const labels = [...document.querySelectorAll<HTMLElement>(".hjm-menubar__label")];
  await act(async () => { labels[0]!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle();
  const panel = document.querySelector<HTMLElement>(".hjm-menubar__panel")!;
  const named = () => document.getElementById(panel.getAttribute("aria-activedescendant")!)!.textContent;
  expect(document.activeElement).toBe(panel); expect(named()).toBe("Row 0");
  await press("ArrowDown"); expect(named()).toBe("Row 1");
  await press("ArrowUp");
  panel.scrollTop = 150;
  await press("ArrowRight");
  expect(labels[1]!.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(panel);
  expect(panel.scrollTop).toBe(0);
  await press("Escape"); expect(document.activeElement).toBe(labels[1]);
  await press("ArrowDown"); await settle();
  await act(async () => { await userEvent.tab(); }); await settle();
  expect(document.activeElement!.textContent).toBe("After");
  expect(document.querySelector(".hjm-menubar__panel")).toBeNull();
});

it("gives focus back to the label when a Menubar menu is closed for it, and never takes it from elsewhere", async () => {
  const ui = (open: string | null) => <><input aria-label="Elsewhere" /><Menubar openMenuId={open} onOpenMenuIdChange={() => {}} descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: rows }, { id: "edit", label: "Edit", items: rows }] }} onAction={() => {}} /></>;
  await show(ui(null));
  const labels = [...document.querySelectorAll<HTMLElement>(".hjm-menubar__label")];
  await act(async () => { labels[1]!.focus({ preventScroll: true }); });
  await show(ui("edit")); await settle();
  expect(document.activeElement).toBe(document.querySelector(".hjm-menubar__panel"));
  await show(ui(null)); await settle();
  expect(document.activeElement).toBe(labels[1]);
  const elsewhere = document.querySelector("input")!;
  await act(async () => { elsewhere.focus({ preventScroll: true }); });
  await show(ui("file")); await settle();
  expect(document.activeElement).toBe(elsewhere);
});

const combobox = (extra: object = {}) => <Combobox label="Kind" emptyMessage="None" loadingMessage="Loading" selectionRequiredMessage="Pick one" items={rows.map(row => ({ value: row.id, label: row.label }))} {...extra} />;
const openCombobox = async () => {
  await show(combobox());
  await act(async () => { document.querySelector<HTMLElement>("input")!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle();
  return document.querySelector<HTMLElement>('[role="listbox"]')!;
};

it("reads a Combobox's new results from the top, and leaves a chosen list where it was", async () => {
  const list = await openCombobox();
  await press("End"); expect(list.scrollTop).toBeGreaterThan(0);
  await act(async () => { await userEvent.keyboard("R"); });
  expect(list.scrollTop).toBe(0);
  await press("End"); const kept = list.scrollTop;
  await act(async () => { document.querySelector<HTMLElement>('[role="option"][data-active]')!.click(); });
  if (list.isConnected) expect(list.scrollTop).toBe(kept);
});

it("reads a CommandPalette's new results from the top", async () => {
  function Example() { const [query, setQuery] = useState(""); return <CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }} source={{ sections: [{ id: "s", label: "All", items: rows }] }} query={query} onQueryChange={setQuery} onActivate={() => {}} />; }
  await show(<Example />); await settle();
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  list.scrollTop = 200;
  await act(async () => { await userEvent.keyboard("R"); }); await settle();
  expect(list.scrollTop).toBe(0);
});

it("shows the active Combobox row again when its rows return from loading", async () => {
  // Tall enough that the list keeps its side and height, so only the rows come and go.
  await page.viewport(390, 900);
  const list = await openCombobox();
  await press("End");
  await show(combobox({ loading: true })); await show(combobox());
  expect(list.isConnected).toBe(true);
  expectWhole("Row 13");
});

it("returns to the heading above the first row, and only while that row stays whole", async () => {
  await show(<CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }} source={{ sections: [{ id: "s", label: "All", items: rows }] }} query="" onQueryChange={() => {}} onActivate={() => {}} />);
  await settle(); await press("End"); await press("Home");
  expect(document.querySelector('[role="listbox"]')!.scrollTop).toBe(0);
  await show(<ContextMenu accessibilityLabel="Actions" items={rows.map((row, index) => ({ ...row, disabled: index < 11 }))} onAction={() => {}}><p>Held</p></ContextMenu>);
  await act(async () => { document.querySelector<HTMLElement>(".hjm-context-menu-host")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 40 })); }); await settle();
  await press("End"); await press("Home"); expectWhole("Row 11");
});

it.each(["text", "connected"] as const)("shows a %s rail's chosen option without `overflow`, with room for its focus ring", async presentation => {
  await act(async () => root.render(<HjmProvider reducedMotion><div id="column" style={{ inlineSize: 300, marginInline: 40 }}><SegmentedControl label="Place" presentation={presentation} defaultValue="Row13" items={rows.map(row => ({ value: row.id, label: row.label }))} /></div></HjmProvider>));
  const scroller = document.querySelector<HTMLElement>(".hjm-segmented__scroller")!, box = scroller.getBoundingClientRect(), column = document.getElementById("column")!.getBoundingClientRect();
  const items = [...document.querySelectorAll<HTMLElement>(".hjm-segmented__item")], last = items[13]!.getBoundingClientRect();
  // Where the drawn ring ends: a text option draws it on a layer as tall as itself, clear of its words.
  const ring = (item: HTMLElement) => {
    const layer = presentation === "text" ? "::before" : undefined, style = getComputedStyle(item, layer), bounds = item.getBoundingClientRect();
    expect([style.outlineStyle, style.outlineWidth]).toEqual(["solid", "2px"]);
    const reach = 2 + parseFloat(style.outlineOffset), x = reach - (layer ? parseFloat(style.left) : 0), y = reach - (layer ? parseFloat(style.top) : 0);
    expect(x - 2, "clear of the option").toBeGreaterThan(0);
    return { left: bounds.left - x, right: bounds.right + x, top: bounds.top - y, bottom: bounds.bottom + y };
  };
  const expectWholeRing = (item: HTMLElement) => { const drawn = ring(item);
    expect(drawn.left).toBeGreaterThanOrEqual(box.left - 0.1); expect(drawn.right).toBeLessThanOrEqual(box.right + 0.1);
    expect(drawn.top).toBeGreaterThanOrEqual(box.top - 0.1); expect(drawn.bottom).toBeLessThanOrEqual(box.bottom + 0.1); };
  await act(async () => { await userEvent.keyboard("{Tab}"); });
  expect(items[13]!.querySelector("input")!.matches(":focus-visible")).toBe(true);
  expectWholeRing(items[13]!);
  expect(last.right).toBeLessThanOrEqual(column.right + 1);
  // The control is no taller or wider than its line.
  expect(document.querySelector<HTMLElement>(".hjm-segmented")!.getBoundingClientRect().width).toBe(300);
  expect(document.querySelector<HTMLElement>(".hjm-segmented")!.getBoundingClientRect().height).toBeCloseTo(document.querySelector<HTMLElement>(".hjm-segmented__items")!.getBoundingClientRect().height, 0);
  await act(async () => { items[0]!.querySelector("input")!.focus(); });
  expectWholeRing(items[0]!);
  // Its words start on the column's own edge.
  if (presentation === "text") expect(items[0]!.getBoundingClientRect().left).toBeCloseTo(column.left, 0);
  // One in the middle rests with its ring whole too.
  await act(async () => { items[7]!.querySelector("input")!.focus(); });
  expectWholeRing(items[7]!);
});

type Options = { value: string; label: string }[];
const rails = {
  connected: (items: Options, value: string) => <SegmentedControl label="Place" value={value} onValueChange={() => {}} items={items} />,
  text: (items: Options, value: string) => <SegmentedControl label="Place" presentation="text" value={value} onValueChange={() => {}} items={items} />,
  pills: (items: Options, value: string) => <SegmentedControl label="Place" presentation="pills" selectionMotion="none" overflow="scroll" value={value} onValueChange={() => {}} items={items} />,
  chips: (items: Options, value: string) => <RadioGroup accessibilityLabel="Place" presentation="chips" overflow="scroll" value={value} onValueChange={() => {}} items={items} />,
};
const railOf = (kind: keyof typeof rails) => {
  const pause = () => new Promise(resolve => setTimeout(resolve, 80));
  const scroller = () => document.querySelector<HTMLElement>(".hjm-segmented__scroller, .hjm-checkbox-group__scroller")!;
  return {
    scroller,
    show: async (label: (index: number) => string, value: string, width = 300) => {
      await act(async () => root.render(<HjmProvider reducedMotion><div style={{ inlineSize: width, marginInline: 20 }}>{rails[kind](rows.map((row, index) => ({ value: row.id, label: label(index) })), value)}</div></HjmProvider>));
      await act(async () => { await pause(); });
    },
    push: async (left: number) => { await act(async () => { scroller().scrollLeft = left; await pause(); }); },
    whole: () => { const box = scroller().getBoundingClientRect(), item = scroller().querySelector('[data-state="checked"]')!.getBoundingClientRect(); return item.left >= box.left - 1 && item.right <= box.right + 1; },
  };
};
const kinds = Object.keys(rails) as (keyof typeof rails)[];

it.each(kinds)("keeps a %s rail where the reader scrolled it when the product renders new `items` of the same order", async kind => {
  const { show, scroller, push, whole } = railOf(kind);
  await show(index => `Row ${index}`, "Row13");
  expect(whole()).toBe(true);
  await push(10);
  await show(index => `Row ${index}`, "Row13");
  expect(scroller().scrollLeft).toBe(10);
  // A count that keeps changing does not take the row back either.
  for (const count of [9, 10, 128]) { await show(index => `Row ${index} (${count})`, "Row13"); expect(scroller().scrollLeft).toBe(10); }
  await show(index => `Row ${index}`, "Row7");
  expect(whole()).toBe(true);
});

it.each(kinds)("keeps a %s rail's chosen option in view when names grow or the row narrows, if it was in view", async kind => {
  const { show, scroller, whole } = railOf(kind);
  await show(index => `R${index}`, "Row2");
  expect(scroller().scrollLeft).toBe(0);
  const grown = (index: number) => index < 2 ? `Row ${index} with a much longer name` : `R${index}`;
  await show(grown, "Row2");
  expect(scroller().scrollLeft).toBeGreaterThan(0);
  expect(whole()).toBe(true);
  await show(grown, "Row2", 160);
  expect(whole()).toBe(true);
});

it.each(["ltr", "rtl"] as const)("rests an option wider than its rail on its reading start in %s", async direction => {
  const wide = [{ value: "a", label: "A" }, { value: "wide", label: "Wide ".repeat(20) }, { value: "c", label: "C" }];
  await act(async () => root.render(<HjmProvider reducedMotion direction={direction}><div style={{ inlineSize: 200, marginInline: 40 }}><SegmentedControl label="Place" presentation="pills" overflow="scroll" defaultValue="wide" items={wide} /></div></HjmProvider>));
  const box = document.querySelector<HTMLElement>(".hjm-segmented__scroller")!.getBoundingClientRect();
  const item = document.querySelectorAll<HTMLElement>(".hjm-segmented__item")[1]!;
  expect(item.getBoundingClientRect().width).toBeGreaterThan(200);
  const start = () => direction === "ltr" ? item.getBoundingClientRect().left - box.left : box.right - item.getBoundingClientRect().right;
  // No padding before it: the ring is drawn inside the pill, so the rail keeps no room for one (03531a37, 2026-12-24).
  expect(Math.abs(start())).toBeLessThanOrEqual(1);
  await act(async () => { item.querySelector("input")!.focus(); });
  expect(Math.abs(start())).toBeLessThanOrEqual(1);
});

it.each(["grouped", "bottom"] as const)("draws a %s Menu's focus ring inside its item, whose scroller would clip it", async presentation => {
  await show(<Menu label="Actions" presentation={presentation} dismissLabel="Close" trigger={<button type="button">Open</button>} items={rows} onAction={() => {}} />);
  await act(async () => { document.querySelector<HTMLElement>("button")!.focus({ preventScroll: true }); });
  await press("ArrowDown"); await settle(); await press("End");
  const style = getComputedStyle(document.activeElement!);
  expect(document.activeElement!.matches(":focus-visible")).toBe(true);
  expect(parseFloat(style.outlineOffset)).toBe(-parseFloat(style.outlineWidth));
});

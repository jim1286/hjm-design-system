import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Combobox } from "../src/advanced-forms.js";
import { CommandPalette } from "../src/command-palette.js";
import { ContextMenu } from "../src/context-menu.js";
import { Mentions } from "../src/mentions.js";
import { MorphingMenu } from "../src/menu-morph.js";
import { Menubar } from "../src/menubar.js";
import { Tabs } from "../src/navigation.js";
import { Dialog, Menu } from "../src/overlays.js";
import { HjmProvider } from "../src/provider.js";
import { Select } from "../src/select.js";
import { Slider } from "../src/slider.js";
import { Splitter } from "../src/splitter.js";
import { TagsInput } from "../src/tags-input.js";
import { Tree } from "../src/tree.js";
import { tabThroughControls } from "./tab-through-controls.js";
import "../src/styles.css";

// 2026-12-24 Web keyboard review: the rules every list, menu and slider shares, with real key presses.
let host: HTMLDivElement; let root: Root;
beforeEach(async () => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; await page.viewport(390, 420); host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); window.scrollTo(0, 0); await page.viewport(1280, 720); });

const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
const show = async (ui: ReactNode, reducedMotion = true) => { await act(async () => root.render(<HjmProvider reducedMotion={reducedMotion}><button id="before">Before</button><div>{ui}</div><button id="after">After</button><button id="end">End</button></HjmProvider>)); };
const press = async (keys: string) => { await act(async () => { await userEvent.keyboard(keys); }); };
const focus = (selector: string) => act(async () => { document.querySelector<HTMLElement>(selector)!.focus({ preventScroll: true }); });
const labelled = (...labels: string[]) => labels.map(label => ({ id: label, label, textValue: label }));
const rows = labelled(...Array.from({ length: 14 }, (_, index) => `Row ${index}`));
const marked = () => document.querySelector('[role="listbox"] [data-active], [role="menu"] [data-active]')?.textContent;

const surfaces = {
  Menu: { key: "{Enter}", ui: <Menu label="Actions" trigger={<button id="opener">Open</button>} items={rows} onAction={() => {}} /> },
  ContextMenu: { key: "{Shift>}{F10}{/Shift}", ui: <ContextMenu accessibilityLabel="Actions" items={rows} onAction={() => {}}><button id="opener">Held</button></ContextMenu> },
} as const;

it.each(["Menu", "ContextMenu"] as const)("Tab leaves an open %s for the element after its opener", async name => {
  await show(surfaces[name].ui);
  await focus("#opener"); await press(surfaces[name].key); await settle();
  expect(document.activeElement!.closest('[role="menu"]')).not.toBeNull();
  await act(async () => { await tabThroughControls(); }); await settle();
  expect(document.activeElement!.id).toBe("after");
  expect(document.querySelector('[role="menu"]')).toBeNull();
});

it.each([["Menu", false], ["Menu", true], ["ContextMenu", false], ["ContextMenu", true]] as const)("Tab from an open %s stays in order inside a Dialog (opener last: %s)", async (name, last) => {
  await show(<Dialog open onOpenChange={() => {}} title="Dialog" closeLabel="Close"><button id="first">First</button>{surfaces[name].ui}{last ? null : <button id="next">Next</button>}</Dialog>);
  await settle(); await focus("#opener"); await press(surfaces[name].key); await settle();
  await act(async () => { await tabThroughControls(); }); await settle();
  if (last) expect(document.activeElement!.getAttribute("aria-label")).toBe("Close");
  else expect(document.activeElement!.id).toBe("next");
});

it("keeps an open ContextMenu in place for a press inside it and goes back to its opener", async () => {
  await show(surfaces.ContextMenu.ui);
  await focus("#opener"); await press("{Shift>}{F10}{/Shift}"); await settle(); await press("{ArrowDown}");
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!, top = menu.style.top;
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 200, clientY: 200 });
  await act(async () => { menu.querySelectorAll('[role="menuitem"]')[2]!.dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(true);
  expect([menu.style.top, marked()]).toEqual([top, "Row 1"]);
  await press("{Escape}");
  expect(document.activeElement!.id).toBe("opener");
});

it.each(["Menu", "ContextMenu", "Menubar", "Select"] as const)("Home shows the active row of a %s again after the list was scrolled away", async name => {
  const ui = name === "Menubar" ? <Menubar descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: rows }] }} onAction={() => {}} />
    : name === "Select" ? <Select label="Kind" placeholder="Pick" emptySelectionLabel="None" disallowEmptySelection items={rows} /> : surfaces[name].ui;
  await show(ui);
  await focus(name === "Menubar" ? ".hjm-menubar__label" : name === "Select" ? '[role="combobox"]' : "#opener");
  await press(name === "ContextMenu" ? "{Shift>}{F10}{/Shift}" : "{Enter}"); await settle();
  const list = document.querySelector<HTMLElement>('[role="menu"], [role="listbox"]')!;
  list.scrollTop = 200;
  expect(list.scrollTop).toBe(200);
  await press("{Home}");
  expect([list.scrollTop, marked()]).toEqual([0, "Row 0"]);
});

it("stays on the item that still matches while a word is typed", async () => {
  const words = labelled("Cambodia", "Cameroon", "Canada");
  await show(<Menu label="Actions" trigger={<button id="opener">Open</button>} items={[...labelled("Austria"), ...words]} onAction={() => {}} />);
  await focus("#opener"); await press("{Enter}"); await settle();
  await press("ca"); expect(document.activeElement!.textContent).toBe("Cambodia");
  await settle(); await settle();
  await press("cc"); expect(document.activeElement!.textContent).toBe("Canada");
});

it("a Tree goes on to the next match when a letter is repeated", async () => {
  await show(<Tree label="Tree" composeAccessibleName={node => node.label} nodes={labelled("Cambodia", "Cameroon", "Canada")} />);
  await focus('[role="treeitem"]'); await press("cc");
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Canada");
});

it("a Menubar opens on its last item with ArrowUp and finds items by letter", async () => {
  await show(<Menubar descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: labelled("New", "Open", "Save") }] }} onAction={() => {}} />);
  await focus(".hjm-menubar__label"); await press("{ArrowUp}"); await settle();
  expect(marked()).toBe("Save");
  await press("o"); expect(marked()).toBe("Open");
});

it("entering a Menubar whose menu is already open goes to that menu", async () => {
  const onAction = vi.fn();
  await show(<Menubar defaultOpenMenuId="edit" descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: labelled("New") }, { id: "edit", label: "Edit", items: labelled("Copy", "Delete") }] }} onAction={onAction} />);
  await settle(); await focus("#before");
  await act(async () => { await tabThroughControls(); }); await settle();
  expect(document.activeElement!.getAttribute("role")).toBe("menu");
  await press("{Escape}");
  expect(document.activeElement!.textContent).toBe("Edit");
  expect(onAction).not.toHaveBeenCalled();
});

it("a MorphingMenu opened with ArrowUp starts on its last item", async () => {
  await show(<MorphingMenu label="More" items={labelled("One", "Two", "Three")} />, false);
  await settle();
  await focus('.hjm-menu-morph [role="button"]'); await press("{ArrowUp}"); await settle();
  expect(document.activeElement!.textContent).toBe("Three");
});

it("TagsInput follows the active suggestion and closes the list when the reader leaves", async () => {
  await show(<TagsInput label="Tags" composeRemoveLabel={tag => `Remove ${tag}`} suggestions={rows} suggestionsLabel="Suggestions" />);
  await focus("input"); await press("r"); await press("{ArrowUp}"); await settle();
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!, row = document.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')!;
  expect(row.textContent).toBe("Row 13");
  expect(row.getBoundingClientRect().bottom).toBeLessThanOrEqual(list.getBoundingClientRect().bottom + 1);
  await act(async () => { await userEvent.tab(); }); await settle();
  expect(document.activeElement!.id).toBe("after");
  expect(document.querySelector('[role="listbox"]')).toBeNull();
  await focus("input"); await press("o");
  expect(document.querySelector('[role="listbox"]')).not.toBeNull();
});

it("TagsInput keeps its suggestions through a press on a tag's remove button or the frame", async () => {
  const onTagsChange = vi.fn();
  await show(<TagsInput label="Tags" defaultTags={["one", "two"]} onTagsChange={onTagsChange} composeRemoveLabel={tag => `Remove ${tag}`} suggestions={rows} suggestionsLabel="Suggestions" commitKeys={["Enter", "Blur"]} />);
  const input = document.querySelector<HTMLInputElement>(".hjm-tags-input__input")!;
  const state = () => [document.activeElement === input, input.value, input.getAttribute("aria-expanded")];
  await focus(".hjm-tags-input__input"); await press("r");
  await act(async () => { await userEvent.click(document.querySelector('[aria-label="Remove one"]')!); }); await settle();
  expect(state()).toEqual([true, "r", "true"]);
  expect(onTagsChange.mock.calls).toEqual([[["two"]]]);
  await act(async () => { await userEvent.click(document.querySelector(".hjm-tags-input__frame")!, { position: { x: 3, y: 3 } }); }); await settle();
  expect(state()).toEqual([true, "r", "true"]);
});

it("TagsInput suggestions come back with the focus unless Escape closed them", async () => {
  await show(<TagsInput label="Tags" composeRemoveLabel={tag => `Remove ${tag}`} suggestions={rows} suggestionsLabel="Suggestions" />);
  const open = () => document.querySelector("input")!.getAttribute("aria-expanded");
  await focus("input"); await press("r"); await focus("#before"); expect(open()).toBe("false");
  await focus("input"); expect(open()).toBe("true");
  await press("{Escape}"); await focus("#before"); await focus("input"); expect(open()).toBe("false");
  await press("o"); expect(open()).toBe("true");
});

it("a Select compares typed capitals in its own locale", async () => {
  await show(<Select label="City" locale="tr" placeholder="Pick" emptySelectionLabel="None" disallowEmptySelection items={labelled("Ankara", "Isparta", "İstanbul", "İzmir")} />);
  await focus('[role="combobox"]');
  // Dispatched: no keyboard layout of the test browser types İ.
  const type = async (key: string) => { await act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })); }); };
  await type("I"); await settle(); expect(marked()).toBe("Isparta");
  await settle(); await type("İ"); expect(marked()).toBe("İstanbul");
  await type("İ"); expect(marked()).toBe("İzmir");
});

it("a Menu goes from one İ to the next", async () => {
  await show(<Menu label="Actions" trigger={<button id="opener">Open</button>} items={labelled("Ankara", "İstanbul", "İzmir")} onAction={() => {}} />);
  await focus("#opener"); await press("{Enter}"); await settle();
  for (const name of ["İstanbul", "İzmir", "İstanbul"]) {
    await act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "İ", bubbles: true, cancelable: true })); });
    expect(document.activeElement!.textContent).toBe(name);
  }
});

it("a Slider keeps its value under every chord on a movement key", async () => {
  const onValueChange = vi.fn();
  await show(<Slider label="Size" min={0} max={1000} defaultValue={501} onValueChange={onValueChange} onValueChangeEnd={onValueChange} />);
  await focus('input[type="range"]');
  for (const key of ["ArrowRight", "ArrowLeft", "Home", "End"]) for (const modifier of ["Alt", "Control", "Meta"]) await press(`{${modifier}>}{${key}}{/${modifier}}`);
  expect(document.querySelector<HTMLInputElement>('input[type="range"]')!.value).toBe("501");
  expect(onValueChange).not.toHaveBeenCalled();
});

it("a Combobox enters at the last option with ArrowUp and leaves Shift+Home to the text", async () => {
  await show(<Combobox label="Kind" emptyMessage="None" loadingMessage="Loading" selectionRequiredMessage="Pick one" items={["Item A", "Item B", "Item C"].map(label => ({ value: label, label }))} />);
  await focus("input"); await press("Item"); await press("{ArrowUp}");
  expect(marked()).toBe("Item C");
  await press("{Shift>}{Home}{/Shift}");
  const input = document.querySelector<HTMLInputElement>("input")!;
  expect([input.selectionStart, input.selectionEnd, marked()]).toEqual([0, 4, "Item C"]);
});

it("a CommandPalette leaves Shift+Home to the text", async () => {
  function Example() { const [query, setQuery] = useState(""); return <CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }} source={{ items: rows }} query={query} onQueryChange={setQuery} onActivate={() => {}} />; }
  await show(<Example />); await settle(); await press("Row"); await press("{ArrowDown}{Shift>}{Home}{/Shift}");
  const input = document.querySelector<HTMLInputElement>(".hjm-command-palette__search")!;
  expect([input.selectionStart, input.selectionEnd, marked()]).toEqual([0, 3, "Row 1"]);
});

it("Mentions stay closed after Escape until another mention is started", async () => {
  let clear = () => {};
  function Example() { const [value, setValue] = useState(""); clear = () => setValue(""); return <Mentions label="Note" value={value} onValueChange={setValue} triggers={[{ id: "person", trigger: "@" }]} candidates={rows} emptyMessage="None" listLabel="People" />; }
  const open = () => document.querySelector("textarea")!.getAttribute("aria-expanded");
  await show(<Example />); await focus("textarea");
  await press("@"); expect(open()).toBe("true");
  await press("{Escape}"); await press("{Shift}"); await press("a"); expect(open()).toBe("false");
  await press(" @"); expect(open()).toBe("true");
  // The owner empties the field, as after sending; the next trigger stands where the closed one stood.
  await act(async () => clear()); await press("@"); await press("{Escape}"); await act(async () => clear()); await press("@");
  expect(open()).toBe("true");
});

it.each([
  ["Tabs", '[role="tab"][aria-selected="true"]', <Tabs label="Tabs" defaultValue="b" items={["a", "b"].map(id => ({ id, label: id, panel: id }))} />],
  ["Splitter", '[role="separator"]', <Splitter label="Size" min={10} max={90} defaultValue={50} primaryPane="a" secondaryPane="b" />],
  ["Menubar", ".hjm-menubar__label", <Menubar descriptor={{ accessibilityLabel: "Bar", menus: [{ id: "file", label: "File", items: rows }, { id: "edit", label: "Edit", items: rows }] }} onAction={() => {}} />],
] as const)("%s leaves an arrow held with Alt, Ctrl or Meta to the browser", async (_name, selector, ui) => {
  await show(ui); await focus(selector);
  const held = document.activeElement!, value = () => (held as HTMLInputElement).value ?? held.getAttribute("aria-valuenow");
  const before = value();
  for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
    // Dispatched: the real chord would leave the test page.
    const event = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true, [modifier]: true });
    await act(async () => { held.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(false);
  }
  expect(document.activeElement).toBe(held);
  expect(value()).toBe(before);
});

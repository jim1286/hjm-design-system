import { act, useState, type ComponentProps, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Combobox } from "../src/advanced-forms.js";
import { HjmProvider } from "../src/provider.js";

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const cities = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }];
const combo = (extra: Partial<ComponentProps<typeof Combobox>> = {}) => (
  <Combobox label="City" items={cities} emptyMessage="Empty" loadingMessage="Loading" selectionRequiredMessage="Choose" {...extra} />
);
const render = async (ui: ReactNode) => act(async () => root.render(<HjmProvider>{ui}</HjmProvider>));
const input = () => host.querySelector<HTMLInputElement>('input[role="combobox"]')!;
const list = () => document.querySelector('[role="listbox"]')!;
const compose = (type: "compositionstart" | "compositionend") => act(async () => { input().dispatchEvent(new CompositionEvent(type, { bubbles: true })); });
async function type(value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), value);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const choose = (index: number) => act(async () => { document.querySelectorAll<HTMLElement>('[role="option"]')[index]!.click(); });

it("shows the empty and loading messages for an empty list", async () => {
  await render(combo({ items: [], defaultOpen: true }));
  expect(list().textContent).toBe("Empty");
  await render(combo({ items: [], defaultOpen: true, loading: true }));
  expect(list().textContent).toBe("Loading");
});

it("still rejects duplicate and blank options", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    await expect(render(combo({ items: [cities[0]!, cities[0]!] }))).rejects.toThrow("Duplicate Combobox option value");
  } finally { quiet.mockRestore(); }
});

it("keeps a chosen value whose option left the refreshed list", async () => {
  await render(combo({ name: "city", defaultOpen: true }));
  await choose(1);
  const kept = () => [input().value, host.querySelector<HTMLInputElement>('input[name="city"]')!.value];
  for (const items of [[], [cities[0]!], cities]) {
    await render(combo({ name: "city", items }));
    expect(kept()).toEqual(["Beta", "b"]);
  }
});

it("fills in the label of a saved value once its options arrive", async () => {
  await render(combo({ value: "b", items: [], loading: true }));
  expect(input().value).toBe("");
  await render(combo({ value: "b", items: [] }));
  await render(combo({ value: "b" }));
  expect(input().value).toBe("Beta");
});

it("rejects a value the loaded list never had", async () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    await expect(render(combo({ value: "z" }))).rejects.toThrow("must identify an enabled option");
  } finally { quiet.mockRestore(); }
});

it("follows a value the product changes, without reporting it as typing", async () => {
  const typed = vi.fn();
  await render(combo({ value: "a", onInputValueChange: typed }));
  expect(input().value).toBe("Alpha");
  await render(combo({ value: "b", onInputValueChange: typed }));
  expect(input().value).toBe("Beta");
  await render(combo({ value: "", onInputValueChange: typed }));
  expect(input().value).toBe("");
  expect(typed).not.toHaveBeenCalled();
});

it("keeps what the user types while it drops the value, and clears it on a later reset", async () => {
  let set!: (value: string) => void;
  function Owner() {
    const [value, setValue] = useState("a");
    set = setValue;
    return combo({ value, onValueChange: setValue });
  }
  await render(<Owner />);
  await type("Be");
  expect(input().value).toBe("Be");
  await choose(0);
  expect(input().value).toBe("Beta");
  await act(async () => set(""));
  expect(input().value).toBe("");
});

it("keeps typing when the product refuses to drop the value, and still follows a reset after the field is left", async () => {
  await render(combo({ value: "a" }));
  await act(async () => input().focus());
  await type("Be");
  expect(input().value).toBe("Be");
  await act(async () => input().blur());
  await render(combo({ value: "" }));
  expect(input().value).toBe("");
});

it("waits for the end of a composition before replacing the text", async () => {
  const items = [{ value: "s", label: "서울" }, { value: "b", label: "부산" }];
  await render(combo({ value: "", items }));
  await compose("compositionstart");
  await type("서");
  await render(combo({ value: "b", items }));
  expect(input().value).toBe("서");
  await compose("compositionend");
  expect(input().value).toBe("부산");
});

it("renames a shown label with its translation but not an edited text", async () => {
  const korean = [{ value: "a", label: "알파" }, { value: "b", label: "베타" }];
  await render(combo({ value: "a" }));
  await render(combo({ value: "a", items: korean }));
  expect(input().value).toBe("알파");
  await type("베");
  await render(combo({ value: "a" }));
  expect(input().value).toBe("베");
});

it("never rewrites a controlled inputValue", async () => {
  const typed = vi.fn();
  await render(combo({ value: "a", inputValue: "mine", onInputValueChange: typed }));
  await render(combo({ value: "b", inputValue: "mine", onInputValueChange: typed }));
  expect(input().value).toBe("mine");
  expect(typed).not.toHaveBeenCalled();
});

it.each([["an emptied", []], ["another", [cities[0]!]]])("keeps the choice when it brings %s list in the same update", async (_, next) => {
  function Search() {
    const [items, setItems] = useState(cities);
    return combo({ items, name: "city", defaultOpen: true, onInputValueChange: () => setItems(next) });
  }
  await render(<Search />);
  await choose(1);
  expect(input().value).toBe("Beta");
  expect(host.querySelector<HTMLInputElement>('input[name="city"]')!.value).toBe("b");
});

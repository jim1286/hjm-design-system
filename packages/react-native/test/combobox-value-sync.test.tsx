import { useState, type ComponentProps, type ReactNode } from "react";
import { Pressable, TextInput } from "react-native";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Combobox } from "../src/forms.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider } from "../src/provider.js";

let tree: ReactTestRenderer | undefined;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });

const item = (id: string, label: string) => ({ id, label, textValue: label });
const cities = [item("a", "Alpha"), item("b", "Beta")];
const combo = (extra: Partial<ComponentProps<typeof Combobox>> = {}) => (
  <Combobox label="City" items={cities} emptyMessage="Empty" loadingMessage="Loading" clearLabel="Clear" dismissLabel="Close" {...extra} />
);
function render(ui: ReactNode) {
  const wrapped = <HjmNativeProvider>{ui}</HjmNativeProvider>;
  act(() => { if (tree) tree.update(wrapped); else tree = create(wrapped); });
}
const field = () => tree!.root.findAllByType(TextInput)[0]!;
const type = (value: string) => act(() => { field().props.onFocus?.(); field().props.onChangeText(value); });
const close = () => act(() => tree!.root.findByType(Sheet).props.onOpenChange(false, { reason: "outside" }));
const press = (label: string) => act(() => tree!.root.findAllByType(Pressable).find((node) => node.props.accessibilityLabel === label)!.props.onPress());

it("follows a value the product changes, without reporting it as typing", () => {
  const typed = vi.fn();
  render(combo({ selectedKey: "a", onInputValueChange: typed }));
  render(combo({ selectedKey: "b", onInputValueChange: typed }));
  expect(field().props.value).toBe("Beta");
  render(combo({ selectedKey: null, onInputValueChange: typed }));
  expect(field().props.value).toBe("");
  expect(typed).not.toHaveBeenCalled();
});

it("keeps the search when typing makes the product drop the value", () => {
  render(combo({ selectedKey: "a" }));
  type("Be");
  render(combo({ selectedKey: null }));
  expect(field().props.value).toBe("Be");
});

it("leaves an open search alone and shows the new value when it closes", () => {
  render(combo({ selectedKey: "a" }));
  type("서");
  render(combo({ selectedKey: "b" }));
  expect(field().props.value).toBe("서");
  close();
  expect(field().props.value).toBe("Beta");
});

it("renames a shown label with its translation but not a search in progress", () => {
  const korean = [item("a", "알파"), item("b", "베타")];
  render(combo({ selectedKey: "a" }));
  render(combo({ selectedKey: "a", items: korean }));
  expect(field().props.value).toBe("알파");
  type("베");
  render(combo({ selectedKey: "a" }));
  expect(field().props.value).toBe("베");
});

it("never rewrites a controlled inputValue", () => {
  render(combo({ selectedKey: "a", inputValue: "mine" }));
  render(combo({ selectedKey: "b", inputValue: "mine" }));
  expect(field().props.value).toBe("mine");
});

it("keeps a chosen value whose item left the refreshed list", () => {
  render(combo({ defaultOpen: true }));
  press("Beta");
  for (const items of [[], [cities[0]!]]) {
    render(combo({ items }));
    expect(field().props.value).toBe("Beta");
  }
});

it("does not look for the default value after another one was chosen", () => {
  render(combo({ defaultOpen: true, defaultSelectedKey: "a" }));
  type("");
  press("Beta");
  render(combo({ defaultSelectedKey: "a", items: [cities[1]!] }));
  expect(field().props.value).toBe("Beta");
});

it("still needs a snapshot for a value it never saw", () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    expect(() => render(combo({ selectedKey: "z" }))).toThrow("needs a matching item snapshot");
  } finally { quiet.mockRestore(); }
});

it("keeps the choice when the list drops it in the same update", () => {
  function Search() {
    const [items, setItems] = useState(cities);
    return combo({ items, filtering: "external", defaultOpen: true, onInputValueChange: () => setItems([]) });
  }
  render(<Search />);
  press("Beta");
  expect(field().props.value).toBe("Beta");
});

it("empties the text once the product cleared the value and closed the search", () => {
  render(combo({ selectedKey: "a", open: true, onOpenChange: () => undefined }));
  act(() => field().props.onChangeText("se"));
  render(combo({ selectedKey: null, open: true, onOpenChange: () => undefined }));
  expect(field().props.value).toBe("se");
  render(combo({ selectedKey: null, open: false, onOpenChange: () => undefined }));
  expect(field().props.value).toBe("");
});

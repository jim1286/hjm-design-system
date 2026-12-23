import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { CheckboxGroup, Chip, RadioGroup, SegmentedControl } from "../src/selection.js";
import { HjmProvider } from "../src/provider.js";
import { SearchScreen } from "../src/screen-flows.js";
import { ShortcutRail } from "../src/shortcut-rail.js";
import "../src/styles.css";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement("div"); host.style.width = "343px"; document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const name = "아주 긴 별명".repeat(12);
const cap = chipRecipe.railMaxWidth;
const items = [{ id: "a", label: name }, { id: "b", label: "짧은 이름" }], options = items.map(item => ({ value: item.id, label: item.label }));
const search = (filters: ReactNode) => <SearchScreen title="검색" queryLabel="검색어" queryClearLabel="지우기" query="" onQueryChange={() => {}} onSearch={() => {}} filtersOverflow="scroll" filters={filters}>{null}</SearchScreen>;
const render = (ui: ReactNode) => act(async () => root.render(<HjmProvider>{ui}</HjmProvider>));
const label = () => [...host.querySelectorAll<HTMLElement>("span")].find(node => node.childElementCount === 0 && node.textContent === name)!;
const chip = () => label().closest<HTMLElement>(".hjm-choice, .hjm-segmented__item, .hjm-chip, .hjm-shortcut-rail__item")!;
const cut = () => label().scrollWidth > label().clientWidth && getComputedStyle(label()).textOverflow === "ellipsis";

it.each([
  ["CheckboxGroup", <CheckboxGroup label="팀" presentation="chips" overflow="scroll" items={items} />],
  ["RadioGroup", <RadioGroup label="팀" presentation="chips" overflow="scroll" items={options} />],
  ["SegmentedControl", <SegmentedControl label="팀" presentation="pills" overflow="scroll" items={options} />],
  ["a filter Chip", search(<Chip label={name} onPress={() => {}} />)],
  ["filter pills", search(<SegmentedControl label="팀" presentation="pills" items={options} />)],
] as const)("ends a long name inside one chip on a sideways row: %s", async (_, ui) => {
  await render(ui);
  expect(chip().getBoundingClientRect().width).toBeCloseTo(cap, 0);
  expect(label().getBoundingClientRect().right).toBeLessThan(chip().getBoundingClientRect().right);
  expect(cut()).toBe(true);
});

it.each([[343, cap], [180, 180]])("stops a shortcut in a %spx rail at %spx and keeps its icon and ×", async (width, expected) => {
  host.style.width = `${width}px`;
  await render(<ShortcutRail label="저장한 장소" items={items} onAction={() => {}} onRemove={() => {}} removeLabel={item => `${item.label} 지우기`} renderLeading={() => <i style={{ display: "block", inlineSize: 16, blockSize: 16 }} />} />);
  const box = chip().getBoundingClientRect(), remove = chip().querySelector<HTMLElement>(".hjm-shortcut-rail__remove")!.getBoundingClientRect();
  expect(box.width).toBeCloseTo(expected, 0);
  expect(cut()).toBe(true);
  expect(remove.width).toBe(24);
  expect(remove.right).toBeCloseTo(box.right, 0);
  expect(chip().querySelector("i")!.getBoundingClientRect().width).toBe(16);
  expect(chip().querySelector("button")!.getAttribute("aria-label")).toBe(name);
});

it("keeps wrapping a long name where the row does not scroll", async () => {
  await render(<><ShortcutRail label="설정" layout="wrap" items={items} onAction={() => {}} /></>);
  expect(cut()).toBe(false);
  expect(chip().getBoundingClientRect().width).toBeGreaterThan(cap);
  await render(<Chip label={name} onPress={() => {}} />);
  expect(cut()).toBe(false);
});

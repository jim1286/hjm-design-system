import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Combobox, NativeSelect } from "../src/advanced-forms.js";
import { DatePicker } from "../src/date-picker.js";
import { PasswordField, SearchField } from "../src/forms.js";
import { NumberField } from "../src/number-field.js";
import { HjmProvider } from "../src/provider.js";
import { Select } from "../src/select.js";
import "../src/styles.css";

// 2026-12-23: the last glyph sat 21 to 26 from the edge while the text began at 16. The glyph is what aligns; its
// target reaches past it into the padding.
let host: HTMLDivElement;
let root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); host.style.width = "340px"; document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const items = [{ value: "a", label: "One" }];
const cells = Array.from({ length: 7 }, (_, index) => ({ date: `2026-09-0${index + 1}` }));
const grid = { cells, weekdayLabels: ["S", "M", "T", "W", "T", "F", "S"] as const, todayDate: "2026-09-01" };
const cases: readonly (readonly [string, (size: "medium" | "large") => ReactNode, string, string, number])[] = [
  ["search clear", size => <SearchField size={size} label="Find" clearLabel="Clear" defaultValue="abc" />, ".hjm-field__control", ".hjm-search-field__clear svg", 44],
  ["search busy", size => <SearchField size={size} label="Find" clearLabel="Clear" loading defaultValue="abc" />, ".hjm-field__control", ".hjm-search-field__spinner", 0],
  ["password", size => <PasswordField size={size} label="Password" autofillHint="current" revealLabel="Show" concealLabel="Hide" />, ".hjm-field__control", ".hjm-password-field__toggle svg", 44],
  ["select", size => <Select size={size} label="Pick" placeholder="Pick" emptySelectionLabel="None" items={[{ id: "a", label: "One", textValue: "One" }]} />, ".hjm-field__control", ".hjm-select__indicator svg", 0],
  ["native select", () => <NativeSelect label="Pick" options={items} />, ".hjm-field__control", ".hjm-select__indicator svg", 0],
  ["combobox", size => <Combobox size={size} label="Pick" items={items} emptyMessage="None" loadingMessage="Loading" selectionRequiredMessage="Required" />, ".hjm-field__control", ".hjm-select__indicator svg", 0],
  ["date clear", size => <DatePicker size={size} clearLabel="Clear" closeLabel="Close" monthLabel="September" descriptor={{ grid, label: "Date", placeholder: "Pick", displayValue: "9.1", defaultSelectedDate: "2026-09-01" }} composeAccessibleName={({ date }) => date} />, ".hjm-date-picker__trigger", ".hjm-date-picker__clear svg", 44],
  ["number", size => <NumberField size={size} label="Count" min={0} max={9} defaultValue={1} decrementLabel="Less" incrementLabel="More" />, ".hjm-field__control", ".hjm-number-field__stepper:last-child svg", 44],
];
for (const size of ["medium", "large"] as const) for (const [name, render, frame, mark, target] of cases) {
  it(`${size} ${name}: the glyph ends as far in as the text begins`, async () => {
    await act(async () => root.render(<HjmProvider>{render(size)}</HjmProvider>));
    const box = host.querySelector(frame)!.getBoundingClientRect();
    const glyph = host.querySelector(mark)!.getBoundingClientRect();
    const style = getComputedStyle(host.querySelector(frame)!);
    const inset = name === "number" ? 16 : parseFloat(style.paddingInlineStart);
    if (size === "medium") expect(inset).toBe(16);
    expect(box.right - glyph.right).toBeCloseTo(inset + parseFloat(style.borderInlineEndWidth), 0);
    if (target) {
      const button = host.querySelector(mark)!.closest("button")!;
      const after = getComputedStyle(button, "::after");
      const reach = after.content === "none" ? 0 : -2 * (parseFloat(after.top) || 0);
      expect(button.getBoundingClientRect().height + reach).toBeGreaterThanOrEqual(target);
      expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(box.right + 0.5);
    }
  });
}

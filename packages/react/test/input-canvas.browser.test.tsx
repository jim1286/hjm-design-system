import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { page } from "vitest/browser";
import { HjmProvider } from "../src/provider.js";
import { Button } from "../src/actions.js";
import { SearchField, TextArea } from "../src/forms.js";
import { Select } from "../src/select.js";
import { OtpField } from "../src/otp-field.js";
import { Checkbox, Chip, SegmentedControl } from "../src/selection.js";
import "../src/styles.css";
import { hasHitArea } from "./touch-tap.js";

let host: HTMLDivElement; let root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

for (const theme of ["light", "dark"] as const) {
  it(`keeps ${theme} input interiors on the surface and choices on the canvas`, async () => {
    await act(async () => root.render(<HjmProvider theme={theme}>
      <Button tone="primary">Create draft</Button>
      <Button tone="secondary">Cancel</Button>
      <SearchField label="Search" clearLabel="Clear" />
      <TextArea label="Notes" />
      <OtpField label="Code" length={6} />
      <Checkbox label="Remember me" defaultChecked />
      <Chip label="Chosen" selectionMode="multiple" selected onSelectedChange={() => {}} />
      <SegmentedControl label="View" defaultValue="a" items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />
      <Select label="Language" placeholder="Choose language" emptySelectionLabel="Clear language" items={[{ id: "ko", label: "Korean", textValue: "Korean" }]} />
    </HjmProvider>));
    const canvas = getComputedStyle(host.querySelector(".hjm-root")!).backgroundColor;
    // Field interiors are the theme `surface` whatever the page is (2026-12-09); choices still sit on the canvas.
    const probe = document.createElement("i");
    probe.style.color = "var(--hjm-color-surface)";
    host.querySelector(".hjm-root")!.append(probe);
    const surface = getComputedStyle(probe).color;
    if (theme === "light") expect(canvas).toBe("rgb(255, 255, 255)");
    // A chosen row or chip carries the neutral selected surface (chip.md), never the brand tint the user asked to remove.
    // Screenshot tolerance passes a pale tint, so the rows are read directly.
    probe.style.color = "var(--hjm-color-surface-selected)";
    const chosen = getComputedStyle(probe).color;
    // Found by its label text: vitest's own role-name engine also counts the `visibility: hidden` `::before` copy that keeps
    // the longest word whole (word-floor.ts) and reads the name twice. Chromium's accessibility tree has it once (2026-12-31).
    const rememberMe = page.getByLabelText("Remember me");
    expect(rememberMe.element().matches('input[type="checkbox"]')).toBe(true);
    await expect.element(rememberMe).toBeChecked();
    for (const element of [rememberMe.element().closest(".hjm-choice")!, host.querySelector(".hjm-chip")!]) {
      expect(getComputedStyle(element).backgroundColor, element.className).toBe(chosen);
    }
    for (const element of host.querySelectorAll(".hjm-field__control, .hjm-otp-field__slot")) {
      expect(getComputedStyle(element).backgroundColor, element.className).toBe(surface);
    }
    for (const element of host.querySelectorAll(".hjm-segmented__items")) {
      expect(getComputedStyle(element).backgroundColor, element.className).toBe(surface);
    }
    expect(getComputedStyle(host.querySelector('.hjm-button[data-tone="secondary"]')!).backgroundColor).toBe(surface);
    expect(getComputedStyle(host.querySelector('.hjm-button[data-tone="primary"]')!).backgroundColor).not.toBe(canvas);
    // The request preserves Create draft primary fills and blue focus/selection affordances.
    await page.getByRole("searchbox", { name: "Search" }).click();
    const field = host.querySelector(".hjm-field__control")!;
    expect(getComputedStyle(field).backgroundColor).toBe(surface);
    expect(getComputedStyle(field).boxShadow).not.toBe("none");
    await page.getByRole("combobox", { name: "Language" }).click();
    await expect.element(page.getByRole("listbox")).toBeVisible();
    expect(getComputedStyle(document.querySelector(".hjm-select__listbox")!).backgroundColor).toBe(canvas);
  });
}

// 2026-09-30 responsive audit WR-0930-6: the clear button was hardcoded 32x32
// while DatePicker's clear already used the 44px control touch target.
// 2026-10-06: the visible circle follows searchFieldRecipe.sizes.medium (36) and ::after adds the 4px hit slop,
// so the touch target is still 44 (it was a 44 visible button before).
it("sizes the SearchField clear button to the 44px control touch target", async () => {
  await page.viewport(390, 720);
  await act(async () => root.render(<HjmProvider theme="light">
    <SearchField label="Search" clearLabel="Clear" defaultValue="hjm" />
  </HjmProvider>));
  const clear = host.querySelector<HTMLButtonElement>(".hjm-search-field__clear")!;
  const rect = clear.getBoundingClientRect();
  expect(rect.width).toBe(36);
  expect(rect.height).toBe(36);
  expect(hasHitArea(clear)).toBe(true);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
});

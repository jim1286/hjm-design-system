import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import "../src/styles.css";
import { HjmProvider } from "../src/provider.js";
import { TagsInput } from "../src/tags-input.js";
let host: HTMLDivElement; let root: Root;
beforeEach(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = async (ui: React.ReactNode) => act(async () => root.render(<HjmProvider>{ui}</HjmProvider>));
it("TagsInput remove target is 44 and stays off the tag text and the next tag", async () => {
  await render(<TagsInput label="Tags" defaultTags={["Soup", "Rice"]} composeRemoveLabel={s => `Remove ${s}`} />);
  const [first, second] = [...host.querySelectorAll("li")];
  const text = first!.querySelector("span")!.getBoundingClientRect();
  const button = first!.querySelector("button")!;
  const box = button.getBoundingClientRect();
  const after = getComputedStyle(button, "::after");
  expect(parseFloat(after.width)).toBeGreaterThanOrEqual(44);
  expect(parseFloat(after.height)).toBeCloseTo(44, 0);
  expect(box.left + parseFloat(after.left)).toBeGreaterThanOrEqual(text.right - 0.5);
  expect(box.left + parseFloat(after.left) + parseFloat(after.width)).toBeLessThanOrEqual(second!.getBoundingClientRect().left + 0.5);
  expect(host.querySelector(".hjm-tags-input__frame")!.getBoundingClientRect().height).toBeCloseTo(44, 0); // The one-line field height (bd7de18b, 2026-12-24).
});
it("TagsInput remove button fills its chip, whose wrapped text keeps room above and below", async () => {
  await render(<TagsInput label="Tags" defaultTags={["Soup", "A long tag that wraps ".repeat(6).trim()]} composeRemoveLabel={s => `Remove ${s}`} />);
  for (const chip of host.querySelectorAll("li")) {
    const box = chip.getBoundingClientRect();
    expect(chip.querySelector("button")!.getBoundingClientRect().height).toBeCloseTo(box.height, 0);
    const lines = document.createRange(); lines.selectNodeContents(chip.querySelector("span")!);
    expect(lines.getBoundingClientRect().top - box.top).toBeGreaterThanOrEqual(3);
  }
});

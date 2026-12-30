import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { rangeBarRecipe } from "@hjmds/design-contracts/components/range-bar";
import { HjmProvider } from "../src/provider.js";
import { RangeBar, type RangeBarProps } from "../src/range-bar.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "212px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (props: Partial<RangeBarProps> = {}, direction: "ltr" | "rtl" = "ltr") => act(async () => root.render(
  <HjmProvider direction={direction}><RangeBar label="월요일, 최저 2도, 최고 6도" domain={{ min: 0, max: 10 }} low={2} high={6} {...props} /></HjmProvider>));
const box = (name: string) => host.querySelector(name)!.getBoundingClientRect();
const { cap, inset, height, marker } = rangeBarRecipe;

it("stands each value on the scale in both directions", async () => {
  for (const direction of ["ltr", "rtl"] as const) {
    await render({ marker: 5 }, direction);
    const frame = box(".hjm-range-bar"), fill = box(".hjm-range-bar__fill"), dot = box(".hjm-range-bar__marker");
    const scale = frame.width - inset * 2;
    const from = (rect: DOMRect) => direction === "ltr" ? rect.left - frame.left : frame.right - rect.right;
    expect(from(fill)).toBeCloseTo(inset + scale * 0.2 - cap, 0);
    expect(fill.width).toBeCloseTo(scale * 0.4 + height, 0);
    expect(from(dot) + dot.width / 2).toBeCloseTo(inset + scale * 0.5, 0);
  }
  expect(host.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("월요일, 최저 2도, 최고 6도");
});
it("draws equal values as a dot and stays inside its box at both ends", async () => {
  for (const value of [0, 10]) {
    await render({ low: value, high: value, marker: value === 0 ? -5 : 15 });
    const frame = box(".hjm-range-bar"), fill = box(".hjm-range-bar__fill"), dot = box(".hjm-range-bar__marker");
    expect(fill.width).toBeCloseTo(height, 0);
    expect(dot.width).toBeCloseTo(marker.size, 0);
    for (const part of [fill, dot]) {
      expect(part.left).toBeGreaterThanOrEqual(frame.left - 0.5);
      expect(part.right).toBeLessThanOrEqual(frame.right + 0.5);
    }
  }
});
it("keeps the same scale with and without a marker, on no fill", async () => {
  await render({ marker: 5 });
  const withMarker = box(".hjm-range-bar__fill").left;
  await render();
  expect(box(".hjm-range-bar__fill").left).toBe(withMarker);
  expect(getComputedStyle(host.querySelector(".hjm-range-bar")!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(box(".hjm-range-bar__line").height).toBeCloseTo(rangeBarRecipe.line.width, 0);
});

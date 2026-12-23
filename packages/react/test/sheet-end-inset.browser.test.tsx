import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { page } from "vitest/browser";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Sheet, type SheetProps } from "../src/overlays.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

// 2026-12-23: a long sheet cut its last visible row in mid-air, above an empty band down to the screen's edge.
let root: Root, host: HTMLDivElement;
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 700);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const show = (rows: number, props: Partial<Pick<SheetProps, "placement" | "footer">> = {}) => act(async () => root.render(<HjmProvider reducedMotion>
  <Sheet open onOpenChange={() => {}} title="Rows" closeLabel="Close" {...props}>{Array.from({ length: rows }, (_, index) => <button key={index} type="button" data-row style={{ flex: "0 0 44px" }}>{index}</button>)}</Sheet>
</HjmProvider>));
const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
const last = () => [...document.querySelectorAll<HTMLElement>("[data-row]")].at(-1)!;
const END = 12;

it("runs a long body to the screen's edge and stops its last row above the end padding", async () => {
  await show(40);
  const body = document.querySelector<HTMLElement>(".hjm-sheet__body")!;
  expect(box(".hjm-sheet__body").bottom).toBe(700);
  body.scrollTop = body.scrollHeight;
  expect(700 - last().getBoundingClientRect().bottom).toBeCloseTo(END, 0);
  // Focus brings a row above that padding too, where a home indicator would cover it.
  body.scrollTop = 0;
  const cut = [...document.querySelectorAll<HTMLElement>("[data-row]")].find(row => row.getBoundingClientRect().bottom > 700)!;
  cut.scrollIntoView({ block: "nearest" });
  expect(700 - cut.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(END - 1);
});

it("keeps the end padding of a sheet that shows everything", async () => {
  await show(2);
  expect(700 - last().getBoundingClientRect().bottom).toBeCloseTo(END, 0);
  const body = document.querySelector<HTMLElement>(".hjm-sheet__body")!;
  expect(body.scrollHeight).toBe(body.clientHeight);
});

it("leaves a sheet with a footer, and a side sheet, as they were", async () => {
  await show(40, { footer: <button type="button">Save</button> });
  expect(700 - box(".hjm-sheet__footer").bottom).toBeCloseTo(END, 0);
  expect(box(".hjm-sheet__body").bottom).toBeLessThan(box(".hjm-sheet__footer").top);
  await show(40, { placement: "end" });
  expect(getComputedStyle(document.querySelector(".hjm-sheet")!).paddingBottom).not.toBe("0px");
});

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import type { ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import { CompositionLayout, ScreenLayout } from "../src/screens.js";
import { HjmProvider } from "../src/provider.js";
import { Stack } from "../src/layout.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (node: React.ReactNode) => act(async () => root.render(node));

it("reserves the state region height in place and leaves ready content alone", async () => {
  const view = (state: ScreenContentState) => <HjmProvider>
    <CompositionLayout title="박스스코어" state={state} stateHeight="regular"><div data-testid="ready" style={{ height: 40 }} /></CompositionLayout>
  </HjmProvider>;
  await render(view({ kind: "empty", title: "기록 없음" }));
  const region = host.querySelector<HTMLElement>("[data-hjm-state-height]")!;
  expect(region.dataset.hjmStateHeight).toBe("regular");
  const box = region.getBoundingClientRect(); const copy = region.querySelector('[role="status"]')!.getBoundingClientRect();
  expect(box.height).toBe(160);
  expect(Math.abs((copy.top + copy.bottom) / 2 - (box.top + box.bottom) / 2)).toBeLessThan(1);
  await render(view({ kind: "ready" }));
  expect(host.querySelector("[data-hjm-state-height]")).toBeNull();
  expect(host.querySelector<HTMLElement>('[data-testid="ready"]')!.getBoundingClientRect().height).toBe(40);
});

it("fills the height a screen body has left under its siblings and centres there", async () => {
  host.style.height = "700px";
  const layout = <CompositionLayout stateHeight="fill" state={{ kind: "empty", title: "결과 없음" }} />;
  for (const body of [<><div style={{ height: 60 }} />{layout}</>, <Stack gap="md" layoutStyle={{ flexGrow: 1 }}><div style={{ height: 60 }} />{layout}</Stack>]) {
    await render(<HjmProvider host="contents"><ScreenLayout title="목록">{body}</ScreenLayout></HjmProvider>);
    const region = host.querySelector<HTMLElement>("[data-hjm-state-height]")!.getBoundingClientRect();
    const screen = host.querySelector<HTMLElement>(".hjm-screen__body")!;
    const copy = host.querySelector('[role="status"]')!.getBoundingClientRect();
    expect(region.height).toBeGreaterThan(300);
    expect(Math.abs(region.bottom + parseFloat(getComputedStyle(screen).paddingBottom) - screen.getBoundingClientRect().bottom)).toBeLessThan(1);
    expect(Math.abs((copy.top + copy.bottom - region.top - region.bottom) / 2)).toBeLessThan(1);
    expect(screen.scrollHeight).toBeLessThanOrEqual(screen.clientHeight);
  }
});

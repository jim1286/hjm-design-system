import { act, createRef, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { VirtualList, type VirtualListHandle } from "../src/virtual-list.js";

// 2026-12-08 HJM extension design 2 §3-8: slot filling reads the measured viewport and follows resizes; the scroll
// handle brings a row into the viewport. Fixed `height` behaviour stays covered by data-layouts.browser.test.tsx.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined; let host: HTMLDivElement;
afterEach(async () => { if (root) await act(async () => root!.unmount()); host?.remove(); root = undefined; });
async function mount(node: ReactNode) { host = document.createElement("div"); document.body.append(host); root = createRoot(host); await act(async () => root!.render(node)); }
const rows = Array.from({ length: 1000 }, (_, index) => String(index));
const list = (extra: { scrollRef?: React.Ref<VirtualListHandle> } = {}) =>
  <VirtualList items={rows} keyExtractor={item => item} rowHeight="singleLine" label="Rows" renderItem={item => <span>Row {item}</span>} {...extra} />;
const rendered = () => host.querySelectorAll('[role="listitem"]').length;
const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

it("windows a filling list from the measured slot and re-windows when the slot grows", async () => {
  await mount(<div data-slot style={{ height: 280, display: "flex", flexDirection: "column" }}>{list()}</div>);
  const viewport = host.querySelector<HTMLElement>('[role="list"]')!;
  expect(viewport.clientHeight).toBe(280);
  expect(rendered()).toBe(Math.ceil(280 / 56) + 3);
  await act(async () => { host.querySelector<HTMLElement>("[data-slot]")!.style.height = "560px"; await frame(); });
  expect(rendered()).toBe(Math.ceil(560 / 56) + 3);
  // Keyboard navigation keeps working on the measured viewport.
  await act(async () => { viewport.focus(); await userEvent.keyboard("{End}"); });
  expect(document.activeElement?.textContent).toBe("Row 999");
  expect(viewport.scrollTop).toBe(1000 * 56 - 560);
});

it("refuses a slot that is laid out unbounded", async () => {
  await expect(mount(<div style={{ height: 0 }}>{list()}</div>)).rejects.toThrow("VirtualList without height needs a bounded slot");
  root = undefined;
});

it("keeps windowing while an ancestor hides it and re-measures when shown", async () => {
  await mount(<div data-slot style={{ height: 280 }} hidden>{list()}</div>);
  // Unmeasured, it windows nothing; only the keyboard-origin row stays mounted, as it does under any window.
  expect(rendered()).toBe(1);
  await act(async () => { host.querySelector<HTMLElement>("[data-slot]")!.hidden = false; await frame(); });
  expect(rendered()).toBe(Math.ceil(280 / 56) + 3);
});

it("scrollToIndex brings the row into the viewport", async () => {
  const ref = createRef<VirtualListHandle>();
  await mount(<div style={{ height: 280 }}>{list({ scrollRef: ref })}</div>);
  await act(async () => { ref.current!.scrollToIndex({ index: 500, animated: false }); await frame(); });
  const viewport = host.querySelector<HTMLElement>('[role="list"]')!;
  expect(viewport.scrollTop).toBe(500 * 56);
  expect([...host.querySelectorAll('[role="listitem"]')].some(row => row.textContent === "Row 500")).toBe(true);
  await act(async () => { ref.current!.scrollToEnd({ animated: false }); await frame(); });
  expect(viewport.scrollTop).toBe(1000 * 56 - 280);
  await act(async () => { ref.current!.scrollToOffset({ offset: 0, animated: false }); await frame(); });
  expect(viewport.scrollTop).toBe(0);
});

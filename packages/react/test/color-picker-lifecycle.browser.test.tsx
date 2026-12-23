import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { ColorPicker } from "../src/color-picker.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";
let host: HTMLDivElement, root: Root;
const labels = { hue: "Hue", saturation: "Saturation", brightness: "Brightness", hex: "Hex", opacity: "Opacity", invalid: "Invalid" };
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const input = () => host.querySelector<HTMLInputElement>('input[type=text]')!;
async function render(change: (value: string) => void, disabled = false) { await act(async () => root.render(<HjmProvider><ColorPicker label="Accent" labels={labels} value="#112233" disabled={disabled} onValueChange={change}/><button>Outside</button></HjmProvider>)); }
async function draft(value: string) { await act(async () => { input().focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input(), value); input().dispatchEvent(new Event('input', { bubbles: true })); }); }
it("does not commit a color while IME Enter is composing", async () => {
 const change = vi.fn(); await render(change); await draft('#aabbcc');
 await act(async () => { input().dispatchEvent(new KeyboardEvent('keydown', {key:'Enter',isComposing:true,bubbles:true,cancelable:true})); });
 expect(change).not.toHaveBeenCalled();
 await userEvent.keyboard('{Enter}'); expect(change).toHaveBeenCalledExactlyOnceWith('#aabbcc');
});
it("does not duplicate an Enter request on blur when a controlled owner defers the value", async () => {
 const change = vi.fn(); await render(change); await draft('#aabbcc'); await userEvent.keyboard('{Enter}');
 await act(async () => host.querySelector<HTMLButtonElement>('button')!.focus());
 expect(change).toHaveBeenCalledExactlyOnceWith('#aabbcc');
});
it("does not commit a draft when disabling the focused color field causes blur", async () => {
 const change = vi.fn(); await render(change); await draft('#aabbcc'); await render(change,true);
 await act(async () => host.querySelector<HTMLButtonElement>('button')!.focus()); expect(change).not.toHaveBeenCalled();
});
it("tells the owner while the HEX text is not a color", async () => {
  const validity = vi.fn(); const change = vi.fn();
  await act(async () => root.render(<HjmProvider><ColorPicker label="Color" labels={labels} value="#123456" onValueChange={change} onDraftValidityChange={validity} /></HjmProvider>));
  await draft('#12'); expect(validity).toHaveBeenLastCalledWith(false);
  await draft('#aabbcc'); expect(validity).toHaveBeenLastCalledWith(true); expect(change).not.toHaveBeenCalled();
});
// 2026-12-24: at the full 4:3 ratio the area filled a landscape phone and kept the hue bar out of reach.
it("caps the area and places the controls beside it once both columns fit", async () => {
 await render(vi.fn());
 const box = (selector: string) => host.querySelector(selector)!.getBoundingClientRect();
 for (const [width, height, beside] of [[358, 243, false], [600, 280, false], [812, 280, true]] as const) {
  host.style.width = `${width}px`;
  const area = box(".hjm-color-picker__area"), hue = box(".hjm-color-picker__bar--hue");
  expect(area.height).toBeCloseTo(height, 0);
  expect(hue.width).toBeCloseTo(area.width, 0);
  expect(hue.left > area.right).toBe(beside);
 }
});
it("keeps its value when a bar's key is held with Alt, Ctrl or ⌘", async () => {
  const change = vi.fn(); await render(change);
  for (const bar of host.querySelectorAll<HTMLInputElement>("input[type=range]")) {
    bar.focus();
    for (const chord of ["{Alt>}{ArrowUp}{/Alt}", "{Control>}{ArrowUp}{/Control}", "{Meta>}{ArrowUp}{/Meta}"]) await act(async () => userEvent.keyboard(chord));
  }
  expect(change).not.toHaveBeenCalled();
});

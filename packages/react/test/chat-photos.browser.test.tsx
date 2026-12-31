import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HjmProvider } from "../src/provider.js";
import { ChatMessage, type ChatMessageProps } from "../src/screens.js";
import "../src/styles.css";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

// 2026-12-31 Utilverse DM photos: a held or double-clicked photo works as a text bubble does, and several photos are one stack.
const onPress = vi.fn(), onValueChange = vi.fn();
const photos = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index}`, label: `Photo ${index + 1}`, preview: <span>{index + 1}</span>, onPress: () => onPress(index) }));
const reactions = { label: "React", closeLabel: "Close", value: null, onValueChange, options: [{ id: "heart", emoji: "❤️", label: "Heart" }], doubleTapValue: "heart" };
const render = async (props: Partial<ChatMessageProps>) => {
  onPress.mockClear(); onValueChange.mockClear();
  await act(async () => root.render(<HjmProvider><ChatMessage direction="incoming" author="Author" timestamp="Now" {...props}>{null}</ChatMessage></HjmProvider>));
};
const photo = (label: string) => host.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;
const click = (target: HTMLElement, detail = 1) => act(async () => { target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail })); });
const pointer = (target: HTMLElement, type: string, x: number) => act(async () => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: 10 })); });

it("opens a photo at once without mediaHold", async () => {
  await render({ media: photos(2), reactions });
  await click(photo("Photo 2"));
  expect(onPress).toHaveBeenCalledExactlyOnceWith(1);
});

it("waits for a second click under mediaHold, and never on a key press", async () => {
  await render({ media: photos(2), reactions: { ...reactions, mediaHold: true } });
  await click(photo("Photo 1"));
  expect(onPress).not.toHaveBeenCalled();
  await expect.poll(() => onPress.mock.calls).toEqual([[0]]);
  await click(photo("Photo 1")); await click(photo("Photo 1"), 2);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("heart");
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
  expect(onPress).toHaveBeenCalledTimes(1);
  await click(photo("Photo 2"), 0);
  expect(onPress).toHaveBeenLastCalledWith(1);
});

it("opens the message menu from a held photo and does not open the photo as it is let go", async () => {
  await render({ media: photos(1), reactions: { ...reactions, mediaHold: true } });
  await pointer(photo("Photo 1"), "pointerdown", 10);
  await expect.poll(() => document.querySelector(".hjm-message-reactions")).not.toBeNull();
  await pointer(photo("Photo 1"), "pointerup", 10);
  await click(photo("Photo 1"));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
  expect(onPress).not.toHaveBeenCalled();
});

it("turns a stack by drag and arrow keys, keeps focus, and stops at its ends", async () => {
  await render({ media: photos(3), mediaLayout: "stack" });
  const stack = host.querySelector<HTMLElement>(".hjm-chat-message__stack")!;
  // Synthetic pointers are not active pointers, so capture would throw.
  stack.setPointerCapture = () => undefined;
  const key = (name: string) => act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true })); });
  photo("Photo 1").focus();
  await key("ArrowLeft");
  expect(photo("Photo 1")).not.toBeNull();
  await key("ArrowRight");
  expect(document.activeElement).toBe(photo("Photo 2"));
  await pointer(photo("Photo 2"), "pointerdown", 200);
  await pointer(stack, "pointermove", 100);
  await pointer(stack, "pointerup", 100);
  expect(photo("Photo 3")).not.toBeNull();
  // The click that ends the drag opens nothing; the next one does.
  await click(photo("Photo 3"));
  expect(onPress).not.toHaveBeenCalled();
  await click(photo("Photo 3"));
  expect(onPress).toHaveBeenCalledExactlyOnceWith(2);
});

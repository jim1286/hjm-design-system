import { act } from "react";
// This proof file is listed by test/executed-scenarios.json; the workspace checker validates its cases against that registry.
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { HjmProvider } from "../src/provider.js";
import { Menu } from "../src/overlays.js";
import "../src/styles.css";
import { settled } from "./overlay-motion-helpers.js";

/** The Web Menu has a real DOM focus and keyboard model; Native proves host actions separately. */
export const menuKeyboardCases = [{ componentId: "menu" }] as const;
export const menuLongCopyCases = [{ componentId: "menu" }] as const;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  await page.viewport(1280, 720);
});

async function render(ui: React.ReactNode) {
  await act(async () => root.render(ui));
}
async function flush() {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
}

it.each(["grouped", "bottom"] as const)("%s keeps modal focus, separates rows, and runs an action after the surface closes", async presentation => {
  const action = vi.fn(() => expect(document.querySelector('[role="menu"]')).toBeNull());
  const changes = vi.fn();
  await render(<HjmProvider><Menu onOpenChange={changes} presentation={presentation} label="더보기" dismissLabel="닫기"
    trigger={<button type="button">더보기</button>} items={[{ id: "recent", label: "최근 사용" }, { id: "settings", label: "설정" }]}
    onActionAfterDismiss={action} /></HjmProvider>);
  const trigger = host.querySelector<HTMLButtonElement>("button")!;
  await act(async () => trigger.click());
  await flush();
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
  expect(menu.dataset.presentation).toBe(presentation);
  expect(menu.contains(document.activeElement)).toBe(true);
  expect(document.body.style.overflow).toBe("hidden");
  const items = menu.querySelectorAll<HTMLButtonElement>('.hjm-menu__item');
  expect(getComputedStyle(items[1]!).borderTopWidth).toBe("1px");
  await act(async () => { await settled(menu); });
  const rect = menu.getBoundingClientRect();
  expect(rect.left).toBeGreaterThanOrEqual(0);
  expect(rect.right).toBeLessThanOrEqual(window.innerWidth);
  expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight);
  if (presentation === "bottom") expect(rect.top).toBeGreaterThan(window.innerHeight / 2);
  await act(async () => items[1]!.click());
  await flush();
  await expect.poll(() => action.mock.calls).toEqual([["settings"]]);
  expect(document.activeElement).toBe(trigger);
  expect(document.body.style.overflow).not.toBe("hidden");
  await act(async () => trigger.click());
  await flush();
  expect(action).toHaveBeenCalledTimes(1);
  const dismiss = document.querySelector<HTMLButtonElement>('[role="menu"] > button')!;
  await act(async () => dismiss.click());
  await flush();
  expect(changes).toHaveBeenLastCalledWith(false, { reason: "programmatic" });
  expect(document.activeElement).toBe(trigger);
});
function key(target: Element, value: string) {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }));
}

it("opens from the trigger, moves among enabled items, typeaheads, dismisses, and restores focus", async () => {
  await render(
    <HjmProvider>
      <Menu
        label="문서 메뉴"
        trigger={<button type="button">문서</button>}
        items={[
          { id: "edit", label: "편집" },
          { id: "locked", label: "잠금", disabled: true },
          { id: "share", label: "공유" },
        ]}
      />
    </HjmProvider>,
  );
  const trigger = host.querySelector<HTMLButtonElement>("button")!;
  await act(async () => key(trigger, "ArrowDown"));
  await flush();
  const items = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
  expect(document.activeElement).toBe(items[0]);

  await act(async () => key(items[0]!, "ArrowDown"));
  expect(document.activeElement).toBe(items[2]);
  await act(async () => key(items[2]!, "편"));
  expect(document.activeElement).toBe(items[0]);
  await act(async () => key(items[0]!, "Escape"));
  await flush();
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it("wraps a long description inside the menu without widening the viewport", async () => {
  await page.viewport(320, 700);
  const longCopy = "A very long menu description that explains the account action and must wrap inside a narrow viewport without clipping or widening the menu.";
  await render(
    <HjmProvider>
      <Menu
        defaultOpen
        label="Account actions"
        trigger={<button type="button">Account</button>}
        items={[{ id: "details", label: "Account details", description: longCopy }]}
      />
    </HjmProvider>,
  );
  await flush();
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
  const description = [...menu.querySelectorAll<HTMLElement>(".hjm-menu__description")]
    .find((node) => node.textContent === longCopy)!;
  const copy = description.parentElement!;
  expect(description).toBeDefined();
  expect(copy.scrollWidth).toBeLessThanOrEqual(copy.clientWidth + 2);
  expect(menu.getBoundingClientRect().width).toBeLessThanOrEqual(window.innerWidth + 1);
});


it("retries controlled dismissal after the owner rejects it and restores focus only after acceptance", async () => {
  const changed = vi.fn();
  const view = (open: boolean) => <HjmProvider><Menu label="문서" trigger={<button>열기</button>} items={[{ id: "edit", label: "편집" }]} open={open} onOpenChange={changed} /></HjmProvider>;
  await render(view(true));
  await flush();
  const item = document.querySelector<HTMLElement>('[role="menuitem"]')!;
  await act(async () => key(item, "Escape"));
  expect(changed).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(item);
  await act(async () => key(item, "Escape"));
  expect(changed).toHaveBeenCalledTimes(2);
  await render(view(false));
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(host.querySelector("button"));
});

it("header close dismisses a bottom menu and returns focus without dispatching an action", async () => {
  const action = vi.fn();
  await render(<HjmProvider><Menu defaultOpen presentation="bottom" title="Manage" description="Packing · v2" dismissPlacement="header" dismissLabel="Close menu" label="Manage" trigger={<button>Open</button>} items={[{ id: "edit", label: "Edit" }]} onActionAfterDismiss={action} /></HjmProvider>);
  await flush();
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
  expect(menu.querySelector(".hjm-menu__subtitle")?.textContent).toBe("Packing · v2");
  expect(menu.querySelectorAll('[aria-label="Close menu"]')).toHaveLength(1);
  await act(async () => menu.querySelector<HTMLButtonElement>('[aria-label="Close menu"]')!.click());
  await flush();
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(host.querySelector("button"));
  expect(action).not.toHaveBeenCalled();
});

it.each(["footer", "none"] as const)("keeps a bottom menu's heading on the list's card, on the item labels' line (%s)", async dismissPlacement => {
  await render(<HjmProvider><Menu defaultOpen presentation="bottom" title="Manage" description="Packing · v2" dismissPlacement={dismissPlacement} dismissLabel="Close menu" label="More" trigger={<button>Open</button>} items={[{ id: "edit", label: "Edit" }]} /></HjmProvider>);
  await flush();
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!, card = menu.querySelector<HTMLElement>(".hjm-menu__card")!;
  const title = card.querySelector<HTMLElement>(".hjm-menu__title")!, item = card.querySelector<HTMLElement>(".hjm-menu__item")!;
  expect(title.getBoundingClientRect().left).toBeCloseTo(item.getBoundingClientRect().left + parseFloat(getComputedStyle(item).paddingInlineStart), 0);
  expect(document.getElementById(menu.getAttribute("aria-labelledby")!)).toBe(title);
  expect(document.getElementById(menu.getAttribute("aria-describedby")!)?.textContent).toBe("Packing · v2");
});

it.each(["footer", "header"] as const)("outlines the floating plate of a bottom menu on a dark theme only (%s)", async dismissPlacement => {
  for (const theme of ["light", "dark"] as const) {
    await render(<HjmProvider theme={theme}><Menu key={theme} defaultOpen presentation="bottom" dismissPlacement={dismissPlacement} dismissLabel="Close menu" label="Manage" trigger={<button>Open</button>} items={[{ id: "edit", label: "Edit" }]} /></HjmProvider>);
    await flush();
    const panel = document.querySelector<HTMLElement>(".hjm-menu__content")!, list = panel.querySelector(".hjm-menu__card") ?? panel.querySelector(".hjm-menu__viewport")!;
    const drawn = (node: Element) => { const style = getComputedStyle(node); return style.borderTopWidth === "1px" && style.borderTopColor !== "rgba(0, 0, 0, 0)"; };
    expect([drawn(panel), drawn(list)]).toEqual(theme === "light" ? [false, false] : dismissPlacement === "header" ? [true, false] : [false, true]);
  }
});

// 2026-12-24: the header close took the first focus, so two controls looked active and ArrowDown skipped the first item.
it.each([["grouped", "Enter"], ["grouped", "click"], ["bottom", "Enter"], ["bottom", "click"]] as const)("a header close does not take the first focus (%s, %s)", async (presentation, how) => {
  await render(<HjmProvider><Menu presentation={presentation} dismissPlacement="header" dismissLabel="닫기" label="더보기" trigger={<button>Open</button>}
    items={[{ id: "save", label: "저장" }, { id: "share", label: "공유" }]} /></HjmProvider>);
  const trigger = host.querySelector<HTMLButtonElement>("button")!;
  trigger.focus();
  await act(async () => how === "click" ? trigger.click() : key(trigger, how));
  await flush();
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!, close = menu.querySelector<HTMLButtonElement>('[aria-label="닫기"]')!;
  const [save, share] = [...menu.querySelectorAll<HTMLButtonElement>(".hjm-menu__item")];
  expect(document.activeElement).toBe(save);
  await act(async () => key(save!, "ArrowDown"));
  await flush();
  expect(document.activeElement).toBe(share);
  await act(async () => close.focus());
  expect(getComputedStyle(share!).boxShadow).toBe("none");
  await act(async () => key(close, "ArrowDown"));
  await flush();
  expect(document.activeElement).toBe(save);
  await act(async () => close.focus());
  await act(async () => key(close, "ArrowUp"));
  await flush();
  expect(document.activeElement).toBe(share);
});

it("a header close keeps focus through a render, and has the first focus when no item can take it", async () => {
  const view = (status: "idle" | "loading") => <HjmProvider><Menu key={status} defaultOpen presentation="bottom" dismissPlacement="header" dismissLabel="닫기" label="더보기" trigger={<button>Open</button>}
    asyncState={status === "idle" ? { status } : { status, message: "불러오는 중" }} items={[{ id: "save", label: "저장" }]} /></HjmProvider>;
  const close = () => document.querySelector<HTMLButtonElement>('[aria-label="닫기"]')!;
  await render(view("loading"));
  await flush();
  expect(document.activeElement).toBe(close());
  await render(view("idle"));
  await flush();
  await act(async () => close().focus());
  await render(view("idle"));
  await flush();
  expect(document.activeElement).toBe(close());
});

const letters = ["a", "b", "c", "d"].map((id) => ({ id, label: id.toUpperCase() }));
const listMenu = (props: Partial<React.ComponentProps<typeof Menu>>) => <HjmProvider><Menu dismissPlacement="header" dismissLabel="닫기" label="더보기"
  trigger={<button>Open</button>} items={letters} {...props as object} /></HjmProvider>;
const openWith = async (value: string) => {
  const trigger = host.querySelector<HTMLButtonElement>("button")!;
  trigger.focus();
  await act(async () => key(trigger, value));
  await flush();
};
const pressed = async (value: string) => { await act(async () => key(document.activeElement!, value)); await flush(); };
const focusedText = () => document.activeElement?.textContent;
const marked = () => document.querySelector(".hjm-menu__item[data-active]")?.textContent;

// 2026-12-24 review of 568e3048: focus stayed on the close button when the items arrived.
it.each([["bottom", "ArrowDown", "A"], ["grouped", "ArrowUp", "D"], ["anchored", "ArrowDown", "A"]] as const)("focus moves to the items when they arrive, once (%s, %s)", async (presentation, how, first) => {
  await render(listMenu({ presentation, asyncState: { status: "loading", message: "불러오는 중" }, items: [] }));
  await openWith(how);
  const parked = document.activeElement;
  expect(document.querySelector('[role="menu"]')!.contains(parked)).toBe(true);
  await render(listMenu({ presentation }));
  await flush();
  expect(focusedText()).toBe(first);
});

it("leaves focus on the close button when the reader moved while the items were loading", async () => {
  await render(listMenu({ presentation: "bottom", asyncState: { status: "loading", message: "불러오는 중" } }));
  await openWith("ArrowDown");
  await pressed("Tab");
  await render(listMenu({ presentation: "bottom" }));
  await flush();
  expect(document.activeElement?.getAttribute("aria-label")).toBe("닫기");
});

// 2026-12-24 review of c8a83cf2: an arrow pressed while every item was disabled dropped the way back to the item.
it.each(["ArrowDown", "End"])("goes back to its item after a reload, even when %s was pressed meanwhile", async (value) => {
  await render(listMenu({ presentation: "bottom" }));
  await openWith("ArrowDown");
  await pressed("ArrowDown");
  await render(listMenu({ presentation: "bottom", asyncState: { status: "loading", message: "불러오는 중" } }));
  await flush();
  await pressed(value);
  await render(listMenu({ presentation: "bottom" }));
  await flush();
  expect(focusedText()).toBe("B");
});

// The position used to be an index: an item added above split the mark from the focus and ArrowDown went to the first item.
it.each(["bottom", "anchored"] as const)("the roving focus follows its item, then the nearest one (%s)", async (presentation) => {
  const show = async (items: readonly { id: string; label: string; disabled?: boolean }[]) => { await render(listMenu({ presentation, items })); await flush(); };
  const at = (text: string) => { expect(focusedText()).toBe(text); expect(marked()).toBe(text); };
  await show(letters);
  await openWith("ArrowDown");
  await pressed("ArrowDown");
  await show([{ id: "new", label: "NEW" }, ...letters]);
  at("B");
  await pressed("ArrowDown");
  at("C");
  await show(letters.slice(1));
  at("C");
  await show(letters.filter(({ id }) => id !== "c"));
  at("D");
  await show(letters.map((item) => item.id === "d" ? { ...item, disabled: true } : item));
  at("C");
});

// Hover used to be CSS only, so the pointed item and the first item each drew a ring.
it.each(["bottom", "anchored"] as const)("the pointed item is the one active item (%s)", async (presentation) => {
  await render(listMenu({ presentation }));
  await openWith("ArrowDown");
  const third = [...document.querySelectorAll<HTMLElement>(".hjm-menu__item")][2]!;
  const move = (screenX: number) => act(async () => { third.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, screenX })); });
  await move(40); await move(41);
  expect(focusedText()).toBe("C");
  expect(marked()).toBe("C");
  expect(document.querySelectorAll(".hjm-menu__item[data-active]")).toHaveLength(1);
  await pressed("ArrowDown");
  expect(focusedText()).toBe("D");
  // The same screen position again is WebKit's answer to a scroll, not the reader's hand.
  await move(41);
  expect(focusedText()).toBe("D");
});

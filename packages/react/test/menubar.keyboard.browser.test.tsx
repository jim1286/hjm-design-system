import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { userEvent } from "vitest/browser";
import executedScenarioRegistry from "./executed-scenarios.json" with { type: "json" };
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { Menubar } from "../src/menubar.js";
import { Dialog } from "../src/overlays.js";
import { Popover } from "../src/popover.js";
import { HjmProvider } from "../src/provider.js";
import { tap } from "./touch-tap.js";
import "../src/styles.css";

let host: HTMLDivElement;
let root: Root;

export const menubarKeyboardCases = [{ componentId: "menubar" }] as const;

const menus = [
  {
    id: "file",
    label: "파일",
    items: [
      { id: "new", label: "새 문서", textValue: "새 문서" },
      { id: "save", label: "저장", textValue: "저장", disabled: true },
      { id: "quit", label: "종료", textValue: "종료" },
    ],
  },
  {
    id: "edit",
    label: "편집",
    disabled: true,
    items: [{ id: "copy", label: "복사", textValue: "복사" }],
  },
  {
    id: "view",
    label: "보기",
    items: [{ id: "zoom", label: "확대", textValue: "확대" }],
  },
] as const;

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

it("supports browser keyboard focus, menu navigation, disabled state, and action activation", async () => {
  expect(executedScenarioRegistry.executions.find(({ proofFile }) => proofFile === "test/menubar.keyboard.browser.test.tsx")?.scenarios.map(({ id }) => id)).toContain("keyboard");
  const onAction = vi.fn();
  await act(async () => root.render(
    <HjmProvider>
      <Menubar
        descriptor={{ accessibilityLabel: "주 메뉴", menus }}
        onAction={onAction}
      />
    </HjmProvider>,
  ));

  const menubar = host.querySelector<HTMLElement>('[role="menubar"]')!;
  const file = host.querySelector<HTMLButtonElement>('[role="menubar"] button[aria-haspopup="menu"]:nth-of-type(1)')!;
  const view = [...host.querySelectorAll<HTMLButtonElement>('[role="menubar"] button[aria-haspopup="menu"]')][2]!;

  expect(menubar.getAttribute("aria-label")).toBe("주 메뉴");
  await act(async () => userEvent.tab());
  expect(document.activeElement).toBe(file);
  expect(file.tabIndex).toBe(0);
  expect(view.tabIndex).toBe(-1);

  // Arrow navigation skips the disabled menu and wraps in the enabled set.
  await act(async () => userEvent.keyboard("{ArrowRight}"));
  expect(document.activeElement).toBe(view);
  expect(view.tabIndex).toBe(0);
  await act(async () => userEvent.keyboard("{ArrowRight}"));
  expect(document.activeElement).toBe(file);

  // ArrowDown opens the focused menu; aria-expanded and the named menu expose its state.
  await act(async () => userEvent.keyboard("{ArrowDown}"));
  expect(file.getAttribute("aria-expanded")).toBe("true");
  const panel = document.querySelector<HTMLElement>('[role="menu"]')!;
  expect(panel.getAttribute("aria-label")).toBe("파일");
  expect(panel.querySelector('[role="menuitem"][aria-disabled="true"]')?.textContent).toContain("저장");

  // The disabled entry is skipped by arrow navigation; the next keyboard activation runs 종료.
  await act(async () => userEvent.keyboard("{ArrowDown}"));
  expect(panel.querySelector('[data-active=""]')?.textContent).toContain("종료");
  await act(async () => userEvent.keyboard("{Enter}"));
  expect(onAction).toHaveBeenCalledOnce();
  expect(onAction).toHaveBeenCalledWith("quit", "file");
  expect(file.getAttribute("aria-expanded")).toBe("false");
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.activeElement).toBe(file);
});

it("keeps the keyboard item when layout causes a late mouse enter, then follows actual mouse movement", async () => {
  await act(async () => root.render(<HjmProvider><Menubar descriptor={{ accessibilityLabel: "주 메뉴", menus }} onAction={() => undefined} /></HjmProvider>));
  const file = host.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
  await act(async () => file.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}{ArrowDown}"));
  const panel = document.querySelector<HTMLElement>('[role="menu"]')!;
  const first = panel.querySelector<HTMLElement>('[role="menuitem"]')!;
  expect(panel.querySelector('[data-active=""]')?.textContent).toContain("종료");
  // Browsers can enter a newly positioned popup under a stationary cursor;
  // that boundary event is not a user's request to undo keyboard navigation.
  await act(async () => first.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body })));
  expect(panel.querySelector('[data-active=""]')?.textContent).toContain("종료");
  // The pointer has to be known somewhere before a move counts as one.
  await act(async () => userEvent.hover(file));
  await act(async () => userEvent.hover(first));
  expect(panel.querySelector('[data-active=""]')?.textContent).toContain("새 문서");
});


it("closes the expanded menu before its containing dialog on Escape", async () => {
  await act(async () => root.render(<HjmProvider reducedMotion><Dialog defaultOpen trigger={<button>부모 열기</button>} title="부모" closeLabel="닫기"><Menubar descriptor={{ accessibilityLabel: "메뉴", menus }} onAction={() => {}} /></Dialog></HjmProvider>));
  await act(async () => document.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}{Escape}"));
  expect(document.querySelector('[role="menu"]')).toBeNull();
  expect(document.querySelector('.hjm-dialog')).not.toBeNull();
});

it("recovers focus and closes a removed menu while keeping the next menu usable", async () => {
  const action = vi.fn();
  const view = (removed: boolean) => <HjmProvider><Menubar descriptor={{ accessibilityLabel: "메뉴", menus: removed ? menus.filter(menu => menu.id !== "file") : menus }} onAction={action} /></HjmProvider>;
  await act(async () => root.render(view(false)));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}"));
  await act(async () => root.render(view(true)));
  const remaining = host.querySelector<HTMLButtonElement>('.hjm-menubar__label:not(:disabled)')!;
  expect(document.activeElement).toBe(remaining);
  expect(remaining.tabIndex).toBe(0);
  expect(document.querySelector('[role="menu"]')).toBeNull();
  await act(async () => userEvent.keyboard("{ArrowDown}{Enter}"));
  expect(action).toHaveBeenCalledExactlyOnceWith("zoom", "view");
});

it("keeps an enabled active item when the open menu items shrink", async () => {
  const action = vi.fn();
  const view = (shrunk: boolean) => <HjmProvider><Menubar descriptor={{ accessibilityLabel: "메뉴", menus: [{ ...menus[0], items: shrunk ? [menus[0].items[0]] : menus[0].items }] }} onAction={action} /></HjmProvider>;
  await act(async () => root.render(view(false)));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}{ArrowDown}"));
  await act(async () => root.render(view(true)));
  expect(document.querySelector('[role="menu"] [data-active]')?.textContent).toContain("새 문서");
  await act(async () => userEvent.keyboard("{Enter}"));
  expect(action).toHaveBeenCalledExactlyOnceWith("new", "file");
});


it("keeps focus outside while replacing a previously focused menu", async () => {
  const view = (removed: boolean) => <HjmProvider><button data-outside>외부</button><Menubar descriptor={{ accessibilityLabel: "메뉴", menus: removed ? menus.filter(menu => menu.id !== "file") : menus }} onAction={() => {}} /></HjmProvider>;
  await act(async () => root.render(view(false)));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  const outside = host.querySelector<HTMLButtonElement>("[data-outside]")!;
  await act(async () => outside.focus());
  await act(async () => root.render(view(true)));
  expect(document.activeElement).toBe(outside);
  expect(host.querySelector('.hjm-menubar__label:not(:disabled)')?.getAttribute("tabindex")).toBe("0");
});

it("recovers to the next enabled label when the open menu becomes disabled", async () => {
  const view = (disabled: boolean) => <HjmProvider><Menubar descriptor={{ accessibilityLabel: "메뉴", menus: menus.map(menu => menu.id === "file" ? { ...menu, disabled } : menu) }} onAction={() => {}} /></HjmProvider>;
  await act(async () => root.render(view(false)));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}"));
  await act(async () => root.render(view(true)));
  expect(document.activeElement?.textContent).toBe("보기");
  expect(document.querySelector('[role="menu"]')).toBeNull();
});

it("mirrors horizontal arrow navigation in RTL while Home and End keep logical endpoints", async () => {
  const rtlMenus = menus.map(menu => ({ ...menu, disabled: false }));
  await act(async () => root.render(<HjmProvider direction="rtl"><Menubar descriptor={{ accessibilityLabel: "RTL 메뉴", menus: rtlMenus }} onAction={() => {}} /></HjmProvider>));
  const labels = [...host.querySelectorAll<HTMLButtonElement>(".hjm-menubar__label")];
  await act(async () => labels[0]!.focus());
  await act(async () => userEvent.keyboard("{ArrowDown}{ArrowLeft}"));
  // While a menu is open its panel holds focus and names the chosen item; the open label is the place in the bar.
  const expectOpen = (index: number) => {
    expect(labels.map(label => label.getAttribute("aria-expanded"))).toEqual(labels.map((_, at) => String(at === index)));
    const panel = document.querySelector<HTMLElement>('[role="menu"]')!;
    expect(document.activeElement).toBe(panel);
    expect(document.getElementById(panel.getAttribute("aria-activedescendant")!)?.textContent).toContain(rtlMenus[index]!.items[0]!.label);
  };
  expectOpen(1);
  await act(async () => userEvent.keyboard("{ArrowRight}"));
  expectOpen(0);
  await act(async () => userEvent.keyboard("{Escape}{End}"));
  expect(document.activeElement).toBe(labels[2]);
  await act(async () => userEvent.keyboard("{Home}"));
  expect(document.activeElement).toBe(labels[0]);
  await act(async () => userEvent.keyboard("{ArrowLeft}"));
  expect(document.activeElement).toBe(labels[1]);
});

it("reaches the first and last item of the open menu with Home and End", async () => {
  await act(async () => root.render(<HjmProvider><Menubar descriptor={{ accessibilityLabel: "메뉴", menus: [
    { id: "file", label: "파일", items: [{ id: "a", label: "하나", textValue: "하나" }, { id: "b", label: "둘", textValue: "둘" }, { id: "c", label: "셋", textValue: "셋" }, { id: "d", label: "넷", textValue: "넷", disabled: true }] },
    { id: "view", label: "보기", items: [{ id: "e", label: "다섯", textValue: "다섯" }] },
  ] }} onAction={() => {}} /></HjmProvider>));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.focus());
  const active = () => document.getElementById(document.querySelector('[role="menu"]')!.getAttribute("aria-activedescendant")!)?.textContent;
  await act(async () => userEvent.keyboard("{ArrowDown}{End}"));
  expect(active()).toContain("셋");
  await act(async () => userEvent.keyboard("{Home}"));
  expect(active()).toContain("하나");
});

it.each(["mouse", "touch"] as const)("closes for a %s press on a page scrolled past the bar without moving the page or losing the press", async pointer => {
  const pressed = vi.fn();
  await act(async () => root.render(<HjmProvider reducedMotion><Menubar descriptor={{ accessibilityLabel: "메뉴", menus }} onAction={() => {}} /><div style={{ paddingTop: 1300, height: 3000 }}><button id="body" type="button" onClick={pressed}>본문</button></div></HjmProvider>));
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.click());
  await vi.waitFor(() => expect(document.activeElement!.getAttribute("role")).toBe("menu"));
  const body = document.getElementById("body")!;
  await act(async () => { window.scrollTo(0, 1000); await new Promise(resolve => setTimeout(resolve, 50)); });
  expect(window.scrollY).toBe(1000);
  await act(async () => { await (pointer === "mouse" ? userEvent.click(body) : tap(body)); });
  await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
  expect(window.scrollY).toBe(1000);
  expect(pressed).toHaveBeenCalledOnce();
  // The keys still bring the bar back into view.
  await act(async () => { host.querySelector<HTMLButtonElement>(".hjm-menubar__label")!.click(); });
  await vi.waitFor(() => expect(document.activeElement!.getAttribute("role")).toBe("menu"));
  await act(async () => { window.scrollTo(0, 1000); });
  await act(async () => userEvent.keyboard("{Escape}"));
  expect(window.scrollY).toBeLessThan(100);
  window.scrollTo(0, 0);
});

it.each(["last", "first"] as const)("keeps Tab inside a Dialog whose %s stop is a Menubar with an open menu", async place => {
  const bar = <Menubar descriptor={{ accessibilityLabel: "메뉴", menus }} onAction={() => {}} />, field = <input aria-label="이름" />;
  await act(async () => root.render(<HjmProvider reducedMotion><Dialog defaultOpen trigger={<button>부모 열기</button>} title="부모" closeLabel="닫기">{place === "last" ? <>{field}{bar}</> : <>{bar}{field}</>}</Dialog></HjmProvider>));
  const label = document.querySelector<HTMLButtonElement>(".hjm-menubar__label")!, close = document.querySelector<HTMLButtonElement>('.hjm-dialog [aria-label="닫기"]')!, name = document.querySelector<HTMLElement>('[aria-label="이름"]')!;
  if (place === "first") close.disabled = true;
  const open = async () => {
    await act(async () => label.focus()); await act(async () => userEvent.keyboard("{ArrowDown}"));
    await vi.waitFor(() => expect(document.activeElement!.getAttribute("role")).toBe("menu"));
  };
  for (const [keys, target] of [["{Tab}", place === "last" ? close : name], ["{Shift>}{Tab}{/Shift}", name]] as const) {
    await open();
    await act(async () => userEvent.keyboard(keys));
    expect(document.activeElement).toBe(target);
    await vi.waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
    expect(document.activeElement).toBe(target);
  }
});

it.each(["last", "first"] as const)("walks a Popover's own buttons inside a Dialog whose %s stop is the Popover's trigger", async place => {
  const popover = <Popover trigger={<button>필터</button>} title="필터" closeLabel="필터 닫기"><button>하나</button><button>둘</button><button>셋</button></Popover>, field = <input aria-label="이름" />;
  await act(async () => root.render(<HjmProvider reducedMotion><Dialog defaultOpen trigger={<button>부모 열기</button>} title="부모" closeLabel="닫기">{place === "last" ? <>{field}{popover}</> : <>{popover}{field}</>}</Dialog></HjmProvider>));
  const named = (text: string) => [...document.querySelectorAll("button")].find(button => button.textContent === text)!;
  const close = document.querySelector<HTMLButtonElement>('.hjm-dialog [aria-label="닫기"]')!;
  if (place === "first") close.disabled = true;
  await act(async () => named("필터").click());
  await vi.waitFor(() => expect(document.querySelector('[data-hjm-popover-content][data-state="open"]')).not.toBeNull());
  const press = async (from: string, keys: string) => { await act(async () => named(from).focus()); await act(async () => userEvent.keyboard(keys)); return document.activeElement; };
  expect(await press("둘", "{Shift>}{Tab}{/Shift}")).toBe(named("하나"));
  expect(await press("셋", "{Shift>}{Tab}{/Shift}")).toBe(named("둘"));
  expect(await press("하나", "{Tab}")).toBe(named("둘"));
  expect(await press("셋", "{Tab}")).toBe(place === "last" ? close : named("필터"));
});

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { HjmProvider } from "../src/provider.js";
import { Dialog, Menu, Sheet } from "../src/overlays.js";
import { SidePanel } from "../src/side-panel.js";
import { DatePicker } from "../src/date-picker.js";
import { TagsInput } from "../src/tags-input.js";
import { InlineConfirm } from "../src/inline-confirm.js";
import { InlineEdit } from "../src/collection-editing.js";
import { ColorPicker } from "../src/color-picker.js";
import { Combobox } from "../src/advanced-forms.js";
import { Select } from "../src/select.js";
import { ContextMenu } from "../src/context-menu.js";
import { Popover } from "../src/popover.js";
import { SortableCollection } from "../src/sortable.js";
import { SwipeActions } from "../src/swipe-actions.js";
import { Mentions } from "../src/mentions.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 30)); });
const render = async (ui: React.ReactNode) => { await act(async () => root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>)); await settle(); };
const keys = async (text: string) => { await act(async () => userEvent.keyboard(text)); await settle(); };
const find = (selector: string) => document.querySelector<HTMLElement>(selector);
const button = (text: string) => [...document.querySelectorAll("button")].find((node) => node.textContent === text || node.getAttribute("aria-label") === text)!;
const click = async (node: HTMLElement) => { await act(async () => node.click()); await settle(); };
const dispatch = async (node: EventTarget, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...init });
  await act(async () => { node.dispatchEvent(event); }); await settle();
  return event;
};

const open = vi.fn();
beforeEach(() => open.mockClear());
const inDialog = (children: React.ReactNode) => <Dialog defaultOpen trigger={<button>열기</button>} title="부모" closeLabel="닫기" onOpenChange={open}>{children}</Dialog>;
const inSheet = (children: React.ReactNode) => <Sheet defaultOpen trigger={<button>열기</button>} title="부모" closeLabel="닫기" onOpenChange={open}>{children}</Sheet>;
const inPanel = (children: React.ReactNode) => <SidePanel defaultOpen trigger={<button>열기</button>} title="부모" closeLabel="닫기" dismissPolicy={{ modal: false, dismissible: true, escapeDismiss: true, dismissWhileBusy: false }} onOpenChange={open}>{children}</SidePanel>;

const grid = { todayDate: "2026-10-01", cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` })), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const };
const picker = <DatePicker descriptor={{ label: "날짜", grid, displayValue: null, placeholder: "선택" }} monthLabel="2026년 10월" composeAccessibleName={(detail) => detail.date} clearLabel="지우기" closeLabel="달력 닫기" />;
function Color() { const [value, setValue] = useState("#112233"); return <ColorPicker label="색" labels={{ hex: "HEX", hue: "h", saturation: "s", brightness: "b", opacity: "o", invalid: "잘못" }} value={value} onValueChange={setValue} />; }
function Mention() { const [value, setValue] = useState(""); return <Mentions label="글" value={value} onValueChange={setValue} triggers={[{ id: "p", trigger: "@" }]} candidates={[{ id: "s", label: "Seoul" }]} emptyMessage="없음" listLabel="후보" />; }
const confirmStep = (onConfirm: () => void | Promise<void> = () => {}) => <InlineConfirm label="삭제" prompt="지울까요" confirmLabel="지우기" cancelLabel="유지" pendingLabel="지우는 중" successLabel="지움" errorLabel="실패" onConfirm={onConfirm} />;
const edit = (onSave: () => void | Promise<void> = () => {}) => <InlineEdit id="a" value="제목" label="이름" editLabel="고치기" saveLabel="저장" cancelLabel="취소" errorLabel="실패" onSave={onSave} />;

type Case = readonly [name: string, ui: React.ReactNode, enter: () => Promise<void>, isOpen: () => boolean];
const type = async (selector: string, text: string) => { await act(async () => find(selector)!.focus()); await keys(text); };
const cases: readonly Case[] = [
  ["DatePicker", picker, () => click(find(".hjm-date-picker__trigger")!), () => find(".hjm-date-picker__popover") !== null],
  ["TagsInput", <TagsInput label="태그" composeRemoveLabel={(tag) => tag} suggestions={[{ id: "a", label: "apple" }]} />, () => type(".hjm-tags-input__input", "ap"), () => find(".hjm-tags-input__suggestions") !== null],
  ["InlineConfirm", confirmStep(), () => click(button("삭제")), () => find('[role="group"][aria-label="지울까요"]') !== null],
  ["InlineEdit field", edit(), () => click(button("고치기")), () => button("취소") !== undefined],
  ["InlineEdit button", edit(), async () => { await click(button("고치기")); await act(async () => button("취소").focus()); }, () => button("취소") !== undefined],
  ["ColorPicker draft", <Color />, () => type(".hjm-color-picker__hex input", "9"), () => (find(".hjm-color-picker__hex input") as HTMLInputElement).value !== "#112233"],
  ["Mentions", <Mention />, () => type("textarea", "@"), () => find(".hjm-mentions__list") !== null],
  ["Select", <Select label="고르기" items={[{ id: "a", label: "A", textValue: "A" }]} placeholder="선택" emptySelectionLabel="선택 안 함" />, async () => { await act(async () => find(".hjm-select__trigger")!.focus()); await keys("{ArrowDown}"); }, () => find(".hjm-select__listbox") !== null],
  ["Combobox", <Combobox label="도시" items={[{ value: "s", label: "Seoul" }]} emptyMessage="없음" loadingMessage="읽는 중" selectionRequiredMessage="선택" />, () => type('input[role="combobox"]', "{ArrowDown}"), () => find(".hjm-combobox__listbox") !== null],
  ["Menu", <Menu label="메뉴" trigger={<button>메뉴 열기</button>} items={[{ id: "e", label: "편집" }]} />, () => click(button("메뉴 열기")), () => find('[role="menu"]') !== null],
  ["Popover", <Popover trigger={<button>도움말</button>} title="도움말" closeLabel="도움말 닫기"><input aria-label="안" /></Popover>, () => click(button("도움말")), () => find(".hjm-popover") !== null],
  ["Popover with focus on its trigger", <Popover trigger={<button>도움말</button>} title="도움말" closeLabel="도움말 닫기" />, async () => { await click(button("도움말")); await act(async () => button("도움말").focus()); }, () => find(".hjm-popover") !== null],
  ["Popover whose input stops the key", <Popover trigger={<button>도움말</button>} title="도움말" closeLabel="도움말 닫기"><input aria-label="안" onKeyDown={(event) => event.stopPropagation()} /></Popover>, async () => { await click(button("도움말")); await act(async () => find('[aria-label="안"]')!.focus()); }, () => find(".hjm-popover") !== null],
  ["ContextMenu", <ContextMenu accessibilityLabel="메뉴" items={[{ id: "e", label: "편집", textValue: "편집" }]} onAction={() => {}}><span>줄</span></ContextMenu>, async () => { await act(async () => find(".hjm-context-menu-host")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20 }))); await settle(); }, () => find(".hjm-context-menu") !== null],
  ["SwipeActions", <SwipeActions label="동작" actionsLabel="더 보기" actions={[{ id: "d", label: "지우기", intent: "danger" }]} onAction={() => {}} onError={() => {}}><span>줄</span></SwipeActions>, async () => { await act(async () => button("더 보기").focus()); await click(button("더 보기")); }, () => button("더 보기").getAttribute("aria-expanded") === "true"],
  ["Menu with focus on its trigger", <Menu label="메뉴" trigger={<button>메뉴 열기</button>} items={[{ id: "e", label: "편집" }]} />, async () => { await click(button("메뉴 열기")); await act(async () => button("메뉴 열기").focus()); }, () => find('[role="menu"]') !== null],
];

describe.each([["Dialog", inDialog], ["Sheet", inSheet], ["non-modal SidePanel", inPanel]] as const)("Escape in a %s", (_, wrap) => {
  it.each(cases)("closes an open %s first and the surface second", async (_name, ui, enter, isOpen) => {
    await render(wrap(ui)); await enter();
    expect(isOpen()).toBe(true);
    await keys("{Escape}");
    expect(isOpen()).toBe(false); expect(open).not.toHaveBeenCalled();
    await keys("{Escape}");
    expect(open.mock.calls).toEqual([[false, { reason: "escape" }]]);
  });
  it("still closes when an input inside stops the key's propagation", async () => {
    await render(wrap(<input aria-label="편집기" onKeyDown={(event) => event.stopPropagation()} />));
    await type('[aria-label="편집기"]', "a{Escape}");
    expect(open.mock.calls).toEqual([[false, { reason: "escape" }]]);
  });
  it("leaves an Escape a product input used", async () => {
    await render(wrap(<input aria-label="편집기" onKeyDown={(event) => { event.preventDefault(); event.stopPropagation(); }} />));
    await type('[aria-label="편집기"]', "{Escape}");
    expect(open).not.toHaveBeenCalled();
  });
  it("ignores the Escape of a composition", async () => {
    await render(wrap(<input aria-label="편집기" />)); await act(async () => find('[aria-label="편집기"]')!.focus());
    await dispatch(find('[aria-label="편집기"]')!, { isComposing: true });
    await dispatch(find('[aria-label="편집기"]')!, { keyCode: 229 });
    expect(open).not.toHaveBeenCalled();
    expect((await dispatch(find('[aria-label="편집기"]')!)).defaultPrevented).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });
  it("keeps a pending step and what surrounds it", async () => {
    await render(wrap(confirmStep(() => new Promise(() => {})))); await click(button("삭제")); await click(button("지우기"));
    await act(async () => [...document.querySelectorAll("button")].find((node) => node.textContent?.includes("지우는 중"))!.focus());
    await keys("{Escape}");
    expect(open).not.toHaveBeenCalled(); expect(document.body.textContent).toContain("지우는 중");
  });
});

it("closes only the top of two modals, also when a handler inside it closes it", async () => {
  const outer = vi.fn();
  function Inner({ own }: { own: boolean }) {
    const [shown, setShown] = useState(true);
    return <Dialog open={shown} onOpenChange={setShown} title="안" closeLabel="안 닫기"><input aria-label="안쪽" onKeyDown={(event) => { if (own && event.key === "Escape") setShown(false); }} /></Dialog>;
  }
  for (const own of [false, true]) {
    outer.mockClear();
    await render(<Dialog key={String(own)} open onOpenChange={outer} title="밖" closeLabel="밖 닫기"><Inner own={own} /></Dialog>);
    await type('[aria-label="안쪽"]', "{Escape}");
    expect(find('[aria-label="안쪽"]')).toBeNull(); expect(outer).not.toHaveBeenCalled();
    await keys("{Escape}"); expect(outer).toHaveBeenCalledTimes(1);
  }
});

it("closes for an Escape with focus on the body, and not while locked", async () => {
  await render(<Dialog open onOpenChange={open} title="잠김" closeLabel="닫기" busy>본문</Dialog>);
  await act(async () => (document.activeElement as HTMLElement).blur());
  await dispatch(document.body); expect(open).not.toHaveBeenCalled();
  await render(<Dialog open onOpenChange={open} title="잠김" closeLabel="닫기">본문</Dialog>);
  await act(async () => (document.activeElement as HTMLElement).blur());
  expect(document.activeElement).toBe(document.body);
  await dispatch(document.body); expect(open).toHaveBeenCalledTimes(1);
});

describe("a page behind the modal that closes itself on an unused Escape", () => {
  const behind = vi.fn();
  const onDocument = (event: KeyboardEvent) => { if (event.key === "Escape" && !event.defaultPrevented) behind(); };
  beforeEach(() => { behind.mockClear(); document.addEventListener("keydown", onDocument); });
  afterEach(() => document.removeEventListener("keydown", onDocument));
  const page = (modal: React.ReactNode) => <div onKeyDown={(event) => { if (event.key === "Escape" && !event.defaultPrevented) behind(); }}>{modal}</div>;

  it.each([["Dialog", inDialog], ["Sheet", inSheet], ["non-modal SidePanel", inPanel]] as const)("sees the Escape of a %s as used", async (_, wrap) => {
    await render(page(wrap(<input aria-label="안쪽" />)));
    await type('[aria-label="안쪽"]', "{Escape}");
    expect(open).toHaveBeenCalledTimes(1); expect(behind).not.toHaveBeenCalled();
  });
  it("also with focus on the body, on a popover inside and without a provider", async () => {
    await render(page(inDialog(<Popover trigger={<button>도움말</button>} title="도움말" closeLabel="도움말 닫기" />)));
    await click(button("도움말")); await keys("{Escape}");
    expect(find(".hjm-popover")).toBeNull(); expect(open).not.toHaveBeenCalled();
    await act(async () => (document.activeElement as HTMLElement).blur()); await dispatch(document.body);
    expect(open).toHaveBeenCalledTimes(1); expect(behind).not.toHaveBeenCalled();
    open.mockClear();
    await act(async () => root.render(page(inDialog(<input aria-label="안쪽" />)))); await settle();
    await type('[aria-label="안쪽"]', "{Escape}");
    expect(open).toHaveBeenCalledTimes(1); expect(behind).not.toHaveBeenCalled();
  });
});

it("cancels a pointer drag before the dialog around it", async () => {
  const cancel = vi.fn();
  await render(inDialog(<SortableCollection label="목록" items={[{ id: "a", label: "하나" }, { id: "b", label: "둘" }]} renderItem={(item) => item.label} onCommit={() => {}} onCancel={cancel}
    labels={{ handle: (item) => `${item.label} 옮기기`, previous: () => "위로", next: () => "아래로", instructions: "안내", dragStart: () => "시작", dragCancel: "취소", position: () => "자리" }} />));
  const handle = button("하나 옮기기"); const { left, top } = handle.getBoundingClientRect();
  const pointer = (target: EventTarget, type: string, y: number) => act(async () => { target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, clientX: left + 10, clientY: top + y })); await new Promise((done) => setTimeout(done, 50)); });
  handle.focus();
  await pointer(handle, "pointerdown", 10); await pointer(document, "pointermove", 20); await pointer(document, "pointermove", 40); await settle();
  // Safari gives a pressed button no focus, so the key comes from the body.
  await act(async () => handle.blur()); await dispatch(document.body);
  expect(cancel).toHaveBeenCalledTimes(1); expect(open).not.toHaveBeenCalled();
  await dispatch(document.body); expect(open).toHaveBeenCalledTimes(1);
});

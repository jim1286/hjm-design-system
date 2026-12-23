import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { HjmProvider } from "../src/provider.js";
import { CommandPalette } from "../src/command-palette.js";
import { DatePicker } from "../src/date-picker.js";
import { Mentions } from "../src/mentions.js";
import { TagsInput } from "../src/tags-input.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 30)); });
const render = async (ui: React.ReactNode) => { await act(async () => root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>)); await settle(); };
const option = () => document.querySelector<HTMLElement>('[role="option"]')!;
const chosen = vi.fn();
beforeEach(() => chosen.mockClear());

function Mention() { const [value, setValue] = useState(""); return <Mentions label="글" value={value} onValueChange={(next) => { setValue(next); if (next.includes("Seoul")) chosen(); }} triggers={[{ id: "p", trigger: "@" }]} candidates={[{ id: "s", label: "Seoul" }]} emptyMessage="없음" listLabel="후보" />; }
const palette = <CommandPalette descriptor={{ accessibilityLabel: "명령", searchPlaceholder: "찾기", emptyMessage: "없음" }} source={{ items: [{ id: "del", label: "삭제", textValue: "삭제", tone: "danger" }] }} query="" onQueryChange={() => {}} onActivate={chosen} defaultOpen />;
const type = async (selector: string, text: string) => { await act(async () => host.querySelector<HTMLElement>(selector)!.focus()); await act(async () => userEvent.keyboard(text)); await settle(); };

describe.each([
  ["CommandPalette", () => render(palette)],
  ["TagsInput", async () => { await render(<TagsInput label="태그" composeRemoveLabel={(tag) => tag} onTagsChange={chosen} commitKeys={["Enter", "Blur"]} suggestions={[{ id: "a", label: "apple" }]} />); await type("input", "ap"); }],
  ["Mentions", async () => { await render(<Mention />); await type("textarea", "@"); }],
] as const)("a %s option", (_, show) => {
  it("ignores the right and middle buttons", async () => {
    await show();
    await act(async () => userEvent.click(option(), { button: "right" })); await act(async () => userEvent.click(option(), { button: "middle" }));
    expect(chosen).not.toHaveBeenCalled();
  });
  it("is taken back by letting go elsewhere", async () => {
    await show();
    const away = document.createElement("div"); away.style.cssText = "position:fixed;right:0;bottom:0;width:20px;height:20px;z-index:99999"; document.body.append(away);
    await act(async () => userEvent.dragAndDrop(option(), document.querySelector<HTMLElement>(".hjm-command-palette__search") ?? away)); away.remove();
    expect(chosen).not.toHaveBeenCalled(); expect(option()).not.toBeNull();
  });
  it("runs once on a click and on an assistive technology's click", async () => {
    await show(); await act(async () => userEvent.click(option())); await settle();
    expect(chosen).toHaveBeenCalledTimes(1);
    await act(async () => root.unmount()); root = createRoot(host); chosen.mockClear();
    await show(); await act(async () => option().click()); await settle();
    expect(chosen).toHaveBeenCalledTimes(1);
  });
});

const grid = { todayDate: "2026-10-01", cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` })), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const };
describe("DatePicker presses", () => {
  const moved = vi.fn(); const opened = vi.fn();
  const show = async () => {
    moved.mockClear(); opened.mockClear();
    await render(<div style={{ padding: 8 }}><button id="out">밖</button><DatePicker descriptor={{ label: "날짜", grid, displayValue: "10월 1일", defaultSelectedDate: "2026-10-01", placeholder: "선택", onOpenChange: opened, focusedMonth: "2026-10", onFocusedMonthChange: moved }} monthLabel="2026년 10월" previousMonth={{ month: "2026-09", label: "이전 달" }} nextMonth={{ month: "2026-11", label: "다음 달" }} composeAccessibleName={(detail) => detail.date} clearLabel="지우기" closeLabel="달력 닫기" /></div>);
    await press(".hjm-date-picker__trigger");
  };
  const press = async (target: string | HTMLElement, options = {}) => { await act(async () => userEvent.click(typeof target === "string" ? document.querySelector<HTMLElement>(target)! : target, options)); await settle(); };
  const calendar = () => document.querySelector<HTMLElement>(".hjm-date-picker__popover:not([inert])");
  const text = (value: string) => [...calendar()!.querySelectorAll<HTMLElement>("*")].find((node) => node.childElementCount === 0 && node.textContent === value)!;

  it("stay open on the month title, a weekday and the padding, and Escape still closes", async () => {
    await show(); expect(calendar()).not.toBeNull();
    await press(text("2026년 10월")); await press(text("월")); await press(calendar()!, { position: { x: 3, y: 3 } });
    expect(calendar()).not.toBeNull(); expect(calendar()!.contains(document.activeElement)).toBe(true);
    await act(async () => userEvent.keyboard("{Escape}")); await settle();
    expect(calendar()).toBeNull(); expect(opened).toHaveBeenLastCalledWith(false, "escape");
    expect(document.activeElement).toBe(document.querySelector(".hjm-date-picker__trigger"));
  });
  // Safari focuses no pressed button; the press moves focus to the nearest focusable element around it, or away.
  const pressWithoutButtonFocus = (event: MouseEvent) => {
    const pressed = event.target instanceof Element ? event.target.closest("button") : null;
    if (!pressed) return;
    event.preventDefault();
    const around = pressed.parentElement!.closest<HTMLElement>("[tabindex]");
    if (around) around.focus(); else (document.activeElement as HTMLElement | null)?.blur();
  };
  it.each([["takes focus", false], ["takes no focus", true]])("page the month and close from the trigger where a pressed button %s", async (_, safari) => {
    if (safari) document.addEventListener("mousedown", pressWithoutButtonFocus, true);
    onTestFinished(() => document.removeEventListener("mousedown", pressWithoutButtonFocus, true));
    await show(); await press('[aria-label="다음 달"]');
    expect(moved).toHaveBeenCalledTimes(1); expect(calendar()).not.toBeNull();
    await press(".hjm-date-picker__trigger");
    expect(calendar()).toBeNull(); expect(opened.mock.calls).toEqual([[true, "trigger"], [false, "trigger"]]);
  });
  it("close on a press outside", async () => {
    await show(); await press("#out"); expect(calendar()).toBeNull(); expect(opened).toHaveBeenLastCalledWith(false, "outside");
  });
});

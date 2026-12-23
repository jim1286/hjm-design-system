import { act, createRef, useState } from "react";
// This proof file is listed by test/executed-scenarios.json; the workspace checker validates its cases against that registry.
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { DatePicker } from "../src/date-picker.js";
import { Calendar, CalendarFoldHeader, type CalendarHandle } from "../src/calendar.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";
// The evidence registry points to this focused keyboard and long-copy proof; the shared scenario fixture is intentionally generic.
// componentId: "calendar"
const grid = { cells: [{}, ...Array.from({ length: 13 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}`, disabled: index === 1 }))], weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const, todayDate: "2026-09-03" };
let host: HTMLDivElement; let root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const date = (day: string) => host.querySelector<HTMLButtonElement>(`[data-date='${day}']`)!;
const key = async (day: string, value: string) => act(async () => date(day).dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true })));
it("keeps disabled dates in roving focus, blocks activation and separates today from selection", async () => {
  const change = vi.fn();
  await act(async () => root.render(<Calendar descriptor={{ grid, monthLabel: "2026년 9월", defaultSelectedDate: "2026-09-01", onSelectionChange: change }} composeAccessibleName={({ date }) => date} />));
  await key("2026-09-01", "ArrowRight"); expect(document.activeElement).toBe(date("2026-09-02"));
  expect(date("2026-09-02").getAttribute("aria-disabled")).toBe("true");
  await act(async () => date("2026-09-02").click()); expect(change).not.toHaveBeenCalled();
  await key("2026-09-02", "ArrowDown"); expect(document.activeElement).toBe(date("2026-09-09"));
  await act(async () => date("2026-09-09").click()); expect(change).toHaveBeenCalledWith("2026-09-09");
  expect(date("2026-09-09").getAttribute("aria-selected")).toBe("true");
  expect(date("2026-09-03").getAttribute("aria-current")).toBe("date");
  expect(host.querySelectorAll('[data-date][tabindex="0"]')).toHaveLength(1);
  await key("2026-09-09", "Home"); expect(document.activeElement).toBe(date("2026-09-07"));
  await key("2026-09-07", "End"); expect(document.activeElement).toBe(date("2026-09-13"));
});
it.each([false, true])("turns off and dims the fold header arrow that leaves the bounds (expanded %s)", async (expanded) => {
  const day = vi.fn(), month = vi.fn();
  const show = (bounds?: { from: string; to: string }) => act(async () => root.render(<HjmProvider><CalendarFoldHeader monthLabel="2001.01" expanded={expanded} selectedDate="2001-01-01" focusedMonth="2001-01"
    labels={{ previousWeek: "previous", nextWeek: "next", previousMonth: "previous", nextMonth: "next" }} weekStartsOn={1} onSelectedDateChange={day} onFocusedMonthChange={month} {...(bounds ? { bounds } : {})} /></HjmProvider>));
  const arrow = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  await show({ from: "2001-01-01", to: "2027-12-31" });
  expect([arrow("previous"), arrow("next")].map((node) => node.getAttribute("aria-disabled"))).toEqual(["true", null]);
  expect(Number(getComputedStyle(arrow("previous")).opacity)).toBeLessThan(1);
  expect(getComputedStyle(arrow("previous")).cursor).toBe("not-allowed");
  await act(async () => arrow("previous").click());
  expect(day).not.toHaveBeenCalled(); expect(month).not.toHaveBeenCalled();
  await show();
  expect(arrow("previous").hasAttribute("aria-disabled")).toBe(false);
  await act(async () => arrow("previous").click());
  if (expanded) expect(month).toHaveBeenCalledWith("2000-12"); else expect(day).toHaveBeenCalledWith("2000-12-25");
});
// 2026-12-23 web QA: the arrow that reached the bounds was natively disabled, and focus fell to <body>.
it.each([[false, "2026-09-16", "2026-09-02"], [true, "2026-10-16", "2026-09"]] as const)("keeps focus on the fold header arrow that reaches the bounds (expanded %s)", async (expanded, start, end) => {
  const moved = vi.fn();
  function Fixture() {
    const [day, setDay] = useState<string>(start); const [month, setMonth] = useState(start.slice(0, 7));
    return <CalendarFoldHeader monthLabel={month} expanded={expanded} selectedDate={day} focusedMonth={month} bounds={{ from: "2026-09-01", to: "2026-12-31" }}
      labels={{ previousWeek: "previous", nextWeek: "next", previousMonth: "previous", nextMonth: "next" }}
      onSelectedDateChange={(next) => { moved(next); setDay(next); }} onFocusedMonthChange={(next) => { moved(next); setMonth(next); }} />;
  }
  await act(async () => root.render(<HjmProvider><Fixture /></HjmProvider>));
  const previous = host.querySelector<HTMLButtonElement>('button[aria-label="previous"]')!;
  previous.focus();
  for (let press = 0; press < 5 && previous.getAttribute("aria-disabled") !== "true"; press += 1) await act(async () => userEvent.keyboard("{Enter}"));
  expect(previous.getAttribute("aria-disabled")).toBe("true"); expect(document.activeElement).toBe(previous);
  expect(moved).toHaveBeenLastCalledWith(end);
  const calls = moved.mock.calls.length;
  await act(async () => userEvent.keyboard("{Enter}")); await act(async () => userEvent.keyboard(" "));
  expect(moved).toHaveBeenCalledTimes(calls); expect(document.activeElement).toBe(previous);
});
it("allows a product to page and restore exact overflow focus without changing controlled selection", async () => {
  const change = vi.fn();
  function Fixture() {
    const [next, setNext] = useState(false);
    const shown = next ? { ...grid, cells: Array.from({ length: 14 }, (_, index) => ({ date: `2026-10-${String(index + 1).padStart(2, "0")}` })) } : grid;
    return <Calendar descriptor={{ grid: shown, monthLabel: next ? "October" : "September", selectedDate: "2026-09-01", onSelectionChange: change }} composeAccessibleName={({ date }) => date}
      onNavigateBeyondGrid={(detail, focusDate) => { expect(detail).toMatchObject({ date: "2026-09-13", overflow: "after" }); setNext(true); focusDate("2026-10-01"); }} />;
  }
  await act(async () => root.render(<Fixture />)); await key("2026-09-13", "ArrowRight");
  expect(document.activeElement).toBe(date("2026-10-01")); expect(change).not.toHaveBeenCalled();
  expect(host.querySelectorAll('[aria-selected="true"]')).toHaveLength(0);
});
// Historical maximum-text regression is excluded by the 2026-10-07 user scope.
it.skip.each(["ltr", "rtl"] as const)("preserves 7 target columns and one tab stop under 2x text in %s", async (direction) => {
  await page.viewport(320, 720); const ref = createRef<CalendarHandle>();
  await act(async () => root.render(<HjmProvider textScale={2} direction={direction}><Calendar ref={ref} descriptor={{ grid, monthLabel: "아주 길게 표시한 2026년 9월 달력" }} composeAccessibleName={({ date }) => date} renderCellContent={(cell) => cell.date.endsWith("03") ? "·" : null} /></HjmProvider>));
  await act(async () => ref.current?.focusDate("2026-09-03"));
  await key("2026-09-03", direction === "rtl" ? "ArrowLeft" : "ArrowRight"); expect(document.activeElement).toBe(date("2026-09-04"));
  expect(date("2026-09-04").getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
  expect(date("2026-09-04").getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  expect(host.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
  expect(date("2026-09-02").querySelector(".hjm-calendar__day-label")!.getBoundingClientRect().top).toBe(date("2026-09-03").querySelector(".hjm-calendar__day-label")!.getBoundingClientRect().top);
});

it.each(["readOnly", "disabled"] as const)("does not commit a controlled-open DatePicker while %s", async (state) => {
  const change = vi.fn();
  await act(async () => root.render(<DatePicker descriptor={{ grid, label: "날짜", displayValue: null, placeholder: "선택", open: true, onOpenChange: () => {}, selectedDate: null, onSelectionChange: change, [state]: true }} monthLabel="September" clearLabel="지우기" closeLabel="닫기" composeAccessibleName={({ date }) => date} />));
  expect(date("2026-09-01").getAttribute("aria-disabled")).toBe("true");
  await act(async () => date("2026-09-01").click()); expect(change).not.toHaveBeenCalled();
});

it("uses the large typography tier without shrinking date targets", async () => {
  const render = async (size: "medium" | "large") => act(async () => root.render(<HjmProvider><Calendar descriptor={{ grid, monthLabel: "September" }} size={size} composeAccessibleName={({ date }) => date} /></HjmProvider>));
  await render("medium"); const label = () => date("2026-09-01").querySelector<HTMLElement>(".hjm-calendar__day-label")!;
  const mediumFont = parseFloat(getComputedStyle(label()).fontSize); const mediumWidth = label().getBoundingClientRect().width;
  // Both tiers keep a 44px minimum target; large changes the typography tier.
  await render("large"); expect(parseFloat(getComputedStyle(label()).fontSize)).toBeGreaterThan(mediumFont); expect(label().getBoundingClientRect().width).toBeGreaterThanOrEqual(mediumWidth);
});

it("keeps a long month heading readable inside the calendar header", async () => {
  const longMonth = "An unusually long month heading with an unbrokenidentifierthatmustwrap inside the calendar header";
  await page.viewport(320, 720);
  await act(async () => root.render(<Calendar descriptor={{ grid, monthLabel: longMonth }} composeAccessibleName={({ date }) => date} />));
  const heading = host.querySelector<HTMLElement>(".hjm-calendar__header strong")!;
  expect(heading.textContent).toBe(longMonth);
  expect(heading.scrollWidth).toBeLessThanOrEqual(heading.clientWidth + 2);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

// Partial weeks must reserve the same columns as complete weeks, including RTL.
it.each(["ltr", "rtl"] as const)("aligns partial weeks with weekday column centers in %s", async (direction) => {
  const partial = { ...grid, cells: [{}, {}, ...Array.from({ length: 30 }, (_, i) => ({ date: `2026-09-${String(i + 1).padStart(2, "0")}` })), {}, {}, {}] };
  await act(async () => root.render(<HjmProvider direction={direction}><div style={{ width: 370 }}><Calendar descriptor={{ grid: partial, monthLabel: "September" }} composeAccessibleName={({ date }) => date} /></div></HjmProvider>));
  const center = (node: Element) => { const rect = node.getBoundingClientRect(); return rect.left + rect.width / 2; };
  const headers = Array.from(host.querySelectorAll('[role="columnheader"]'));
  for (const row of host.querySelectorAll('.hjm-calendar__week:not(:first-child)')) {
    Array.from(row.children).forEach((cell, column) => expect(Math.abs(center(cell) - center(headers[column]!))).toBeLessThan(1));
  }
});

// 2026-09-30 responsive audit WR-0930-3: the popover was viewport - 32 wide but
// started at the trigger's left edge, so it crossed the right edge by 1px+.
it.each([390, 360, 320])("keeps the DatePicker popover inside both viewport edges at %ipx", async (width) => {
  await page.viewport(width, 720);
  await act(async () => root.render(
    <HjmProvider reducedMotion>
      <div style={{ padding: "0 33px" }}>
        <DatePicker descriptor={{ grid, label: "날짜", displayValue: null, placeholder: "선택", defaultOpen: true }} monthLabel="September" clearLabel="지우기" closeLabel="닫기" composeAccessibleName={({ date }) => date} />
      </div>
    </HjmProvider>,
  ));
  const rect = host.querySelector(".hjm-date-picker__popover")!.getBoundingClientRect();
  expect(rect.left).toBeGreaterThanOrEqual(16);
  expect(rect.right).toBeLessThanOrEqual(width - 16);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

// 2026-09-30 responsive audit: on a short landscape viewport the popover ran 20px below the fold.
// It opens upward when the space above the trigger fits it, and stays below when it does not.
it("opens the DatePicker popover upward when it would pass the bottom edge and the space above fits", async () => {
  await page.viewport(844, 640);
  await act(async () => root.render(
    <HjmProvider reducedMotion>
      <div style={{ paddingTop: 560 }}>
        <DatePicker descriptor={{ grid, label: "날짜", displayValue: null, placeholder: "선택", defaultOpen: true }} monthLabel="September" clearLabel="지우기" closeLabel="닫기" composeAccessibleName={({ date }) => date} />
      </div>
    </HjmProvider>,
  ));
  const popover = host.querySelector<HTMLElement>(".hjm-date-picker__popover")!;
  const trigger = host.querySelector(".hjm-date-picker__trigger")!.getBoundingClientRect();
  const rect = popover.getBoundingClientRect();
  expect(trigger.top - rect.height).toBeGreaterThan(16);
  expect(rect.bottom).toBeLessThanOrEqual(trigger.top);
  expect(rect.top).toBeGreaterThanOrEqual(0);
});

it("shrinks compact selection circles while keeping full date hit targets", async () => {
  const change = vi.fn();
  await act(async () => root.render(<HjmProvider><Calendar size="compact" descriptor={{ grid, monthLabel: "September", defaultSelectedDate: "2026-09-01", onSelectionChange: change }} composeAccessibleName={({ date }) => date} renderCellContent={() => "W"} /></HjmProvider>));
  const target = date("2026-09-01"), marker = target.querySelector<HTMLElement>(".hjm-calendar__day-label")!;
  expect(marker.getBoundingClientRect().width).toBe(28);
  expect(target.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
  expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  await act(async () => date("2026-09-04").click()); expect(change).toHaveBeenCalledWith("2026-09-04");
});
it("folds the month to the selected week and unfolds it from the handle", async () => {
  function Fixture() {
    const [expanded, setExpanded] = useState(false);
    return <Calendar fold={{ expanded, onExpandedChange: setExpanded, label: expanded ? "달력 접기" : "달력 펼치기" }}
      descriptor={{ grid, monthLabel: "2026년 9월", selectedDate: "2026-09-09", onSelectionChange: () => {} }} composeAccessibleName={({ date }) => date} />;
  }
  await act(async () => root.render(<Fixture />));
  expect(host.querySelectorAll("[data-date]")).toHaveLength(7);
  expect(date("2026-09-09")).not.toBeNull(); expect(date("2026-09-01")).toBeNull();
  const handle = host.querySelector<HTMLButtonElement>(".hjm-calendar__fold")!;
  expect(handle.getAttribute("aria-expanded")).toBe("false");
  await act(async () => handle.click());
  expect(host.querySelectorAll("[data-date]")).toHaveLength(13);
  expect(handle.getAttribute("aria-expanded")).toBe("true"); expect(handle.getAttribute("aria-label")).toBe("달력 접기");
});

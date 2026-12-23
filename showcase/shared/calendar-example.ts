import { createCalendarMonthCells, type CalendarBounds, type CalendarGridDescriptor } from "@hjmds/design-contracts/components/calendar";
// The example owns record data, locale and clock. Shared civil cells own month padding/leap years.
export function shiftCalendarMonth(month: string, delta: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year!, number! - 1 + delta, 1)).toISOString().slice(0, 7);
}
export function calendarExampleGrid(month: string): CalendarGridDescriptor<string> {
  return {
    todayDate: "2026-09-16",
    weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const,
    cells: createCalendarMonthCells(month, { outsideMonth: "blank" }).map(cell => {
      if (!cell.date) return {};
      const day = Number(cell.date.slice(-2));
      return { ...cell, disabled: day === 20, content: day % 3 === 0 ? "기록 있음" : "" };
    }),
  };
}
export function calendarExampleName(info: { date: string; isToday: boolean; disabled: boolean; content?: string }) {
  return `${info.date}${info.isToday ? ", 오늘" : ""}${info.disabled ? ", 선택 불가" : ""}${info.content ? `, ${info.content}` : ""}`;
}
/** The same month for picking a date only: no records to mark or to read out. */
export function calendarPlainGrid(month: string): CalendarGridDescriptor<string> {
  const grid = calendarExampleGrid(month);
  return { ...grid, cells: grid.cells.map((cell) => cell.date ? { ...cell, content: "" } : cell) };
}
/** Days with a record carry the dot; the grid already knows which. */
export function calendarExampleMarked(grid: CalendarGridDescriptor<string>, date: string): boolean {
  return grid.cells.some((cell) => cell.date === date && Boolean(cell.content));
}
export function calendarExampleOverflowDate(date: string, intent: string): string {
  const offset = intent === "next-week" ? 7 : intent === "previous-week" ? -7 : intent === "previous-day" || intent === "first-of-week" ? -1 : 1;
  const day = new Date(`${date}T00:00:00Z`); day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

/** Opens on the last week, so the next arrow starts off; two weeks back the previous one is off. Unfolded: September and October. */
export const calendarFoldExampleBounds: CalendarBounds = { from: "2026-09-13", to: "2026-10-03" };
export const calendarFoldExampleNote = "9월 13일부터 10월 3일까지만 넘겨 볼 수 있어요.";

/**
 * Folding calendar example (2026-11-04): folded, the week runs into the adjacent month; unfolded, only the month's
 * dates draw. Same cells drive calendarVisibleDateRange, the range a product would load.
 */
export function calendarFoldExampleGrid(month: string, expanded: boolean): CalendarGridDescriptor<string> {
  return {
    todayDate: "2026-09-16",
    weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const,
    cells: createCalendarMonthCells(month, { outsideMonth: expanded ? "blank" : "adjacent" }).map(cell =>
      cell.date ? { ...cell, disabled: cell.date < calendarFoldExampleBounds.from || cell.date > calendarFoldExampleBounds.to, content: Number(cell.date.slice(-2)) % 3 === 0 ? "기록 있음" : "" } : {}),
  };
}

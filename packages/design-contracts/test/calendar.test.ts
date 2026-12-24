import { describe, expect, it, vi } from "vitest";

import { ACCENTS, THEMES, accentFill } from "../src/colors.js";
import { resolveColorReference } from "../src/color-references.js";
import { focusIndicatorContract } from "../src/component-contracts.js";
import {
  calendarBehavior,
  calendarRecipe,
  createCalendarMonthCells,
  getCalendarNavigationIntent,
  getCalendarNavigationTarget,
  readCalendarDate,
  readCalendarSelection,
  resolveCalendarDescriptor,
  resolveCalendarGridDescriptor,
  resolveCalendarVisibleRows,
  calendarVisibleDateRange,
  calendarFoldStep,
  resolveCalendarFoldStep,
  shiftCalendarDate,
  shiftCalendarMonth,
  validateCalendarDescriptor,
  validateCalendarGridDescriptor,
  validateCalendarMonthNavigation,
  validateCalendarSelection,
  type CalendarDescriptor,
  type CalendarGridDescriptor,
} from "../src/calendar.js";

function luminance(hex: string): number {
  const channels = [1, 3, 5]
    .map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"] as const;

describe("plain civil month cells", () => {
  it("covers leap centuries and complete week rows without local-time arithmetic", () => {
    const dates = (month: string) => createCalendarMonthCells(month).filter(cell => cell.date?.startsWith(month));
    expect(dates("1900-02")).toHaveLength(28);
    expect(dates("2000-02")).toHaveLength(29);
    expect(createCalendarMonthCells("2026-02")).toHaveLength(28);
    const march = createCalendarMonthCells("2026-03");
    expect(march.filter(cell => !cell.outsideFocusedMonth)).toHaveLength(31);
    expect(march[0]?.date).toBe("2026-03-01");
    expect(march.at(-1)).toEqual({ date: "2026-04-04", outsideFocusedMonth: true });
    validateCalendarGridDescriptor({ cells: march, weekdayLabels: WEEKDAY_LABELS, todayDate: "2026-03-08" });
  });
  it("supports Monday-first pages, blank padding and four-digit year boundaries", () => {
    const monday = createCalendarMonthCells("2026-03", { weekStartsOn: 1 });
    expect(monday[0]).toEqual({ date: "2026-02-23", outsideFocusedMonth: true });
    const blanks = createCalendarMonthCells("2026-03", { weekStartsOn: 1, outsideMonth: "blank" });
    expect(blanks.slice(0, 6)).toEqual(Array.from({ length: 6 }, () => ({})));
    for (const month of ["0000-01", "0099-02", "9999-12"]) {
      const cells = createCalendarMonthCells(month);
      validateCalendarGridDescriptor({ cells, weekdayLabels: WEEKDAY_LABELS, todayDate: `${month}-01` });
      expect(cells.length % 7).toBe(0);
      expect(cells.some(cell => cell.date === `${month}-01`)).toBe(true);
    }
  });
  it("rejects invalid month and layout options", () => {
    expect(() => createCalendarMonthCells("2026-13")).toThrow();
    expect(() => createCalendarMonthCells("2026-03", { weekStartsOn: 7 as 0 })).toThrow();
    expect(() => createCalendarMonthCells("2026-03", { outsideMonth: "other" as "blank" })).toThrow();
  });
});

describe("Calendar month and day arithmetic", () => {
  it("steps months across years and stops at the years a key can name", () => {
    expect(shiftCalendarMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftCalendarMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftCalendarMonth("2026-03", -14)).toBe("2025-01");
    expect(shiftCalendarMonth("0000-01", -1)).toBeUndefined();
    expect(shiftCalendarMonth("9999-12", 1)).toBeUndefined();
    expect(() => shiftCalendarMonth("2026-13", 1)).toThrow();
  });
  it("steps civil days across month and leap-year ends", () => {
    expect(shiftCalendarDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftCalendarDate("2028-03-01", -1)).toBe("2028-02-29");
    expect(shiftCalendarDate("9999-12-31", 1)).toBeUndefined();
  });
});

/**
 * 2027-02: 3 leading fillers (Feb 1 lands on column 4 / Wed), 28 dated cells
 * (Feb has 28 days that year), 4 trailing fillers — 35 cells, 5 full weeks.
 */
function buildFebruaryGrid(
  overrides: Readonly<Record<string, { disabled?: boolean }>> = {},
): CalendarGridDescriptor<{ games: number }> {
  const cells = [
    ...Array.from({ length: 3 }, () => ({})),
    ...Array.from({ length: 28 }, (_, index) => {
      const day = index + 1;
      const date = `2027-02-${String(day).padStart(2, "0")}`;
      const override = overrides[date] ?? {};
      return { date, content: { games: day % 3 }, ...override };
    }),
    ...Array.from({ length: 4 }, () => ({})),
  ];
  return { cells, weekdayLabels: WEEKDAY_LABELS, todayDate: "2027-02-19" };
}

const composeAccessibleName = vi.fn(
  ({ date, isToday, isSelected, disabled }: { date: string; isToday: boolean; isSelected: boolean; disabled: boolean }) =>
    `${date}${isToday ? " 오늘" : ""}${isSelected ? " 선택됨" : ""}${disabled ? " 선택 불가" : ""}`,
);

describe("Calendar grid validation", () => {
  it("accepts a well-formed multi-week page", () => {
    expect(() => validateCalendarGridDescriptor(buildFebruaryGrid())).not.toThrow();
  });

  it("rejects a cell count that is not a positive multiple of seven", () => {
    const grid = buildFebruaryGrid();
    expect(() => validateCalendarGridDescriptor({ ...grid, cells: grid.cells.slice(0, 34) })).toThrow(
      /multiple of seven/,
    );
    expect(() => validateCalendarGridDescriptor({ ...grid, cells: [] })).toThrow(/multiple of seven/);
  });

  it("rejects weekday label counts other than seven and empty labels", () => {
    const grid = buildFebruaryGrid();
    expect(() =>
      validateCalendarGridDescriptor({ ...grid, weekdayLabels: WEEKDAY_LABELS.slice(0, 6) as never }),
    ).toThrow(/seven entries/);
    expect(() =>
      validateCalendarGridDescriptor({ ...grid, weekdayLabels: ["", ...WEEKDAY_LABELS.slice(1)] as never }),
    ).toThrow(/weekdayLabels/);
  });

  it("rejects a malformed or missing todayDate", () => {
    const grid = buildFebruaryGrid();
    expect(() => validateCalendarGridDescriptor({ ...grid, todayDate: "2027-2-19" })).toThrow(
      /todayDate/,
    );
  });

  it("rejects a malformed or duplicate dated cell", () => {
    const grid = buildFebruaryGrid();
    const cells = [...grid.cells];
    cells[3] = { date: "2027/02/01" };
    expect(() => validateCalendarGridDescriptor({ ...grid, cells })).toThrow(/cell date/);

    const duplicated = [...grid.cells, { date: "2027-02-01" }];
    expect(() =>
      validateCalendarGridDescriptor({ ...grid, cells: [...duplicated, ...Array.from({ length: 6 }, () => ({}))] }),
    ).toThrow(/Duplicate/);
  });

  it("leaves filler cells (no date) unvalidated", () => {
    const grid = buildFebruaryGrid();
    expect(() => validateCalendarGridDescriptor(grid)).not.toThrow();
    expect(grid.cells[0]).toEqual({});
  });
});

describe("Calendar month navigation and selection axes", () => {
  it("rejects a malformed focused month", () => {
    expect(() =>
      validateCalendarMonthNavigation({ focusedMonth: "2027-2" } as never),
    ).toThrow(/focusedMonth/);
    expect(() =>
      validateCalendarMonthNavigation({ defaultFocusedMonth: "2027-13" } as never),
    ).toThrow(/focusedMonth/);
    expect(() => validateCalendarMonthNavigation({})).not.toThrow();
  });

  it("rejects a malformed selected date but allows null and absent", () => {
    expect(() =>
      validateCalendarSelection({ selectedDate: "not-a-date" } as never),
    ).toThrow(/selectedDate/);
    expect(() => validateCalendarSelection({ selectedDate: null } as never)).not.toThrow();
    expect(() => validateCalendarSelection({})).not.toThrow();
  });
});

describe("Calendar grid resolution", () => {
  it("marks today and the selected date independently, including their overlap", () => {
    const grid = buildFebruaryGrid();
    const resolved = resolveCalendarGridDescriptor(grid, "2027-02-19", { composeAccessibleName });
    const today = resolved.find((cell) => cell.date === "2027-02-19");
    expect(today).toMatchObject({ isToday: true, isSelected: true });

    const other = resolved.find((cell) => cell.date === "2027-02-05");
    expect(other).toMatchObject({ isToday: false, isSelected: false });
  });

  it("gives filler cells no date, no content, and no accessible name", () => {
    const grid = buildFebruaryGrid();
    const resolved = resolveCalendarGridDescriptor(grid, null, { composeAccessibleName });
    const filler = resolved[0]!;
    expect(filler).toEqual({ row: 1, column: 1, filler: true });
  });

  it("keeps a disabled date focusable in the resolved shape but marks it unselectable", () => {
    const grid = buildFebruaryGrid({ "2027-02-10": { disabled: true } });
    const resolved = resolveCalendarGridDescriptor(grid, null, { composeAccessibleName });
    const disabledCell = resolved.find((cell) => cell.date === "2027-02-10");
    expect(disabledCell).toMatchObject({ disabled: true, selectable: false });
    expect((disabledCell as { accessibleName: string }).accessibleName).toContain("선택 불가");
  });

  it("computes 1-indexed row/column consistent with the seven-column page", () => {
    const grid = buildFebruaryGrid();
    const resolved = resolveCalendarGridDescriptor(grid, null, { composeAccessibleName });
    expect(resolved.find((cell) => cell.date === "2027-02-01")).toMatchObject({ row: 1, column: 4 });
    expect(resolved.find((cell) => cell.date === "2027-02-19")).toMatchObject({ row: 4, column: 1 });
    expect(resolved.find((cell) => cell.date === "2027-02-28")).toMatchObject({ row: 5, column: 3 });
  });

  it("requires a composer function and rejects an empty accessible name", () => {
    const grid = buildFebruaryGrid();
    expect(() =>
      resolveCalendarGridDescriptor(grid, null, { composeAccessibleName: undefined as never }),
    ).toThrow(/composeAccessibleName/);
    expect(() =>
      resolveCalendarGridDescriptor(grid, null, { composeAccessibleName: () => "  " }),
    ).toThrow(/composeAccessibleName/);
  });

  it("resolveCalendarDescriptor validates the whole descriptor before resolving its grid", () => {
    const descriptor: CalendarDescriptor<{ games: number }> = {
      grid: buildFebruaryGrid(),
      monthLabel: "2027년 2월",
      selectedDate: "2027-02-05",
      onSelectionChange: () => {},
    };
    expect(() => validateCalendarDescriptor(descriptor)).not.toThrow();
    expect(() => validateCalendarDescriptor({ ...descriptor, monthLabel: "" })).toThrow(
      /monthLabel/,
    );
    const resolved = resolveCalendarDescriptor(descriptor, { composeAccessibleName });
    expect(resolved.find((cell) => cell.date === "2027-02-05")).toMatchObject({ isSelected: true });
  });
});

describe("Calendar keyboard navigation", () => {
  const grid = buildFebruaryGrid();

  it("maps arrow keys, Home, and End to grid-navigation intents, flipping arrows under RTL", () => {
    expect(getCalendarNavigationIntent("ArrowRight")).toBe("next-day");
    expect(getCalendarNavigationIntent("ArrowLeft")).toBe("previous-day");
    expect(getCalendarNavigationIntent("ArrowRight", "rtl")).toBe("previous-day");
    expect(getCalendarNavigationIntent("ArrowDown")).toBe("next-week");
    expect(getCalendarNavigationIntent("ArrowUp")).toBe("previous-week");
    expect(getCalendarNavigationIntent("Home")).toBe("first-of-week");
    expect(getCalendarNavigationIntent("End")).toBe("last-of-week");
    expect(getCalendarNavigationIntent("Escape")).toBeUndefined();
  });

  it("moves by day and by week inside the visible page", () => {
    expect(getCalendarNavigationTarget(grid, "2027-02-19", "next-day")).toEqual({
      date: "2027-02-20",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-19", "next-week")).toEqual({
      date: "2027-02-26",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-26", "previous-week")).toEqual({
      date: "2027-02-19",
    });
  });

  it("signals overflow instead of wrapping past either edge of the page", () => {
    expect(getCalendarNavigationTarget(grid, "2027-02-01", "previous-day")).toEqual({
      overflow: "before",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-01", "previous-week")).toEqual({
      overflow: "before",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-26", "next-week")).toEqual({
      overflow: "after",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-28", "next-day")).toEqual({
      overflow: "after",
    });
  });

  it("Home/End skip leading fillers to land on the first/last dated cell of the row", () => {
    expect(getCalendarNavigationTarget(grid, "2027-02-03", "first-of-week")).toEqual({
      date: "2027-02-01",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-01", "last-of-week")).toEqual({
      date: "2027-02-04",
    });
    expect(getCalendarNavigationTarget(grid, "2027-02-28", "last-of-week")).toEqual({
      date: "2027-02-28",
    });
  });

  it("rejects a currentDate that is not part of the supplied grid page", () => {
    expect(() => getCalendarNavigationTarget(grid, "2027-03-01", "next-day")).toThrow(
      /not part of this grid page/,
    );
  });
});

describe("Calendar visual identity", () => {
  it("gives today a persistent border and selected a filled background, independent of each other", () => {
    expect(calendarRecipe.day.today.border).not.toBe(calendarRecipe.day.selected.background);
    expect(calendarRecipe.day.focus).toBe(focusIndicatorContract);
  });

  it("keeps every essential copy and marker color readable on canvas and surface", () => {
    for (const themeName of ["light", "dark"] as const) {
      const palette = { theme: THEMES[themeName], statusAccents: ACCENTS[themeName], statusAccentFills: accentFill };
      const backgrounds = [THEMES[themeName].bg, THEMES[themeName].surface];
      for (const reference of [
        calendarRecipe.header.monthLabel.color,
        calendarRecipe.weekdayLabel.color,
        calendarRecipe.day.label.color,
      ]) {
        const foreground = resolveColorReference(reference, palette);
        for (const background of backgrounds) {
          expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
        }
      }
      const todayBorder = resolveColorReference(calendarRecipe.day.today.border, palette);
      for (const background of backgrounds) {
        expect(contrast(todayBorder, background)).toBeGreaterThanOrEqual(3);
      }
      // `selected` is a filled background, not a border/text mark, so it is
      // checked against its own content color (the day number on top of it)
      // rather than against canvas — the same pattern buttonRecipe's tones use
      // for onPrimary-on-primary instead of primary-on-canvas.
      const selectedBackground = resolveColorReference(calendarRecipe.day.selected.background, palette);
      const selectedContent = resolveColorReference(calendarRecipe.day.selected.content, palette);
      expect(contrast(selectedContent, selectedBackground)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("Calendar behavior contract", () => {
  it("does not skip disabled cells during keyboard navigation, unlike collection navigation", () => {
    expect(calendarBehavior.web.focus).toBe("roving");
    expect(calendarBehavior.scenarios).toContain(
      "disabled-dates-remain-focusable-but-never-activate",
    );
  });

  it("keeps month paging and selection as independent controlled axes", () => {
    expect(calendarBehavior.controlled).toEqual(
      expect.arrayContaining([
        "selectedDate",
        "focusedMonth",
        "onFocusedMonthChange",
      ]),
    );
  });

  it("documents that range selection is out of scope", () => {
    expect(calendarBehavior.scenarios).toContain("range-selection-is-not-part-of-the-contract");
  });
});

describe("folded calendar rows", () => {
  const grid = { cells: createCalendarMonthCells("2026-11"), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"] as const, todayDate: "2026-11-04" };
  const rows = (selected: string | null, expanded: boolean) =>
    resolveCalendarVisibleRows(resolveCalendarGridDescriptor(grid, selected, { composeAccessibleName: ({ date }) => date }), expanded);
  it("keeps every week unfolded and only the selected (else today's) week folded", () => {
    expect(rows("2026-11-18", true)).toHaveLength(grid.cells.length / 7);
    expect(rows("2026-11-18", false)).toEqual([2]);
    expect(rows(null, false)).toEqual([0]);
  });
  it("points the fold handle where the grid goes and keeps a touch target", () => {
    expect(calendarRecipe.fold.handle.touchTarget).toBeGreaterThanOrEqual(44);
    expect(calendarRecipe.fold.handle.icon).toEqual({ expand: "chevronDown", collapse: "chevronUp" });
  });
});

describe("folding calendar range and steps", () => {
  const cells = createCalendarMonthCells("2026-10", { weekStartsOn: 1, outsideMonth: "adjacent" });
  it("draws only the weeks October needs and reports the folded week's dates across the month edge", () => {
    expect(cells).toHaveLength(35);
    expect(calendarVisibleDateRange(cells, { expanded: false, selectedDate: "2026-10-28" })).toEqual({ from: "2026-10-26", to: "2026-11-01" });
    const month = createCalendarMonthCells("2026-10", { weekStartsOn: 1, outsideMonth: "blank" });
    expect(calendarVisibleDateRange(month, { expanded: true })).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });
  it("moves a week folded and a month unfolded", () => {
    expect(calendarFoldStep({ expanded: false, selectedDate: "2026-10-28", focusedMonth: "2026-10" }, 1)).toEqual({ selectedDate: "2026-11-04" });
    expect(calendarFoldStep({ expanded: true, selectedDate: "2026-10-28", focusedMonth: "2026-01" }, -1)).toEqual({ focusedMonth: "2025-12" });
  });
  it("stops at the bounds only when the next week or month shows no day in them", () => {
    const bounds = { from: "2001-01-01", to: "2027-12-31" };
    const week = (selectedDate: string, direction: -1 | 1, weekStartsOn: 0 | 1 = 1) =>
      resolveCalendarFoldStep({ expanded: false, selectedDate, focusedMonth: selectedDate.slice(0, 7) }, direction, { bounds, weekStartsOn });
    const month = (focusedMonth: string, direction: -1 | 1) =>
      resolveCalendarFoldStep({ expanded: true, selectedDate: "2026-10-28", focusedMonth }, direction, { bounds });
    expect(week("2027-12-31", 1)).toBeNull();
    expect(week("2027-12-31", -1)).toEqual({ selectedDate: "2027-12-24" });
    // Monday weeks: 12-26 is a Sunday, so the next week (12-27…01-02) still holds December days and lands on the last one.
    expect(week("2027-12-26", 1)).toEqual({ selectedDate: "2027-12-31" });
    // Sunday weeks: the same step opens 01-02…01-08, wholly past the bound.
    expect(week("2027-12-26", 1, 0)).toBeNull();
    // 2001-01-01 is a Monday; with Sunday weeks its row starts on 2000-12-31.
    expect(week("2001-01-03", -1)).toBeNull();
    expect(week("2001-01-07", -1, 0)).toEqual({ selectedDate: "2001-01-01" });
    expect(month("2027-12", 1)).toBeNull();
    expect(month("2027-11", 1)).toEqual({ focusedMonth: "2027-12" });
    expect(month("2001-01", -1)).toBeNull();
    // A view already outside can still come back.
    expect(week("2028-03-01", 1)).toBeNull();
    expect(week("2028-03-01", -1)).toEqual({ selectedDate: "2027-12-31" });
    expect(() => resolveCalendarFoldStep({ expanded: true, selectedDate: "2026-10-28", focusedMonth: "2026-10" }, 1, { bounds: { from: "2027-01-01", to: "2026-01-01" } })).toThrow(RangeError);
  });
  it("steps freely without bounds", () => {
    expect(resolveCalendarFoldStep({ expanded: false, selectedDate: "2027-12-31", focusedMonth: "2027-12" }, 1)).toEqual({ selectedDate: "2028-01-07" });
  });
});

describe("a value that is not a date", () => {
  it("is drawn as no selection, and a date as it is", () => {
    for (const value of ["", " ", "2026-1-5", "2026-13-01", "2026-02-31", "2026-12-25T00:00:00Z", null, undefined]) expect(readCalendarDate(value)).toBeNull();
    expect(readCalendarDate("2028-02-29")).toBe("2028-02-29");
    const kept = { selectedDate: "2026-12-25" };
    expect(readCalendarSelection(kept)).toBe(kept);
    expect(readCalendarSelection({ selectedDate: "" })).toEqual({ selectedDate: null });
    expect(readCalendarSelection({ defaultSelectedDate: "" })).toEqual({ defaultSelectedDate: null });
  });
});

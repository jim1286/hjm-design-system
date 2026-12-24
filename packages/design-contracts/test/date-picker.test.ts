import { describe, expect, it, vi } from "vitest";

import { ACCENTS, THEMES, accentFill } from "../src/colors.js";
import { resolveColorReference } from "../src/color-references.js";
import { fieldFrameContract } from "../src/component-contracts.js";
import { createCalendarMonthCells, type CalendarGridDescriptor } from "../src/calendar.js";
import {
  datePickerBehavior,
  datePickerRecipe,
  isDatePickerMonthOwned,
  readDatePickerDescriptor,
  resolveDatePickerGrid,
  resolveDatePickerMonthActions,
  resolveDatePickerMonthPage,
  resolveDatePickerOpeningMonth,
  resolveDatePickerTriggerText,
  validateDatePickerDescriptor,
  validateDatePickerSelection,
  type DatePickerDescriptor,
} from "../src/date-picker.js";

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

function buildGrid(): CalendarGridDescriptor {
  const cells = [
    ...Array.from({ length: 3 }, () => ({})),
    ...Array.from({ length: 28 }, (_, index) => ({
      date: `2027-02-${String(index + 1).padStart(2, "0")}`,
    })),
    ...Array.from({ length: 4 }, () => ({})),
  ];
  return { cells, weekdayLabels: WEEKDAY_LABELS, todayDate: "2027-02-19" };
}

function buildDescriptor(overrides: Record<string, unknown> = {}): DatePickerDescriptor {
  return {
    grid: buildGrid(),
    displayValue: null,
    placeholder: "날짜를 선택하세요",
    label: "관람일",
    selectedDate: null,
    onSelectionChange: () => {},
    open: false,
    onOpenChange: () => {},
    ...overrides,
  } as DatePickerDescriptor;
}

const composeAccessibleName = vi.fn(({ date }: { date: string }) => date);

describe("DatePicker descriptor validation", () => {
  it("accepts a well-formed descriptor with either label field", () => {
    expect(() => validateDatePickerDescriptor(buildDescriptor())).not.toThrow();
    expect(() =>
      validateDatePickerDescriptor(
        buildDescriptor({ label: undefined, accessibilityLabel: "관람일" } as never),
      ),
    ).not.toThrow();
  });

  it("rejects a descriptor with neither label nor accessibilityLabel", () => {
    expect(() =>
      validateDatePickerDescriptor(buildDescriptor({ label: undefined } as never)),
    ).toThrow(/label/);
  });

  it("rejects an empty placeholder and an empty (but not null) displayValue", () => {
    expect(() => validateDatePickerDescriptor(buildDescriptor({ placeholder: " " }))).toThrow(
      /placeholder/,
    );
    expect(() =>
      validateDatePickerDescriptor(buildDescriptor({ displayValue: "" })),
    ).toThrow(/displayValue/);
    expect(() =>
      validateDatePickerDescriptor(buildDescriptor({ displayValue: "2027년 2월 5일" })),
    ).not.toThrow();
  });

  it("rejects a malformed committed date but allows null and absent", () => {
    expect(() => validateDatePickerSelection({ selectedDate: "not-a-date" } as never)).toThrow(
      /selectedDate/,
    );
    expect(() => validateDatePickerSelection({ selectedDate: null } as never)).not.toThrow();
    expect(() => validateDatePickerSelection({})).not.toThrow();
  });

  it("delegates grid shape validation to the Calendar contract unchanged", () => {
    const grid = buildGrid();
    expect(() =>
      validateDatePickerDescriptor(buildDescriptor({ grid: { ...grid, cells: grid.cells.slice(0, 3) } })),
    ).toThrow(/multiple of seven/);
  });
});

describe("DatePicker trigger copy", () => {
  it("falls back to the placeholder when nothing is committed yet", () => {
    expect(
      resolveDatePickerTriggerText({ displayValue: null, placeholder: "날짜를 선택하세요" }),
    ).toBe("날짜를 선택하세요");
  });

  it("shows the product-formatted display value once a date is committed", () => {
    expect(
      resolveDatePickerTriggerText({ displayValue: "2027년 2월 19일", placeholder: "날짜를 선택하세요" }),
    ).toBe("2027년 2월 19일");
  });
});

describe("DatePicker grid resolution", () => {
  it("reuses the exact Calendar cell shape for its popover/sheet content", () => {
    const resolved = resolveDatePickerGrid(
      buildDescriptor({ selectedDate: "2027-02-05" }),
      { composeAccessibleName },
    );
    expect(resolved.find((cell) => cell.date === "2027-02-05")).toMatchObject({
      isSelected: true,
      selectable: true,
    });
    expect(resolved[0]).toEqual({ row: 1, column: 1, filler: true });
  });
});

describe("DatePicker month paging", () => {
  // 2026-12-13: a page per month lets the picker keep the visible month itself (the declared uncontrolled month).
  const monthGrid = (month: string): CalendarGridDescriptor => ({
    cells: createCalendarMonthCells(month), weekdayLabels: WEEKDAY_LABELS, todayDate: "2027-02-19",
  });
  const label = (month: string) => `${month.slice(0, 4)}년 ${Number(month.slice(5))}월`;

  it("owns the month only for a month-building grid without a controlled focusedMonth", () => {
    expect(isDatePickerMonthOwned({ grid: monthGrid })).toBe(true);
    expect(isDatePickerMonthOwned({ grid: monthGrid, focusedMonth: "2027-02" })).toBe(false);
    expect(isDatePickerMonthOwned({ grid: buildGrid() })).toBe(false);
  });

  it("opens at a controlled month, else the committed date's month, else defaultFocusedMonth", () => {
    expect(resolveDatePickerOpeningMonth({ focusedMonth: "2027-05" }, "2027-02-05")).toBe("2027-05");
    expect(resolveDatePickerOpeningMonth({ defaultFocusedMonth: "2027-01" }, "2027-02-05")).toBe("2027-02");
    expect(resolveDatePickerOpeningMonth({ defaultFocusedMonth: "2027-01" }, null)).toBe("2027-01");
    expect(resolveDatePickerOpeningMonth({}, null)).toBeUndefined();
  });

  it("builds and names the page of the visible month", () => {
    const page = resolveDatePickerMonthPage({ grid: monthGrid }, { monthLabel: label, month: "2027-03", hasMonthActions: false });
    expect(page.monthLabel).toBe("2027년 3월");
    expect(page.grid.cells.some((cell) => cell.date === "2027-03-31")).toBe(true);
    // A static page with a fixed heading is the caller-paged contract, unchanged.
    expect(resolveDatePickerMonthPage({ grid: buildGrid() }, { monthLabel: "2027년 2월", month: undefined, hasMonthActions: true }))
      .toMatchObject({ monthLabel: "2027년 2월" });
  });

  // 2026-12-18 Utilverse QA round 17: a 5-week and a 6-week month moved the sheet's month arrows.
  it("pads every page to six week rows so the picker keeps one height", () => {
    for (const month of ["2026-12", "2027-01", "2026-02", "2027-05"]) {
      const page = resolveDatePickerMonthPage({ grid: monthGrid }, { monthLabel: label, month, hasMonthActions: false });
      expect(page.grid.cells).toHaveLength(42);
      expect(page.grid.cells.filter((cell) => cell.date !== undefined).length).toBeGreaterThanOrEqual(28);
    }
  });

  it("rejects a self-paging picker that cannot name its months, has no month, or is also given month actions", () => {
    expect(() => resolveDatePickerMonthPage({ grid: monthGrid }, { monthLabel: "2027년 2월", month: "2027-02", hasMonthActions: false }))
      .toThrow(/monthLabel as a function/);
    expect(() => resolveDatePickerMonthPage({ grid: monthGrid }, { monthLabel: label, month: undefined, hasMonthActions: false }))
      .toThrow(/defaultFocusedMonth/);
    expect(() => resolveDatePickerMonthPage({ grid: monthGrid }, { monthLabel: label, month: "2027-02", hasMonthActions: true }))
      .toThrow(/pages itself/);
  });

  it("names each paging button by the month it opens unless the product names them", () => {
    expect(resolveDatePickerMonthActions("2027-01", label)).toEqual({
      previousMonth: { month: "2026-12", label: "2026년 12월" },
      nextMonth: { month: "2027-02", label: "2027년 2월" },
    });
    expect(resolveDatePickerMonthActions("2027-01", label, { previous: "이전 달", next: "다음 달" })).toEqual({
      previousMonth: { month: "2026-12", label: "이전 달" },
      nextMonth: { month: "2027-02", label: "다음 달" },
    });
    expect(resolveDatePickerMonthActions("9999-12", label)).toEqual({ previousMonth: { month: "9999-11", label: "9999년 11월" } });
  });

  it("resolves a month-building grid at the month it opens", () => {
    const resolved = resolveDatePickerGrid(
      buildDescriptor({ grid: monthGrid, selectedDate: "2027-04-02" }),
      { composeAccessibleName },
    );
    expect(resolved.find((cell) => cell.date === "2027-04-02")).toMatchObject({ isSelected: true });
  });
});

describe("DatePicker visual identity", () => {
  it("reuses the field frame verbatim instead of redeclaring a second one", () => {
    expect(datePickerRecipe.frame).toBe(fieldFrameContract);
  });

  it("declares the Web/Native overlay split like Select", () => {
    expect(datePickerRecipe.adaptive).toEqual({ web: "popover", native: "sheet" });
  });

  it("keeps trigger and support copy readable on canvas and surface", () => {
    for (const themeName of ["light", "dark"] as const) {
      const palette = { theme: THEMES[themeName], statusAccents: ACCENTS[themeName], statusAccentFills: accentFill };
      const backgrounds = [THEMES[themeName].bg, THEMES[themeName].surface];
      for (const reference of [datePickerRecipe.value.color, datePickerRecipe.value.placeholderColor]) {
        const foreground = resolveColorReference(reference, palette);
        for (const background of backgrounds) {
          expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
});

describe("DatePicker behavior contract", () => {
  it("closes on selection and on clear, matching Select's dismiss-and-restore scenario", () => {
    expect(datePickerBehavior.scenarios).toEqual(
      expect.arrayContaining([
        "activating-an-enabled-date-commits-selection-and-closes",
        "clear-commits-null-and-closes-without-reopening",
      ]),
    );
  });

  it("keeps open state and selection as independent controlled axes", () => {
    expect(datePickerBehavior.controlled).toEqual(
      expect.arrayContaining(["selectedDate", "open", "onOpenChange"]),
    );
  });

  it("documents that range selection is out of scope", () => {
    expect(datePickerBehavior.scenarios).toContain(
      "range-selection-is-not-part-of-the-contract",
    );
  });
});

describe("a stored value that is not a date", () => {
  it("shows the placeholder, and a date keeps its text", () => {
    const base = { placeholder: "Choose", displayValue: "", selectedDate: "", onSelectionChange() {} } as never as DatePickerDescriptor;
    expect(readDatePickerDescriptor(base)).toMatchObject({ selectedDate: null, displayValue: null });
    expect(readDatePickerDescriptor({ ...base, displayValue: "Invalid Date" })).toMatchObject({ displayValue: null });
    const kept = { ...base, selectedDate: "2026-12-25", displayValue: "Dec 25" } as DatePickerDescriptor;
    expect(readDatePickerDescriptor(kept)).toBe(kept);
  });
});

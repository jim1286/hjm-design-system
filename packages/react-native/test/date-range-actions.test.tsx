import { act, create } from "react-test-renderer";
import { Pressable } from "react-native";
import { beforeEach, expect, it, vi } from "vitest";
import type { DateRangeValue } from "@hjmds/design-contracts/components/date-range";
import executedScenarioRegistry from "./executed-scenarios.json" with { type: "json" };
import { DateRangePicker } from "../src/date-range.js";
import { HjmNativeProvider } from "../src/provider.js";

export const dateRangePickerActionCases = [{ componentId: "date-range-picker" }] as const;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

it("completes an accessible date range through the named native date actions", () => {
  expect(executedScenarioRegistry.executions.find(({ proofFile }) => proofFile === "test/date-range-actions.test.tsx")?.scenarios.map(({ id }) => id)).toContain("native-actions");
  const onValueChange = vi.fn<(value: DateRangeValue) => void>();
  const grid = {
    cells: Array.from({ length: 14 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}` })),
    weekdayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const,
    todayDate: "2026-09-10",
  };
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(
      <HjmNativeProvider>
        <DateRangePicker
          descriptor={{ grid, monthLabel: "September 2026" }}
          composeAccessibleName={({ date }) => date}
          rangeLabels={{ start: "시작일", end: "종료일", between: "기간 안" }}
          onValueChange={onValueChange}
        />
      </HjmNativeProvider>,
    );
  });

  const dateAction = (date: string) => renderer!.root.findAllByType(Pressable)
    .find((node) => (node.props.accessibilityLabel as string).startsWith(date))!;
  act(() => dateAction("2026-09-10").props.onPress());
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-09-10", end: null });
  expect(dateAction("2026-09-10").props.accessibilityLabel).toBe("2026-09-10, 시작일");

  act(() => dateAction("2026-09-14").props.onPress());
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-09-10", end: "2026-09-14" });
  expect(dateAction("2026-09-10").props.accessibilityLabel).toBe("2026-09-10, 시작일");
  expect(dateAction("2026-09-12").props.accessibilityLabel).toBe("2026-09-12, 기간 안");
  expect(dateAction("2026-09-14").props.accessibilityLabel).toBe("2026-09-14, 종료일");
});

it("disables dates past the maximum range while selecting", () => {
  const grid = {
    cells: Array.from({ length: 14 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}` })),
    weekdayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const,
    todayDate: "2026-09-10",
  };
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(
      <HjmNativeProvider>
        <DateRangePicker
          descriptor={{ grid, monthLabel: "September 2026" }}
          composeAccessibleName={({ date }) => date}
          rangeLabels={{ start: "시작일", end: "종료일", between: "기간 안" }}
          defaultValue={{ start: "2026-09-05", end: null }}
          maxRange={{ days: 3 }}
        />
      </HjmNativeProvider>,
    );
  });
  const disabled = (date: string) => renderer!.root.findAllByType(Pressable)
    .find((node) => (node.props.accessibilityLabel as string).startsWith(date))!.props.accessibilityState.disabled;
  expect(disabled("2026-09-07")).toBe(false);
  expect(disabled("2026-09-08")).toBe(true);
  expect(disabled("2026-09-03")).toBe(false);
  expect(disabled("2026-09-02")).toBe(true);
});

it("folds a collapsible native picker behind its summary toggle once the range completes", () => {
  const grid = {
    cells: Array.from({ length: 14 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}` })),
    weekdayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const,
    todayDate: "2026-09-10",
  };
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(
      <HjmNativeProvider>
        <DateRangePicker descriptor={{ grid, monthLabel: "September 2026" }} composeAccessibleName={({ date }) => date}
          rangeLabels={{ start: "시작일", end: "종료일", between: "기간 안" }} collapsible={{}}
          summary={{ startLabel: "시작일", endLabel: "종료일", placeholder: "날짜 선택", formatDate: (date) => date }}
          presets={[{ id: "all", label: "전체", length: { all: true } }]} />
      </HjmNativeProvider>,
    );
  });
  const pressables = () => renderer!.root.findAllByType(Pressable);
  const toggle = () => pressables().find((node) => node.props.accessibilityRole === "button" && (node.props.accessibilityLabel as string).startsWith("시작일"))!;
  const dateAction = (date: string) => pressables().find((node) => (node.props.accessibilityLabel as string).startsWith(date));
  expect(toggle().props.accessibilityState.expanded).toBe(false);
  expect(dateAction("2026-09-05")).toBeUndefined();
  act(() => toggle().props.onPress());
  act(() => dateAction("2026-09-03")!.props.onPress());
  act(() => dateAction("2026-09-07")!.props.onPress());
  expect(toggle().props.accessibilityState.expanded).toBe(false);
  expect(toggle().props.accessibilityLabel).toBe("시작일, 2026-09-03, 종료일, 2026-09-07");
  expect(dateAction("2026-09-05")).toBeUndefined();
  act(() => toggle().props.onPress());
  expect(dateAction("2026-09-05")).toBeDefined();
});


it("replaces only the edge whose summary field was pressed", () => {
  const onValueChange = vi.fn<(value: DateRangeValue) => void>();
  const grid = {
    cells: Array.from({ length: 14 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, "0")}` })),
    weekdayLabels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const,
    todayDate: "2026-09-10",
  };
  let renderer: ReturnType<typeof create>;
  act(() => {
    renderer = create(<HjmNativeProvider><DateRangePicker descriptor={{ grid, monthLabel: "September 2026" }}
      composeAccessibleName={({ date }) => `day ${date}`} rangeLabels={{ start: "시작일", end: "종료일", between: "기간 안" }}
      defaultValue={{ start: "2026-09-08", end: "2026-09-08" }} onValueChange={onValueChange}
      summary={{ startLabel: "시작하는 날", endLabel: "끝나는 날", placeholder: "고르기", formatDate: (date) => date }} /></HjmNativeProvider>);
  });
  const press = (name: string) => renderer!.root.findAllByType(Pressable)
    .find((node) => (node.props.accessibilityLabel as string | undefined)?.startsWith(name))!;
  act(() => press("끝나는 날").props.onPress());
  expect(press("끝나는 날").props.accessibilityState).toEqual({ selected: true });
  act(() => press("day 2026-09-10").props.onPress());
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-09-08", end: "2026-09-10" });
  // The choice holds for one date: the next date starts a new range, as before.
  act(() => press("day 2026-09-12").props.onPress());
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-09-12", end: null });
});

import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Calendar, CalendarFoldHeader } from "@hjmds/react-native/calendar";
import { calendarVisibleDateRange } from "@hjmds/design-contracts/components/calendar";
import { List, ListRow } from "@hjmds/react-native/data-display";
import { Section, Stack, Text } from "@hjmds/react-native/primitives";
// Metro resolves the shared TypeScript source by extension; a literal .js path has no file.
import { calendarExampleGrid, calendarExampleMarked, calendarExampleName, calendarFoldExampleBounds, calendarFoldExampleGrid, calendarFoldExampleNote, calendarPlainGrid, shiftCalendarMonth } from "../../shared/calendar-example";
const monthName = (month: string) => `${month.slice(0, 4)}년 ${Number(month.slice(-2))}월`;
const dayName = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
function CalendarPreview({ records = false }: { records?: boolean }) {
  const [month, setMonth] = useState("2026-09"); const [selected, setSelected] = useState<string | null>(records ? "2026-09-15" : "2026-09-16");
  const grid = records ? calendarExampleGrid(month) : calendarPlainGrid(month);
  const recorded = selected !== null && calendarExampleMarked(calendarExampleGrid(selected.slice(0, 7)), selected);
  return <Stack gap="md">
    <Calendar descriptor={{ grid, monthLabel: monthName(month), focusedMonth: month, onFocusedMonthChange: setMonth, selectedDate: selected, onSelectionChange: setSelected }}
      previousMonth={{ month: shiftCalendarMonth(month, -1), label: "이전 달" }} nextMonth={{ month: shiftCalendarMonth(month, 1), label: "다음 달" }}
      composeAccessibleName={calendarExampleName} {...(records ? { isMarked: (date: string) => calendarExampleMarked(grid, date) } : {})} />
    {records && selected ? <Section title={dayName(selected)}>
      {recorded ? <List label={`${dayName(selected)} 기록`}><ListRow title="강변 길" description="해 질 무렵에 한 바퀴 돌았어요" trailingText="42분" /></List> : <Text tone="muted">남긴 기록이 없어요</Text>}
    </Section> : null}
  </Stack>;
}
/** Folding calendar: ‹ month › steps a week while folded; the arrow under the grid unfolds the month in place. */
function CalendarFoldPreview() {
  const [selected, setSelected] = useState("2026-09-30"); const [expanded, setExpanded] = useState(false); const [paged, setPaged] = useState<string | null>(null);
  const month = expanded && paged ? paged : selected.slice(0, 7);
  const grid = calendarFoldExampleGrid(month, expanded);
  const range = calendarVisibleDateRange(grid.cells, { expanded, selectedDate: selected, todayDate: grid.todayDate });
  const label = `${month.slice(0, 4)}년 ${Number(month.slice(-2))}월`;
  return <Stack gap="md">
    <CalendarFoldHeader monthLabel={label} expanded={expanded} selectedDate={selected} focusedMonth={month} bounds={calendarFoldExampleBounds}
      labels={{ previousWeek: "이전 주", nextWeek: "다음 주", previousMonth: "이전 달", nextMonth: "다음 달" }} onSelectedDateChange={setSelected} onFocusedMonthChange={setPaged} />
    <Calendar monthLabelVisibility="hidden" fold={{ expanded, onExpandedChange: (next) => { setPaged(null); setExpanded(next); }, label: expanded ? "달력 접기" : "달력 펼치기" }}
      descriptor={{ grid, monthLabel: label, focusedMonth: month, onFocusedMonthChange: setPaged, selectedDate: selected, onSelectionChange: (date) => { if (date) { setSelected(date); setExpanded(false); } } }}
      composeAccessibleName={calendarExampleName} isMarked={(date) => calendarExampleMarked(grid, date)} />
    <Text tone="muted">불러올 날짜 {range ? `${range.from} – ${range.to}` : "—"}</Text>
    <Text tone="muted">{calendarFoldExampleNote}</Text>
  </Stack>;
}
const meta = { title: "배포/컴포넌트/데이터 표시/달력", parameters: { hjm: { componentIds: ["calendar"] } }, component: CalendarPreview } satisfies Meta<typeof CalendarPreview>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "기본",};
export const Records: Story = { name: "기록", args: { records: true } };
export const Fold: Story = { name: "접기", render: () => <CalendarFoldPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

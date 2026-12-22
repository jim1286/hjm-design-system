import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { page } from "vitest/browser";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Calendar } from "../src/calendar.js";
import { CollectionRail } from "../src/collection-rail.js";
import { ChatRoomMembers } from "../src/communication.js";
import { Card } from "../src/display.js";
import { Surface, Text } from "../src/layout.js";
import { HjmProvider } from "../src/provider.js";
import { ProfileSummary } from "../src/screen-flows.js";
import { ComparisonTable } from "../src/table-family.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 844);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const show = (ui: ReactNode) => act(async () => root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>));
const all = (selector: string) => [...host.querySelectorAll<HTMLElement>(selector)];
const labels = { previous: "이전", next: "다음", navigation: "이동" };

it("ends neighbouring rail cards on one line and leaves other content its own size", async () => {
  const items = [{ id: "a", label: "짧은" }, { id: "b", label: "긴" }, { id: "c", label: "여는" }, { id: "d", label: "면" }, { id: "e", label: "단추" }];
  await show(<CollectionRail density="compact" label="기록" items={items} labels={labels} renderItem={({ id, label }) =>
    id === "b" ? <Card title={label}><div style={{ height: 200 }} /></Card>
      : id === "c" ? <Card title={label} aria-label="열기" onActivate={() => {}} />
        : id === "d" ? <Surface>{label}</Surface>
          : id === "e" ? <button>{label}</button> : <Card title={label} />} />);
  const heights = all("[data-collection-rail-item] > *").map(node => node.offsetHeight);
  expect(heights[1]).toBeGreaterThan(200);
  expect(heights.slice(0, 4)).toEqual([heights[1], heights[1], heights[1], heights[1]]);
  expect(heights[4]).toBeLessThan(60);
  const [first, opening] = [all(".hjm-card")[0]!, all(".hjm-card")[2]!];
  expect(opening.offsetWidth).toBe(first.offsetWidth);
});

it("puts pressable and plain profile numbers on the same line", async () => {
  await show(<ProfileSummary name="서연" avatar={null} stats={[{ id: "a", value: "12", label: "팔로워", onPress: () => {} }, { id: "b", value: "3", label: "게시글" }]} />);
  const [pressable, plain] = all(".hjm-profile-summary__stat");
  const top = (cell: HTMLElement) => [...cell.querySelectorAll<HTMLElement>("*")].find(node => /^\d+$/.test(node.textContent!) && node.children.length === 0)!.getBoundingClientRect().top;
  expect(top(pressable!)).toBeCloseTo(top(plain!), 1);
  expect(pressable!.querySelector("button")!.offsetHeight).toBeGreaterThanOrEqual(44);
  expect(getComputedStyle(plain!).textAlign).toBe("center");
});

it("gives the calendar handle its full target", async () => {
  await show(<Calendar fold={{ expanded: false, onExpandedChange: () => {}, label: "달력 펼치기" }} composeAccessibleName={({ date }) => date}
    descriptor={{ grid: { cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-09-0${index + 1}` })), weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"], todayDate: "2026-09-01" }, monthLabel: "2026년 9월", onSelectionChange: () => {} }} />);
  const handle = host.querySelector<HTMLElement>(".hjm-calendar__fold")!;
  expect([handle.offsetWidth, handle.offsetHeight]).toEqual([44, 44]);
});

it("keeps two long side names on one line inside the comparison table", async () => {
  const name = "아주아주 길어서 한 줄에 다 들어가지 않는 팀 이름";
  await show(<ComparisonTable accessibilityLabel="비교" sides={[{ name, color: "#111111" }, { name, color: "#222222" }]} rows={[{ id: "a", label: "타율", values: [1, 2] }]} />);
  const row = host.querySelector<HTMLElement>(".hjm-comparison-table__sides")!, [a, b] = [...row.children].map(node => node.getBoundingClientRect());
  expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
  expect(b!.left - a!.right).toBeGreaterThanOrEqual(12);
  expect(a!.height).toBeLessThan(30);
});

it("leaves no trailing slot on a member without commands", async () => {
  await show(<ChatRoomMembers members={[{ id: "me", name: "나" }, { id: "b", name: "서연" }]} title="참여자" emptyLabel="없음" renderActions={member => member.id === "b" ? <Text>관리</Text> : null} />);
  expect(all(".hjm-list-row__action")).toHaveLength(1);
});

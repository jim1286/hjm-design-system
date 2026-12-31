import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { page } from "vitest/browser";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Avatar, AvatarGroup } from "../src/advanced-display.js";
import { Badge, ListRow } from "../src/display.js";
import { DataTable } from "../src/data-table.js";
import { FloatingActionButton } from "../src/floating-action-button.js";
import { HjmProvider } from "../src/provider.js";
import { MessageComposer } from "../src/screens.js";
import { Skeleton } from "../src/feedback.js";
import { Icon } from "../src/supplemental-display.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 844);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const show = (ui: ReactNode) => act(async () => root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>));
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const centre = (element: Element) => { const box = element.getBoundingClientRect(); return box.top + box.height / 2; };

it("centres a one-line draft in the composer field", async () => {
  await show(<MessageComposer value="안녕" label="메시지" sendLabel="보내기" onValueChange={() => {}} onSend={() => {}} />);
  const area = document.querySelector("textarea")!, style = getComputedStyle(area);
  const line = area.getBoundingClientRect().top + parseFloat(style.paddingTop) + parseFloat(style.lineHeight) / 2;
  expect(line).toBeCloseTo(centre(document.querySelector(".hjm-field__control")!), 1);
});

it("keeps one text column whether or not the portrait opens a profile", async () => {
  await show(<>{[false, true].map(profile => <ListRow key={String(profile)} title="서연" leading={<Avatar name="서연" size="small" />}
    {...(profile ? { leadingAction: { label: "서연 프로필", onPress: () => {} } } : {})} />)}</>);
  const [plain, linked] = all(".hjm-list-row__title").map(title => title.getBoundingClientRect().left);
  expect(linked).toBe(plain);
  const [a, b] = all(".hjm-avatar").map(avatar => avatar.getBoundingClientRect().left);
  expect(b).toBe(a);
});

it("keeps the outline of grouped initials avatars", async () => {
  await show(<AvatarGroup label="두 명"><Avatar name="미나" /><Avatar name="민수" /></AvatarGroup>);
  for (const avatar of all(".hjm-avatar")) expect(getComputedStyle(avatar).borderColor).not.toBe(getComputedStyle(avatar).backgroundColor);
});

it("lines up table headings and draws multi-select as squares", async () => {
  await show(<DataTable columns={[{ id: "a", header: "제목", sortable: true }, { id: "b", header: "장소" }]} rows={[{ id: "1" }]}
    selection={{ mode: "multiple" }} renderCell={() => "값"} labels={{ caption: "기록", selectAll: "전체", selectRow: () => "선택", sortColumn: (header: string) => header } as never} />);
  const [select, sorted, plain] = all("thead th");
  expect(centre(sorted!.querySelector(".hjm-data-table__sort")!)).toBeCloseTo(centre(select!.querySelector("button")!), 0);
  const range = document.createRange(); range.selectNodeContents(plain!);
  const text = range.getBoundingClientRect();
  // Half-pixel line boxes round either way.
  expect(Math.abs(text.top + text.height / 2 - centre(sorted!.querySelector(".hjm-data-table__sort")!))).toBeLessThanOrEqual(1);
  const check = all(".hjm-data-table__check")[0]!;
  expect(parseFloat(getComputedStyle(check).borderRadius)).toBeLessThan(check.offsetWidth / 2);
});

it("gives a toneless Icon its slot's colour and keeps a stated tone", async () => {
  await show(<FloatingActionButton descriptor={{ label: "새 기록", icon: { name: "add" } }} onContentClearanceChange={() => {}} renderIcon={() => <><Icon name="add" /><Icon name="add" tone="danger" /></>} />);
  const button = document.querySelector(".hjm-fab")!, [plain, stated] = [...document.querySelectorAll(".hjm-fab .hjm-icon")];
  expect(getComputedStyle(plain!).color).toBe(getComputedStyle(button).color);
  expect(getComputedStyle(stated!).color).not.toBe(getComputedStyle(button).color);
});

it("does not fold a short badge in a tight row", async () => {
  await show(<div style={{ display: "flex", width: 60 }}><Badge>진행 중</Badge><Badge>완료</Badge></div>);
  for (const badge of all(".hjm-badge")) expect(badge.offsetHeight).toBe(24);
});

it("scrolls a narrow table instead of cutting its words", async () => {
  await show(<div style={{ width: 200 }}><DataTable columns={[{ id: "a", header: "경기장이름" }, { id: "b", header: "선발투수" }, { id: "c", header: "관중수합계" }]} rows={[{ id: "1" }]}
    renderCell={() => "챔피언스필드"} labels={{ table: "경기" } as never} /></div>);
  const box = document.querySelector<HTMLElement>(".hjm-data-table__scroll")!;
  expect(box.clientWidth).toBe(200);
  expect(box.scrollWidth).toBeGreaterThan(200);
  expect(box.scrollHeight).toBe(box.clientHeight);
  for (const cell of all("tbody td")) {
    // The text node itself: since 568e3048 a <bdi> holds the value, and a range over the cell reports that box as well.
    const range = document.createRange(); range.selectNodeContents(cell.querySelector("bdi")!);
    expect(range.getClientRects()).toHaveLength(1);
  }
});

it("keeps a circle skeleton under 32 round", async () => {
  await show(<Skeleton shape="circle" width={22} height={22} />);
  const circle = document.querySelector<HTMLElement>(".hjm-skeleton")!;
  expect([circle.offsetWidth, circle.offsetHeight]).toEqual([22, 22]);
});

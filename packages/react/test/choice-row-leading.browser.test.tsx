import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { ChoiceRow } from "../src/choice-row.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const art = (name: string) => <span data-art={name} style={{ display: "block", width: 44, height: 44 }} />;
const items = [
  { value: "meadow", label: "들판", leading: art("meadow") },
  { value: "night", label: "밤하늘", leading: art("night") },
  { value: "plain", label: "기본" },
];

it("shows the confirmed item's picture on the row and every item's picture in a shared 40 box in the sheet", async () => {
  await act(async () => root.render(<HjmProvider><ChoiceRow title="셸 테마" items={items} value="night" onValueChange={() => {}} closeLabel="닫기" /></HjmProvider>));
  const row = host.querySelector<HTMLElement>(".hjm-list-row")!;
  expect(row.querySelector(".hjm-list-row__leading [data-art]")!.getAttribute("data-art")).toBe("night");
  await act(async () => row.click());
  const boxes = [...document.querySelectorAll<HTMLElement>(".hjm-choice-row__item-leading")];
  // The item without art keeps an empty box so the three labels start on one line.
  expect(boxes.map((box) => box.querySelector("[data-art]")?.getAttribute("data-art") ?? null)).toEqual(["meadow", "night", null]);
  for (const box of boxes) {
    const rect = box.getBoundingClientRect();
    expect([Math.round(rect.width), Math.round(rect.height)]).toEqual([40, 40]);
    expect(box.closest("[aria-hidden='true']")).not.toBeNull();
  }
  // 2026-12-07: the sheet lists the choices as filled-list rows (as Native), so the labels are the rows' content columns.
  const starts = [...document.querySelectorAll<HTMLElement>(".hjm-sheet .hjm-list-row__content")].map((copy) => Math.round(copy.getBoundingClientRect().left));
  expect(new Set(starts).size).toBe(1);
});

it("keeps a row leading supplied by the product and adds no box when no item has a picture", async () => {
  await act(async () => root.render(<HjmProvider><ChoiceRow title="언어" leading={<span data-icon="" />} items={[{ value: "ko", label: "한국어" }, { value: "en", label: "English" }]} value="ko" onValueChange={() => {}} closeLabel="닫기" /></HjmProvider>));
  const row = host.querySelector<HTMLElement>(".hjm-list-row")!;
  expect(row.querySelector(".hjm-list-row__leading [data-icon]")).not.toBeNull();
  await act(async () => row.click());
  expect(document.querySelector(".hjm-choice-row__item-leading")).toBeNull();
});

it("marks the chosen choice with the shared check and aria-pressed and keeps every row's check box (2026-12-08)", async () => {
  await act(async () => root.render(<HjmProvider><ChoiceRow title="언어" items={[{ value: "ko", label: "한국어" }, { value: "en", label: "English" }]} value="ko" onValueChange={() => {}} closeLabel="닫기" /></HjmProvider>));
  await act(async () => host.querySelector<HTMLElement>(".hjm-list-row")!.click());
  const rows = [...document.querySelectorAll<HTMLButtonElement>(".hjm-sheet button.hjm-list-row")];
  expect(rows.map((row) => row.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  // aria-current names a navigation point, not a chosen setting value.
  expect(rows.every((row) => !row.hasAttribute("aria-current"))).toBe(true);
  const marks = rows.map((row) => row.querySelector<HTMLElement>(".hjm-selection-check")!);
  expect(marks.map((mark) => mark.querySelector("svg")?.getAttribute("data-name") ?? null)).toEqual(["check", null]);
  expect(marks.map((mark) => Math.round(mark.getBoundingClientRect().width))).toEqual([20, 20]);
  // The check is ListRow's (no ChoiceRow trailing): it sits at the row's inline end, the same place in both rows.
  expect(rows.every((row) => row.querySelector(".hjm-list-row__trailing") === null)).toBe(true);
  expect(new Set(marks.map((mark) => Math.round(mark.getBoundingClientRect().right))).size).toBe(1);
});

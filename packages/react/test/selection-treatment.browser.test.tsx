import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { cdp } from "vitest/browser";
import { focusIndicatorContract } from "@hjmds/design-contracts/contracts";
import { THEMES } from "@hjmds/design-contracts/colors";
import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { ListRow } from "../src/display.js";
import { Timeline } from "../src/advanced-display.js";
import { DataTable } from "../src/data-table.js";
import { Sidebar } from "../src/sidebar.js";
import { Tree } from "../src/tree.js";
import { CommandPalette } from "../src/command-palette.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (node: React.ReactNode) => act(async () => root.render(node));
const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

it.each(["light", "dark"] as const)("draws the ListRow check from the shared chosen mark in %s", async theme => {
  const { mark } = selectionTreatmentContract.chosen;
  await render(<HjmProvider theme={theme}>
    <ListRow title="한국어" selected onClick={() => {}} />
    <ListRow title="English" selected={false} onClick={() => {}} />
  </HjmProvider>);
  const [chosen, unchosen] = [...host.querySelectorAll<HTMLElement>(".hjm-list-row .hjm-selection-check")];
  // One chosen-mark element: the shared class carries size and colour, the ListRow class only its spacing.
  expect(chosen!.classList.contains("hjm-list-row__selection")).toBe(true);
  expect(getComputedStyle(chosen!).color).toBe(rgb(THEMES[theme].contentBrand));
  for (const box of [chosen!, unchosen!]) {
    expect(box.getBoundingClientRect().width).toBe(glyph[mark.glyph]);
    expect(box.getBoundingClientRect().height).toBe(glyph[mark.glyph]);
  }
  const icon = chosen!.querySelector("svg")!;
  expect(icon.getAttribute("data-name")).toBe(mark.icon);
  expect(icon.getAttribute("width")).toBe(String(glyph[mark.glyph]));
  expect(icon.getAttribute("stroke-width")).toBe(String(iconRecipe.weights[mark.weight]));
  expect(unchosen!.querySelector("svg")).toBeNull();
  // chosen has no fill, ring or weight change of its own.
  const row = chosen!.closest<HTMLElement>(".hjm-list-row")!;
  expect(getComputedStyle(row).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(row).boxShadow).toBe("none");
  const [chosenTitle, unchosenTitle] = [...host.querySelectorAll(".hjm-list-row__title")];
  expect(getComputedStyle(chosenTitle!).fontWeight).toBe(getComputedStyle(unchosenTitle!).fontWeight);
});

it.each(["light", "dark"] as const)("paints the current item of Tree, Timeline, Sidebar and DataTable with the shared borderless fill in %s", async theme => {
  const name = ({ label }: { label: string }) => label;
  await render(<HjmProvider theme={theme} reducedMotion>
    <Tree label="폴더" nodes={[{ id: "inbox", label: "받은 편지", textValue: "받은 편지" }, { id: "archive", label: "보관함", textValue: "보관함" }]}
      composeAccessibleName={name} selection={{ mode: "single", defaultSelectedKey: "archive" }} />
    <Timeline variant="record" aria-label="여정" items={[{ id: "a", label: "출발" }, { id: "b", label: "도착" }]} composeAccessibleName={name}
      selectedId="b" onSelectedIdChange={() => {}} />
    <Sidebar descriptor={{ accessibilityLabel: "메뉴", currentId: "home", groups: [{ id: "main", items: [{ id: "home", label: "홈", destination: { kind: "internal", href: "#home" } }, { id: "feed", label: "피드", destination: { kind: "internal", href: "#feed" } }] }] }} />
    <DataTable columns={[{ id: "title", header: "제목" }]} rows={[{ id: "walk" }, { id: "meal" }]}
      labels={{ table: "기록", selectAll: "모두", selectRow: (id: string) => `${id} 선택`, sortColumn: (header: string) => header }}
      renderCell={(rowId) => rowId} selection={{ mode: "single", defaultSelectedKey: "meal" }} />
  </HjmProvider>);
  const fill = rgb(THEMES[theme].surfaceSelected);
  const ink = rgb(THEMES[theme].text);
  const rows = [
    ["tree", host.querySelector('[role="treeitem"][aria-selected="true"]'), host.querySelector('[role="treeitem"][aria-selected="false"]')],
    ["timeline", host.querySelector('.hjm-timeline__item[aria-selected="true"]'), host.querySelector('.hjm-timeline__item[aria-selected="false"]')],
    ["sidebar", host.querySelector('.hjm-sidebar__item[aria-current="page"]'), host.querySelector('.hjm-sidebar__item:not([aria-current])')],
  ] as const;
  for (const [component, current, other] of rows) {
    expect(current, component).not.toBeNull();
    expect(current!.getAttribute("data-selection")).toBe("current");
    expect(getComputedStyle(current!).backgroundColor).toBe(fill);
    // Borderless: no inset ring, no border (the ring is the keyboard-position picture).
    expect(getComputedStyle(current!).boxShadow).toBe("none");
    expect(getComputedStyle(current!).borderInlineEndWidth).toBe("0px");
    // The non-colour cue is the main label one weight step up, in the selection ink.
    const label = current!.querySelector<HTMLElement>(".hjm-selection-label")!;
    expect(getComputedStyle(label).fontWeight).toBe(String(selectionTreatmentContract.current.labelFontWeight));
    expect(getComputedStyle(label).color).toBe(ink);
    expect(getComputedStyle(other!.querySelector(".hjm-selection-label")!).fontWeight).not.toBe(String(selectionTreatmentContract.current.labelFontWeight));
    expect(getComputedStyle(other!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  }
  // A full-width table row paints its cells; its check column is the non-colour cue, so no cell changes weight.
  const selectedRow = host.querySelector<HTMLTableRowElement>('tr[aria-selected="true"]')!;
  expect(selectedRow.getAttribute("data-selection")).toBe("current");
  for (const cell of selectedRow.cells) expect(getComputedStyle(cell).backgroundColor).toBe(fill);
  const otherRow = host.querySelector<HTMLTableRowElement>('tr[aria-selected="false"]')!;
  expect(getComputedStyle(selectedRow.cells[1]!).fontWeight).toBe(getComputedStyle(otherRow.cells[1]!).fontWeight);
});

// vitest types CDPSession as an empty interface; the Playwright provider's Chromium session exposes the raw `send`.
const emulateForcedColors = (value: "active" | "none") =>
  (cdp() as unknown as { send(method: string, params: object): Promise<unknown> })
    .send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });

it("keeps the keyboard position visible in forced colours, apart from the current row", async () => {
  const name = ({ label }: { label: string }) => label;
  await render(<HjmProvider reducedMotion>
    <Tree label="폴더" nodes={[{ id: "inbox", label: "받은 편지", textValue: "받은 편지" }, { id: "archive", label: "보관함", textValue: "보관함" }]}
      composeAccessibleName={name} selection={{ mode: "single", defaultSelectedKey: "archive" }} />
    <CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "명령 팔레트", searchPlaceholder: "무엇을 할까요" }}
      source={{ items: [{ id: "write", label: "새 기록 쓰기", textValue: "새 기록 쓰기" }, { id: "search", label: "기록 찾기", textValue: "기록 찾기" }] }}
      query="" onQueryChange={() => {}} onActivate={() => {}} />
  </HjmProvider>);
  const active = document.querySelector<HTMLElement>(".hjm-selection-row[data-active]")!;
  const current = host.querySelector<HTMLElement>('.hjm-selection-row[data-selection="current"]')!;
  expect(active).not.toBeNull();
  expect(current).not.toBeNull();
  // Unforced: the keyboard position is the inset box-shadow ring and draws no outline.
  expect(getComputedStyle(active).boxShadow).not.toBe("none");
  expect(getComputedStyle(active).outlineStyle).toBe("none");
  await emulateForcedColors("active");
  try {
    expect(matchMedia("(forced-colors: active)").matches).toBe(true);
    // Forced colours remove box-shadow, so the ring alone would leave no keyboard position at all.
    expect(getComputedStyle(active).boxShadow).toBe("none");
    const ring = getComputedStyle(active);
    expect(ring.outlineStyle).toBe("solid");
    expect(ring.outlineWidth).toBe(`${focusIndicatorContract.width}px`);
    // Inside the row, so it never paints over a neighbour.
    expect(ring.outlineOffset).toBe(`-${focusIndicatorContract.width}px`);
    const probe = document.createElement("span");
    probe.style.color = "Highlight"; document.body.append(probe);
    const highlight = getComputedStyle(probe).color; probe.remove();
    expect(ring.outlineColor).toBe(highlight);
    // The current row keeps its thinner system outline, so the two treatments stay apart.
    const mark = getComputedStyle(current);
    expect(mark.outlineStyle).toBe("solid");
    expect(mark.outlineWidth).toBe("1px");
    expect(mark.outlineWidth).not.toBe(ring.outlineWidth);
  } finally {
    await emulateForcedColors("none");
  }
});

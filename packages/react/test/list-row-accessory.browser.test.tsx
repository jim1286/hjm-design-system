import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { ListRow } from "../src/display.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (node: React.ReactNode) => act(async () => root.render(node));

it("draws a decorative disclosure chevron after trailing, inside the link and before a separate action, mirrored in RTL", async () => {
  for (const direction of ["ltr", "rtl"] as const) {
    await render(<HjmProvider direction={direction}>
      <ListRow title="버전" href="/version" trailing={<span data-testid="value">1.2</span>} trailingAccessory="disclosure"
        trailingAction={<button type="button">더보기</button>} />
    </HjmProvider>);
    const link = host.querySelector<HTMLAnchorElement>("a.hjm-list-row")!;
    const accessory = link.querySelector<HTMLElement>(".hjm-list-row__accessory")!;
    expect(accessory.getAttribute("aria-hidden")).toBe("true");
    expect(link.lastElementChild).toBe(accessory);
    expect(accessory.previousElementSibling?.className).toBe("hjm-list-row__trailing");
    const icon = accessory.querySelector("svg")!;
    expect(icon.getAttribute("data-transform")).toBe(direction === "rtl" ? "mirror-inline" : "none");
    expect(icon.getAttribute("width")).toBe("20");
    // The row's accessible name stays its text; the action button stays outside the link.
    expect(link.textContent).toBe("버전1.2");
    expect(host.querySelector(".hjm-list-row__action button")!.closest("a")).toBeNull();
    // Trailing value → chevron is the tighter 8 accessory gap, not the 12 row gap.
    const value = link.querySelector(".hjm-list-row__trailing")!.getBoundingClientRect();
    const mark = accessory.getBoundingClientRect();
    const gap = direction === "rtl" ? value.left - mark.right : mark.left - value.right;
    expect(Math.round(gap)).toBe(8);
    expect(getComputedStyle(accessory).color).not.toBe(getComputedStyle(link.querySelector(".hjm-list-row__title")!).color);
  }
  await render(<HjmProvider><ListRow title="계정" onClick={() => {}} /></HjmProvider>);
  expect(host.querySelector(".hjm-list-row__accessory")).toBeNull();
});

it("keeps the loading row's accessory box", async () => {
  await render(<HjmProvider><ListRow title="계정" loading trailingAccessory="disclosure" /></HjmProvider>);
  const box = host.querySelector<HTMLElement>(".hjm-list-row--loading .hjm-list-row__accessory")!;
  expect(box.getBoundingClientRect().width).toBe(20);
  expect(box.querySelector("svg")).toBeNull();
});

it("marks a selected row with a decorative brand check before the chevron, with no fill or inset box, and keeps the box while unselected", async () => {
  const view = (selected?: boolean) => <HjmProvider>
    <ListRow title="언어" trailing={<span>한국어</span>} trailingAccessory="disclosure" onClick={() => {}} {...(selected === undefined ? {} : { selected })} />
  </HjmProvider>;
  await render(view(true));
  const row = host.querySelector<HTMLButtonElement>("button.hjm-list-row")!;
  const mark = row.querySelector<HTMLElement>(".hjm-list-row__selection")!;
  expect(mark.getAttribute("aria-hidden")).toBe("true");
  expect(row.getAttribute("aria-pressed")).toBe("true");
  // Trailing value → check → chevron, each at the 8 mark gap; the check never replaces the chevron.
  expect(mark.previousElementSibling?.className).toBe("hjm-list-row__trailing");
  expect(mark.nextElementSibling?.className).toBe("hjm-list-row__accessory");
  const value = row.querySelector(".hjm-list-row__trailing")!.getBoundingClientRect();
  const box = mark.getBoundingClientRect(); const chevron = row.querySelector(".hjm-list-row__accessory")!.getBoundingClientRect();
  expect(Math.round(box.left - value.right)).toBe(8);
  expect(Math.round(chevron.left - box.right)).toBe(8);
  expect(Math.round(box.width)).toBe(20);
  const icon = mark.querySelector("svg")!;
  expect(icon.getAttribute("data-name")).toBe("check");
  expect(icon.getAttribute("width")).toBe("20");
  // The mark is in the brand content colour; the row paints no fill and no inset ring.
  const brand = document.createElement("span"); brand.style.color = "var(--hjm-color-content-brand)"; row.append(brand);
  expect(getComputedStyle(mark).color).toBe(getComputedStyle(brand).color);
  brand.remove();
  expect(getComputedStyle(row).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(row).boxShadow).toBe("none");
  const selectedTitle = row.querySelector(".hjm-list-row__title")!.getBoundingClientRect();
  const selectedHeight = row.getBoundingClientRect().height;

  // Unselected but selectable: the same box without the glyph, so choosing the row never reflows it.
  await render(view(false));
  const idle = host.querySelector<HTMLButtonElement>("button.hjm-list-row")!;
  const empty = idle.querySelector<HTMLElement>(".hjm-list-row__selection")!;
  expect(empty.querySelector("svg")).toBeNull();
  expect(Math.round(empty.getBoundingClientRect().width)).toBe(20);
  expect(idle.querySelector(".hjm-list-row__title")!.getBoundingClientRect().width).toBe(selectedTitle.width);
  expect(idle.getBoundingClientRect().height).toBe(selectedHeight);

  // Not a selectable row: no box and no aria-pressed.
  await render(view());
  expect(host.querySelector(".hjm-list-row__selection")).toBeNull();
  expect(host.querySelector("button.hjm-list-row")!.hasAttribute("aria-pressed")).toBe(false);
});

it("keeps a selected row with a separate action free of a frame fill or inset box", async () => {
  await render(<HjmProvider><ListRow title="라이트" selected onClick={() => {}} trailingAction={<button type="button">도구</button>} /></HjmProvider>);
  const frame = host.querySelector<HTMLElement>(".hjm-list-row-frame")!;
  expect(getComputedStyle(frame).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(frame).boxShadow).toBe("none");
  expect(frame.querySelector("button.hjm-list-row .hjm-list-row__selection svg")).not.toBeNull();
});

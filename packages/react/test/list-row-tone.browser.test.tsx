import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ListRow } from "../src/display.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

it("shows destructive title emphasis and preserves selected, disabled and activation behavior", async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host); const press = vi.fn();
  const view = (disabled = false) => <HjmProvider><ListRow title="Account" /><ListRow title="Delete account" tone="danger" selected disabled={disabled} onClick={press} /></HjmProvider>;
  try {
    await act(async () => root.render(view()));
    const ordinary = host.querySelector<HTMLElement>(".hjm-list-row__title")!;
    const row = host.querySelector<HTMLButtonElement>('[data-tone="danger"]')!;
    const title = row.querySelector<HTMLElement>(".hjm-list-row__title")!;
    expect(getComputedStyle(title).color).not.toBe(getComputedStyle(ordinary).color);
    expect(row.getAttribute("aria-pressed")).toBe("true");
    await act(async () => { row.focus(); row.click(); });
    expect(document.activeElement).toBe(row); expect(press).toHaveBeenCalledOnce();
    await act(async () => root.render(view(true)));
    expect(row.disabled).toBe(true); await act(async () => row.click()); expect(press).toHaveBeenCalledOnce();
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it("draws a done checklist row struck through in the subtle ink, reports it as pressed and keeps other rows unchanged", async () => {
  // 2026-12-13 Utilverse QA: a done item looked like an open one apart from the product's leading circle. Same day: the
  // muted ink sat too close to the title ink for the strike to be seen, so the title takes text-sub (content.tertiary).
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  try {
    await act(async () => root.render(<HjmProvider>
      <ListRow title="우유 사기" completed onClick={() => {}} />
      <ListRow title="빵 사기" completed={false} onClick={() => {}} />
      <ListRow title="삭제" tone="danger" completed onClick={() => {}} />
      <ListRow title="일반" description="설명" onClick={() => {}} />
      <span data-probe="" style={{ color: "var(--hjm-color-text-sub)" }} />
    </HjmProvider>));
    const [done, open, dangerDone, plain] = [...host.querySelectorAll<HTMLButtonElement>(".hjm-list-row")];
    const title = (row: HTMLElement) => getComputedStyle(row.querySelector<HTMLElement>(".hjm-list-row__title")!);
    const subtle = getComputedStyle(host.querySelector<HTMLElement>("[data-probe]")!).color;
    // The description is drawn in the muted ink (listRowRecipe.description.color); the done title is one step lighter.
    const muted = getComputedStyle(plain!.querySelector<HTMLElement>(".hjm-list-row__description")!).color;
    expect(subtle).not.toBe(muted);
    expect(subtle).not.toBe(title(plain!).color);
    expect(title(done!).textDecorationLine).toBe("line-through");
    expect(title(done!).color).toBe(subtle);
    // The strike is drawn in the title's own colour.
    expect(title(done!).textDecorationColor).toBe(subtle);
    // The completed ink wins over a tone.
    expect(title(dangerDone!).color).toBe(subtle);
    expect(title(open!).textDecorationLine).toBe("none");
    expect(title(open!).color).toBe(title(plain!).color);
    expect(done!.getAttribute("aria-pressed")).toBe("true");
    expect(open!.getAttribute("aria-pressed")).toBe("false");
    expect(plain!.hasAttribute("aria-pressed")).toBe(false);
    expect(getComputedStyle(done!).opacity).toBe("1");
  } finally { await act(async () => root.unmount()); host.remove(); }
});

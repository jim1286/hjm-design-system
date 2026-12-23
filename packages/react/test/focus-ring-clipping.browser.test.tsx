import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { Button } from "../src/actions.js";
import { CodeBlock } from "../src/code-block.js";
import { ListRow } from "../src/display.js";
import { HjmProvider } from "../src/provider.js";
import { ReactionPicker } from "../src/reaction-picker.js";
import "../src/styles.css";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  container.style.inlineSize = "320px";
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const show = (node: ReactNode) => act(async () => root.render(<HjmProvider theme="light">{node}</HjmProvider>));

describe("focus ring inside a clipping box (2026-12-24 web sweep)", () => {
  it("keeps the whole ring of a reaction inside its scrolling strip", async () => {
    await show(<ReactionPicker label="반응" layout="strip" value={null} onValueChange={() => {}}
      options={[{ id: "a", emoji: "👍", label: "좋아요" }, { id: "b", emoji: "❤️", label: "하트" }]} />);
    await act(async () => userEvent.tab());
    const focused = document.activeElement as HTMLElement;
    const box = focused.closest(".hjm-reaction-picker__options")!.getBoundingClientRect(), ring = focused.getBoundingClientRect();
    expect(ring.top - 4).toBeGreaterThanOrEqual(box.top - 0.5);
    expect(ring.left - 4).toBeGreaterThanOrEqual(box.left - 0.5);
    expect(ring.bottom + 4).toBeLessThanOrEqual(box.bottom + 0.5);
  });

  it("draws the HJM ring inside a scrolling code sample", async () => {
    await show(<CodeBlock label="예시" code="const a = 1;" language="ts" />);
    const source = container.querySelector<HTMLElement>("pre")!;
    source.tabIndex = 0;
    await act(async () => userEvent.tab());
    while (document.activeElement !== source) await act(async () => userEvent.tab());
    expect(getComputedStyle(source).outlineStyle).toBe("solid");
    expect(getComputedStyle(source).outlineOffset).toBe("-2px");
  });
});

describe("ListRow value beside its title", () => {
  it("wraps a long value once the title is down to its floor", async () => {
    await show(<ListRow title="로그인 이메일" trailing="firstname.lastname@example.com" />);
    expect(container.querySelector(".hjm-list-row__title")!.getBoundingClientRect().height).toBeLessThan(50);
    expect(container.scrollWidth).toBeLessThanOrEqual(320);
  });

  it("never shrinks a control", async () => {
    await show(<ListRow title="로그인할 때 알림 받기 설정을 켜 두었어요" trailing={<Button>변경하기</Button>} />);
    const label = container.querySelector(".hjm-button")!;
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    expect(label.getBoundingClientRect().height).toBeLessThan(50);
  });
});

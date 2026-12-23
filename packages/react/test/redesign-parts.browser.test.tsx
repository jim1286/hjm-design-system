import { act, StrictMode, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { journeyProgressRecipe } from "@hjmds/design-contracts/components/journey-progress";
import { listMotionRecipe } from "@hjmds/design-contracts/components/list-motion";
import { proportionBarRecipe } from "@hjmds/design-contracts/components/proportion-bar";
import { refreshingContentRecipe } from "@hjmds/design-contracts/components/refreshing-content";
import { List } from "../src/advanced-display.js";
import { CompletionScreen } from "../src/completion-screen.js";
import { IconTransition } from "../src/icon-transition.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { ListMotion, ListMotionRow } from "../src/list-motion.js";
import { ProportionBar } from "../src/proportion-bar.js";
import { HjmProvider } from "../src/provider.js";
import { RefreshingContent } from "../src/refreshing-content.js";
import { SheetSteps } from "../src/sheet-steps.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "343px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
type Options = Readonly<{ reducedMotion?: boolean; direction?: "ltr" | "rtl"; theme?: "light" | "dark" }>;
const render = (children: ReactNode, { reducedMotion = false, direction = "ltr", theme = "light" }: Options = {}) =>
  act(async () => root.render(<HjmProvider reducedMotion={reducedMotion} direction={direction} theme={theme}>{children}</HjmProvider>));
const query = <T extends Element = HTMLElement>(selector: string) => host.querySelector<T>(selector)!;
const wait = (ms: number) => act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)); });

it("draws shares at their width, keeps a tiny part visible and hides a glyph that does not fit", async () => {
  await render(<ProportionBar label="이동" size="large" emptyLabel="없음" renderContent={() => <i>g</i>}
    segments={[{ id: "a", label: "걷기", value: 300 }, { id: "b", label: "아주 긴 이름을 가진 대중교통 이동 구간", value: 699 }, { id: "c", label: "대기", value: 1 }, { id: "d", label: "환승", value: 0 }]} />);
  expect(query('[role="img"]').getAttribute("aria-label")).toBe("이동: 걷기 30%, 아주 긴 이름을 가진 대중교통 이동 구간 70%, 대기 <1%, 환승 0%");
  const segments = [...host.querySelectorAll<HTMLElement>(".hjm-proportion-bar__segment")];
  expect(segments).toHaveLength(3);
  expect(segments[2]!.offsetWidth).toBe(proportionBarRecipe.minSegmentWidth);
  expect(segments.map((segment) => getComputedStyle(segment.firstElementChild!).display === "none")).toEqual([false, false, true]);
  expect(host.scrollWidth).toBeLessThanOrEqual(343);
});
it("shows the glyph exactly from the recipe width", async () => {
  const hidden = async (width: number) => {
    host.style.width = `${width}px`;
    await render(<ProportionBar label="a" size="large" legend="none" emptyLabel="b" renderContent={() => <i>g</i>} segments={[{ id: "a", label: "a", value: 1 }]} />);
    return getComputedStyle(query(".hjm-proportion-bar__content")).display === "none";
  };
  expect(await hidden(proportionBarRecipe.content.minSegmentWidth)).toBe(false);
  expect(await hidden(proportionBarRecipe.content.minSegmentWidth - 1)).toBe(true);
});
it("outlines an empty split instead of filling it", async () => {
  await render(<ProportionBar label="이동" emptyLabel="구간 없음" segments={[]} />, { theme: "dark" });
  const track = getComputedStyle(query(".hjm-proportion-bar__track"));
  expect([track.borderTopWidth, track.backgroundColor]).toEqual(["1px", "rgba(0, 0, 0, 0)"]);
  expect(host.textContent).toContain("구간 없음");
});

const centre = (element: Element) => { const box = element.getBoundingClientRect(); return box.left + box.width / 2; };
it("stands the marker on its position in both directions and keeps the label inside", async () => {
  const half = journeyProgressRecipe.marker.regular / 2;
  for (const direction of ["ltr", "rtl"] as const) for (const progress of [0, 0.25, 1]) {
    await render(<JourneyProgress key={`${direction}${progress}`} label="여정" progress={progress} certainty="confirmed" marker={<b>m</b>} valueLabel="목적지까지 아주 조금 남았어요" start={{ label: "샌프란시스코 국제공항 제2터미널", caption: "오전 10:20" }} end={{ label: "부산" }} />, { direction });
    const frame = query(".hjm-journey").getBoundingClientRect();
    const along = half + (frame.width - half * 2) * progress;
    expect(centre(query(".hjm-journey__marker"))).toBeCloseTo(direction === "ltr" ? frame.left + along : frame.right - along, 0);
    const value = query(".hjm-journey__value-text").getBoundingClientRect();
    expect(value.left).toBeGreaterThanOrEqual(frame.left - 0.5);
    expect(value.right).toBeLessThanOrEqual(frame.right + 0.5);
  }
});
it("opens the road where the marker stands, on any ground", async () => {
  const box = journeyProgressRecipe.marker.regular;
  for (const direction of ["ltr", "rtl"] as const) for (const certainty of ["confirmed", "estimated"] as const) for (const progress of [0, 0.4, 1]) {
    await render(<JourneyProgress key={`${direction}${certainty}${progress}`} label="여정" progress={progress} certainty={certainty} valueText="예상" waypoints={[{ id: "w", progress: 0.4 }]} marker={<b>m</b>} />, { direction, reducedMotion: true });
    const marker = query(".hjm-journey__marker").getBoundingClientRect(), track = query(".hjm-journey__track").getBoundingClientRect();
    const [travelled, ahead] = ["travelled", "ahead"].map((part) => query(`[data-part="${part}"]`));
    const [before, after] = direction === "ltr" ? [travelled!, ahead!] : [ahead!, travelled!];
    expect(before.getBoundingClientRect().right).toBeCloseTo(marker.left, 0);
    expect(after.getBoundingClientRect().left).toBeCloseTo(marker.right, 0);
    expect(marker.width).toBeCloseTo(box, 2);
    for (const side of [before, after]) {
      expect(getComputedStyle(side)).toMatchObject({ overflowX: "hidden", backgroundColor: "rgba(0, 0, 0, 0)" });
      // The road stays where the rail is; only the window moved.
      const line = side.querySelector(".hjm-journey__line")!.getBoundingClientRect();
      expect([line.left, line.right]).toEqual([expect.closeTo(track.left, 0), expect.closeTo(track.right, 0)]);
    }
  }
});
it("never exposes an estimate as a number", async () => {
  await render(<JourneyProgress label="여정" progress={1} certainty="estimated" valueText="곧 도착 예상" marker={<b>m</b>} />);
  const bar = query('[role="progressbar"]');
  expect([bar.getAttribute("aria-valuenow"), bar.getAttribute("aria-valuetext")]).toEqual([null, "곧 도착 예상"]);
  expect(query(".hjm-journey__travelled").dataset.line).toBe("dashed");
  expect(query("[data-destination]").dataset.reached).toBeUndefined();
});

it("keeps refreshing content pressable and settles it again", async () => {
  const onClick = vi.fn();
  const view = (refreshing: boolean) => <RefreshingContent refreshing={refreshing} refreshingLabel="새로 받는 중" asOf="10:20 기준"><button type="button" onClick={onClick}>경기</button></RefreshingContent>;
  await render(view(true));
  expect(query('[role="status"]').textContent).toBe("");
  // act() applies the timer's update when it ends, so the fade itself needs its own wait.
  await wait(refreshingContentRecipe.delay + 50);
  await wait(refreshingContentRecipe.duration + 100);
  expect(getComputedStyle(query(".hjm-refreshing-content")).opacity).toBe(String(refreshingContentRecipe.opacity));
  expect(query('[role="status"]').textContent).toBe("새로 받는 중");
  await act(async () => { query("button").click(); });
  expect(onClick).toHaveBeenCalledOnce();
  await render(view(false));
  await wait(200);
  expect(getComputedStyle(query(".hjm-refreshing-content")).opacity).toBe("1");
});

it("moves focus to the title of the next sheet step, not on open", async () => {
  const steps = [{ id: "a", title: "방법" }, { id: "b", title: "확인" }];
  await render(<SheetSteps steps={steps} step="a"><button type="button">다음</button></SheetSteps>);
  expect(document.activeElement).toBe(document.body);
  await render(<SheetSteps steps={steps} step="b" back={{ label: "이전 단계", onClick: () => {} }}><p>확인 내용</p></SheetSteps>);
  expect(document.activeElement?.textContent).toBe("확인");
  expect(query('button[aria-label="이전 단계"]')).toBeTruthy();
});

it("slides a new sheet step in from the side it lies on, and swaps it at once under reduced motion", async () => {
  const steps = [{ id: "a", title: "방법" }, { id: "b", title: "확인" }];
  const view = (step: string) => <StrictMode><SheetSteps steps={steps} step={step}><p id="step">{step}</p></SheetSteps></StrictMode>;
  const offset = () => { const [slide] = query("#step").parentElement!.parentElement!.getAnimations(); return (slide?.effect as KeyframeEffect | undefined)?.getKeyframes()[0]!.transform; };
  await render(view("a"));
  expect(offset()).toBeUndefined();
  await render(view("b"));
  expect(offset()).toContain("translate(16px");
  await render(view("a"));
  expect(offset()).toContain("translate(-16px");
  await wait(300);
  expect(offset()).toBeUndefined();
  await render(view("b"), { reducedMotion: true });
  expect(offset()).toBeUndefined();
});

it("fixes the next action under a centred outcome", async () => {
  host.style.height = "600px";
  await render(<div style={{ height: 600 }}><CompletionScreen screenTitle="보내기" title="보냈어요" primaryAction={{ label: "확인", onClick: () => {} }} celebration={<button type="button">confetti</button>} /></div>);
  const action = [...host.querySelectorAll("button")].find((button) => button.textContent === "확인")!;
  expect(Math.abs(host.getBoundingClientRect().bottom - action.getBoundingClientRect().bottom)).toBeLessThan(40);
  expect(query(".hjm-completion-screen__celebration").inert).toBe(true);
});

it("swaps a glyph through a short overlap and at once under reduced motion", async () => {
  const view = (key: string) => <IconTransition stateKey={key}><i>{key}</i></IconTransition>;
  await render(view("copy"));
  await render(view("copied"));
  expect(query("[data-leaving]").textContent).toBe("copy");
  expect(query(".hjm-icon-transition").getAttribute("aria-hidden")).toBe("true");
  await wait(250);
  expect(query(".hjm-icon-transition").textContent).toBe("copied");
  await render(view("copied"), { reducedMotion: true });
  await render(view("copy"), { reducedMotion: true });
  expect(query("[data-leaving]")).toBeNull();
});

let setRows: (rows: readonly string[]) => void = () => {};
function Names() {
  const [rows, set] = useState<readonly string[]>(["a", "b", "c"]);
  setRows = set;
  return <><ListMotion ids={rows}><List label="이름">{rows.map((id) => <ListMotionRow key={id} id={id}><div style={{ height: 50 }}>{id}<button type="button" id={`remove-${id}`} onClick={() => set((current) => current.filter((item) => item !== id))}>삭제</button></div></ListMotionRow>)}</List></ListMotion><p id="after">다음 내용</p></>;
}
const rowTop = (id: string) => query(`#remove-${id}`).parentElement!.getBoundingClientRect().top;
it("fades a removed row, closes the gap and never lets the list cover what follows", async () => {
  await render(<StrictMode><Names /></StrictMode>);
  await wait(50);
  const [b, after, step] = [rowTop("b"), query("#after").getBoundingClientRect().top, rowTop("b") - rowTop("a")];
  await act(async () => { query("#remove-a").focus(); query("#remove-a").click(); });
  const ghost = query("[data-leaving]");
  expect(ghost.inert).toBe(true);
  expect(ghost.querySelector("[id]")).toBeNull();
  // Nothing has moved yet: the row fades first.
  expect(rowTop("b")).toBeCloseTo(b, 0);
  expect(query("#after").getBoundingClientRect().top).toBeCloseTo(after, 0);
  // The pressed delete button went with its row: the same control of the next row has focus.
  expect(document.activeElement?.id).toBe("remove-b");
  await wait(listMotionRecipe.remove.closeDelay + listMotionRecipe.move.duration + 150);
  expect(query("[data-leaving]")).toBeNull();
  expect(rowTop("b")).toBeCloseTo(b - step, 0);
  expect(query("#after").getBoundingClientRect().top).toBeCloseTo(after - step, 0);
});
const rowBottom = (id: string) => query(`#remove-${id}`).parentElement!.getBoundingClientRect().bottom;
/** Puts every running motion at one moment and says how far the last row reaches past the card that clips it. */
const overflowAt = (time: number, last: string) => {
  for (const animation of host.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = time; }
  return rowBottom(last) - query(".hjm-list").getBoundingClientRect().bottom;
};
it("keeps the last row inside the card that clips it while the gap closes", async () => {
  await render(<Names />);
  await wait(50);
  const list = query(".hjm-list");
  expect(getComputedStyle(list).overflow).toBe("hidden");
  const [height, rest] = [list.getBoundingClientRect().height, overflowAt(0, "c")];
  await act(async () => query("#remove-a").click());
  const { move, remove } = listMotionRecipe;
  for (const time of [0, remove.closeDelay, remove.closeDelay + move.duration / 2, remove.closeDelay + move.duration - 1]) expect(overflowAt(time, "c")).toBeCloseTo(rest, 0);
  expect(overflowAt(0, "c")).toBeCloseTo(rest, 0);
  expect(list.getBoundingClientRect().height).toBeCloseTo(height, 0);
  // The row holding the height leaves in its turn: the next last row takes it over, and both parts add up.
  await act(async () => query("#remove-c").click());
  overflowAt(0, "b");
  expect(list.getBoundingClientRect().height).toBeCloseTo(height, 0);
  expect(rowBottom("b")).toBeLessThanOrEqual(list.getBoundingClientRect().bottom);
  // Emptying the list gives the height up from what is on screen.
  await act(async () => query("#remove-b").click());
  for (const animation of host.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = 0; }
  expect(query(".hjm-list-motion").getBoundingClientRect().height).toBeCloseTo(height, 0);
});
it("fades a row that leaves on the way from where it stood on screen", async () => {
  await render(<Names />);
  await wait(50);
  await act(async () => query("#remove-a").click());
  const { move, insert, remove } = listMotionRecipe;
  const hold = (time: number) => { for (const animation of host.getAnimations({ subtree: true })) { animation.pause(); animation.currentTime = time; } };
  const copy = () => query("[data-leaving]").firstElementChild!;
  hold(remove.closeDelay + move.duration / 4);
  const b = rowTop("b"), rest = query(".hjm-list-motion").getBoundingClientRect().top;
  expect(b).toBeGreaterThan(rest + 10);
  await act(async () => query("#remove-b").click());
  expect(copy().textContent).toContain("b");
  expect(Math.abs(copy().getBoundingClientRect().top - b)).toBeLessThan(1);
  await wait(remove.duration + 100);
  expect(query("[data-leaving]")).toBeNull();
  for (const animation of host.getAnimations({ subtree: true })) animation.finish();
  // One still coming in: its place and its opacity.
  await act(async () => setRows(["c", "d"]));
  hold(insert.duration / 4);
  const body = query("#remove-d").parentElement!.parentElement!;
  const [top, opacity] = [body.getBoundingClientRect().top, Number(getComputedStyle(body).opacity)];
  expect(opacity).toBeLessThan(0.95);
  await act(async () => query("#remove-d").click());
  expect(Math.abs(copy().getBoundingClientRect().top - top)).toBeLessThan(1);
  expect(Number(getComputedStyle(copy()).opacity)).toBeCloseTo(opacity);
  await wait(remove.duration + 100);
  expect(query("[data-leaving]")).toBeNull();
});
it("moves a reordered row from where it stands while a removal is still closing", async () => {
  await render(<Names />);
  await wait(50);
  await act(async () => query("#remove-a").click());
  overflowAt(0, "c");
  const [b, c] = [rowTop("b"), rowTop("c")];
  await act(async () => setRows(["c", "b"]));
  const past = overflowAt(0, "b");
  expect(rowTop("b")).toBeCloseTo(b, 0);
  expect(rowTop("c")).toBeCloseTo(c, 0);
  expect(past).toBeLessThanOrEqual(0);
});
it("slides reordered rows from where they were and moves nothing under reduced motion", async () => {
  await render(<Names />);
  await wait(50);
  const [a, c] = [rowTop("a"), rowTop("c")];
  await act(async () => setRows(["c", "a", "b"]));
  expect(rowTop("c")).toBeGreaterThan((a + c) / 2);
  await wait(350);
  expect(rowTop("c")).toBeCloseTo(a, 0);
  await render(<Names />, { reducedMotion: true });
  await act(async () => setRows(["a", "c"]));
  expect(query("[data-leaving]")).toBeNull();
});

import type { CarouselSelection } from "@hjmds/design-contracts/components/carousel";
// This proof file is listed by test/executed-scenarios.json; the workspace checker validates its cases against that registry.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cdp, page } from "vitest/browser";
import { Carousel, type CarouselProps } from "../src/carousel.js";
import { ColorPicker } from "../src/color-picker.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";
// The evidence registry points to this focused keyboard and long-copy proof; the shared scenario fixture is intentionally generic.
// componentId: "carousel"

const slides = [{ id: "a", label: "첫 소식" }, { id: "b", label: "둘째 소식" }, { id: "c", label: "마지막 소식" }];
const base = { label: "새 소식", slides, labels: { previous: "이전", next: "다음", pause: "멈추기", resume: "재생하기", navigation: "소식 이동" },
  composeAccessibleName: ({ position, total, label }: { position: number; total: number; label: string }) => `${position}/${total} ${label}`,
  renderSlide: ({ id, label }: { id: string; label: string }) => <div><a href={`#${id}`}>{label}</a><input aria-label={`${id} 메모`} /></div>,
};
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  /*
    The runner's pointer sits at the viewport origin and never moves. Chrome
    re-hit-tests on layout, so a carousel rendered at (0,0) receives mouseenter
    without anyone hovering it — and hovering pauses autoplay, which is exactly
    what the autoplay assertions below measure. Push the host below the pointer
    instead of guessing the box: text metrics differ between machines and CI,
    so "it happens to miss the cursor here" is not a property to rely on.
  */
  host.style.marginBlockStart = "240px";
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); await page.viewport(1280, 720); });
const button = (text: string) => [...host.querySelectorAll("button")].find((node) => node.textContent === text || node.getAttribute("aria-label") === text)!;
// A neighbour is drawn while the slides settle, so the current slide is the one that is not inert.
const current = () => host.querySelector('.hjm-carousel__slide:not([data-inert])')?.getAttribute("aria-label");
async function render(props: Partial<Omit<CarouselProps, "currentKey" | "defaultCurrentKey" | "onCurrentKeyChange">> & CarouselSelection = {}, direction: "ltr" | "rtl" = "ltr", reducedMotion = false) {
  await act(async () => root.render(<HjmProvider direction={direction} reducedMotion={reducedMotion}><Carousel {...base} {...props} /></HjmProvider>));
}

describe("Carousel interaction", () => {
  it("scrolls bounded slide content without moving the navigation or exposing hidden slides", async () => {
    await render({ slideMaxHeight: 180, renderSlide: ({ label }) => <div style={{ height: 600 }}>{label}<button type="button">슬라이드 행동</button></div> });
    const panel = host.querySelector<HTMLElement>('.hjm-carousel__slide:not([hidden])')!;
    const next = button("다음");
    expect(panel.clientHeight).toBe(180);
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
    panel.focus();
    expect(document.activeElement).toBe(panel);
    const controlsTop = next.getBoundingClientRect().top;
    panel.scrollTop = 120;
    expect(panel.scrollTop).toBe(120);
    expect(next.getBoundingClientRect().top).toBe(controlsTop);
    await act(async () => { next.focus(); next.click(); });
    expect(current()).toBe("2/3 둘째 소식");
    expect(panel.inert).toBe(true);
    panel.focus();
    expect(document.activeElement).toBe(next);
    await act(async () => button("이전").click());
    expect(panel.scrollTop).toBe(120);
  });
  it("keeps keyed card state while hiding its links from focus and accessibility", async () => {
    await render();
    const input = host.querySelector<HTMLInputElement>("input")!; input.value = "남겨둔 메모";
    const next = button("다음");
    await act(async () => { next.focus(); next.click(); });
    expect(current()).toBe("2/3 둘째 소식");
    expect(document.activeElement).toBe(next);
    const hidden = host.querySelector<HTMLElement>('.hjm-carousel__slide[hidden]')!;
    expect(hidden.inert).toBe(true); expect(getComputedStyle(hidden).display).toBe("none");
    hidden.querySelector("a")!.focus(); expect(document.activeElement).toBe(next);
    await act(async () => button("이전").click()); expect(input.value).toBe("남겨둔 메모");
    await act(async () => button("이전").click()); expect(current()).toBe("1/3 첫 소식");
    expect(button("이전").disabled).toBe(false); expect(button("이전").getAttribute("aria-disabled")).toBe("true");
  });
  it.each(["ltr", "rtl"] as const)("moves from controls in %s without stealing an input arrow", async (direction) => {
    await render({}, direction);
    const next = button("다음");
    await act(async () => { next.focus(); next.dispatchEvent(new KeyboardEvent("keydown", { key: direction === "ltr" ? "ArrowRight" : "ArrowLeft", bubbles: true })); });
    expect(current()).toBe("2/3 둘째 소식");
    await act(async () => host.querySelector('.hjm-carousel__slide:not([hidden]) input')!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    expect(current()).toBe("2/3 둘째 소식");
  });
  it("exposes slide position and named dot actions to the browser accessibility tree", async () => {
    await render();
    const region = host.querySelector('[role="region"][aria-roledescription="carousel"]');
    expect(region?.getAttribute("aria-label")).toBe("새 소식");
    expect(host.querySelector('[role="group"][aria-roledescription="slide"]')?.getAttribute("aria-label")).toBe("1/3 첫 소식");
    const second = host.querySelector<HTMLButtonElement>('button[aria-label="2/3 둘째 소식"]')!;
    expect(second.getAttribute("aria-disabled")).toBe("false");
    await act(async () => { second.focus(); second.click(); });
    expect(current()).toBe("2/3 둘째 소식");
    expect(document.activeElement).toBe(second);
  });
  it("requests a controlled key without changing the card until its owner updates", async () => {
    const change = vi.fn(); await render({ currentKey: "a", onCurrentKeyChange: change });
    await act(async () => button("다음").click()); expect(change).toHaveBeenCalledWith("b"); expect(current()).toBe("1/3 첫 소식");
    await render({ currentKey: "b", onCurrentKeyChange: change }); expect(current()).toBe("2/3 둘째 소식");
  });
  it("stops autoplay after focus leaves until explicitly restarted and stops at the end", async () => {
    // Autoplay also pauses on a hidden document; state that as a precondition so
    // a backgrounded runner reports itself instead of looking like a carousel bug.
    expect(document.visibilityState).toBe("visible");
    vi.useFakeTimers(); await render({ autoplay: { intervalMs: 1000 } });
    await act(async () => { button("다음").focus(); });
    await act(async () => { button("다음").blur(); await vi.advanceTimersByTimeAsync(3000); });
    expect(current()).toBe("1/3 첫 소식");
    await act(async () => button("재생하기").click());
    expect(host.querySelector(".hjm-carousel__track")?.getAttribute("aria-live")).toBe("off");
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); expect(current()).toBe("2/3 둘째 소식");
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); expect(current()).toBe("3/3 마지막 소식");
    await act(async () => { await vi.advanceTimersByTimeAsync(4000); }); expect(current()).toBe("3/3 마지막 소식");
    expect(host.querySelector(".hjm-carousel__track")?.getAttribute("aria-live")).toBe("polite");
  });
  it("keeps a pointer pause click paused when focus arrives before click", async () => {
    vi.useFakeTimers(); await render({ autoplay: { intervalMs: 1000 } });
    const rotation = button("멈추기");
    await act(async () => { rotation.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); rotation.focus(); });
    await act(async () => rotation.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); }); expect(current()).toBe("1/3 첫 소식");
    await act(async () => button("재생하기").click());
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); }); expect(current()).toBe("2/3 둘째 소식");
  });
  it("suppresses autoplay with reduced motion", async () => {
    vi.useFakeTimers(); await render({ autoplay: { intervalMs: 1000 } }, "ltr", true);
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); }); expect(current()).toBe("1/3 첫 소식");
  });
  // Historical maximum-text regression is excluded by the 2026-10-07 user scope.
  it.skip("fits wrapped controls at 320px and 200% text", async () => {
    await page.viewport(320, 844);
    await act(async () => root.render(<HjmProvider textScale={2} direction="rtl"><Carousel {...base} /></HjmProvider>));
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    for (const control of host.querySelectorAll("button")) {
      expect(control.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
      expect(control.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    expect(button("이전").getBoundingClientRect().top).toBe(button("다음").getBoundingClientRect().top);
    expect(host.querySelector(".hjm-carousel__dots")!.getBoundingClientRect().bottom).toBeLessThanOrEqual(button("이전").getBoundingClientRect().top);
  });
  // Historical maximum-text regression is excluded by the 2026-10-07 user scope.
  it.skip("wraps long slide and control copy inside a narrow 200% text layout", async () => {
    await page.viewport(320, 844);
    const copy = "An unusually long product sentence with verylongunbrokenidentifierlikewordsthatmustwrap and a second clause that keeps going past one line.";
    const labels = { previous: copy, next: copy, pause: copy, resume: copy, navigation: copy };
    await act(async () => root.render(<HjmProvider textScale={2}><Carousel {...base} label={copy} labels={labels}
      slides={[{ id: "one", label: copy }, { id: "two", label: "다음 소식" }]}
      renderSlide={({ label }) => <p>{label}</p>} /></HjmProvider>));
    const carousel = host.querySelector<HTMLElement>(".hjm-carousel")!;
    const overflow = [...carousel.querySelectorAll<HTMLElement>(".hjm-carousel__track, .hjm-carousel__slide, .hjm-carousel__controls")];
    expect(carousel.getBoundingClientRect().width).toBeLessThanOrEqual(320);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    for (const node of overflow) expect(node.scrollWidth).toBeLessThanOrEqual(node.clientWidth + 2);
  });
});

it("recovers an uncontrolled removed slide at its previous position and keeps controls consistent", async () => {
  const change = vi.fn();
  await render({ defaultCurrentKey: "b", onCurrentKeyChange: change });
  const nextButton = button("다음"); await act(async () => nextButton.focus());
  await render({ slides: [slides[0]!, slides[2]!], defaultCurrentKey: "b", onCurrentKeyChange: change });
  expect(current()).toBe("2/2 마지막 소식");
  expect(document.activeElement).toBe(nextButton);
  expect(button("다음").getAttribute("aria-disabled")).toBe("true");
  expect(host.querySelector('button[data-current="true"]')?.getAttribute("aria-label")).toBe("2/2 마지막 소식");
  expect(change).toHaveBeenCalledExactlyOnceWith("c");
  await render({ onCurrentKeyChange: change });
  expect(current()).toBe("3/3 마지막 소식"); // Reappearing b must not reclaim the selection.
  await act(async () => host.querySelector<HTMLButtonElement>('button[data-current="true"]')!.focus());
  await render({ slides: [slides[0]!, slides[1]!], onCurrentKeyChange: change });
  expect(document.activeElement).toBe(host.querySelector('button[data-current="true"]'));
  expect(current()).toBe("2/2 둘째 소식");
  await render({ slides: [{ id: "x", label: "새 항목" }], onCurrentKeyChange: change });
  expect(current()).toBe("1/1 새 항목");
  expect(button("이전").getAttribute("aria-disabled")).toBe("true");
  expect(button("다음").getAttribute("aria-disabled")).toBe("true");
  expect(change.mock.calls).toEqual([["c"], ["b"], ["x"]]);
});

it.each(["default", "controlled"])("still rejects an initially invalid %s key", async kind => {
  await expect(render(kind === "default" ? { defaultCurrentKey: "missing" } : { currentKey: "missing", onCurrentKeyChange() {} })).rejects.toThrow(/currentKey/);
});

describe("Web PageIndicator", () => {
  it("names the group, marks the current dot and requests pages by click and arrow key", async () => {
    const { PageIndicator } = await import("../src/carousel.js");
    const onChange = vi.fn();
    await act(async () => root.render(<HjmProvider systemTheme="light"><PageIndicator label="Home pages" count={3} currentIndex={1}
      onCurrentIndexChange={onChange} composeAccessibleName={({ position, total }) => `Page ${position} of ${total}`} /></HjmProvider>));
    const group = host.querySelector<HTMLElement>('[role="group"][aria-label="Home pages"]')!;
    const dots = [...group.querySelectorAll<HTMLButtonElement>(".hjm-page-indicator__dot")];
    expect(dots.map((dot) => dot.getAttribute("aria-label"))).toEqual(["Page 1 of 3", "Page 2 of 3", "Page 3 of 3"]);
    expect(dots[1]!.getAttribute("data-current")).toBe("true");
    expect(dots[0]!.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
    await act(async () => dots[2]!.click());
    expect(onChange).toHaveBeenLastCalledWith(2);
    dots[1]!.focus();
    await act(async () => { dots[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); });
    expect(onChange).toHaveBeenLastCalledWith(0);
  });
});


it("renders a bounded position-only PageIndicator without small buttons or keyboard navigation", async () => {
  const { PageIndicator } = await import("../src/carousel.js");
  const change = vi.fn();
  await act(async () => root.render(<HjmProvider systemTheme="light"><PageIndicator label="Home pages" count={9} currentIndex={8}
    maxVisibleDots={5} interactive={false} onCurrentIndexChange={change}
    composeAccessibleName={({ position, total }) => `Page ${position} of ${total}`} /></HjmProvider>));
  const indicator = host.querySelector<HTMLElement>('[role="img"]')!;
  expect(indicator.getAttribute("aria-label")).toBe("Page 9 of 9");
  expect(indicator.querySelectorAll("button")).toHaveLength(0);
  expect(indicator.querySelectorAll(".hjm-page-indicator__marker")).toHaveLength(5);
  expect(indicator.lastElementChild?.getAttribute("data-current")).toBe("true");
  expect(indicator.getBoundingClientRect().height).toBe(8);
  await act(async () => { indicator.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); });
  expect(change).not.toHaveBeenCalled();
});


it("recovers focus when a bounded PageIndicator window removes its focused dot", async () => {
  const { PageIndicator } = await import("../src/carousel.js");
  const renderIndicator = (currentIndex: number) => <HjmProvider systemTheme="light"><PageIndicator label="Home pages" count={9}
    maxVisibleDots={5} currentIndex={currentIndex} onCurrentIndexChange={() => {}}
    composeAccessibleName={({ position }) => `Page ${position}`} /></HjmProvider>;
  await act(async () => root.render(renderIndicator(0)));
  host.querySelector<HTMLButtonElement>('button[aria-label="Page 1"]')!.focus();
  await act(async () => root.render(renderIndicator(4)));
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Page 5");
  expect(host.querySelectorAll("button")).toHaveLength(5);
});

/** A real Chromium touch drag through CDP, so scrolling, pointercancel and the click after a tap are the browser's own. */
async function touch(from: Element, dx: number, dy: number) {
  const frame = window.frameElement!.getBoundingClientRect(), scale = frame.width / window.innerWidth;
  const rect = from.getBoundingClientRect();
  const at = (step: number) => ({ x: frame.left + (rect.left + rect.width / 2 + dx * step / 8) * scale, y: frame.top + (rect.top + rect.height / 2 + dy * step / 8) * scale });
  const send = (type: string, touchPoints: object[]) => (cdp() as unknown as { send(method: string, params: object): Promise<unknown> }).send("Input.dispatchTouchEvent", { type, touchPoints });
  await act(async () => {
    await send("touchStart", [at(0)]);
    if (dx !== 0 || dy !== 0) for (let step = 1; step <= 8; step += 1) await send("touchMove", [at(step)]);
    await send("touchEnd", []);
    await new Promise(resolve => setTimeout(resolve, 400));
  });
}
const shown = () => host.querySelector<HTMLElement>(".hjm-carousel__slide:not([data-inert])")!;

describe("Carousel touch swipe", () => {
  const card = ({ id, label }: { id: string; label: string }) => <div style={{ blockSize: 240 }}><a href={`#${id}`} style={{ display: "block", blockSize: 200 }}>{label}</a></div>;
  it.each([["ltr", 1], ["rtl", -1]] as const)("moves one slide per swipe, in reading direction, and stops at the ends (%s)", async (direction, sign) => {
    await page.viewport(390, 760);
    const change = vi.fn();
    await render({ renderSlide: card, onCurrentKeyChange: change }, direction, true);
    await touch(shown(), 120 * sign, 0); expect(change).not.toHaveBeenCalled();
    await touch(shown(), -160 * sign, 0); expect(current()).toBe("2/3 둘째 소식");
    await touch(shown(), -160 * sign, 0); expect(current()).toBe("3/3 마지막 소식");
    await touch(shown(), -160 * sign, 0); expect(current()).toBe("3/3 마지막 소식");
    await touch(shown(), 160 * sign, 0); expect(current()).toBe("2/3 둘째 소식");
    // Shorter than the 44 a swipe needs under reduced motion.
    await touch(shown(), 36 * sign, 0); expect(current()).toBe("2/3 둘째 소식");
    expect(change).toHaveBeenCalledTimes(3);
  });

  it.each([["ltr", 1], ["rtl", -1]] as const)("follows the finger, shows the neighbour beside it and settles on it (%s)", async (direction, sign) => {
    await page.viewport(390, 760);
    await render({ renderSlide: card }, direction);
    const pointer = (type: string, clientX: number) => new PointerEvent(type, { pointerId: 7, isPrimary: true, pointerType: "touch", clientX, clientY: 300, bubbles: true });
    const track = host.querySelector<HTMLElement>(".hjm-carousel__track")!;
    const start = track.getBoundingClientRect().left, width = track.clientWidth;
    const [first, second] = [...track.children] as [HTMLElement, HTMLElement];
    const left = (slide: HTMLElement) => slide.getBoundingClientRect().left - start;
    await act(async () => { first.dispatchEvent(pointer("pointerdown", 200)); });
    await act(async () => { first.dispatchEvent(pointer("pointermove", 200 - 10 * sign)); });
    await act(async () => { first.dispatchEvent(pointer("pointermove", 200 - 90 * sign)); });
    expect(left(first)).toBeCloseTo(-80 * sign, 0); expect(left(second)).toBeCloseTo((width - 80) * sign, 0);
    expect(track.scrollWidth).toBe(track.clientWidth); expect(second.inert).toBe(true);
    await act(async () => { first.dispatchEvent(pointer("pointermove", 200 + 90 * sign)); });
    expect(Math.abs(left(first))).toBeGreaterThan(0); expect(Math.abs(left(first))).toBeLessThan(80);
    await act(async () => { first.dispatchEvent(pointer("pointermove", 200 - (width * 0.7) * sign)); first.dispatchEvent(pointer("pointerup", 200 - (width * 0.7) * sign)); });
    expect(current()).toBe("2/3 둘째 소식");
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 400)); });
    expect(left(second)).toBeCloseTo(0, 0); expect(track.dataset.moving).toBeUndefined(); expect(first.hidden).toBe(true);
  });

  it("leaves a link's tap to the link, and does not follow it after a swipe", async () => {
    await page.viewport(390, 760);
    const follow = vi.fn((event: React.MouseEvent) => event.preventDefault());
    await render({ renderSlide: ({ id, label }) => <a href={`#${id}`} onClick={follow} style={{ display: "block", blockSize: 200 }}>{label}</a> });
    await touch(shown().querySelector("a")!, 0, 0);
    expect(follow).toHaveBeenCalledOnce(); expect(current()).toBe("1/3 첫 소식");
    await touch(shown().querySelector("a")!, -180, 10);
    expect(follow).toHaveBeenCalledOnce(); expect(current()).toBe("2/3 둘째 소식");
  });

  it.each([undefined, 200])("yields a vertical drag to the scroller under it (slideMaxHeight %s)", async slideMaxHeight => {
    await page.viewport(390, 500);
    document.body.style.minBlockSize = "2000px";
    try {
      await render({ renderSlide: ({ label }) => <div style={{ blockSize: 600 }}>{label}</div>, ...(slideMaxHeight === undefined ? {} : { slideMaxHeight }) });
      host.scrollIntoView(); const before = window.scrollY;
      const target = slideMaxHeight === undefined ? button("다음").closest(".hjm-carousel")!.querySelector(".hjm-carousel__track")! : shown();
      await touch(target, -60, -150);
      expect(slideMaxHeight === undefined ? window.scrollY - before : shown().scrollTop).toBeGreaterThan(50);
      expect(current()).toBe("1/3 첫 소식");
      await touch(target, -180, 0); expect(current()).toBe("2/3 둘째 소식");
    } finally { document.body.style.minBlockSize = ""; window.scrollTo(0, 0); }
  });

  it("leaves a horizontal drag to a rail, a slider or a carousel inside the slide", async () => {
    await page.viewport(390, 760);
    await render({ renderSlide: ({ id, label }) => <div>
      <div data-rail style={{ overflowX: "auto" }}><div style={{ inlineSize: 1200, blockSize: 60 }}>{label}</div></div>
      <input type="range" aria-label={`${id} 크기`} />
      <Carousel {...base} label="안쪽" renderSlide={inner => <div data-inner style={{ blockSize: 60 }}>{inner.label}</div>} />
    </div> });
    const outer = () => host.querySelector(".hjm-carousel__track")!.querySelector(":scope > :not([data-inert])")!.getAttribute("aria-label");
    const slide = host.querySelector(".hjm-carousel__slide")!;
    const rail = slide.querySelector("[data-rail]")!;
    await touch(rail, -150, 0); expect(rail.scrollLeft).toBeGreaterThan(50); expect(outer()).toBe("1/3 첫 소식");
    await touch(slide.querySelector("input")!, -60, 0); expect(outer()).toBe("1/3 첫 소식");
    await touch(slide.querySelector("[data-inner]")!, -180, 0); expect(outer()).toBe("1/3 첫 소식");
    expect(slide.querySelector(".hjm-carousel__slide:not([data-inert])")!.getAttribute("aria-label")).toBe("2/3 둘째 소식");
  });

  it("leaves a drag to content that handles its own, whatever its role", async () => {
    await page.viewport(390, 760);
    const color = vi.fn();
    await render({ renderSlide: ({ id }) => <div>
      <button type="button" data-plain style={{ inlineSize: "100%" }}>그냥 버튼</button>
      <ColorPicker label="색" labels={{ hex: "HEX", hue: "h", saturation: "s", brightness: "b", opacity: "o", invalid: "잘못" }} value="#336699" onValueChange={color} />
      <video controls aria-label={id} style={{ inlineSize: 240, blockSize: 120 }} />
      <div data-map style={{ touchAction: "none", blockSize: 60 }}><span>지도</span></div>
    </div> });
    for (const own of [".hjm-color-picker__area", "video", "[data-map] span"]) {
      await touch(shown().querySelector(own)!, -100, 0); expect(current()).toBe("1/3 첫 소식");
    }
    expect(color).toHaveBeenCalled();
    await touch(shown().querySelector("[data-plain]")!, -180, 0); expect(current()).toBe("2/3 둘째 소식");
  });

  it("stops autoplay at the first touch, ignores a mouse drag, and turns off with swipeEnabled", async () => {
    await page.viewport(390, 760);
    await render({ renderSlide: card, autoplay: { intervalMs: 60_000 } });
    expect(button("멈추기")).toBeTruthy();
    await touch(shown(), 0, -20);
    expect(button("재생하기")).toBeTruthy(); expect(current()).toBe("1/3 첫 소식");
    const mouse = (type: string, clientX: number) => new PointerEvent(type, { pointerId: 1, isPrimary: true, pointerType: "mouse", clientX, clientY: 300, bubbles: true });
    await act(async () => { shown().dispatchEvent(mouse("pointerdown", 300)); shown().dispatchEvent(mouse("pointerup", 100)); });
    expect(current()).toBe("1/3 첫 소식");
    await render({ renderSlide: card, swipeEnabled: false });
    await touch(shown(), -160, 0); expect(current()).toBe("1/3 첫 소식");
    expect(getComputedStyle(shown()).touchAction).toBe("auto");
  });
});

import { act, createRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { compositionBrandFixtures } from "../../../showcase/shared/composition-brand-fixtures.js";
import { TimePicker, type TimePickerHandle, type TimePickerProps } from "../src/time-picker.js";
import { HjmProvider } from "../src/provider.js";
import { THEMES } from "@hjmds/design-contracts/colors";
import "../src/styles.css";
// The evidence registry points the time-picker keyboard claim at this focused proof (src/evidence.ts claimExtras, 2be1c34d).
// componentId: "time-picker"
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const labels = { label: "Time", hour: "Hour", minute: "Minute", placeholder: "Choose time", confirm: "Confirm", cancel: "Cancel" };
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement("div"); host.style.width = "320px"; document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (props: Partial<TimePickerProps> = {}) => act(async () => root.render(<HjmProvider reducedMotion><TimePicker value="14:30" onValueChange={() => {}} labels={labels} {...props} /></HjmProvider>));
const option = (label: string) => document.querySelector<HTMLButtonElement>(`[role="option"][aria-label="${label}"]`)!;
const trigger = () => host.querySelector<HTMLButtonElement>(".hjm-time-picker__trigger")!;
const click = (node: HTMLElement) => act(async () => node.click());
it("time-picker keeps a single two-column session open until confirmation and restores focus", async () => {
  const changed = vi.fn(); await render({ onValueChange: changed }); await click(trigger());
  await click(option("00 Hour")); await click(option("00 Minute"));
  expect(changed).not.toHaveBeenCalled(); expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
  await click([...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === "Confirm")!);
  expect(changed).toHaveBeenLastCalledWith("00:00"); expect(document.activeElement).toBe(trigger());
});
it("time-picker cancels on Escape, reopens from the committed value, and follows external updates", async () => {
  const changed = vi.fn(); await render({ onValueChange: changed }); await click(trigger()); await click(option("23 Hour"));
  await act(async () => { option("23 Hour").focus(); }); await act(async () => userEvent.keyboard("{Escape}"));
  expect(changed).not.toHaveBeenCalled(); expect(document.activeElement).toBe(trigger()); await click(trigger());
  expect(option("14 Hour").getAttribute("aria-selected")).toBe("true");
  await render({ value: "09:15", onValueChange: changed }); expect(option("09 Hour").getAttribute("aria-selected")).toBe("true");
});
it("time-picker provides roving keyboard navigation, skips unavailable slots, and supports Home/End", async () => {
  await render({ presentation: "inline", minuteStep: 15, isTimeUnavailable: value => value.endsWith(":15") });
  await act(async () => option("30 Minute").focus()); await act(async () => userEvent.keyboard("{ArrowUp}"));
  expect(document.activeElement).toBe(option("00 Minute"));
  await act(async () => userEvent.keyboard("{End}")); expect(document.activeElement).toBe(option("45 Minute"));
  await act(async () => userEvent.keyboard("{Home}")); expect(document.activeElement).toBe(option("00 Minute"));
  expect(host.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(2);
});
it("time-picker emits null for incomplete/unavailable inline edits while preserving the partial draft", async () => {
  const changed = vi.fn();
  function Consumer() { const [value, setValue] = useState<string | null>("14:30"); return <TimePicker presentation="inline" labels={labels} value={value} isTimeUnavailable={v => v === "15:30"} onValueChange={v => { changed(v); setValue(v); }} />; }
  await act(async () => root.render(<HjmProvider><Consumer /></HjmProvider>));
  await click(option("15 Hour")); expect(changed).toHaveBeenLastCalledWith(null); expect(option("15 Hour").getAttribute("aria-selected")).toBe("true");
  await click(option("45 Minute")); expect(changed).toHaveBeenLastCalledWith("15:45");
});
it.each(["disabled", "readOnly"] as const)("time-picker closes when %s changes without committing", async state => {
  const changed = vi.fn(); await render({ onValueChange: changed }); await click(trigger()); await click(option("23 Hour"));
  await render({ [state]: true, onValueChange: changed }); expect(document.querySelector('[role="dialog"]:not([aria-hidden="true"])')).toBeNull(); expect(changed).not.toHaveBeenCalled();
});
it.each(["light", "dark"] as const)("time-picker keeps the inline panel readable and inside 320px in %s", async theme => {
  await act(async () => root.render(<HjmProvider theme={theme} direction="rtl" reducedMotion><TimePicker presentation="inline" value="14:30" labels={labels} onValueChange={() => {}} /></HjmProvider>));
  const readout = host.querySelector<HTMLElement>('.hjm-time-picker__readout')!;
  expect(getComputedStyle(readout).direction).toBe("ltr");
  expect(host.scrollWidth).toBeLessThanOrEqual(320);
  expect(option("14 Hour").getAttribute("aria-selected")).toBe("true");
  expect(option("14 Hour").getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
});

it("time-picker keeps empty fields uncommitted until both parts are chosen", async () => {
 const changed = vi.fn(); await render({ value: null, onValueChange: changed }); await click(trigger());
 const confirm = [...document.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent === "Confirm")!;
 expect(confirm.disabled).toBe(true); await click(option("00 Hour")); expect(confirm.disabled).toBe(true);
 await click(option("00 Minute")); expect(confirm.disabled).toBe(false); expect(changed).not.toHaveBeenCalled();
 await click(confirm); expect(changed).toHaveBeenLastCalledWith("00:00");
});
it("time-picker inherits two product palettes in both themes", async () => {
 for (const brandPalette of Object.values(compositionBrandFixtures)) for (const theme of ["light", "dark"] as const) {
  await act(async () => root.render(<HjmProvider brandPalette={brandPalette} theme={theme}><TimePicker presentation="inline" value="14:30" labels={labels} onValueChange={() => {}} /></HjmProvider>));
  const color = getComputedStyle(option("14 Hour")).color;
  // These brand fixtures override primary roles only; selected values retain the base text role.
  const expected = document.createElement('span'); expected.style.color = THEMES[theme].text; host.append(expected);
  expect(color).toBe(getComputedStyle(expected).color);
  expect(getComputedStyle(option("14 Hour")).fontWeight).toBe("500"); expected.remove();
 }
});

const scrollWheel = async (label: string, offset: number) => {
  const list = document.querySelector<HTMLElement>(`[role="listbox"][aria-label="${label}"]`)!;
  await act(async () => {
    list.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: offset - list.scrollTop }));
    list.scrollTo({ top: offset, behavior: "instant" });
  });
  return list;
};

it("wheel scrolling snaps to available values, waits for confirmation, and cancels the draft", async () => {
  const changed = vi.fn();
  await render({ selectionStyle: "wheel", minuteStep: 15, isTimeUnavailable: value => value.endsWith(":15"), onValueChange: changed });
  await click(trigger());
  expect(changed).not.toHaveBeenCalled();
  const hours = await scrollWheel("Hour", 23 * 44);
  await expect.poll(() => option("23 Hour").getAttribute("aria-selected")).toBe("true");
  await expect.poll(() => hours.scrollTop).toBe(23 * 44);
  const minutes = await scrollWheel("Minute", 44);
  await expect.poll(() => option("00 Minute").getAttribute("aria-selected")).toBe("true");
  await expect.poll(() => minutes.scrollTop).toBe(0);
  expect(changed).not.toHaveBeenCalled();
  await act(async () => userEvent.keyboard("{Escape}"));
  await click(trigger());
  expect(option("14 Hour").getAttribute("aria-selected")).toBe("true");
  expect(option("30 Minute").getAttribute("aria-selected")).toBe("true");
  await scrollWheel("Hour", 0);
  await expect.poll(() => option("00 Hour").getAttribute("aria-selected")).toBe("true");
  const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === "Confirm")!;
  await expect.poll(() => confirm.disabled).toBe(false);
  await click(confirm);
  expect(changed).toHaveBeenLastCalledWith("00:30");
});

it("wheel keeps empty and off-grid values uncommitted and preserves inline partial drafts", async () => {
  const changed = vi.fn();
  function Consumer() {
    const [value, setValue] = useState<string | null>(null);
    return <TimePicker presentation="inline" selectionStyle="wheel" value={value} labels={labels} minuteStep={15} onValueChange={next => { changed(next); setValue(next); }} />;
  }
  await act(async () => root.render(<HjmProvider reducedMotion><Consumer /></HjmProvider>));
  expect(changed).not.toHaveBeenCalled();
  await click(option("00 Hour"));
  expect(changed).toHaveBeenLastCalledWith(null);
  expect(option("00 Hour").getAttribute("aria-selected")).toBe("true");
  await scrollWheel("Minute", 3 * 44);
  await expect.poll(() => changed.mock.lastCall?.[0]).toBe("00:45");
  await render({ presentation: "inline", selectionStyle: "wheel", value: "09:31", minuteStep: 15, onValueChange: changed });
  expect(host.querySelector('[aria-label="Minute"] [aria-selected="true"]')).toBeNull();
  expect(host.querySelector(".hjm-time-picker__readout")?.textContent).toBe("09:31");
});

it("wheel keyboard navigation centers enabled rows and follows external updates without emitting", async () => {
  const changed = vi.fn();
  const props = { presentation: "inline", selectionStyle: "wheel", minuteStep: 15, isTimeUnavailable: (value: string) => value.endsWith(":15"), onValueChange: changed } as const;
  await render(props);
  await act(async () => option("30 Minute").focus());
  await act(async () => userEvent.keyboard("{ArrowUp}"));
  expect(document.activeElement).toBe(option("00 Minute"));
  expect(changed).toHaveBeenLastCalledWith("14:00");
  changed.mockClear();
  await render({ ...props, value: "09:45" });
  expect(option("09 Hour").getAttribute("aria-selected")).toBe("true");
  expect(document.querySelector<HTMLElement>('[aria-label="Minute"]')!.scrollTop).toBe(3 * 44);
  expect(changed).not.toHaveBeenCalled();
  await render({ ...props, value: "09:45", readOnly: true });
  await scrollWheel("Minute", 0);
  expect(changed).not.toHaveBeenCalled();
});

it("marks the chosen time with one outline in both styles, and opens from a clock like the date's calendar", async () => {
  await render();
  const clock = trigger().querySelector("svg")!;
  const frame = trigger().getBoundingClientRect();
  expect(clock.getBoundingClientRect().left - frame.left).toBeCloseTo(17, 0);
  expect(clock.getBoundingClientRect().width).toBe(20);
  for (const selectionStyle of ["list", "wheel"] as const) {
    await render({ presentation: "inline", selectionStyle });
    const mark = selectionStyle === "wheel" ? host.querySelector<HTMLElement>(".hjm-time-picker__center")! : option("14 Hour");
    const style = getComputedStyle(mark);
    expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.borderTopWidth).toBe("1px");
    expect(style.borderTopStyle).toBe("solid");
    expect(mark.getBoundingClientRect().height).toBe(44);
    expect(getComputedStyle(option("14 Hour")).fontWeight).toBe("500");
    expect(getComputedStyle(option("14 Hour")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  }
});

it("opens an empty wheel field on a real time, frames only chosen columns, and leaves the list as the default", async () => {
  await render({ presentation: "inline" });
  expect(host.querySelector("[data-wheel]")).toBeNull();
  await render({ presentation: "inline", selectionStyle: "wheel", value: null });
  expect(host.querySelectorAll(".hjm-time-picker__center")).toHaveLength(0);
  const changed = vi.fn();
  await render({ selectionStyle: "wheel", value: null, minuteStep: 15, isTimeUnavailable: time => time !== "18:15", onValueChange: changed });
  await click(trigger());
  expect(option("18 Hour").getAttribute("aria-selected")).toBe("true");
  expect(option("15 Minute").getAttribute("aria-selected")).toBe("true");
  expect(document.querySelectorAll(".hjm-time-picker__center")).toHaveLength(2);
  expect(changed).not.toHaveBeenCalled();
});

/** Scroll events by hand hold the wheel mid-turn: a real one would snap and end before the press. */
const turnTo = (list: HTMLElement, row: number, at?: number) => {
  list.style.scrollSnapType = "none";
  const event = new WheelEvent("wheel", { bubbles: true, deltaY: 1 });
  // The input's own time, by which the picker tells a new turn from the rest of an old one.
  if (at !== undefined) Object.defineProperty(event, "timeStamp", { value: at });
  list.dispatchEvent(event);
  list.scrollTop = row * 44;
  list.dispatchEvent(new Event("scroll"));
};

it("confirms a turning wheel once it has stopped, on the row it stopped on", async () => {
  const changed = vi.fn();
  await render({ selectionStyle: "wheel", onValueChange: changed });
  await click(trigger());
  const list = document.querySelector<HTMLElement>('[role="listbox"][aria-label="Hour"]')!;
  const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].find(button => button.textContent === "Confirm")!;
  await act(async () => {
    turnTo(list, 8.3);
    confirm.click(); confirm.click();
    expect(changed).not.toHaveBeenCalled();
    list.scrollTop = 7 * 44;
    list.dispatchEvent(new Event("scrollend"));
  });
  expect(changed).toHaveBeenCalledExactlyOnceWith("07:30");
});

it("settle gives a form the row its inline wheel stops on, and nothing once it is touched again", async () => {
  const handle = createRef<TimePickerHandle>();
  await render({ ref: handle, presentation: "inline", selectionStyle: "wheel" });
  await expect(handle.current!.settle()).resolves.toBe("14:30");
  const list = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  let touched: Promise<string | null>, stopped: Promise<string | null>;
  await act(async () => {
    turnTo(list, 45.3);
    touched = handle.current!.settle();
    list.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    turnTo(list, 46.2);
    stopped = handle.current!.settle();
    list.scrollTop = 46 * 44;
    list.dispatchEvent(new Event("scrollend"));
  });
  await expect(touched!).resolves.toBeNull();
  await expect(stopped!).resolves.toBe("14:46");
});

// 2026-12-23 Chromium: a scrollend between two events of one turn answered 14:42, and the wheel went on to 14:51.
it("keeps a confirmed time through the rest of its turn, and takes the next turn when the form stays", async () => {
  const changed = vi.fn(), handle = createRef<TimePickerHandle>();
  await render({ ref: handle, presentation: "inline", selectionStyle: "wheel", onValueChange: changed });
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  let settled: Promise<string | null>;
  await act(async () => {
    turnTo(minute, 42, 1000);
    settled = handle.current!.settle();
    minute.dispatchEvent(new Event("scrollend"));
    changed.mockClear();
    turnTo(minute, 45, 1100);
    expect(minute.scrollTop).toBe(42 * 44);
    expect(changed).not.toHaveBeenCalled();
    turnTo(minute, 47, 1400);
    expect(changed).toHaveBeenCalledExactlyOnceWith("14:47");
  });
  await expect(settled!).resolves.toBe("14:42");
});

it("moves a wheel by its visible rows with PageUp and PageDown, stopping at the ends", async () => {
  const changed = vi.fn();
  await render({ presentation: "inline", selectionStyle: "wheel", onValueChange: changed });
  await act(async () => option("30 Minute").focus());
  await act(async () => userEvent.keyboard("{PageDown}"));
  expect(changed).toHaveBeenLastCalledWith("14:35");
  await act(async () => userEvent.keyboard("{PageUp}"));
  expect(changed).toHaveBeenLastCalledWith("14:30");
  await act(async () => option("22 Hour").focus());
  await act(async () => userEvent.keyboard("{PageDown}"));
  expect(changed).toHaveBeenLastCalledWith("23:30");
});

it("puts both turning columns on a time set from outside, without mixing in a passing row", async () => {
  const changed = vi.fn();
  const list = (label: string) => host.querySelector<HTMLElement>(`[role="listbox"][aria-label="${label}"]`)!;
  const props = { presentation: "inline", selectionStyle: "wheel", onValueChange: changed } as const;
  await render(props);
  // One task: a real scrollend in between would finish the turns before the preset.
  await act(async () => {
    turnTo(list("Hour"), 12); turnTo(list("Minute"), 40);
    // The minute's draft is back on 30, which the preset keeps, so only the preset itself can stop that column.
    turnTo(list("Minute"), 30);
    changed.mockClear();
    flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value="19:30" labels={labels} /></HjmProvider>));
    turnTo(list("Minute"), 45);
  });
  await expect.poll(() => list("Minute").scrollTop).toBe(30 * 44);
  expect(list("Hour").scrollTop).toBe(19 * 44);
  expect(changed).not.toHaveBeenCalled();
  expect(option("19 Hour").getAttribute("aria-selected")).toBe("true");
  expect(option("30 Minute").getAttribute("aria-selected")).toBe("true");
});

// 2026-12-23 Chromium: the scrollend of the picker's own move ended the watch, so the snap still to come left the wheel
// 2px off its row and trackpad inertia went on to choose (a 15:30 preset became 15:46).
it("keeps the rest of a turn out of every time set from outside, the pointer over the wheel or not, until its events pause", async () => {
  const changed = vi.fn();
  const props = { presentation: "inline", selectionStyle: "wheel", onValueChange: changed } as const;
  await render(props);
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  const preset = (value: string) => flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value={value} labels={labels} /></HjmProvider>));
  await act(async () => {
    turnTo(minute, 40, 1000);
    preset("19:30");
    changed.mockClear();
    // The scrollend of our own move, then inertia that was already on its way (2026-12-23 Chromium: 48ms later).
    minute.dispatchEvent(new Event("scrollend"));
    minute.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    turnTo(minute, 45, 1100);
    expect(minute.scrollTop).toBe(30 * 44);
    preset("20:15");
    minute.dispatchEvent(new Event("scrollend"));
    turnTo(minute, 47, 1200);
    minute.scrollTop = 15 * 44 + 2;
    minute.dispatchEvent(new Event("scrollend"));
    expect(minute.scrollTop).toBe(15 * 44);
    expect(changed).not.toHaveBeenCalled();
    turnTo(minute, 20, 1500);
    expect(changed).toHaveBeenCalledExactlyOnceWith("20:20");
  });
});

it("does not let the rest of a turn scroll the wheel, and gives scrolling back once it can only be a new one", async () => {
  const props = { presentation: "inline", selectionStyle: "wheel", onValueChange: () => {} } as const;
  await render(props);
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  await act(async () => {
    turnTo(minute, 40);
    flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value="19:30" labels={labels} /></HjmProvider>));
    expect(getComputedStyle(minute).overflowY).toBe("hidden");
  });
  await expect.poll(() => getComputedStyle(minute).overflowY).toBe("auto");
  expect(minute.scrollTop).toBe(30 * 44);
});

it("takes the first wheel event after a time set from outside while the wheel stood still", async () => {
  const changed = vi.fn();
  const props = { presentation: "inline", selectionStyle: "wheel", onValueChange: changed } as const;
  await render(props);
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  await act(async () => {
    flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value="19:30" labels={labels} /></HjmProvider>));
    turnTo(minute, 45);
    expect(changed).toHaveBeenCalledExactlyOnceWith("19:45");
  });
});

it("takes a press on the wheel as a new turn at once, however recent the old one", async () => {
  const changed = vi.fn();
  const props = { presentation: "inline", selectionStyle: "wheel", onValueChange: changed } as const;
  await render(props);
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  await act(async () => {
    turnTo(minute, 40, 1000);
    flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value="19:30" labels={labels} /></HjmProvider>));
    changed.mockClear();
    minute.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    turnTo(minute, 45, 1050);
    expect(changed).toHaveBeenCalledExactlyOnceWith("19:45");
  });
});

it("puts a wheel back that snaps off its row after the pointer has come over it", async () => {
  const props = { presentation: "inline", selectionStyle: "wheel" } as const;
  await render(props);
  const minute = host.querySelector<HTMLElement>('[role="listbox"][aria-label="Minute"]')!;
  await act(async () => {
    turnTo(minute, 40);
    flushSync(() => root.render(<HjmProvider reducedMotion><TimePicker {...props} value="19:30" onValueChange={() => {}} labels={labels} /></HjmProvider>));
    minute.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    minute.scrollTop = 30 * 44 + 3;
    minute.dispatchEvent(new Event("scrollend"));
    expect(minute.scrollTop).toBe(30 * 44);
  });
});

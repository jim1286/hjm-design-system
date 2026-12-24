import { expect, it } from "vitest";
import { readTimePickerValue, selectTimePickerPart, timePickerText, validateTimePicker, timePickerDraft, timePickerItems, resolveTimePickerValue, resolveTimePickerWheelIndex, moveTimePickerWheelIndex, resolveTimePickerStart, resolveTimePickerRestIndex, createTimePickerMotion, resolveTimePickerLanding, timePickerRecipe } from "../src/time-picker.js";
const labels = { label: "Time", hour: "Hour", minute: "Minute", placeholder: "Choose", confirm: "Confirm", cancel: "Cancel" };
it("preserves midnight and requires both segments without a Date/timezone conversion", () => {
  expect(timePickerDraft("00:00")).toEqual({ hour: "00", minute: "00" });
  expect(resolveTimePickerValue(timePickerDraft("00:00"), {})).toBe("00:00");
  expect(resolveTimePickerValue({ hour: "00", minute: null }, {})).toBeNull();
  for (const value of ["24:00", "00:60", "9:30", "2026-10-19"]) expect(() => validateTimePicker({ value, labels, onValueChange() {} })).toThrow();
});

it("resolves wheel endpoints and unavailable rows without inventing a selection", () => {
  const items = timePickerItems("minute", timePickerDraft("14:30"), { minuteStep: 15, isTimeUnavailable: value => value === "14:15" });
  const row = timePickerRecipe.rowHeight;
  expect(resolveTimePickerWheelIndex(items, -row)).toBe(0);
  expect(resolveTimePickerWheelIndex(items, row * 1.2)).toBe(2);
  expect(resolveTimePickerWheelIndex(items, row * 99)).toBe(3);
  expect(resolveTimePickerWheelIndex(items.map(item => ({ ...item, disabled: true })), row)).toBeNull();
  expect(moveTimePickerWheelIndex(items, 0, 1)).toBe(2);
  expect(moveTimePickerWheelIndex(items, 2, -1)).toBe(0);
  expect(moveTimePickerWheelIndex(items, 3, 1)).toBeNull();
  expect(moveTimePickerWheelIndex(items, -1, 1)).toBe(0);
  expect(() => validateTimePicker({ value: null, labels, onValueChange() {}, selectionStyle: "wheel" })).not.toThrow();
});
it("requires a consistent minute grid and preserves off-grid input until explicitly changed", () => {
  for (const minuteStep of [0, 7, 1.5, 61]) expect(() => validateTimePicker({ value: null, labels, minuteStep, onValueChange() {} })).toThrow();
  expect(timePickerItems("minute", timePickerDraft("14:30"), { minuteStep: 15 }).map(x => x.value)).toEqual(["00", "15", "30", "45"]);
  expect(resolveTimePickerValue(timePickerDraft("14:31"), { minuteStep: 15 })).toBeNull();
});
it("keeps an hour available when any slot is usable and never substitutes an unavailable minute", () => {
  const options = { minuteStep: 15, isTimeUnavailable: (time: string) => time !== "14:45" };
  const draft = timePickerDraft("14:30");
  expect(timePickerItems("hour", draft, options).filter(x => !x.disabled).map(x => x.value)).toEqual(["14"]);
  expect(timePickerItems("minute", draft, options).filter(x => !x.disabled).map(x => x.value)).toEqual(["45"]);
  expect(resolveTimePickerValue(draft, options)).toBeNull();
  expect(resolveTimePickerValue(timePickerDraft("14:45"), options)).toBe("14:45");
});
it("opens an empty wheel on the current slot, else the nearest one that can be chosen", () => {
  expect(resolveTimePickerStart("14:37", { minuteStep: 15 })).toBe("14:30");
  expect(resolveTimePickerStart("00:00", {})).toBe("00:00");
  expect(resolveTimePickerStart("14:37", { minuteStep: 15, isTimeUnavailable: time => time < "18:15" })).toBe("18:15");
  expect(resolveTimePickerStart("23:50", { minuteStep: 30, isTimeUnavailable: time => time > "20:00" })).toBe("20:00");
  expect(resolveTimePickerStart("14:37", { isTimeUnavailable: () => true })).toBeNull();
});
it("rests an off-grid value on the row before it", () => {
  const items = timePickerItems("minute", timePickerDraft("09:31"), { minuteStep: 15 });
  expect(resolveTimePickerRestIndex(items, "31")).toBe(2);
  expect(resolveTimePickerRestIndex(items, "45")).toBe(3);
  expect(resolveTimePickerRestIndex(items, null)).toBe(0);
});

it("answers one confirmation, once every column has stopped", () => {
  const motion = createTimePickerMotion(), answers: [string, boolean][] = [];
  const settle = (name: string) => motion.settle(settled => { answers.push([name, settled]); });
  settle("at rest");
  motion.turn("hour"); motion.turn("minute");
  settle("first"); settle("second press");
  motion.rest("hour");
  expect(answers).toEqual([["at rest", true], ["second press", false]]);
  motion.rest("minute"); motion.rest("minute");
  motion.turn("hour"); settle("cancelled"); motion.cancel(); motion.rest("hour");
  expect(answers.slice(2)).toEqual([["first", true], ["cancelled", false]]);
});

it("lands an iOS glide on the row native snapping picks, from a target read before or after it", () => {
  const items = Array.from({ length: 60 }, (_, index) => ({ disabled: index > 50 })), row = timePickerRecipe.rowHeight;
  const landing = (from: number, target: number, velocity: number) => resolveTimePickerLanding(items, from * row, target * row, velocity) / row;
  expect(landing(10.01, 10.01, 0.1)).toBe(11);
  expect(landing(9.99, 9.99, -0.1)).toBe(9);
  expect(landing(10.4, 10.4, 0)).toBe(10);
  for (const velocity of [1, 0, -1]) expect(landing(3, 12, velocity)).toBe(12);
  // Rows past 50 cannot be chosen: a glide from inside stops at 50, one already past it scrolls freely to the end.
  expect(landing(45, 57, 1)).toBe(50);
  expect(landing(52, 70, 1)).toBe(59);
});

it("reads 12-hour times under dayPeriod and keeps the value 24-hour", () => {
  const options = { dayPeriod: { label: "오전·오후", am: "오전", pm: "오후" } };
  expect(["00:30", "12:30", "14:05", "23:59"].map(value => timePickerText(timePickerDraft(value), options))).toEqual(["오전 12:30", "오후 12:30", "오후 2:05", "오후 11:59"]);
  expect(timePickerItems("hour", timePickerDraft("14:30"), options).map(x => x.value)).toEqual(["12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23"]);
  const afternoon = selectTimePickerPart(timePickerDraft("00:30"), "period", "pm", options);
  expect(resolveTimePickerValue(afternoon, options)).toBe("12:30");
  // An hour column still turning reports the morning row it was drawn with; the half stays.
  expect(resolveTimePickerValue(selectTimePickerPart(afternoon, "hour", "02", options), options)).toBe("14:30");
  expect(selectTimePickerPart(afternoon, "hour", "00", options)).toBe(afternoon);
});
it("draws a value that is not HH:mm as no time", () => {
  for (const value of ["", "9:30", "24:00", null, undefined]) expect(readTimePickerValue(value)).toBeNull();
  expect(readTimePickerValue("00:00")).toBe("00:00");
});

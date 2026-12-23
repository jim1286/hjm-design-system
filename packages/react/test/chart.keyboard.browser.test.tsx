import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { userEvent } from "vitest/browser";
import { afterEach, beforeEach, expect, it } from "vitest";

import { BarChart, LineChart, PieChart, ScatterChart } from "../src/chart.js";
import { HjmProvider } from "../src/provider.js";
import executedScenarioRegistry from "./executed-scenarios.json" with { type: "json" };
import "../src/styles.css";

export const chartKeyboardCases = [{ componentId: "chart" }] as const;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); host.style.width = "360px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

const render = (node: ReactNode) => act(async () => root.render(<HjmProvider reducedMotion>{node}</HjmProvider>));
const keys = (value: string) => act(async () => { await userEvent.keyboard(value); });
const tab = () => act(async () => { await userEvent.tab(); });
const spoken = () => document.activeElement?.getAttribute("aria-valuetext");
const categories = ["3월", "4월", "5월", "6월"];
const common = { categories, formatValue: String, missingLabel: "없음" };

it("reaches a line chart with Tab and reads every observed point with arrows, Home and End", async () => {
  expect(executedScenarioRegistry.executions.find(({ proofFile }) => proofFile === "test/chart.keyboard.browser.test.tsx")?.scenarios.map(({ id }) => id)).toContain("keyboard");
  await render(<LineChart {...common} accessibilityLabel="기록" series={[{ id: "a", label: "기록", values: [1, null, 3, 4] }]} />);
  await tab();
  expect(document.activeElement?.getAttribute("role")).toBe("slider");
  expect(getComputedStyle(document.activeElement!).outlineStyle).not.toBe("none");
  expect(spoken()).toBe("6월 4");
  await keys("{ArrowLeft}{ArrowLeft}");
  expect(spoken()).toBe("3월 1");
  await keys("{ArrowRight}");
  expect(spoken()).toBe("5월 3");
  await keys("{Home}");
  expect(spoken()).toBe("3월 1");
  await keys("{End}");
  expect(spoken()).toBe("6월 4");
});

it("steps bars and scatter points from the keyboard alone", async () => {
  await render(<BarChart {...common} accessibilityLabel="홈런" series={[{ id: "hr", label: "홈런", values: [2, 6, 5, 7] }]} />);
  await tab();
  await keys("{Home}{ArrowRight}");
  expect(spoken()).toBe("4월 6");
  await render(<ScatterChart accessibilityLabel="분포" xLabel="가로" yLabel="세로" points={[{ id: "a", label: "가", x: 1, y: 2 }, { id: "b", label: "나", x: 2, y: 3 }]} formatX={String} formatY={String} />);
  act(() => (document.activeElement as HTMLElement).blur());
  await tab();
  await keys("{Home}");
  const first = spoken();
  await keys("{ArrowRight}");
  expect(spoken()).not.toBe(first);
});

it("selects a pie slice with Tab and Enter, and clears it with Space", async () => {
  await render(<PieChart accessibilityLabel="비율" onSelect={() => {}} data={[{ id: "a", label: "가", value: 3 }, { id: "b", label: "나", value: 1 }]} formatValue={String} />);
  await tab();
  const slice = document.activeElement!;
  expect(slice.getAttribute("aria-pressed")).toBe("false");
  await keys("{Enter}");
  expect(slice.getAttribute("aria-pressed")).toBe("true");
  await keys(" ");
  expect(slice.getAttribute("aria-pressed")).toBe("false");
});

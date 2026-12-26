import type { ReactElement } from "react";
import { act, create } from "react-test-renderer";
import { expect, it } from "vitest";
import { Accordion, DescriptionList, StatisticGroup, Timeline } from "../src/data-display.js";
import { SegmentedControl } from "../src/inputs.js";
import { Tabs } from "../src/navigation.js";
import { Steps } from "../src/steps.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const name = ({ label }: { label: string }) => label;
const steps = { statusLabels: { pending: "대기", current: "진행 중", complete: "완료", error: "오류" }, composeAccessibleName: name };
const draw = (node: ReactElement) => {
  let tree!: ReturnType<typeof create>;
  act(() => { tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>); });
  return tree;
};

it.each<[string, ReactElement]>([
  ["Tabs", <Tabs label="보기" items={[]} />],
  ["SegmentedControl", <SegmentedControl label="보기" items={[]} />],
  ["Accordion", <Accordion label="질문" items={[]} />],
  ["DescriptionList", <DescriptionList label="정보" descriptor={{ items: [] }} />],
  ["StatisticGroup", <StatisticGroup label="기록" descriptor={{ items: [] }} />],
  ["Timeline", <Timeline items={[]} composeAccessibleName={name} />],
  ["Steps", <Steps {...steps} descriptor={{ steps: [], currentStepId: "a" }} />],
])("%s draws nothing without items", (_, node) => {
  expect(draw(node).root.findAllByType(Text)).toHaveLength(0);
});

it("keeps the row's actions beside no options, and draws a flow of one step", () => {
  expect(draw(<SegmentedControl label="보기" items={[]} actions={<Text>더하기</Text>} />).root.findAllByType(Text)).toHaveLength(1);
  const one = draw(<Steps {...steps} descriptor={{ steps: [{ id: "a", label: "확인" }], currentStepId: "a" }} />);
  expect(one.root.findAllByType(Text).map(node => node.props.children)).toEqual([1, "확인"]);
});

import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "@hjmds/react/layout";
import { NumberField } from "@hjmds/react/number-field";
import { Progress } from "@hjmds/react/feedback";
import { Slider } from "@hjmds/react/slider";
import { DurationField } from "@hjmds/react/duration-field";
import { useState } from "react";
import { ContractStory } from "./preview-registry";

// Individual NumberField item (2026-10-06, docs/STORYBOOK_NAVIGATION.md §1.7). The registry preview is the interactive default;
// the role overview page components-inputs--number-field keeps the same preview for old links.
const meta = { id: "components-inputs-number-field", title: "배포/컴포넌트/입력/숫자 입력", component: ContractStory, args: { name: "NumberField" }, parameters: { controls: { disable: true } } } satisfies Meta<typeof ContractStory>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
function OutOfRangePreview() {
  const [pages, setPages] = useState<number | null>(40);
  const [single, setSingle] = useState<number | null>(40);
  const [score, setScore] = useState(120);
  const [seconds, setSeconds] = useState(9000);
  return <Stack gap="xl">
    <NumberField label="읽은 쪽 · 0–10" min={0} max={10} value={pages} onValueChange={setPages} decrementLabel="줄이기" incrementLabel="늘리기" />
    <NumberField label="남은 수 · 1만 가능" min={1} max={1} value={single} onValueChange={setSingle} decrementLabel="줄이기" incrementLabel="늘리기" />
    <Slider label="점수 · 0–100" min={0} max={100} value={score} onValueChange={setScore} />
    <Progress label="걸음 목표" value={12} max={10} />
    <DurationField value={seconds} onValueChange={setSeconds} max={7200}
      labels={{ label: "운동 시간 · 2시간까지", hours: "시", minutes: "분", seconds: "초", increment: unit => `${unit} 늘리기`, decrement: unit => `${unit} 줄이기` }} />
  </Stack>;
}
export const OutOfRange: Story = { name: "범위 밖 값 · 미게시", render: () => <OutOfRangePreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

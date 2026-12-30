import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { TouchPicker, type TouchPickerMode, type TouchPickerResult } from "@hjmds/react-native/touch-picker";
import { Stack, Text } from "@hjmds/react-native/primitives";

const describe = (result: TouchPickerResult) => result.mode === "one"
  ? `${result.picked.join(", ")}번이 뽑혔어요.`
  : result.teams.map((team, index) => `${String.fromCharCode(65 + index)}팀 ${team.join("·")}번`).join(", ");
/** In a scroll view on purpose: the page must stay still under the fingers. */
function PickerPreview({ mode = "one", teams = 2 }: Readonly<{ mode?: TouchPickerMode; teams?: number }>) {
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<TouchPickerResult | null>(null);
  return <ScrollView><Stack gap="md">
    <TouchPicker label="손가락을 올리는 판" mode={mode} teams={teams} onFingersChange={(numbers) => setCount(numbers.length)} onPick={setResult}>
      <Text>한 사람씩 손가락을 올려 주세요</Text>
    </TouchPicker>
    <Text>{`올린 손가락 ${count}개`}</Text>
    <Text>{result ? describe(result) : "잠깐 그대로 있으면 뽑아요."}</Text>
  </Stack></ScrollView>;
}

const meta = { title: "배포/컴포넌트/입력/손가락으로 뽑기", component: PickerPreview } satisfies Meta<typeof PickerPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Teams: Story = { name: "팀 나누기", args: { mode: "teams", teams: 2 } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

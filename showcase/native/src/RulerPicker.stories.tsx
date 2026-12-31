import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { RulerPicker } from "@hjmds/react-native/ruler-picker";
import { Text } from "@hjmds/react-native/primitives";

function Preview({ label, unit, min, max, step, start, disabled = false }: Readonly<{ label: string; unit: string; min: number; max: number; step: number; start: number; disabled?: boolean }>) {
  const [saved, setSaved] = useState(start);
  return (
    <ScrollView>
      <RulerPicker label={label} min={min} max={max} step={step} defaultValue={start} disabled={disabled} getValueText={(value) => `${value} ${unit}`}
        decrementLabel="줄이기" incrementLabel="늘리기" onValueCommitted={setSaved} />
      <Text variant="caption" tone="muted" align="center">{`저장한 값 ${saved} ${unit}`}</Text>
    </ScrollView>
  );
}

const meta = { title: "배포/컴포넌트/입력/눈금자 선택", component: Preview, args: { label: "키", unit: "cm", min: 100, max: 220, step: 1, start: 170 } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Temperature: Story = { name: "체온", args: { label: "체온", unit: "도", min: 34, max: 42, step: 0.1, start: 36.5 } };
export const Disabled: Story = { name: "비활성", args: { disabled: true } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

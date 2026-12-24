import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
import { useRef, useState } from "react";
import { Button, Stack, Text } from "@hjmds/react-native";
import { TimePicker, type TimePickerHandle } from "@hjmds/react-native/time-picker";
import { timePickerDayPeriodExample, timePickerFormExample, timePickerWheelExample } from "../../../shared/time-example";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TimePickerDayPeriod } from "@hjmds/design-contracts/components/time-picker";
const meta = { title: "배포/컴포넌트/입력/시각 선택", component: NativeComponentPreview, args: { componentId: "time-picker", variant: "default" }, parameters: { hjm: { componentIds: ["time-picker"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
function WheelPreview() {
  const [value, setValue] = useState<string | null>(timePickerWheelExample.value);
  const insets = useSafeAreaInsets();
  return <TimePicker {...timePickerWheelExample} value={value} onValueChange={setValue} safeAreaInsets={insets} selectionStyle="wheel" />;
}
/** The form's button waits for the wheel to stop; a shortcut pressed while it turns stops both columns on its time. */
function WheelFormPreview({ initialValue = timePickerFormExample.picker.value, dayPeriod }: { initialValue?: string | null; dayPeriod?: TimePickerDayPeriod }) {
  const [value, setValue] = useState<string | null>(initialValue), [saved, setSaved] = useState<string | null>(null);
  const wheel = useRef<TimePickerHandle>(null);
  async function save() { const time = await wheel.current?.settle(); if (time) setSaved(time); }
  return <Stack gap="md">
    <Stack axis="inline" gap="sm">{timePickerFormExample.presets.map(preset => <Button key={preset.value} size="small" tone="secondary" onPress={() => setValue(preset.value)}>{preset.label}</Button>)}</Stack>
    <TimePicker ref={wheel} {...timePickerFormExample.picker} {...(dayPeriod ? { dayPeriod } : {})} value={value} onValueChange={setValue} selectionStyle="wheel" presentation="inline" />
    <Button disabled={value === null} onPress={() => { void save(); }}>{timePickerFormExample.confirm}</Button>
    <Text tone="muted" accessibilityLiveRegion="polite">{timePickerFormExample.saved(saved)}</Text>
  </Stack>;
}
export const Wheel: Story = { name: "휠 선택", render: () => <WheelPreview /> };
export const WheelInline: Story = { name: "본문 안 휠 선택", render: () => <WheelFormPreview /> };
export const DayPeriod: Story = { name: "오전·오후 휠 · 미게시", render: () => <WheelFormPreview initialValue="11:45" dayPeriod={timePickerDayPeriodExample} /> };
export const DayPeriodEmpty: Story = { name: "오전·오후 · 비어 있음 · 미게시", render: () => <WheelFormPreview initialValue={null} dayPeriod={timePickerDayPeriodExample} /> };
export const Empty: Story = { name: "비어 있음", render: () => <WheelFormPreview initialValue={null} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const WheelReducedMotion: Story = { name: "휠 선택 · 동작 줄이기", globals: { motion: "reduced" }, render: () => <WheelFormPreview /> };

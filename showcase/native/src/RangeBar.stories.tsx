import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { RangeBar } from "@hjmds/react-native/range-bar";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { rangeBarExample as copy, type RangeBarExample } from "../../shared/range-bar";

// The bar speaks for the whole row, so the visible texts are left out of the reading order. Fixed columns keep every bar
// as wide as the next, or the shared scale would not line up.
function RangePreview({ example }: Readonly<{ example: RangeBarExample }>) {
  const { environment } = useHjmNativeTheme();
  const hidden = { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const;
  return <Stack gap="md">
    {example.rows.map((row) => <View key={row.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, direction: environment.direction }}>
      <View {...hidden} style={{ width: 72 }}><Text variant="label">{row.name}</Text></View>
      <View {...hidden} style={{ width: 40, alignItems: "flex-end" }}><Text variant="label" numeric="tabular">{example.format(row.low)}</Text></View>
      <RangeBar label={example.speak(row)} domain={example.domain} low={row.low} high={row.high} marker={row.marker} layoutStyle={{ flex: 1 }} />
      <View {...hidden} style={{ width: 40 }}><Text variant="label" numeric="tabular">{example.format(row.high)}</Text></View>
    </View>)}
  </Stack>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/범위 막대", component: RangePreview, args: { example: copy.week } } satisfies Meta<typeof RangePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Pressure: Story = { name: "혈압 위와 아래", args: { example: copy.pressure } };
export const Edges: Story = { name: "같은 값과 눈금 밖", args: { example: copy.edges } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", globals: { direction: "rtl" } };

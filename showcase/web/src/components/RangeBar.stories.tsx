import type { Meta, StoryObj } from "@storybook/react-vite";
import { RangeBar } from "@hjmds/react/range-bar";
import { Stack, Text } from "@hjmds/react/layout";
import { rangeBarExample as copy, type RangeBarExample } from "../../../shared/range-bar";

// The bar speaks for the whole row, so the visible texts are left out of the reading order. Fixed columns keep every bar
// as wide as the next, or the shared scale would not line up.
function RangePreview({ example }: Readonly<{ example: RangeBarExample }>) {
  return <Stack gap="md">
    {example.rows.map((row) => <div key={row.id} style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <span aria-hidden style={{ flex: "0 0 72px" }}><Text variant="label">{row.name}</Text></span>
      <span aria-hidden style={{ flex: "0 0 40px", textAlign: "end" }}><Text variant="label" numeric="tabular">{example.format(row.low)}</Text></span>
      <RangeBar label={example.speak(row)} domain={example.domain} low={row.low} high={row.high} marker={row.marker} layoutStyle={{ flex: 1 }} />
      <span aria-hidden style={{ flex: "0 0 40px" }}><Text variant="label" numeric="tabular">{example.format(row.high)}</Text></span>
    </div>)}
  </Stack>;
}

const meta = { id: "components-data-range-bar", title: "배포/컴포넌트/데이터 표시/범위 막대", component: RangePreview, args: { example: copy.week } } satisfies Meta<typeof RangePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Pressure: Story = { name: "혈압 위와 아래", args: { example: copy.pressure } };
export const Edges: Story = { name: "같은 값과 눈금 밖", args: { example: copy.edges } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", globals: { direction: "rtl" } };

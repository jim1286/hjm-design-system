import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bus, Clock, Footprints, TrainFront } from "lucide-react";
import { ProportionBar } from "@hjmds/react/proportion-bar";
import { Stack } from "@hjmds/react/layout";
import { proportionBarExample as copy } from "../../../shared/redesign-parts";

const glyphs = { walk: Footprints, bus: Bus, subway: TrainFront, wait: Clock } as const;
const renderGlyph = (segment: Readonly<{ id: string }>, appearance: Readonly<{ color: string; size: number }>): ReactNode => {
  const Glyph = glyphs[segment.id as keyof typeof glyphs];
  return <Glyph aria-hidden {...appearance} />;
};
// The large bar carries a glyph only where the segment is wide enough; the short wait keeps its colour and its name.
function ProportionPreview() {
  return <Stack gap="xl">
    <ProportionBar label={copy.label} segments={copy.legs} emptyLabel={copy.emptyLabel} />
    <ProportionBar label={copy.label} segments={copy.legs} emptyLabel={copy.emptyLabel} size="large" renderContent={renderGlyph} />
  </Stack>;
}

const meta = { id: "components-data-proportion-bar", title: "배포/컴포넌트/데이터 표시/비율 막대", component: ProportionPreview } satisfies Meta<typeof ProportionPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Empty: Story = { name: "비어 있음", render: () => <ProportionBar label={copy.label} segments={[]} emptyLabel={copy.emptyLabel} /> };
export const ProductColors: Story = { name: "제품 색과 테두리", render: () => <ProportionBar label={copy.teamsLabel} segments={copy.shares} emptyLabel={copy.emptyLabel} outlined /> };
export const Uneven: Story = { name: "아주 작은 몫과 0", render: () => <ProportionBar label={copy.label} segments={copy.uneven} emptyLabel={copy.emptyLabel} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

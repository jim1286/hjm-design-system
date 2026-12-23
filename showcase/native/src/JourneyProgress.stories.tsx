import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Plane } from "lucide-react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { glyph } from "@hjmds/design-contracts/foundations";
import { journeyProgressRecipe } from "@hjmds/design-contracts/components/journey-progress";
import { View } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native";
import { Button } from "@hjmds/react-native/actions";
import { JourneyProgress, type JourneyProgressProps } from "@hjmds/react-native/journey-progress";
import { Stack } from "@hjmds/react-native/primitives";
import { journeyProgressExample as copy } from "../../shared/redesign-parts";

// Filled, or the line behind shows through the plane; in the ink of the line it leaves behind, stopped or not.
function Marker({ stopped = false, size = 24 }: Readonly<{ stopped?: boolean; size?: number }>) {
  const { palette, environment } = useHjmNativeTheme();
  const ink = resolveColorReference(stopped ? journeyProgressRecipe.line.stopped : journeyProgressRecipe.line.travelled, palette);
  // The marker is the product's drawing: a plane has a nose, so it turns with the direction of travel.
  return <View style={{ transform: [{ scaleX: environment.direction === "rtl" ? -1 : 1 }] }}><Plane size={size} color={ink} fill={ink} /></View>;
}
const Journey = (props: Omit<JourneyProgressProps, "label" | "marker">) => <JourneyProgress label={copy.label} marker={<Marker stopped={props.stopped === true} />} start={copy.start} end={copy.end} {...props} />;
function JourneyPreview() {
  const [progress, setProgress] = useState<number>(copy.initial);
  return <Stack gap="lg">
    <Journey progress={progress} certainty="confirmed" valueLabel={`${Math.floor(progress * 100)}%`} waypoints={copy.waypoints} {...(progress >= 1 ? copy.arrived : {})} />
    <Button tone="secondary" onPress={() => setProgress(current => current >= 1 ? 0 : Math.min(1, current + 0.2))}>{copy.advanceLabel}</Button>
  </Stack>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/여정 진행", component: JourneyPreview } satisfies Meta<typeof JourneyPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Estimated: Story = { name: "시간으로 계산한 위치", render: () => <Journey certainty="estimated" {...copy.estimated} /> };
export const Unknown: Story = { name: "위치를 모를 때", render: () => <Journey certainty="estimated" progress={null} {...copy.unknown} /> };
export const Stopped: Story = { name: "멈춘 여정", render: () => <Journey certainty="confirmed" stopped {...copy.stopped} /> };
export const Arrived: Story = { name: "도착", render: () => <Journey certainty="confirmed" progress={1} {...copy.arrived} /> };
export const Compact: Story = { name: "작은 표식", render: () => <JourneyProgress label={copy.label} progress={0.5} certainty="confirmed" markerSize="compact" showEndpoints={false} marker={<Marker size={glyph.sm} />} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", globals: { direction: "rtl" } };

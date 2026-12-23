import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plane } from "lucide-react";
import { Button } from "@hjmds/react/actions";
import { useHjmTheme } from "@hjmds/react/provider";
import { JourneyProgress, type JourneyProgressProps } from "@hjmds/react/journey-progress";
import { Stack } from "@hjmds/react/layout";
import { journeyProgressExample as copy } from "../../../shared/redesign-parts";

// Filled: the line runs under the marker and shows through an outlined one. Its colour is the travelled line's.
// A plane has a nose, so it turns with the direction of travel.
function Marker({ stopped = false }: Readonly<{ stopped?: boolean }>) { const { environment } = useHjmTheme(); return <Plane size={24} style={environment.direction === "rtl" ? { transform: "scaleX(-1)" } : undefined} color={stopped ? "var(--hjm-color-text-sub)" : "var(--hjm-color-content-brand)"} fill="currentColor" aria-hidden />; }
const Journey = (props: Omit<JourneyProgressProps, "label" | "marker">) => <JourneyProgress label={copy.label} marker={<Marker stopped={props.stopped ?? false} />} start={copy.start} end={copy.end} {...props} />;
function JourneyPreview() {
  const [progress, setProgress] = useState<number>(copy.initial);
  return <Stack gap="lg">
    <Journey progress={progress} certainty="confirmed" waypoints={copy.waypoints} {...(progress === 1 ? copy.arrived : { valueLabel: `${Math.floor(progress * 100)}%` })} />
    <Button tone="secondary" onClick={() => setProgress(current => current >= 1 ? 0 : Math.min(1, current + 0.2))}>{copy.advanceLabel}</Button>
  </Stack>;
}

const meta = { id: "components-data-journey-progress", title: "배포/컴포넌트/데이터 표시/여정 진행", component: JourneyPreview } satisfies Meta<typeof JourneyPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Estimated: Story = { name: "시간으로 계산한 위치", render: () => <Journey certainty="estimated" {...copy.estimated} /> };
export const Unknown: Story = { name: "위치를 모를 때", render: () => <Journey certainty="estimated" progress={null} {...copy.unknown} /> };
export const Stopped: Story = { name: "멈춘 여정", render: () => <Journey certainty="confirmed" stopped {...copy.stopped} /> };
export const Arrived: Story = { name: "도착", render: () => <Journey certainty="confirmed" progress={1} {...copy.arrived} /> };
export const Compact: Story = { name: "작은 표식", render: () => <JourneyProgress label={copy.label} progress={0.5} certainty="confirmed" markerSize="compact" showEndpoints={false} marker={<Marker />} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", globals: { direction: "rtl" } };

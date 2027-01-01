import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@hjmds/react/actions";
import { Stack, Text } from "@hjmds/react/layout";
import { PaperPiece } from "@hjmds/react/paper-piece";
import { ScriptedScene, sceneOvershoot, sceneSeg, useSceneFrame, type SceneClock } from "@hjmds/react/scripted-scene";
import { scriptedSceneExample as copy } from "../../../shared/scripted-scene";

function Slip({ clock, torn }: Readonly<{ clock: SceneClock; torn: boolean }>) {
  const slip = useRef<HTMLDivElement>(null);
  useSceneFrame(clock, (t, leave) => {
    if (!slip.current) return;
    slip.current.style.opacity = String(sceneSeg(t, 0, 200));
    slip.current.style.transform = `translateY(${-160 * (1 - sceneOvershoot(sceneSeg(t, 0, copy.beats.out))) + 320 * leave}px)`;
  });
  return <div ref={slip} style={{ inlineSize: 260 }}>
    <PaperPiece shape="ticket" torn={torn} stub={<Text variant="caption">{copy.stub}</Text>}><Text variant="title">{copy.title}</Text><Text>{copy.detail}</Text></PaperPiece>
  </div>;
}

function ScenePreview({ placement }: Readonly<{ placement: "overlay" | "inline" }>) {
  const [playing, setPlaying] = useState(1);
  const [beats, setBeats] = useState<readonly string[]>([]);
  return <Stack gap="md">
    <Button onClick={() => { setBeats([]); setPlaying((now) => now + 1); }}>{copy.play}</Button>
    <Text>{copy.cued(beats)}</Text>
    <ScriptedScene key={playing} placement={placement} durationMs={copy.durationMs} beats={copy.beats} leaveMs={placement === "overlay" ? 420 : 0}
      announcement={copy.announcement} skipLabel={copy.close} ground={copy.ground} reducedCue="torn" onCue={(beat) => setBeats((now) => [...now, beat])}>
      {(clock) => <Slip clock={clock} torn={clock.reduced || beats.includes("torn")} />}
    </ScriptedScene>
  </Stack>;
}

const meta = { id: "components-display-scripted-scene", title: "배포/컴포넌트/시각 효과/한 번 재생하는 장면", component: ScenePreview, args: { placement: "overlay" } } satisfies Meta<typeof ScenePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Inline: Story = { name: "화면 안", args: { placement: "inline" } };
export const ReducedMotion: Story = { name: "모션 줄이기", globals: { reducedMotion: "true" } };

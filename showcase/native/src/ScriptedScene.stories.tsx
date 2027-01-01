import { useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Button } from "@hjmds/react-native/actions";
import { PaperPiece } from "@hjmds/react-native/paper-piece";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { ScriptedScene, sceneOvershoot, sceneSeg, type SceneClock } from "@hjmds/react-native/scripted-scene";
import { scriptedSceneExample as copy } from "../../shared/scripted-scene";

function Slip({ clock, torn }: Readonly<{ clock: SceneClock; torn: boolean }>) {
  const { t, leave } = clock;
  const style = useAnimatedStyle(() => ({
    opacity: sceneSeg(t.value, 0, 200),
    transform: [{ translateY: -160 * (1 - sceneOvershoot(sceneSeg(t.value, 0, copy.beats.out))) + 320 * leave.value }],
  }));
  return <Animated.View style={[{ width: 260 }, style]}>
    <PaperPiece shape="ticket" torn={torn} stub={<Text variant="caption">{copy.stub}</Text>}><Text variant="title">{copy.title}</Text><Text>{copy.detail}</Text></PaperPiece>
  </Animated.View>;
}

function ScenePreview({ placement }: Readonly<{ placement: "overlay" | "inline" }>) {
  const [playing, setPlaying] = useState(1);
  const [beats, setBeats] = useState<readonly string[]>([]);
  return <View style={{ minHeight: 480 }}>
    <Stack gap="md">
      <Button onPress={() => { setBeats([]); setPlaying((now) => now + 1); }}>{copy.play}</Button>
      <Text>{copy.cued(beats)}</Text>
    </Stack>
    <ScriptedScene key={playing} placement={placement} durationMs={copy.durationMs} beats={copy.beats} leaveMs={placement === "overlay" ? 420 : 0}
      announcement={copy.announcement} skipLabel={copy.close} ground={copy.ground} reducedCue="torn" onCue={(beat) => setBeats((now) => [...now, beat])}>
      {(clock) => <Slip clock={clock} torn={clock.reduced || beats.includes("torn")} />}
    </ScriptedScene>
  </View>;
}

const meta = { title: "배포/컴포넌트/시각 효과/한 번 재생하는 장면", component: ScenePreview, args: { placement: "overlay" } } satisfies Meta<typeof ScenePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Inline: Story = { name: "화면 안", args: { placement: "inline" } };
export const ReducedMotion: Story = { name: "모션 줄이기", globals: { reducedMotion: "true" } };

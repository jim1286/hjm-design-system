import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { SceneBackdrop, type SceneBackdropName, type SceneBackdropStrength } from "@hjmds/react-native/scene-backdrop";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { SceneBackdropCore, type SceneClock } from "@hjmds/react-native/scene-backdrop-core";
import { Button } from "@hjmds/react-native/actions";
import { RadioGroup } from "@hjmds/react-native/inputs";
import { Text } from "@hjmds/react-native/primitives";

const scenes = [["rain", "비"], ["snow", "눈"], ["stars", "별"], ["waves", "물결"], ["bubbles", "방울"], ["leaves", "낙엽"], ["petals", "꽃잎"]] as const;

function Preview({ strength }: Readonly<{ strength: SceneBackdropStrength }>) {
  const [scene, setScene] = useState<SceneBackdropName>("rain");
  return <SceneBackdrop scene={scene} strength={strength} style={{ height: 560, padding: 16, justifyContent: "space-between" }}>
    <RadioGroup label="장면" presentation="chips" value={scene} onValueChange={(value) => { if (value) setScene(value as SceneBackdropName); }} items={scenes.map(([value, label]) => ({ value, label }))} />
    <Text>오늘은 조금 쉬어 가도 괜찮아요. 천천히 숨을 고르고 창밖 소리를 들어 보세요.</Text>
  </SceneBackdrop>;
}

/** Example only: a product brings its own picture. Views alone, so no Skia. */
function Sun({ time, size, evening }: SceneClock & Readonly<{ evening: boolean }>) {
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: size.width * (0.5 + 0.3 * Math.sin(time.value * 0.3)) - 60 }, { translateY: size.height * 0.35 }] }));
  return <View style={{ ...size, backgroundColor: evening ? "#ffe3d1" : "#dcecff" }}>
    <Animated.View style={[{ width: 120, height: 120, borderRadius: 60, backgroundColor: evening ? "#ff9a5c" : "#ffd75e" }, drift]} />
  </View>;
}

function ProductPreview() {
  const [evening, setEvening] = useState(false);
  const [paused, setPaused] = useState(false);
  return <SceneBackdropCore sceneKey={evening ? "evening" : "noon"} paused={paused} frameIntervalMs={50} accessibilityLabel={evening ? "저녁 하늘" : "낮 하늘"}
    renderScene={(clock) => <Sun {...clock} evening={evening} />} style={{ height: 560, padding: 16, gap: 12 }}>
    <Button onPress={() => setEvening(!evening)}>하늘 바꾸기</Button>
    <Button tone="secondary" onPress={() => setPaused(!paused)}>{paused ? "다시 움직이기" : "멈추기"}</Button>
  </SceneBackdropCore>;
}

const meta = { title: "배포/컴포넌트/시각 효과/움직이는 장면", component: Preview, args: { strength: "soft" } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "은은하게" };
export const Strong: Story = { name: "또렷하게", args: { strength: "strong" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ProductScene: Story = { name: "제품이 그린 장면", render: () => <ProductPreview /> };

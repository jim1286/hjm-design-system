import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { SceneBackdrop, type SceneBackdropName, type SceneBackdropStrength } from "@hjmds/react-native/scene-backdrop";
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

const meta = { title: "배포/컴포넌트/시각 효과/움직이는 장면", component: Preview, args: { strength: "soft" } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "은은하게" };
export const Strong: Story = { name: "또렷하게", args: { strength: "strong" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

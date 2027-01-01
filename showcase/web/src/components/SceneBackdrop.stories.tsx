import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SceneBackdrop, type SceneClock } from "@hjmds/react/scene-backdrop";
import { Button } from "@hjmds/react/actions";
import { Text } from "@hjmds/react/layout";

/** Example only: a product brings its own picture. */
function Hills({ time, size, far }: SceneClock & Readonly<{ far: boolean }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => time.onChange((seconds) => {
    const pen = canvas.current?.getContext("2d");
    if (!pen) return;
    pen.fillStyle = far ? "#dcecff" : "#e4f6e8";
    pen.fillRect(0, 0, size.width, size.height);
    for (const layer of [0, 1, 2]) {
      pen.fillStyle = far ? `rgb(49 130 246 / ${0.12 + layer * 0.08})` : `rgb(3 178 108 / ${0.12 + layer * 0.08})`;
      pen.beginPath();
      pen.moveTo(0, size.height);
      for (let x = 0; x < size.width + 8; x += 8) pen.lineTo(x, size.height * (0.6 + layer * 0.1) + 14 * Math.sin(x * 0.012 + seconds * (0.2 + layer * 0.1) + layer * 2));
      pen.lineTo(size.width + 8, size.height);
      pen.fill();
    }
  }), [far, size, time]);
  return <canvas ref={canvas} width={size.width} height={size.height} style={{ display: "block" }} />;
}

function Preview() {
  const [far, setFar] = useState(false);
  const [paused, setPaused] = useState(false);
  return <SceneBackdrop sceneKey={far ? "far" : "near"} paused={paused} frameIntervalMs={50} accessibilityLabel={far ? "푸른 능선" : "초록 능선"}
    renderScene={(clock) => <Hills {...clock} far={far} />}>
    <div style={{ minHeight: 420, padding: 16, display: "flex", gap: 12, alignItems: "start", flexWrap: "wrap" }}>
      <Text>장면은 제품이 그리고 시계와 멈춤은 HJM이 맡아요.</Text>
      <Button onClick={() => setFar(!far)}>다른 쪽 보기</Button>
      <Button tone="secondary" onClick={() => setPaused(!paused)}>{paused ? "다시 움직이기" : "멈추기"}</Button>
    </div>
  </SceneBackdrop>;
}

const meta = { title: "배포/컴포넌트/시각 효과/움직이는 장면", component: Preview, parameters: { hjm: { optionalEntry: "scene-backdrop" } } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const ProductScene: Story = { name: "제품이 그린 장면" };

import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FlapText, type FlapTextAppearance } from "@hjmds/react/flap-text";
import { Button } from "@hjmds/react/actions";

const times = ["07:45", "07:46", "08:10", "10:00"];

function Preview({ appearance }: Readonly<{ appearance?: FlapTextAppearance }>) {
  const [turn, setTurn] = useState(0);
  const time = times[turn % times.length]!;
  const board = appearance ? { appearance } : {};
  return <div style={{ display: "grid", gap: 20, justifyItems: "start" }}>
    <FlapText value={time} size="large" accessibilityLabel={`출발 ${time}`} {...board} />
    <FlapText value={`${turn % 10}:2`} size="medium" accessibilityLabel={`${turn % 10} 대 2`} {...board} />
    <FlapText value={turn % 2 ? "OZ102" : "KE017"} length={7} size="tiny" {...board} />
    <Button onClick={() => setTurn(turn + 1)}>다음 값</Button>
  </div>;
}

const meta = { title: "배포/컴포넌트/글자와 아이콘/넘어가는 글자판", component: Preview, parameters: { hjm: { optionalEntry: "flap-text" } } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const ProductColors: Story = { name: "제품 색", args: { appearance: { ink: "#ffe7b3", leaf: "#070c1c", leafUpper: "#121b36", hinge: "#000000", edge: "#2a3350" } } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

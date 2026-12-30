import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { PatternBoard, type PatternBoardColor, type PatternBoardLabels } from "@hjmds/react-native/pattern-board";
import { Button } from "@hjmds/react-native/actions";
import { SegmentedControl } from "@hjmds/react-native/inputs";
import { Stack, Text } from "@hjmds/react-native/primitives";

const colors: readonly PatternBoardColor[] = [
  { id: "red", color: "#d94f4f", symbol: "빨" }, { id: "white", color: "#fffdf7", symbol: "흰" }, { id: "green", color: "#3f8f5b", symbol: "초" }, { id: "sky", color: "category1", symbol: "하" },
];
const names: Readonly<Record<string, string>> = { red: "빨강", white: "흰색", green: "초록", sky: "하늘" };
const labels: PatternBoardLabels = {
  cell: ({ column, row, color, current }) => `${row + 1}행 ${column + 1}열, ${color ? names[color.id] : "빈칸"}${current ? ", 지금 줄" : ""}`,
  window: ({ column, row, columns, rows }) => `도안 전체, 크게 보는 곳은 ${row + 1}~${row + rows}행 ${column + 1}~${column + columns}열`,
  up: "위로", down: "아래로", left: "왼쪽으로", right: "오른쪽으로",
};
/** Zigzag stripes with empty cells between them: every color, long runs and short ones. */
const zigzag = (columns: number, rows: number) => Array.from({ length: columns * rows }, (_, index) => {
  const column = index % columns, row = Math.floor(index / columns);
  return ["red", "red", "white", "green", null, "sky"][Math.floor((row + Math.abs((column % 8) - 4)) / 2) % 6] ?? null;
});

/** In a scroll view on purpose: painting and moving the window must not scroll the page. */
function PaintPreview({ columns = 40, rows = 40 }: Readonly<{ columns?: number; rows?: number }>) {
  const [cells, setCells] = useState<readonly (string | null)[]>(() => zigzag(columns, rows));
  const [paint, setPaint] = useState("red");
  return <ScrollView><Stack gap="md">
    <PatternBoard label="비즈 도안" columns={columns} rows={rows} cells={cells} colors={colors} labels={labels} paint={paint === "empty" ? null : paint}
      onPaint={(indexes, color) => setCells((now) => { const next = [...now]; for (const index of indexes) next[index] = color; return next; })} />
    <SegmentedControl label="칠할 색" value={paint} onValueChange={setPaint} items={[...colors.map(({ id }) => ({ value: id, label: names[id]! })), { value: "empty", label: "지우개" }]} />
    <Text>{`채운 칸 ${cells.filter((cell) => cell !== null).length}개`}</Text>
  </Stack></ScrollView>;
}

const chart = zigzag(24, 30);
function FollowPreview() {
  const [row, setRow] = useState(11);
  return <ScrollView><Stack gap="md">
    <Text variant="title">{`${row + 1}번째 줄`}</Text>
    <PatternBoard label="코바늘 배색 도안" columns={24} rows={30} cells={chart} colors={colors} labels={labels} currentRow={row} />
    <Button disabled={row === 29} onPress={() => setRow(row + 1)}>다음 줄</Button>
    <Button tone="secondary" disabled={row === 0} onPress={() => setRow(row - 1)}>앞 줄</Button>
  </Stack></ScrollView>;
}

const meta = { title: "배포/컴포넌트/입력/도안 판", component: PaintPreview } satisfies Meta<typeof PaintPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Follow: Story = { name: "줄 따라가기", render: () => <FollowPreview /> };
export const Small: Story = { name: "작은 도안", args: { columns: 8, rows: 6 } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

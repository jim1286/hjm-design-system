import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView, View } from "react-native";
import { Star } from "lucide-react-native";
import { PieceBoard, pieceBoardCells, type PieceBoardCell, type PieceBoardPiece, type PieceBoardProps } from "@hjmds/react-native/piece-board";
import { Button } from "@hjmds/react-native/actions";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";

const labels: PieceBoardProps["labels"] = {
  position: (at) => `${at.row + 1}행 ${at.column + 1}열`, tray: "받침", blocked: "놓을 수 없음", place: "놓기", cancel: "취소", up: "위로", down: "아래로", left: "왼쪽으로", right: "오른쪽으로",
};

const side = 8;
const blocks: readonly PieceBoardPiece[] = [
  { id: "corner", accessibilityLabel: "ㄴ자 블록", at: null, shape: ["#.", "#.", "##"], tone: "category1" },
  { id: "bar", accessibilityLabel: "네 칸 막대", at: null, shape: ["####"], tone: "category2" },
  { id: "square", accessibilityLabel: "네모 블록", at: null, shape: ["##", "##"], tone: "category3" },
];
const start: readonly PieceBoardCell[] = [0, 1, 2, 3].map((column) => ({ column, row: 7, tone: "neutral" as const }));
function clearLines(cells: readonly PieceBoardCell[]) {
  const full = Array.from({ length: side }, (_, row) => row).filter((row) => cells.filter((cell) => cell.row === row).length === side);
  return { cells: cells.filter((cell) => !full.includes(cell.row)), lines: full.length };
}
/** Text follows the board on purpose: a drag must not scroll the page, and a leaving piece must not move what is below. */
function BlocksPreview() {
  const [filled, setFilled] = useState(start);
  const [waiting, setWaiting] = useState(blocks);
  const [lines, setLines] = useState(0);
  return <ScrollView><Stack gap="md">
    <Text>블록을 끌어 놓아 가로줄을 채워 보세요.</Text>
    <PieceBoard label={`블록 판, 지운 줄 ${lines}개`} columns={side} rows={side} traySlots={3} pieces={waiting} filled={filled} labels={labels}
      onMove={(id, at) => {
        const block = waiting.find((piece) => piece.id === id);
        if (!block) return;
        const next = clearLines([...filled, ...pieceBoardCells(block, at).map((cell) => ({ ...cell, tone: block.tone ?? "brand" as const }))]);
        const left = waiting.filter((piece) => piece.id !== id);
        setFilled(next.cells);
        setLines(lines + next.lines);
        setWaiting(left.length > 0 ? left : blocks);
      }} />
    <Button tone="secondary" onPress={() => { setFilled(start); setWaiting(blocks); setLines(0); }}>처음부터</Button>
  </Stack></ScrollView>;
}

const cars: readonly PieceBoardPiece[] = [
  { id: "mine", accessibilityLabel: "내 차", at: { column: 0, row: 2 }, width: 2, axis: "x", tone: "brand" },
  { id: "truck", accessibilityLabel: "세로 트럭", at: { column: 3, row: 0 }, height: 3, axis: "y", tone: "category2", text: "1" },
  { id: "taxi", accessibilityLabel: "가로 택시", at: { column: 1, row: 4 }, width: 2, axis: "x", tone: "category3", text: "2" },
  { id: "van", accessibilityLabel: "세로 승합차", at: { column: 5, row: 3 }, height: 2, axis: "y", tone: "category4", text: "3" },
];
const useMoved = (first: readonly PieceBoardPiece[]) => {
  const [pieces, setPieces] = useState(first);
  return { pieces, setPieces, onMove: ((id, at) => setPieces((current) => current.map((piece) => (piece.id === id ? { ...piece, at } : piece)))) satisfies PieceBoardProps["onMove"] };
};
function CarsPreview() {
  const { pieces, onMove } = useMoved(cars);
  const out = pieces.some((piece) => piece.id === "mine" && piece.at?.column === 4);
  return <ScrollView><Stack gap="md">
    <Text>{out ? "내 차가 나왔어요." : "별이 그려진 차를 오른쪽 끝까지 옮겨 보세요."}</Text>
    <PieceBoard label="차 빼기 판" columns={6} rows={6} pieces={pieces} marked={[{ column: 5, row: 2, text: "출구" }]} labels={labels} onMove={onMove}
      renderPiece={(piece, appearance) => (piece.id === "mine" ? <Star {...appearance} /> : null)} />
  </Stack></ScrollView>;
}

const players: readonly PieceBoardPiece[] = ([["1", 11, 29], ["4", 6, 23], ["5", 15, 23], ["8", 11, 17], ["7", 4, 11], ["9", 11, 7], ["11", 18, 11]] as const)
  .map(([text, column, row]) => ({ id: text, accessibilityLabel: `${text}번 선수`, at: { column, row }, width: 3, height: 3, round: true, text, tone: text === "1" ? "category4" as const : "brand" as const }));
function PitchLines() {
  const { palette } = useHjmNativeTheme();
  const line = { borderColor: palette.theme.border, borderWidth: 1 };
  return <View style={{ flex: 1 }}>
    <View style={[line, { position: "absolute", top: "50%", left: 0, right: 0 }]} />
    <View style={[line, { position: "absolute", top: 0, left: "25%", right: "25%", height: "14%" }]} />
    <View style={[line, { position: "absolute", bottom: 0, left: "25%", right: "25%", height: "14%" }]} />
  </View>;
}
function FormationPreview() {
  const { pieces, setPieces, onMove } = useMoved(players);
  return <ScrollView><Stack gap="md">
    <PieceBoard label="작전판" columns={24} rows={32} surface="plain" allowOverlap pieces={pieces} labels={labels} onMove={onMove}
      onRemove={(id) => setPieces((current) => current.map((piece) => (piece.id === id ? { ...piece, at: null } : piece)))}><PitchLines /></PieceBoard>
  </Stack></ScrollView>;
}

const meta = { title: "배포/컴포넌트/입력/조각 판", component: BlocksPreview } satisfies Meta<typeof BlocksPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Cars: Story = { name: "차 빼기", render: () => <CarsPreview /> };
export const Formation: Story = { name: "작전판", render: () => <FormationPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

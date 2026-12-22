import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { Delete } from "lucide-react-native";
import { CellGrid, type CellGridCell, type CellGridProps, type CellGridTone } from "@hjmds/react-native/cell-grid";
import { Button } from "@hjmds/react-native/actions";
import { Stack, Text } from "@hjmds/react-native/primitives";

const board = Array.from({ length: 16 }, (_, index) => index);
const tones: readonly CellGridTone[] = ["neutral", "quiet", "muted", "brand", "success", "warning", "danger", "category1", "category2", "category3", "category4", "category5", "category6", "category7", "category8"];
const toneCells: readonly CellGridCell[] = tones.map((tone, index) => ({ id: tone, accessibilityLabel: tone, text: String(index + 1), tone }));

/** Text follows the grid on purpose: the board must already hold its height in the first frame, not push the text down. */
function BoardPreview() {
  const [found, setFound] = useState<readonly number[]>([1, 6]);
  const [last, setLast] = useState<string>();
  return <ScrollView><Stack gap="md">
    <Text>같은 그림을 찾아 칸을 뒤집어 보세요.</Text>
    <CellGrid label="뒤집기 판" columns={4}
      cells={board.map(index => ({ id: `cell-${index}`, accessibilityLabel: `${Math.floor(index / 4) + 1}행 ${index % 4 + 1}열`,
        ...(found.includes(index) ? { text: String(index + 1), tone: "success" as const } : {}), selected: last === `cell-${index}` }))}
      onCellPress={(id, index) => { setLast(id); setFound(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index]); }} />
    <Text tone="muted">{`${found.length}칸을 뒤집었어요.`}</Text>
    <Button tone="secondary" onPress={() => { setFound([]); setLast(undefined); }}>처음부터</Button>
  </Stack></ScrollView>;
}

const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "00", "0", "back"];
const renderKey: NonNullable<CellGridProps["renderCell"]> = (cell, _index, appearance) => cell.id === "back" ? <Delete {...appearance} /> : null;
function KeypadPreview() {
  const [amount, setAmount] = useState("");
  return <ScrollView><Stack gap="md">
    <Text variant="titleLarge" align="center" numeric="tabular">{`${Number(amount || 0).toLocaleString("ko-KR")}원`}</Text>
    <CellGrid variant="keypad" label="금액 숫자판" columns={3} renderCell={renderKey}
      cells={keys.map(key => key === "back" ? { id: key, accessibilityLabel: "지우기", tone: "quiet" as const, disabled: amount === "" } : { id: key, accessibilityLabel: key, text: key })}
      onCellPress={id => setAmount(current => id === "back" ? current.slice(0, -1) : `${current}${id}`.replace(/^0+/, "").slice(0, 9))} />
  </Stack></ScrollView>;
}

const meta = { title: "배포/컴포넌트/입력/칸 격자", component: BoardPreview } satisfies Meta<typeof BoardPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Keypad: Story = { name: "숫자판", render: () => <KeypadPreview /> };
export const Tones: Story = { name: "칸 색", render: () => <CellGrid label="칸 색 견본" columns={5} cells={toneCells} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

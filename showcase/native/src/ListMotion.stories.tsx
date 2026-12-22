import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ArrowUp, X } from "lucide-react-native";
import { useHjmNativeTheme } from "@hjmds/react-native";
import { Button, IconButton } from "@hjmds/react-native/actions";
import { List, ListRow } from "@hjmds/react-native/data-display";
import { ListMotion, ListMotionRow } from "@hjmds/react-native/list-motion";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { listMotionExample as copy } from "../../shared/redesign-parts";

function ListMotionPreview() {
  const { colors } = useHjmNativeTheme();
  const [rows, setRows] = useState<readonly Readonly<{ id: string; name: string }>[]>(copy.rows);
  const [added, setAdded] = useState(0);
  const up = (index: number) => setRows(current => { const next = [...current]; next.splice(index - 1, 0, ...next.splice(index, 1)); return next; });
  const add = () => { setRows(current => [...current.slice(0, 1), { id: `added-${added}`, name: copy.addedNames[added % copy.addedNames.length]! }, ...current.slice(1)]); setAdded(added + 1); };
  return <Stack gap="md">
    <ListMotion ids={rows.map(row => row.id)}>
      <List label={copy.label}>{rows.map((row, index) => <ListMotionRow key={row.id} id={row.id}>
        <ListRow title={row.name} trailingAction={<Stack axis="inline" gap="xs">
          <IconButton label={`${row.name} ${copy.upLabel}`} tone="ghost" disabled={index === 0} onPress={() => up(index)}><ArrowUp size={20} color={colors.textMuted} /></IconButton>
          <IconButton label={`${row.name} ${copy.removeLabel}`} tone="ghost" edge="end" onPress={() => setRows(current => current.filter(item => item.id !== row.id))}><X size={20} color={colors.textMuted} /></IconButton>
        </Stack>} />
      </ListMotionRow>)}</List>
    </ListMotion>
    <Text tone="muted">{copy.after}</Text>
    <Button tone="secondary" onPress={add}>{copy.addLabel}</Button>
  </Stack>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/짧은 목록 움직임", component: ListMotionPreview } satisfies Meta<typeof ListMotionPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };

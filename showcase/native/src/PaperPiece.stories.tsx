import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Button } from "@hjmds/react-native/actions";
import { ContentTransition } from "@hjmds/react-native/content-transition";
import { PaperPiece } from "@hjmds/react-native/paper-piece";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { paperPieceExample as copy } from "../../shared/paper-piece";

function PaperPreview() {
  const [torn, setTorn] = useState(false);
  const [tears, setTears] = useState(0);
  const [stamps, setStamps] = useState(0);
  const [landed, setLanded] = useState(0);
  const print = <><Text variant="title">{copy.title}</Text><Text>{copy.detail}</Text></>;
  return <Stack gap="lg">
    <PaperPiece shape="ticket" head={<Text variant="label">{copy.head}</Text>} stub={<Text variant="caption">{copy.stub}</Text>}
      stubAction={<Button size="small" tone="secondary">{copy.more}</Button>} onActivate={() => undefined} label={copy.open}>{print}</PaperPiece>
    <PaperPiece shape="ticket" tear="vertical" torn={torn} onTorn={() => setTears((now) => now + 1)} stub={<Text variant="caption">{copy.stub}</Text>}
      layoutStyle={{ marginEnd: 32 }}>{print}</PaperPiece>
    <Button onPress={() => setTorn((now) => !now)}>{torn ? copy.join : copy.tear}</Button>
    <Text>{copy.torn(tears)}</Text>
    <PaperPiece shape="stamp">{print}</PaperPiece>
    <PaperPiece shape="receipt">{print}</PaperPiece>
    {stamps === 0 ? null : <ContentTransition stateKey={String(stamps)} preset="stamp" enterOnMount onLand={() => setLanded((now) => now + 1)}><Text variant="title">{copy.stamped}</Text></ContentTransition>}
    <Button onPress={() => setStamps((now) => now + 1)}>{copy.stamp}</Button>
    <Text>{copy.landed(landed)}</Text>
  </Stack>;
}

const meta = { title: "배포/컴포넌트/시각 효과/종이 조각", component: PaperPreview } satisfies Meta<typeof PaperPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", globals: { direction: "rtl" } };

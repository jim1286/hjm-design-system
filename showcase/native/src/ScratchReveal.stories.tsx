import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { ScratchReveal, type ScratchRevealTone } from "@hjmds/react-native/scratch-reveal";
import { Button } from "@hjmds/react-native/actions";
import { Surface, Stack, Text } from "@hjmds/react-native/primitives";

const prizes = ["아이스크림 한 개", "설거지 하루 쉬기", "다음 기회에"];
/** Text follows on purpose: rubbing must not scroll the page. */
function ScratchPreview({ tone }: Readonly<{ tone?: ScratchRevealTone }>) {
  const [round, setRound] = useState(0);
  const [revealed, setRevealed] = useState(false);
  return <ScrollView><Stack gap="md">
    <ScratchReveal label="여기를 긁어 보세요" accessibilityHint="두 번 탭하면 열려요" revealed={revealed} onReveal={() => setRevealed(true)} {...(tone ? { tone } : {})}>
      <Surface tone="accent" elevation="none" padding="xl"><Stack gap="sm"><Text variant="label">오늘의 결과</Text><Text variant="heading">{prizes[round % prizes.length]}</Text><Text>내일 또 긁을 수 있어요.</Text></Stack></Surface>
    </ScratchReveal>
    <Text>{revealed ? "덮개가 열렸어요." : "절반을 긁으면 열려요."}</Text>
    <Button tone="secondary" disabled={!revealed} onPress={() => { setRevealed(false); setRound(round + 1); }}>새 카드</Button>
  </Stack></ScrollView>;
}

const meta = { title: "배포/컴포넌트/입력/긁어서 보기", component: ScratchPreview } satisfies Meta<typeof ScratchPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Soft: Story = { name: "옅은 덮개", args: { tone: "soft" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

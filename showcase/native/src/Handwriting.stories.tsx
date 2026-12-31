import type { Meta, StoryObj } from "@storybook/react-native";
import { useFonts } from "expo-font";
import { Handwriting, hjmHandwritingFonts } from "@hjmds/react-native/handwriting";
import { Stack, Text } from "@hjmds/react-native/primitives";

function Preview() {
  const [ready] = useFonts(hjmHandwritingFonts);
  return <Stack gap="md">
    <Text variant="label" tone="muted">3월 14일 토요일</Text>
    <Handwriting ready={ready} size="title">산책한 날</Handwriting>
    <Handwriting ready={ready}>오늘은 바람이 좋아서 조금 걸었다. 돌아오는 길에 따뜻한 빵을 하나 샀다.</Handwriting>
  </Stack>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/손글씨", component: Preview } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "일기 한 줄" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

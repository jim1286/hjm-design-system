import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { MarqueeText } from "@hjmds/react-native/marquee-text";

function Preview({ text, paused = false }: Readonly<{ text: string; paused?: boolean }>) {
  return <ScrollView><MarqueeText variant="title" paused={paused}>{text}</MarqueeText></ScrollView>;
}

const long = "이번 주 토요일 오후 두 시에 정기 모임이 있어요 늦지 않게 와 주세요";
const meta = { title: "배포/컴포넌트/글자와 아이콘/흐르는 글", component: Preview, args: { text: long } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Short: Story = { name: "칸에 들어가는 글", args: { text: "짧은 공지" } };
export const Paused: Story = { name: "멈춤", args: { paused: true } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };

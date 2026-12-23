import type { Meta, StoryObj } from "@storybook/react-native";
import { ApplyOrDiscardSelection } from "./interaction-flow-previews";
const meta = { title: "배포/구성/선택과 필터/선택 후 적용·취소", component: ApplyOrDiscardSelection, parameters: { hjm: { edgeToEdge: true } } } satisfies Meta<typeof ApplyOrDiscardSelection>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

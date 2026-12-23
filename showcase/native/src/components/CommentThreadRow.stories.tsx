import type { Meta, StoryObj } from "@storybook/react-native";
import { CommentRowMediaPreview, NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/데이터 표시/댓글 행", component: NativeComponentPreview, args: { componentId: "comment-thread-row", variant: "default" }, parameters: { hjm: { componentIds: ["comment-thread-row"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
export const TimeBelow: Story = { name: "사진 아래에 시각", render: () => <CommentRowMediaPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

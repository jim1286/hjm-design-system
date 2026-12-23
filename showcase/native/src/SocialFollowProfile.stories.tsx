import type { Meta, StoryObj } from "@storybook/react-native";
import { FollowProfilePreview } from "./social-compositions-preview";
const meta = {  title: "배포/구성/정보 표시/팔로우 프로필", component: FollowProfilePreview, parameters: { hjm: { edgeToEdge: true } } } satisfies Meta<typeof FollowProfilePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

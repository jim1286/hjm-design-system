import { NotificationInboxPreview } from "../notification-inbox-preview";
import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/데이터 표시/알림 미리보기 행", component: NativeComponentPreview, args: { componentId: "notification-row", variant: "default" }, parameters: { hjm: { componentIds: ["notification-row"], edgeToEdge: true }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본", render: () => <NotificationInboxPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" }, render: () => <NotificationInboxPreview /> };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

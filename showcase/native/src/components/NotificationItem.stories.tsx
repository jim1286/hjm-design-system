import { notificationGutter } from "../notification-gutter";
import { Heart, MessageCircle } from "lucide-react-native";
import { Avatar } from "@hjmds/react-native/data-display";
import { View } from "react-native";
import { NotificationItem } from "@hjmds/react-native/screens";
import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/데이터 표시/알림 목록 항목", component: NativeComponentPreview, args: { componentId: "notification-item", variant: "default" }, parameters: { hjm: { componentIds: ["notification-item"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
// The ground says unread; `statusLabel` and `unreadLabel` are heard, not drawn (2027-01-01).
export const Unread: Story = { name: "안 읽음 · 종류 배지", render: () => <View style={notificationGutter}>
  <NotificationItem read={false} unreadLabel="읽지 않음" statusLabel="댓글" timestamp="3분 전" actorName="민지" title="민지님이 댓글을 남겼어요" description="좋은 사진이에요" onPress={() => {}}
    leading={<Avatar name="민지" size="medium" decorative />} avatarBadge={{ render: props => <MessageCircle {...props} fill={props.color} /> }} />
  <NotificationItem read unreadLabel="읽지 않음" statusLabel="좋아요" timestamp="어제" actorName="하늘" title="하늘님이 좋아해요" onPress={() => {}}
    leading={<Avatar name="하늘" size="medium" decorative />} avatarBadge={{ tone: "danger", render: props => <Heart {...props} fill={props.color} /> }} />
</View> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

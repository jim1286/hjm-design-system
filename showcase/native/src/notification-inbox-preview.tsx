import { AtSign, Heart, MessageCircle, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { spacing } from "@hjmds/design-contracts/foundations";
import { Button } from "@hjmds/react-native/actions";
import { Avatar } from "@hjmds/react-native/data-display";
import { Section, Stack } from "@hjmds/react-native/primitives";
import { NotificationInboxScreen, NotificationRow, type NotificationRowProps } from "@hjmds/react-native/screens";
import { MemberProfilePreview } from "./member-profile-preview";

// The product picks the glyph and the tone; the row draws the disc, its size and its ring. A like is the red LikeButton draws.
const kinds = {
  reply: { render: props => <MessageCircle {...props} fill={props.color} /> },
  like: { tone: "danger", render: props => <Heart {...props} fill={props.color} /> },
  follow: { tone: "info", render: props => <UserPlus {...props} /> },
  mention: { render: props => <AtSign {...props} /> },
} as const satisfies Record<string, NotificationRowProps["avatarBadge"]>;
type Entry = Readonly<{ id: string; kind: keyof typeof kinds; name: string; text: string; time: string; detail?: string; day: "오늘" | "이번 주"; unread: boolean }>;
const entries: readonly Entry[] = [
  { id: "reply", kind: "reply", name: "서연", text: "서연님이 회원님의 댓글에 답글을 남겼어요", detail: "저도 그 산책길 좋아해요. 다음에 같이 걸어요!", time: "5분 전", day: "오늘", unread: true },
  { id: "like", kind: "like", name: "민준", text: "민준님이 회원님의 글을 좋아해요", time: "28분 전", day: "오늘", unread: true },
  { id: "follow", kind: "follow", name: "지우", text: "지우님이 회원님을 팔로우해요", time: "3시간 전", day: "오늘", unread: true },
  { id: "mention", kind: "mention", name: "하늘", text: "하늘님이 주말 오후에 걸었던 강변 산책길과 새로 생긴 작은 찻집 이야기를 나누다가 회원님을 언급했어요", time: "2일 전", day: "이번 주", unread: false },
];

/** A realistic inbox: day sections, one reply with its text, a like, a follow that can be answered in place, and a read row. */
export function NotificationInboxPreview() {
  const [member, setMember] = useState<string | null>(null);
  const [read, setRead] = useState<readonly string[]>([]);
  const [following, setFollowing] = useState(false);
  if (member) return <MemberProfilePreview name={member} avatar={<Avatar name={member} size="large" decorative />} backLabel="알림으로 돌아가기" onBack={() => setMember(null)} />;
  return <NotificationInboxScreen title="알림" rowPresentation="preview">
    <Stack gap="xl">{(["오늘", "이번 주"] as const).map(day => <Section key={day} title={day} headerStyle={{ marginHorizontal: spacing.md }}>
      <View>{entries.filter(entry => entry.day === day).map(entry => <NotificationRow key={entry.id} actorName={entry.name} preview={entry.text} metadata={entry.time} {...(entry.detail ? { detail: entry.detail } : {})}
        avatar={<Avatar name={entry.name} size="touch" decorative />} avatarAction={{ label: `${entry.name} 프로필 보기`, onPress: () => setMember(entry.name) }} avatarBadge={kinds[entry.kind]}
        unread={entry.unread && !read.includes(entry.id)} unreadLabel="읽지 않음"
        action={{ label: [entry.text, entry.detail, entry.time].filter(Boolean).join(". "), onActivate: () => setRead(ids => [...ids, entry.id]) }}
        {...(entry.kind === "follow" ? { trailing: <Button size="small" tone={following ? "secondary" : "primary"} onPress={() => setFollowing(value => !value)}>{following ? "팔로잉" : "팔로우"}</Button> } : {})} />)}</View>
    </Section>)}</Stack>
  </NotificationInboxScreen>;
}

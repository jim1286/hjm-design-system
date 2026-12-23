import { ChatPhoto } from "./chat-photo.js";
import { ChatTimeline, type ChatTimelineHandle } from "./chat-timeline.js";
import { MemberProfilePreview } from "./member-profile-preview.js";
import riverPhoto from "../../../shared/photos/river.jpg";
import { useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Text } from "@hjmds/react/layout";
import { Avatar } from "@hjmds/react/display";
import { ChatDateSeparator, ChatMessage, ChatScreen, MessageComposer, TypingIndicator } from "@hjmds/react/screens";
import { resolveChatMessageGroups } from "@hjmds/design-contracts/screen-patterns";

// 2026-10-16 group-room example: several members, one avatar/name per run, quote, photo and hold menu.
// Neutral landscape crops stand in for member photos so no real person is depicted.
// 2026-10-18: the day row, the typing row, the reaction summary (opens the hold menu) and a danger-toned delete on
// own messages are HJM pieces, so this room shows them instead of product captions and status tags.
const photo = (id: string) => `https://images.unsplash.com/${id}?w=96&h=96&fit=crop`;
const members: Record<string, { name: string; photo: string }> = {
  seoyeon: { name: "서연", photo: photo("photo-1472396961693-142e6e269027") },
  minjun: { name: "민준", photo: photo("photo-1501785888041-af3ef285b470") },
  jiwoo: { name: "지우", photo: photo("photo-1441974231531-c6227db76b6e") },
};
type GroupMessage = { id: string; authorId: string; timestamp: string; text: string; photos?: number; replyTo?: { author: string; text: string } };
const initial: GroupMessage[] = [
  { id: "g1", authorId: "seoyeon", timestamp: "오후 3:01", text: "토요일 산책 모임 몇 시가 좋아요?" },
  { id: "g2", authorId: "seoyeon", timestamp: "오후 3:01", text: "공원 입구에서 만나요" },
  { id: "g3", authorId: "minjun", timestamp: "오후 3:02", text: "저는 2시 괜찮아요" },
  { id: "g4", authorId: "jiwoo", timestamp: "오후 3:02", text: "", photos: 1 },
  { id: "g5", authorId: "jiwoo", timestamp: "오후 3:02", text: "지난주에 찍은 길이에요" },
  { id: "g6", authorId: "me", timestamp: "오후 3:04", text: "2시 좋아요!", replyTo: { author: "민준", text: "저는 2시 괜찮아요" } },
  { id: "g7", authorId: "me", timestamp: "오후 3:04", text: "간식은 제가 챙길게요" },
];
const emoji: Record<string, string> = { heart: "❤️", laugh: "😂", wow: "😮", sad: "😢", thumbs: "👍" };

export function GroupChatPreview({ pane = false }: { pane?: boolean } = {}) {
  const [memberId, setMemberId] = useState<string | null>(null);
  const [messages, setMessages] = useState(initial);
  const [failedPhotos, setFailedPhotos] = useState<readonly string[]>([]);
  const [draft, setDraft] = useState("");
  const [replyTarget, setReplyTarget] = useState<GroupMessage | null>(null);
  const [reactions, setReactions] = useState<Record<string, string | null>>({});
  const [status, setStatus] = useState("");
  const [typing, setTyping] = useState(true);
  const timeline = useRef<ChatTimelineHandle>(null);
  const positions = resolveChatMessageGroups(messages);
  const nameOf = (message: GroupMessage) => message.authorId === "me" ? "나" : members[message.authorId]!.name;
  const send = (value: string) => {
    setMessages(current => [...current, { id: `sent-${current.length}`, authorId: "me", timestamp: "지금", text: value, ...(replyTarget ? { replyTo: { author: nameOf(replyTarget), text: replyTarget.text || "사진" } } : {}) }]);
    setDraft(""); setReplyTarget(null); setTyping(false); timeline.current?.scrollToLatest();
  };
  const summaryOf = (id: string) => { const value = reactions[id]; return value ? { summary: { label: `반응 ${emoji[value]} 1개. 반응 메뉴 열기`, items: [{ id: value, emoji: emoji[value]!, count: 1 }] } } : {}; };
  if (memberId) { const member = members[memberId]!; return <MemberProfilePreview backLabel="대화로 돌아가기" name={member.name} avatar={<Avatar name={member.name} size="large" decorative src={member.photo}/>} onBack={()=>setMemberId(null)}/>; }
  return <div style={{ height: pane ? "100%" : 720 }}>
    <ChatScreen title="산책 모임" as="section" titleBadge={<Text tone="muted">4</Text>} {...(pane ? {} : { exit: { kind: "back" as const, label: "뒤로", onClick: () => setStatus("목록으로 돌아가요.") } })}
      avatar={<Avatar name="산책 모임" size="small" src={members.seoyeon!.photo} alt="" />}
      notice={status ? <Text tone="muted">{status}</Text> : null}
      composer={<MessageComposer value={draft} onValueChange={setDraft} label="메시지 보내기" sendLabel="전송" onSend={send} sendPresentation="circle" sendIcon={<ArrowUp size={20} strokeWidth={2} color="var(--hjm-color-on-primary)" />}
        {...(replyTarget ? { replyTo: { author: `${nameOf(replyTarget)}에게 답장`, excerpt: replyTarget.text || "사진", cancelLabel: "답장 취소", onCancel: () => setReplyTarget(null) } } : {})} />}>
      <ChatTimeline ref={timeline}><ChatDateSeparator label="10월 18일 토요일" dateTime="2026-10-18" />{messages.map(message => {
        const member = members[message.authorId];
        return <ChatMessage key={message.id} direction={member ? "incoming" : "outgoing"} author={member?.name ?? "나"} timestamp={message.timestamp} groupPosition={positions.get(message.id) ?? "single"}
          {...(member ? { avatar: <Avatar name={member.name} size="small" src={member.photo} alt="" />, avatarAction: {label: `${member.name} 프로필 보기`, onPress: () => setMemberId(message.authorId)} } : {})}
          replyAction={{ label: "답장", onPress: () => setReplyTarget(message) }}
          {...(message.replyTo ? { replyQuote: { title: `${message.replyTo.author}에게 답장`, excerpt: message.replyTo.text } } : {})}
          {...(message.photos ? { media: Array.from({ length: message.photos }, (_, index) => { const id = `${message.id}-${index}`; return { id, label: failedPhotos.includes(id) ? "산책길 사진, 불러오지 못했어요" : "산책길 사진", aspectRatio: 4 / 3, preview: <ChatPhoto src={riverPhoto} onFail={() => setFailedPhotos(ids => [...ids, id])} /> }; }) } : {})}
          reactions={{ label: "메시지에 반응", closeLabel: "닫기", value: reactions[message.id] ?? null, onValueChange: value => setReactions(current => ({ ...current, [message.id]: value })),
            options: Object.entries(emoji).map(([id, value]) => ({ id, emoji: value, label: id })),
            ...summaryOf(message.id),
            ...(member ? { reportAction: { label: "신고", onPress: () => setStatus(`${member.name}님의 메시지 신고를 접수했어요.`) } }
              : { menuActions: [{ id: "delete", label: "삭제", tone: "danger" as const, onPress: () => { setMessages(current => current.filter(item => item.id !== message.id)); setStatus("메시지를 삭제했어요."); } }] }) }}>
          {message.text ? <Text>{message.text}</Text> : null}
        </ChatMessage>;
      })}{typing ? <TypingIndicator label="민준님이 입력 중" avatar={<Avatar name="민준" size="small" src={members.minjun!.photo} alt="" />} /> : null}</ChatTimeline>
    </ChatScreen>
  </div>;
}

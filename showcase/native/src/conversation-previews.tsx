import { MemberProfilePreview } from "./member-profile-preview";
// Item-level conversation compositions: composer, message bubble and notification row.
// The full chat/inbox screens (common-screen-previews) own screen states; these previews
// show the item interactions those screens repeat, so the two stories no longer duplicate.
import { useEffect, useState } from "react";
import { Image, ScrollView, View } from "react-native";
import { ArrowUp, Plus, RefreshCw, Check, Pencil, Trash2 } from "lucide-react-native";
import { spacing, radius } from "@hjmds/design-contracts/foundations";
import { HjmNativeProvider, useHjmNativeTheme } from "@hjmds/react-native/provider";
import { AlertDialog, Dialog } from "@hjmds/react-native/overlays";
import { Button, IconButton } from "@hjmds/react-native/actions";
import { Heading } from "@hjmds/react-native/heading";
import { Container, Stack, Surface, Text } from "@hjmds/react-native/primitives";
import { Avatar } from "@hjmds/react-native/data-display";
import { ChatMessage, MessageComposer, NotificationItem } from "@hjmds/react-native/screens";
import { chatMessageRecipe, resolveChatMessageGroups } from "@hjmds/design-contracts/screen-patterns";
import { compositionBrandFixtures } from "../../shared/composition-brand-fixtures";
import { useDemoAction } from "./action-recovery-previews";
import { StatusText } from "@hjmds/react-native/status-text";
import { PreviewPhoto } from "./reference-screen-parts";
import { PreviewToolButton, PreviewTools } from "./preview-tools";
import { composerCopy, composerEndPendingLabel, composerPreviewNote, type ComposerPurpose } from "../../shared/composer-copy";

// Failure arming is a demo-only tool: it sits in PreviewTools after each composition (SELECTION.md 조립 규칙).
// The product screen owns the outer frame; the preview shows it so the example matches the usage guide.
// The live status sits after the card: an always-mounted empty line inside it padded the Surface.
export type { ComposerPurpose };
type ComposerOptions = { purpose?: ComposerPurpose; initialState?: "idle" | "pending" | "error"; initialPhotos?: number; /** Comments: takes one photo, and its button stays beside send. */ singlePhoto?: boolean };

function ComposerContents({ purpose = "comment", initialState = "idle", initialPhotos = 0, singlePhoto = false }: ComposerOptions) {
  const { colors } = useHjmNativeTheme();
  const copy = composerCopy[purpose];
  const [value, setValue] = useState(initialState === "idle" ? "" : "내용을 확인해 주세요.");
  const [demoPending, setDemoPending] = useState(initialState === "pending");
  const [initialError, setInitialError] = useState(initialState === "error");
  const [reply, setReply] = useState(false);
  // Messages take several photos at once; a comment takes one, only with `singlePhoto`.
  const [photos, setPhotos] = useState<number[]>(() => purpose === "message" ? Array.from({ length: initialPhotos }, (_, index) => index) : []);
  const [sent, setSent] = useState<string[]>([]);
  // Reuse the action contract for duplicate/stale requests instead of a second send state machine.
  const { session, state, request, failureArmed, toggleFailure, busy } = useDemoAction("");
  useEffect(() => () => session.reset(""), [session]);
  const pending = demoPending || busy, error = initialError || state.status === "error";
  const send = async (text: string) => {
    if (pending) return;
    setInitialError(false);
    const outcome = await session.run(() => request(text), { retryable: true });
    // The draft, photos and reply target are cleared only after the server confirms.
    if (outcome.status === "success") { setSent(items => [...items, text || `사진 ${photos.length}장`]); setValue(""); setReply(false); setPhotos([]); }
  };
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact" size="reading"><Stack gap="lg">
    <Surface padding="lg"><Stack gap="md">
      <Heading level="level5">{copy.title}</Heading>
      <MessageComposer label={copy.label} sendLabel={copy.send} value={value} onValueChange={setValue} pending={pending} onSend={send}
        sendIcon={<ArrowUp size={20} color={colors.onPrimary} />} sendPresentation="circle"
        context={error ? <StatusText announceOnMount tone="danger">전송하지 못했어요. 초안은 그대로예요. 다시 전송해 주세요.</StatusText> : null}
        {...(reply ? { replyTo: { author: "서연", excerpt: "오늘 어떤 하루였나요?", cancelLabel: copy.replyCancel, onCancel: () => setReply(false) } } : {})}
        {...(purpose === "message" || singlePhoto ? {
          ...(singlePhoto && photos.length ? {} : { attachmentAction: { persistent: singlePhoto, label: "사진 추가", icon: <Plus size={20} color={colors.text} />, onPress: () => setPhotos(current => [...current, (current.at(-1) ?? -1) + 1]) } }),
          attachments: photos.map((id, index) => ({ id: String(id), removeLabel: `사진 ${index + 1} 삭제`, preview: <PreviewPhoto index={id} square label={`선택한 사진 ${index + 1}`} /> })),
          onRemoveAttachment: (id: string) => setPhotos(current => current.filter(photo => String(photo) !== id)),
        } : {})} />
      {sent.map((text, index) => <Text key={index}>{text}</Text>)}
    </Stack></Surface>
    <StatusText>{sent.length ? `전송한 항목 ${sent.length}개` : ""}</StatusText>
    {/* Reply targeting and leaving the held pending state are demo-only tools, kept after the composition. */}
    <PreviewTools>
      <PreviewToolButton disabled={pending} onPress={() => setReply(true)}>{copy.reply}</PreviewToolButton>
      {demoPending ? <PreviewToolButton onPress={() => setDemoPending(false)}>{composerEndPendingLabel}</PreviewToolButton> : null}
      <PreviewToolButton disabled={pending} selected={failureArmed} onPress={toggleFailure}>다음 전송 실패시키기</PreviewToolButton>
    </PreviewTools>
    <Text variant="caption" tone="muted">{composerPreviewNote}</Text>
  </Stack></Container></ScrollView>;
}

// The same composition receives a palette; no product-specific layout or behavioral fork.
export function ComposerPreview({ brand = "default", ...props }: ComposerOptions & { brand?: "default" | keyof typeof compositionBrandFixtures }) {
  return brand === "default" ? <ComposerContents {...props} /> : <HjmNativeProvider brandPalette={compositionBrandFixtures[brand]}><ComposerContents {...props} /></HjmNativeProvider>;
}

const reactionOptions = [{ id: "heart", emoji: "❤️", label: "좋아요" }, { id: "laugh", emoji: "😂", label: "웃겨요" }, { id: "wow", emoji: "😮", label: "놀라워요" }, { id: "sad", emoji: "😢", label: "슬퍼요" }, { id: "fire", emoji: "🔥", label: "멋져요" }];
// Delivery ids map to copy through a table; the product supplies its own localized receipts.
const deliveryCopy = { failed: "전송 실패", pending: "보내는 중", sent: "전송됨" } as const;

// 2026-10-16 timeline standard: runs break on author or displayed minute (resolveChatMessageGroups).
const groupedMessages = [
  { id: "g1", authorId: "seoyeon", timestamp: "오후 3:01", text: "오늘 공원 갔다 왔어요" },
  { id: "g2", authorId: "seoyeon", timestamp: "오후 3:01", text: "벚꽃이 벌써 다 폈더라고요" },
  { id: "g3", authorId: "seoyeon", timestamp: "오후 3:01", text: "사진 보내 드릴게요" },
  { id: "g4", authorId: "me", timestamp: "오후 3:02", text: "와 부러워요" },
  { id: "g5", authorId: "me", timestamp: "오후 3:02", text: "주말에 같이 가요!" },
  { id: "g6", authorId: "seoyeon", timestamp: "오후 3:04", text: "좋아요" },
];
const groupPositions = resolveChatMessageGroups(groupedMessages);
// Neutral landscape sample: shows photo avatars without depicting a real person.
const SEOYEON_PHOTO = "https://images.unsplash.com/photo-1472396961693-142e6e269027?w=96&h=96&fit=crop";

export function ChatMessagePreview() {
  const [profileOpen, setProfileOpen] = useState(false);
  const { colors } = useHjmNativeTheme();
  const [reaction, setReaction] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(false);
  const [status, setStatus] = useState("말풍선을 길게 눌러 반응을 남겨 보세요.");
  // The failed message starts in error; resending reuses the demo action session (action-session.md).
  const { session, state, request, failureArmed, toggleFailure, busy } = useDemoAction(false);
  useEffect(() => () => session.reset(false), [session]);
  const resend = () => { void session.run(async () => {
    const result = await request(true);
    if (session.getSnapshot().status === "pending") {
      setStatus("메시지를 전송했어요.");
    }
    return result;
  }, { retryable: true }); };
  useEffect(() => { if (!highlight) return; const timer = setTimeout(() => setHighlight(false), 1500); return () => clearTimeout(timer); }, [highlight]);
  const delivered = state.status === "success";
  if (profileOpen) return <MemberProfilePreview name="서연" avatar={<Avatar name="서연" size="large" decorative source={{uri:SEOYEON_PHOTO}}/>} onBack={()=>setProfileOpen(false)}/>;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact"><Stack gap="lg">
    <Heading level="level3">대화 메시지</Heading>
    <Stack gap="lg">
      <View style={{ borderWidth: 2, borderColor: highlight ? colors.primary : "transparent", borderRadius: radius.md }}>
        <ChatMessage avatarAction={{label:"서연 프로필 보기",onPress:()=>setProfileOpen(true)}} direction="incoming" author="서연" timestamp="오후 2:30" avatar={<Avatar name="서연" size={32} decorative source={{ uri: SEOYEON_PHOTO }} />}
          replyAction={{ label: "답장", onPress: () => setStatus("서연님의 메시지에 답장을 준비했어요.") }}
          reactions={{ label: "메시지에 반응", closeLabel: "반응 닫기", value: reaction, onValueChange: setReaction, options: reactionOptions, reportAction: { label: "신고", onPress: () => setStatus("서연님의 메시지 신고를 접수했어요.") },
            // The summary is HJM's pill beside the time; pressing it opens the same hold menu (2026-10-18).
            ...(reaction ? { summary: { label: `반응 ${reactionOptions.find(option => option.id === reaction)?.emoji ?? ""} 1개. 반응 메뉴 열기`, items: [{ id: reaction, emoji: reactionOptions.find(option => option.id === reaction)?.emoji ?? "", count: 1 }] } } : {}) }}>
          <Text>지난번 이야기한 산책길, 가 보셨어요?</Text>
        </ChatMessage>
      </View>
      <ChatMessage direction="outgoing" author="나" timestamp="오후 2:32" deliveryLabel="읽음"
        replyQuote={{ title: "서연에게 답장", excerpt: "지난번 이야기한 산책길, 가 보셨어요?" }}
        replyLink={{ label: "원문 메시지로 이동", onPress: () => { setHighlight(true); setStatus("원문 메시지를 표시했어요."); } }}>
        <Text>네! 생각보다 조용해서 좋았어요.</Text>
      </ChatMessage>
      <ChatMessage direction="outgoing" author="" timestamp="오후 2:33" deliveryLabel={deliveryCopy[delivered ? "sent" : busy ? "pending" : "failed"]}
        actions={delivered ? null : <IconButton label="다시 보내기" size="small" tone="secondary" loading={busy} onPress={resend}><RefreshCw size={18} color={colors.text} accessible={false} /></IconButton>}>
        <Text>주말 오후는 어때요?</Text>
      </ChatMessage>
    </Stack>
    <SentMessageManagementPreview />
    <GroupReadPreview />
    <Heading level="level3">묶음 표시</Heading>
    {/* Timeline lists add no gap: each message's group position owns the spacing above it. */}
    <View>{groupedMessages.map(message => <ChatMessage key={message.id} avatarAction={{label:"서연 프로필 보기",onPress:()=>setProfileOpen(true)}} direction={message.authorId === "me" ? "outgoing" : "incoming"} author={message.authorId === "me" ? "" : "서연"} timestamp={message.timestamp} groupPosition={groupPositions.get(message.id) ?? "single"} {...(message.authorId === "me" ? {} : { avatar: <Avatar name="서연" size={chatMessageRecipe.avatarSize} decorative source={{ uri: SEOYEON_PHOTO }} /> })}><Text>{message.text}</Text></ChatMessage>)}</View>
    <StatusText>{state.status === "error" ? "다시 보내지 못했어요. 메시지는 그대로 남아 있어요." : status}</StatusText>
    <PreviewTools><PreviewToolButton selected={failureArmed} disabled={busy || delivered} onPress={toggleFailure}>다음 전송 실패시키기</PreviewToolButton></PreviewTools>
  </Stack></Container></ScrollView>;
}

const notifications = [
  { id: 1, name: "서연", title: "서연님이 답글을 남겼어요", description: "저도 그 산책길 좋아해요. 다음에 같이 걸어요!", time: "5분 전" },
  { id: 2, name: "민준", title: "민준님이 내 이야기에 공감했어요", description: "작은 일에도 기분 좋아지는 하루", time: "28분 전" },
  { id: 3, name: "지우", title: "함께 나누던 대화가 이어졌어요", description: "내일 3시, 같은 장소에서 만나요.", time: "1시간 전" },
] as const;
// Read state ids map to copy through a table; statusLabel keeps read state readable without weight alone.
const readCopy = { read: "확인함", unread: "새 알림" } as const;
const readStatusCopy = { idle: "알림을 누르면 읽음으로 바뀌어요.", pending: "읽음으로 표시하고 있어요.", success: "읽음으로 표시했어요.", error: "읽음으로 바꾸지 못해 이전 상태로 돌아왔어요." } as const;

export function NotificationItemPreview() {
 const [member,setMember]=useState<string|null>(null);
  // Marking read is optimistic and rolls back on failure (action-session.md `optimisticValue`).
  const { session, state, request, failureArmed, toggleFailure, busy } = useDemoAction<readonly number[]>([]);
  useEffect(() => () => session.reset([]), [session]);
  const open = (id: number) => {
    // Read the session at activation time; two callbacks can precede React's next render.
    const current = session.getSnapshot();
    if (current.status === "pending" || current.value.includes(id)) return;
    const next = [...current.value, id];
    void session.run(() => request(next), { optimisticValue: next, retryable: true });
  };
  if(member)return <MemberProfilePreview name={member} avatar={<Avatar name={member} size="large" decorative/>} onBack={()=>setMember(null)}/>;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact"><Stack gap="lg">
    <Heading level="level3">알림 항목</Heading>
    <Stack gap="sm">{notifications.map(entry => {
      const read = state.value.includes(entry.id);
      return <NotificationItem leadingAction={{label:`${entry.name} 프로필 보기`,onPress:()=>setMember(entry.name)}} key={entry.id} title={entry.title} description={entry.description} leading={<Avatar name={entry.name} size={32} decorative />}
        read={read} statusLabel={read ? readCopy.read : readCopy.unread} timestamp={entry.time} disabled={busy} onPress={() => open(entry.id)} />;
    })}</Stack>
    <StatusText>{readStatusCopy[state.status]}</StatusText>
    <PreviewTools><PreviewToolButton selected={failureArmed} disabled={busy} onPress={toggleFailure}>다음 읽음 처리 실패시키기</PreviewToolButton></PreviewTools>
  </Stack></Container></ScrollView>;
}

/** The draft and saved message are distinct: failed saves or cancelling never consume a new-message draft. */
function SentMessageManagementPreview() {
  const { colors } = useHjmNativeTheme();
  const [draft, setDraft] = useState("작성하던 새 메시지");
  const [editValue, setEditValue] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { session, state, request, failureArmed, toggleFailure, busy } = useDemoAction({ text: "토요일 오후에 만나요!", edited: false, deleted: false });
  useEffect(() => () => session.reset({ text: "토요일 오후에 만나요!", edited: false, deleted: false }), [session]);
  const cancel = () => { setEditing(false); setEditValue(""); };
  const save = async () => {
    const outcome = await session.run(() => request({ text: editValue, edited: true, deleted: false }), { retryable: true });
    if (outcome.status === "success") cancel();
  };
  return <Stack gap="md">
    <Heading level="level3">보낸 메시지 관리</Heading>
    <ChatMessage direction="outgoing" author="나" timestamp="오후 3:10" {...(state.value.edited && !state.value.deleted ? { deliveryLabel: "수정됨" } : {})}
      {...(state.value.deleted ? {} : { reactions: { label: "보낸 메시지 메뉴", closeLabel: "메시지 메뉴 닫기", options: [], value: null, onValueChange: () => {}, disabled: busy,
        menuActions: [
          { id: "edit", label: "메시지 수정", icon: <Pencil size={20} color={colors.text} />, onPress: () => { setEditValue(state.value.text); setEditing(true); } },
          { id: "delete", label: "메시지 삭제", tone: "danger", icon: <Trash2 size={20} color={colors.text} />, onPress: () => setConfirmDelete(true) },
        ],
      } })}><Text>{state.value.deleted ? "삭제된 메시지입니다" : state.value.text}</Text></ChatMessage>
    <MessageComposer value={editing ? editValue : draft} label={editing ? "메시지 수정 내용" : "새 메시지"}
      onValueChange={editing ? setEditValue : setDraft} sendLabel={editing ? "수정 저장" : "전송"}
      sendIcon={editing ? <Check size={20} color={colors.onPrimary} /> : <ArrowUp size={20} color={colors.onPrimary} />} sendPresentation="circle" pending={busy}
      onSend={() => { if (editing) void save(); else setDraft(""); }}
      {...(editing ? { editTarget: { label: "메시지 수정", excerpt: state.value.text, cancelLabel: "수정 취소", onCancel: cancel } } : {})}
      {...(editing && state.status === "error" ? { error: "수정하지 못했어요. 작성한 내용은 그대로예요." } : {})} />
    <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete} request={{ mode: "confirm", title: "메시지를 삭제할까요?", description: "모든 대화 상대에게서 메시지가 삭제됩니다.", confirmLabel: "삭제", cancelLabel: "취소", tone: "danger",
      fallbackErrorMessage: "삭제하지 못했어요. 다시 시도해 주세요.", onConfirm: async () => {
        const outcome = await session.run(() => request({ text: "", edited: false, deleted: true }), { retryable: true });
        if (outcome.status !== "success") throw new Error("Delete failed");
        cancel(); setConfirmDelete(false);
      } }} />
    <PreviewTools><PreviewToolButton selected={failureArmed} disabled={busy} onPress={toggleFailure}>다음 메시지 변경 실패시키기</PreviewToolButton></PreviewTools>
  </Stack>;
}

function GroupReadPreview() {
  const [unread, setUnread] = useState(2);
  return <Stack gap="md">
    <Heading level="level3">단체 대화 읽음</Heading>
    <ChatMessage direction="outgoing" author="나" timestamp="오후 3:15" {...(unread > 0 ? { deliveryLabel: String(unread) } : {})}>
      <Text>모두 토요일 오후에 만나요!</Text>
    </ChatMessage>
    <PreviewTools>
      <PreviewToolButton onPress={() => setUnread(value => Math.max(0, value - 1))} disabled={unread === 0}>참여자 한 명 읽음</PreviewToolButton>
      <PreviewToolButton onPress={() => setUnread(2)}>읽음 상태 초기화</PreviewToolButton>
    </PreviewTools>
  </Stack>;
}

const cellPicture = { width: "100%", height: "100%" } as const;

export function UnfilledPhotoPreview() {
  const notebook = { id: "notebook", label: "배경이 투명한 공책 그림", preview: <Image source={require("../../shared/assets/reference-icons/notebook.png")} resizeMode="contain" style={cellPicture} /> };
  // The photo is square and its cell is not, so the cell shows on both sides.
  const river = { id: "river", label: "자르지 않은 산책길 사진", aspectRatio: 16 / 9, preview: <Image source={require("../../shared/photos/river.jpg")} resizeMode="contain" style={cellPicture} /> };
  return <ScrollView contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact"><Stack gap="lg">
    <Heading level="level3">칸을 덜 채우는 그림</Heading>
    <ChatMessage direction="incoming" author="서연" timestamp="오후 2:30" media={[notebook]}>{null}</ChatMessage>
    <ChatMessage direction="outgoing" author="" timestamp="오후 2:31" media={[river]}>{null}</ChatMessage>
    <ChatMessage direction="outgoing" author="" timestamp="오후 2:32" media={[river]}><Text>글과 함께 보낸 그림이에요.</Text></ChatMessage>
  </Stack></Container></ScrollView>;
}

const photoSamples = [require("../../shared/photos/river.jpg"), require("../../shared/photos/mountain.jpg"), require("../../shared/photos/valley.jpg"), require("../../shared/photos/photo-1040.jpg")];

/** Photos of one message as in Instagram DMs: held and double-tapped like text, several of them as overlapping cards. */
export function PhotoMessagePreview() {
  const [reaction, setReaction] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const photos = photoSamples.map((source, index) => ({ id: String(index), label: `보낸 사진 ${index + 1}`, onPress: () => setStatus(`사진 ${index + 1} 크게 보기`), preview: <Image source={source} resizeMode="cover" style={cellPicture} /> }));
  const reactions = { label: "메시지에 반응", closeLabel: "반응 닫기", value: reaction, onValueChange: setReaction, options: reactionOptions, doubleTapValue: "heart", mediaHold: true };
  const replyAction = { label: "답장", onPress: () => setStatus("사진에 답장을 준비했어요.") };
  return <ScrollView contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact"><Stack gap="lg">
    <Heading level="level3">사진 메시지</Heading>
    <ChatMessage direction="incoming" author="서연" timestamp="오후 2:30" media={photos} mediaLayout="stack" replyAction={replyAction} reactions={reactions}>{null}</ChatMessage>
    <ChatMessage direction="outgoing" author="" timestamp="오후 2:31" media={photos.slice(0, 1)} replyAction={replyAction} reactions={reactions}>{null}</ChatMessage>
    <StatusText>{[status, reaction ? `내 반응 ${reactionOptions.find(option => option.id === reaction)?.emoji}` : ""].filter(Boolean).join(" · ")}</StatusText>
  </Stack></Container></ScrollView>;
}

export function MessageDialogPreview() {
  const [open, setOpen] = useState(false);
  return <ScrollView contentContainerStyle={{ paddingVertical: spacing.md }}><Container gutter="compact"><Stack gap="lg">
    <Heading level="level3">말풍선에서 여는 대화상자</Heading>
    <ChatMessage direction="outgoing" author="" timestamp="오후 2:32" interactiveContent>
      <Stack gap="xs"><Text>토요일 오후 3시, 공원 입구</Text>
        <Button size="small" tone="secondary" onPress={() => setOpen(true)}>약속 보기</Button>
        <Dialog open={open} onOpenChange={setOpen} title="약속 자세히" description="보낸 약속을 확인해요." closeLabel="닫기">
          <Stack gap="xs"><Text>토요일 오후 3시</Text><Text tone="muted">공원 입구에서 만나요.</Text></Stack>
        </Dialog></Stack>
    </ChatMessage>
  </Stack></Container></ScrollView>;
}

import { notificationGutter } from "./notification-gutter";
import { Heart } from "lucide-react";
// 2026-10-17 screen compositions registered. Minimal previews for the screen composition catalog rows; the richer flows stay in the
// 화면 stories. Products use the same public subpaths; nothing here is showcase-only API.
import { ChatDateSeparator, ChatMessage, ChatScreen, CompositionLayout, IconTile, MediaAlbumPageStatus, MessageComposer, NotificationItem, NotificationRow, ScreenLayout, SettingsScreen, TypingIndicator } from "@hjmds/react/screens";
import { CommentThreadRow, CommentThreadScreen, EditorScreen, ListDetailScreen, MediaSelectionScreen, ModerationScreen, OnboardingScreen, PermissionScreen, PhotoSourceSheet, ProfileScreen, ProfileSummary, SearchScreen } from "@hjmds/react/screen-flows";
import { Stack, Text } from "@hjmds/react/layout";
import { Button } from "@hjmds/react/actions";
import { Avatar, List, ListRow } from "@hjmds/react/display";
import { TextArea } from "@hjmds/react/forms";
import { MediaSelectionCell, type MediaSelectionItem } from "@hjmds/react/screen-flows";
import { useState } from "react";
import { PreviewPhoto } from "./reference-screen-parts";
import { NotificationInboxPreview } from "./notification-inbox-preview.js";

const noop = () => {};
const action = (label: string) => ({ label, onAction: noop });
const discard = { mode: "confirm" as const, title: "초안을 버릴까요?", description: "적은 내용이 사라져요.", confirmLabel: "버리기", cancelLabel: "계속 작성", fallbackErrorMessage: "버리지 못했어요" };
const uploadLabels = { pending: "대기 중", uploading: "업로드 중", success: "완료", cancel: "취소", retry: "다시 시도" };
const photoLabels = { title: "사진 가져오기", library: "앨범에서 선택", camera: "카메라로 촬영", cancel: "취소" };
const comments = [{ id: "c1", parentId: null, author: "서연", body: <Text as="span">첫 댓글이에요</Text>, timeLabel: "방금", likeCountLabel: "3", likeIcon: <Heart aria-hidden="true" size={16} />, likeLabel: "좋아요" }];

// Stand-in product artwork for the header mark and the brand loader (2026-10-18 titleLeading / loadingIndicator).
const previewMark = <span style={{ display: "block", inlineSize: 28, blockSize: 28, borderRadius: 8, background: "var(--hjm-color-content-brand)" }} />;
export function ScreenLayoutPreview() {
  return <Stack gap="lg">
    <div style={{ blockSize: 200 }}><ScreenLayout as="section" title="산책 기록" titleLeading={previewMark}><Text as="p">강변을 따라 40분 걸었어요.</Text></ScreenLayout></div>
    <div style={{ blockSize: 200 }}><ScreenLayout as="section" title="산책 기록" state={{ kind: "loading", title: "불러오는 중" }} loadingIndicator={<span style={{ fontSize: 32 }}>🌼</span>} /></div>
    {/* 1.32.0 contentInset="body-bleed": a map stand-in meets the header and footer and both screen edges. */}
    <div style={{ blockSize: 260 }}><ScreenLayout as="section" title="지도" scroll="content" contentInset="body-bleed" footer={<Button tone="primary">이 위치 사용</Button>}><div aria-hidden="true" style={{ flex: 1, background: "var(--hjm-color-surface-accent)" }} /></ScreenLayout></div>
  </Stack>;
}

export function CompositionLayoutPreview() {
  return <CompositionLayout title="이번 주 산책" description="월요일부터 오늘까지"><Text as="p">네 번 걸었고, 목요일에 가장 오래 걸었어요.</Text></CompositionLayout>;
}

export function SettingsScreenPreview() {
  return <SettingsScreen title="설정" sections={[{ id: "account", title: "계정", children: <ListRow title="이메일" trailing="seoyeon@example.com" /> }]} />;
}

export function SearchScreenPreview() {
  return <SearchScreen title="검색" queryLabel="검색어" queryClearLabel="지우기" query="산책" onQueryChange={noop} onSearch={noop}><List label="검색 결과"><ListRow title="강변 산책" description="10월 18일" /><ListRow title="비 온 뒤 산책" description="10월 11일" /></List></SearchScreen>;
}

export function EditorScreenPreview() {
  return <EditorScreen title="작성" dirty={false} submit={action("저장")} cancel={action("닫기")} discard={discard}><TextArea label="오늘의 기록" defaultValue="강변을 따라 걸었어요." /></EditorScreen>;
}

export function PermissionScreenPreview() {
  return <PermissionScreen title="카메라" status="prompt" explanation={<Text as="p">사진을 올리려면 카메라가 필요해요</Text>} request={action("허용")} settings={action("설정")} continueAction={action("계속")} />;
}

export function OnboardingScreenPreview() {
  return <OnboardingScreen steps={[{ id: "one", title: "하루 한 줄이면 충분해요", description: "떠오른 순간을 짧게 남겨 보세요.", content: <Text as="p">적은 기록은 날짜별로 모여요.</Text> }]} index={0} onIndexChange={noop} nextLabel="다음" backLabel="이전" complete={action("완료")} progressLabel={(index, total) => `${index}/${total}`} />;
}

export function ModerationScreenPreview() {
  return <ModerationScreen title="신고" reasons={[{ value: "spam", label: "광고나 도배예요" }, { value: "abuse", label: "욕설이나 비하가 있어요" }]} reason={null} onReasonChange={noop} reasonLabel="사유" submit={action("보내기")} />;
}

export function ChatScreenPreview() {
  return <ChatScreen title="서연" composer={<MessageComposerPreview />}><ChatMessage direction="incoming" author="서연" timestamp="오후 3:01">곧 도착해요</ChatMessage></ChatScreen>;
}

export function NotificationInboxScreenPreview() {
  return <NotificationInboxPreview />;
}

export function CommentThreadScreenPreview() {
  return <CommentThreadScreen title="댓글" items={comments} expandedIds={[]} onExpandedChange={noop} onLike={noop} onReply={noop} replyLabel="답글" repliesLabel={(count) => `답글 ${count}개`} />;
}

export function ListDetailScreenPreview() {
  return <ListDetailScreen title="산책 기록" list={<List label="산책 기록"><ListRow title="강변 산책" description="10월 18일" /><ListRow title="비 온 뒤 산책" description="10월 11일" /></List>} back={action("뒤로")} />;
}

const mediaItemActions = { labels: uploadLabels, actionLabels: { remove: "제거", moveUp: "위로", moveDown: "아래로" }, removeLabel: (item: MediaSelectionItem) => `${item.descriptor.name} 제거`, moveUpLabel: (item: MediaSelectionItem) => `${item.descriptor.name} 위로`, moveDownLabel: (item: MediaSelectionItem) => `${item.descriptor.name} 아래로`, onRemove: noop, onMove: noop, onRetry: noop, onCancel: noop };
// 2026-10-18: rotate is an optional item action; the product stores the turn and applies it to its own preview.
// MediaSelectionCell is the same cell a virtualized host renders from renderItem.
export function MediaSelectionScreenPreview() {
  const [turns, setTurns] = useState<Readonly<Record<string, number>>>({});
  const items: MediaSelectionItem[] = [0, 1].map(index => ({ descriptor: { id: String(index), name: `사진 ${index + 1}`, state: { status: "success" } }, preview: <div style={{ transform: `rotate(${(turns[String(index)] ?? 0) * 90}deg)` }}><PreviewPhoto index={index} square label="" /></div> }));
  const rotate = { label: "회전", itemLabel: (item: MediaSelectionItem) => `${item.descriptor.name} 회전`, onRotate: (id: string) => setTurns(current => ({ ...current, [id]: ((current[id] ?? 0) + 1) % 4 })) };
  return <Stack gap="xl">
    <MediaSelectionScreen title="사진 선택" items={items} done={action("완료")} {...mediaItemActions} rotate={rotate} />
    <Stack gap="sm"><Text variant="caption" tone="muted">가상화 목록의 항목 칸</Text><MediaSelectionCell item={items[1]!} index={1} count={items.length} {...mediaItemActions} rotate={rotate} /></Stack>
  </Stack>;
}

export function ProfileScreenPreview() {
  return <ProfileScreen title="프로필" summary={<ProfileSummaryPreview />} edit={action("편집")} />;
}

export function ChatMessagePreview() {
  return <Stack gap="md">
    <ChatMessage direction="incoming" author="서연" timestamp="지금">안녕하세요</ChatMessage>
    {/* 2026-10-18 mediaAlbum: renderPage runs only for the shown photo, so a product can fetch one image at a time. */}
    <ChatMessage direction="incoming" author="서연" timestamp="지금" mediaAlbum={photoAlbum}>{null}</ChatMessage>
    {/* 2026-10-18 page status: a page that failed shows the failure and retry as reachable content, not inside one image. */}
    <ChatMessage direction="incoming" author="서연" timestamp="지금" mediaAlbum={{ ...photoAlbum, renderPage: (index: number) => <RetryPreviewPage index={index} /> }}>{null}</ChatMessage>
    {/* 2026-10-18 summary.readOnly: a guest who cannot react sees the counts as text in the same place. */}
    <ChatMessage direction="incoming" author="서연" timestamp="지금" reactions={{ label: "메시지에 반응", closeLabel: "닫기", value: null, onValueChange: noop, options: [{ id: "heart", emoji: "❤️", label: "좋아요", disabled: true }], summary: { label: "반응 ❤️ 2개", readOnly: true, items: [{ id: "heart", emoji: "❤️", count: 2 }] } }}>둘러보기만 하는 중이에요</ChatMessage>
  </Stack>;
}
function RetryPreviewPage({ index }: { index: number }) {
  const [loaded, setLoaded] = useState(false);
  return loaded ? <PreviewPhoto index={index} square label="" /> : <MediaAlbumPageStatus kind="error" label="사진을 불러오지 못했어요" retry={{ label: "다시 시도", onPress: () => setLoaded(true) }} />;
}

export function NotificationRowPreview() {
  return <NotificationRow actorName="서연" preview="서연님이 답글을 남겼어요" detail="저도 그 산책길 좋아해요" metadata="방금" avatar={<Avatar name="서연" size="touch" decorative />} unread />;
}

export function NotificationItemPreview() {
  return <div style={notificationGutter}><NotificationItem actorName="서연" title="서연님이 답글을 남겼어요" read={false} statusLabel="읽지 않음" timestamp="방금" /></div>;
}

const photoAlbum = { count: 3, renderPage: (index: number) => <PreviewPhoto index={index} square label="" />, pageLabel: (index: number, count: number) => `사진 ${index + 1}/${count}`, previousLabel: "이전 사진", nextLabel: "다음 사진" };
// 2026-10-18: a rich (non-text) body can move the time under it, a paged album loads one photo, and an inline
// panel (edit/report/block form) sits under the Reply line outside the long-press target.
export function CommentThreadRowPreview() {
  const [reporting, setReporting] = useState(false);
  return <Stack gap="lg">
    <CommentThreadRow item={comments[0]!} onLike={noop} onReply={noop} replyLabel="답글" />
    <CommentThreadRow item={{ ...comments[0]!, id: "c2", body: <span aria-label="분홍 꽃 도장" style={{ fontSize: 28 }}>🌸</span>, timeLabel: "3분 전", timePlacement: "actions", mediaAlbum: photoAlbum, actions: <Button size="small" tone="ghost" onClick={() => setReporting(open => !open)}>신고</Button>, ...(reporting ? { panel: <Stack gap="xs"><Text>신고 사유를 골라 주세요</Text><Button size="small" tone="secondary" onClick={() => setReporting(false)}>닫기</Button></Stack> } : {}) }} onLike={noop} onReply={noop} replyLabel="답글" />
  </Stack>;
}

export function ProfileSummaryPreview() {
  return <ProfileSummary name="서연" avatar={<Avatar name="서연" size="large" decorative />} />;
}

export function IconTilePreview() {
  // Default frame, then the 2026-10-18 frame options: complete artwork without a frame, a theme shape, a filling icon.
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 76px)", gap: 16, alignItems: "start" }}>
    <IconTile icon={<span aria-hidden="true">★</span>} label="도구" />
    <IconTile frame="none" icon={<span aria-hidden="true" style={{ display: "grid", placeItems: "center", inlineSize: 64, blockSize: 64, borderRadius: 14, background: "var(--hjm-color-content-brand)", color: "var(--hjm-color-on-primary)" }}>★</span>} label="틀 없음" />
    <IconTile shape="square" icon={<span aria-hidden="true">■</span>} label="사각형" />
    <IconTile shape="circle" size="fill" icon={<span aria-hidden="true">●</span>} label="칸 채움" />
    {/* 1.32.0: fixed-size artwork sizes itself from the edge the filling tile measured. */}
    <IconTile frame="none" shape="circle" size="fill" icon={({ edge }) => <span aria-hidden="true" style={{ display: "grid", placeItems: "center", inlineSize: edge, blockSize: edge, borderRadius: "50%", background: "var(--hjm-color-content-brand)", color: "var(--hjm-color-on-primary)" }}>{Math.round(edge)}</span>} label="이미지 채움" />
  </div>;
}

export function TypingIndicatorPreview() {
  return <Stack gap="sm">
    <ChatMessage direction="incoming" author="서연" timestamp="오후 3:01">곧 도착해요</ChatMessage>
    <TypingIndicator label="서연님이 입력 중" />
  </Stack>;
}

export function ChatDateSeparatorPreview() {
  return <div>
    <ChatDateSeparator label="10월 18일 토요일" dateTime="2026-10-18" />
    <ChatMessage direction="incoming" author="서연" timestamp="오전 9:12">좋은 아침이에요</ChatMessage>
  </div>;
}

export function MessageComposerPreview() {
  const [value, setValue] = useState("");
  return <MessageComposer value={value} label="메시지" sendLabel="전송" onValueChange={setValue} onSend={() => setValue("")} />;
}

export function PhotoSourceSheetPreview() {
  const [open, setOpen] = useState(false);
  return <>
    <Button tone="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>사진 가져오기</Button>
    <PhotoSourceSheet open={open} onOpenChange={setOpen} onSelect={() => setOpen(false)} labels={photoLabels} />
  </>;
}

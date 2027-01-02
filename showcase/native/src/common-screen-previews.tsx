import { notificationGutter } from "./notification-gutter";
import type { ComponentRef } from "react";
import { ProviderLogo } from "./provider-logo";
import { SettingsPagePreview } from "./settings-page-preview";
import { PreviewRoute, PreviewTools, PreviewToolButton } from "./preview-tools";
import { Chip } from "@hjmds/react-native/inputs";
import { useEffect, useRef, useState } from "react";
import { NotificationInboxScreen, NotificationItem, type NotificationItemProps, ChatScreen, ChatMessage, MessageComposer, ScreenLayout } from "@hjmds/react-native/screens";
import { AuthScreenFooter, AuthScreenHero, AuthScreenLayout } from "@hjmds/react-native/auth-screen";
import { AuthProviderButton } from "@hjmds/react-native/provider-button";
import { Button, IconButton } from "@hjmds/react-native/actions";
import { Section, Stack, Text } from "@hjmds/react-native/primitives";
import { Notice } from "@hjmds/react-native/feedback";
import { MemberProfilePreview } from "./member-profile-preview";
import { Avatar, ListRow } from "@hjmds/react-native/data-display";
import { Bell, ChevronLeft, ChevronRight, Globe2, HelpCircle, ShieldCheck, Volume2, Sparkles, MoreHorizontal, CheckCheck, MessageCircle, Heart, Palette, Settings2, Image as ImageIcon, ArrowUp, Reply, MessageSquareWarning, Trash2 } from "lucide-react-native";
import { resolveChatMessageGroups, type ScreenContentState } from "@hjmds/design-contracts/screen-patterns";
import { View, Image, FlatList } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { BottomCTA } from "@hjmds/react-native/bottom-cta";
import { screenShellExample } from "../../shared/component-examples";
import { commonScreenState, type CommonScreenStateKind } from "../../shared/common-screen-states";

const extraReactions = [{"id": "smile", "emoji": "😀", "label": "웃는 얼굴"}, {"id": "grin", "emoji": "😁", "label": "활짝 웃음"}, {"id": "wink", "emoji": "😉", "label": "윙크"}, {"id": "love", "emoji": "😍", "label": "반한 얼굴"}, {"id": "kiss", "emoji": "😘", "label": "입맞춤"}, {"id": "cool", "emoji": "😎", "label": "멋진 얼굴"}, {"id": "think", "emoji": "🤔", "label": "생각 중"}, {"id": "party", "emoji": "🥳", "label": "축하"}, {"id": "please", "emoji": "🥺", "label": "부탁"}, {"id": "sleep", "emoji": "😴", "label": "졸려요"}, {"id": "angry", "emoji": "😡", "label": "화나요"}, {"id": "sick", "emoji": "🤒", "label": "아파요"}, {"id": "clap", "emoji": "👏", "label": "박수"}, {"id": "thumb", "emoji": "👍", "label": "최고"}, {"id": "thanks", "emoji": "🙏", "label": "감사"}, {"id": "wave", "emoji": "👋", "label": "인사"}, {"id": "strong", "emoji": "💪", "label": "힘내요"}, {"id": "ok", "emoji": "👌", "label": "좋아요 표시"}, {"id": "sparkles", "emoji": "✨", "label": "반짝임"}, {"id": "star", "emoji": "⭐", "label": "별"}, {"id": "hundred", "emoji": "💯", "label": "백 점"}, {"id": "confetti", "emoji": "🎉", "label": "축하 꽃가루"}, {"id": "flower", "emoji": "🌸", "label": "벚꽃"}, {"id": "sun", "emoji": "☀️", "label": "해"}, {"id": "moon", "emoji": "🌙", "label": "달"}, {"id": "rainbow", "emoji": "🌈", "label": "무지개"}, {"id": "coffee", "emoji": "☕", "label": "커피"}, {"id": "cake", "emoji": "🎂", "label": "케이크"}, {"id": "pizza", "emoji": "🍕", "label": "피자"}, {"id": "gift", "emoji": "🎁", "label": "선물"}, {"id": "cat", "emoji": "🐱", "label": "고양이"}, {"id": "dog", "emoji": "🐶", "label": "강아지"}];

export type ScreenPreviewOptions = { stateKind?: CommonScreenStateKind; tools?: boolean };
const glyphs = { bell: Bell, back: ChevronLeft, next: ChevronRight, language: Globe2, help: HelpCircle, shield: ShieldCheck, sound: Volume2, more: MoreHorizontal, check: CheckCheck, chat: MessageCircle, palette: Palette, settings: Settings2 };
function Glyph({ name }: { name: keyof typeof glyphs }) { const GlyphIcon = glyphs[name]; const { colors } = useHjmNativeTheme(); return <GlyphIcon size={20} color={colors.textMuted} strokeWidth={1.8} />; }
function Person({ name, size = "small" }: { name: string; size?: "small" | "large" }) { return <Avatar name={name} size={size} decorative />; }
type ReplyTarget = {id:string; author:string; text:string};
type DemoMessage = ReplyTarget & {direction:"incoming"|"outgoing"; timestamp:string; replyTo?:ReplyTarget; photos?:number};
const initialMessages: DemoMessage[] = [
 {id:"first",author:"서연",direction:"incoming",timestamp:"오후 2:30",text:"오늘 날씨 정말 좋네요. 지난번 이야기한 산책길, 가 보셨어요?"},
 {id:"second",author:"나",direction:"outgoing",timestamp:"오후 2:32",text:"네! 생각보다 조용해서 좋았어요. 사진도 몇 장 남겼어요."},
 {id:"third",author:"서연",direction:"incoming",timestamp:"오후 2:33",text:"다음에는 같이 걸어요 🙂"},
 {id:"fourth",author:"나",direction:"outgoing",timestamp:"오후 2:34",text:"좋아요! 주말 오후는 어때요?"},
 {id:"fifth",author:"서연",direction:"incoming",timestamp:"오후 2:35",text:"토요일 괜찮아요. 천천히 걸으면서 이야기해요."},
 {id:"sixth",author:"나",direction:"outgoing",timestamp:"오후 2:36",text:"그럼 입구에서 만나요!",replyTo:{id:"first",author:"서연",text:"지난번 이야기한 산책길, 가 보셨어요?"}},
];
// 2026-10-06: composer/message/notification-item kinds moved to conversation-previews (구성 항목) and were removed here.
type Kind = "login" | "settings" | "notifications" | "chat" | "shell";
// Demo failure toggle copy per screen (product: kind → i18n key). Login and shell have no toggle: login has its own failure story.
const notificationKinds = {
  chat: { render: props => <MessageCircle {...props} fill={props.color} /> },
  heart: { tone: "danger", render: props => <Heart {...props} fill={props.color} /> },
  spark: { tone: "info", render: props => <Sparkles {...props} /> },
} as const satisfies Record<string, NotificationItemProps["avatarBadge"]>;
const failToggleCopy = { chat: ["다음 전송 실패", "전송 실패 예약됨"], notifications: ["다음 읽음 저장 실패", "읽음 저장 실패 예약됨"] } as const;
const loginDelay = 600;
function ScreenPreview({ kind: initialKind, stateKind = "ready", tools = false }: ScreenPreviewOptions & { kind: Kind }) {
  const {colors:chatColors} = useHjmNativeTheme();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [memberProfile, setMemberProfile] = useState<string | null>(null);
  const [atHome, setAtHome] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [draft, setDraft] = useState("");
  const [photos, setPhotos] = useState<number[]>([]);
  const [reaction, setReaction] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [readIds, setReadIds] = useState<number[]>([]);
  const [notificationTab,setNotificationTab]=useState("전체");
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  // The first message sent in an empty conversation opens its timeline.
  const started = kind === "chat" && stateKind === "empty" && messages.length > 0;
  const state: ScreenContentState = commonScreenState(kind, recovered || started ? "ready" : stateKind);
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const highlightJob = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(highlightJob.current), []);
  const highlightOriginal = (id: string) => {
    // Repeated visits to the same original restart the full visible highlight duration.
    clearTimeout(highlightJob.current); setHighlight(id);
    highlightJob.current = setTimeout(() => setHighlight(null), 1500);
  };
  // Long conversations need a virtualized list, so the timeline is a FlatList under ChatScreen's default
  // scroll="content" (2026-10-06; it was a mapped Stack under scroll="screen"). Reply links jump by index.
  const listRef = useRef<ComponentRef<typeof FlatList<DemoMessage>>>(null);
  const timeline = [...(stateKind === "empty" ? [] : initialMessages), ...messages];
  // An inverted list rests on its end: the latest message shows first and stays above the composer when a message is
  // sent or the keyboard opens. A list from the top opened on the oldest message (2026-12-23 screen review).
  const newestFirst = [...timeline].reverse();
  // Group positions own the gaps between messages, so the list adds no separator.
  const groupPositions = resolveChatMessageGroups(timeline.map(message => ({id:message.id,authorId:message.author,timestamp:message.timestamp})));
  const jump = (id:string) => { const index = newestFirst.findIndex(message => message.id === id); if (index < 0) return; listRef.current?.scrollToIndex({index, viewPosition:0.5, animated:false}); highlightOriginal(id); };
  // Failure tools belong to their action type, even after local navigation.
  const [failNext, setFailNext] = useState<"chat" | "notifications" | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [notificationDetailId, setNotificationDetailId] = useState<number | null>(null);
  // "loading" on the login screen means a provider sign-in in progress (pendingLabel), not the initial
  // provider-list fetch: LS-09 keeps those two states apart.
  const [loginBusy, setLoginBusy] = useState(initialKind === "login" && stateKind === "loading");
  const [loginError, setLoginError] = useState(false);
  const failLogin = useRef(initialKind === "login" && stateKind === "error");
  const loginJob = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Synchronous ownership prevents two provider events before React commits from creating orphan timers.
  const loginRequest = useRef<object | null>(loginBusy ? {} : null);
  useEffect(() => () => { loginRequest.current = null; clearTimeout(loginJob.current); }, []);
  const startLogin = () => {
    if (loginRequest.current) return;
    const request = {}; loginRequest.current = request;
    setLoginError(false); setLoginBusy(true);
    loginJob.current = setTimeout(() => {
      if (loginRequest.current !== request) return;
      loginRequest.current = null; loginJob.current = undefined;
      setLoginBusy(false);
      if (failLogin.current) { failLogin.current = false; setLoginError(true); } else {
        // A login failure/loading fixture must not become the next screen's content state.
        setRecovered(true); setAtHome(true);
      }
    }, loginDelay);
  };
  const cancelLogin = () => { loginRequest.current = null; clearTimeout(loginJob.current); loginJob.current = undefined; setLoginBusy(false); }; // LS-09: cancel restores buttons without a failure sentence
  // Which read request failed decides the recovery copy; null when the last request succeeded.
  const [readError, setReadError] = useState<"item" | "all" | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const markAllJob = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(markAllJob.current), []);
  const notice = kind === "chat" && failed ? <Text tone="danger">보내지 못했어요. 작성한 메시지는 남아 있어요.</Text> : kind === "notifications" && readError ? <Notice tone="danger" announcement="assertive" title="읽음 표시를 저장하지 못했어요." description={readError === "all" ? "모두 읽음을 다시 눌러 주세요." : "알림을 다시 눌러 주세요."} /> : detail ? <Stack gap="sm"><Text>{detail}</Text><Button tone="ghost" onPress={() => setDetail(null)}>닫기</Button></Stack> : null;
  const composer = <MessageComposer value={draft} onValueChange={setDraft} label="메시지 보내기" sendLabel="전송" context={notice} {...(replyTarget ? {replyTo:{author:`${replyTarget.author}에게 답장`,excerpt:replyTarget.text,cancelLabel:"답장 취소",onCancel:() => setReplyTarget(null)}} : {})} sendPresentation="circle" sendIcon={<ArrowUp size={20} strokeWidth={2} color={chatColors.onPrimary}/>} attachmentAction={{label:"사진 추가", icon:<ImageIcon size={20} color={chatColors.text}/>, onPress:() => setPhotos(current => [...current, (current.at(-1) ?? -1) + 1])}}
    attachments={photos.map((id,index) => ({id:String(id),removeLabel:`사진 ${index + 1} 삭제`,preview:<Image source={require("../../shared/photos/river.jpg")} accessibilityLabel={`선택한 사진 ${index + 1}`} style={{width:80,height:80}} />}))}
    onRemoveAttachment={id => setPhotos(current => current.filter(photo => String(photo) !== id))} onSend={value => {
    if (failNext === "chat") { setFailed(true); setFailNext(null); return; }
    setMessages(current => [...current, {id:`sent-${current.length}`,author:"나",direction:"outgoing",timestamp:"지금",text:value,...(photos.length ? {photos:photos.length} : {}),...(replyTarget ? {replyTo:replyTarget} : {})}]); setReplyTarget(null); setPhotos([]); setDraft(""); setFailed(false);
    // Sending while reading older messages returns to the end, which is offset 0 of an inverted list.
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }} />;
  const retry = state.kind === "error" || state.kind === "restricted" ? <Button onPress={() => setRecovered(true)}>{state.kind === "restricted" ? "로그인" : "다시 시도"}</Button> : null;
  const back = { kind: "back" as const, label: "뒤로", onPress: () => { setDetail(null); setAtHome(true); } };
  const entries = [
    { id: 1, name: "서연", title: "서연님이 답글을 남겼어요", description: "저도 그 산책길 좋아해요. 다음에 같이 걸어요!", time: "5분 전", icon: "chat" as const },
    { id: 2, name: "민준", title: "민준님이 내 이야기에 공감했어요", description: "작은 일에도 기분 좋아지는 하루", time: "28분 전", icon: "heart" as const },
    { id: 3, name: "지우", title: "함께 나누던 대화가 이어졌어요", description: "내일 3시, 같은 장소에서 만나요.", time: "1시간 전", icon: "chat" as const },
    { id: 4, name: "안내", title: "이번 주의 이야기가 모였어요", description: "소중했던 순간을 다시 만나 보세요.", time: "어제", icon: "spark" as const },
  ];
  const unreadIds = entries.filter(entry => entry.id !== 4 && !readIds.includes(entry.id)).map(entry => entry.id);
  // common-inbox "모두 읽음 진행": mark the requested items at once, keep the button pending until the
  // (demo) request settles, and on failure revert only the items this request changed.
  const markAllRead = () => {
    const requested = unreadIds, fail = failNext === "notifications";
    if (fail) setFailNext(null);
    setReadError(null); setMarkingAll(true); setReadIds(ids => [...ids, ...requested.filter(id => !ids.includes(id))]);
    clearTimeout(markAllJob.current);
    markAllJob.current = setTimeout(() => { setMarkingAll(false); if (fail) { setReadIds(ids => ids.filter(id => !requested.includes(id))); setReadError("all"); } }, 400);
  };
  const visibleEntries = entries.filter(entry => notificationTab === "전체" || notificationTab === "답글" && entry.icon === "chat" || notificationTab === "읽지 않음" && !readIds.includes(entry.id) && entry.id !== 4);
  const notificationState = state.kind === "ready" && visibleEntries.length === 0 ? commonScreenState("notifications", "empty") : state;
  const groups = [{ title: "오늘", items: visibleEntries.filter(entry => entry.id !== 4) }, { title: "이번 주", items: visibleEntries.filter(entry => entry.id === 4) }].filter(group => group.items.length > 0);
  let screen;
  if (memberProfile) screen = <MemberProfilePreview backLabel={kind==="chat"?"대화로 돌아가기":"알림으로 돌아가기"} name={memberProfile} avatar={<Person name={memberProfile} size="large"/>} onBack={()=>setMemberProfile(null)}/>;
  else if (kind === "settings") screen = <SettingsPagePreview exit={back} state={state} stateAction={retry} />;
  else if (kind === "notifications") screen = <NotificationInboxScreen title="알림" exit={back} state={notificationState} stateAction={retry} notice={readError ? notice : null}
    filters={<Stack axis="inline" gap="xs" wrap accessibilityRole="radiogroup" accessibilityLabel="알림 필터">{["전체","답글","읽지 않음"].map(value=><Chip key={value} label={value} selectionMode="single" selected={notificationTab===value} onPress={()=>setNotificationTab(value)} />)}</Stack>}
    actions={<Stack axis="inline" gap="xs"><IconButton label="모두 읽음" tone="ghost" loading={markingAll} disabled={!markingAll && (state.kind !== "ready" || unreadIds.length === 0)} onPress={markAllRead}><Glyph name="check" /></IconButton><IconButton label="알림 설정" tone="ghost" edge="end" onPress={() => setKind("settings")}><Glyph name="settings" /></IconButton></Stack>}>
    <Stack gap="xl">{groups.map(group => <Section key={group.title} title={group.title}><View style={notificationGutter}>{group.items.map(entry => <NotificationItem key={entry.id} title={entry.title} actorName={entry.name} description={entry.description}
      leading={<Person name={entry.name} />} {...(entry.id!==4?{leadingAction:{label:`${entry.name} 프로필 보기`,onPress:()=>setMemberProfile(entry.name)}}:{})} avatarBadge={notificationKinds[entry.icon]} read={readIds.includes(entry.id) || entry.id === 4} statusLabel={readIds.includes(entry.id) || entry.id === 4 ? "확인함" : "새 알림"} timestamp={entry.time}
      onPress={() => { if (failNext === "notifications") { setFailNext(null); setReadError("item"); return; } setReadError(null); setReadIds(ids => ids.includes(entry.id) ? ids : [...ids, entry.id]); setNotificationDetailId(entry.id); setDetail(entry.description); }} />)}</View></Section>)}</Stack>
  </NotificationInboxScreen>;
  else if (kind === "chat") screen = <ChatScreen title="서연" exit={back} avatar={<Person name="서연"/>} avatarAction={{label:"서연 프로필 보기",onPress:()=>setMemberProfile("서연")}} state={state} stateAction={retry} composer={composer}
    actions={<IconButton edge="end" label="대화 정보" tone="ghost" onPress={() => setDetail("서연님과 나누는 대화예요.")}><Glyph name="more" /></IconButton>}>
    <FlatList ref={listRef} inverted data={newestFirst} keyExtractor={message => message.id} keyboardShouldPersistTaps="handled"
      // Inverted: the footer is the top of the conversation.
      ListFooterComponent={<Stack align="center"><Text variant="caption" tone="muted">10월 5일 월요일</Text></Stack>}
      extraData={[highlight, reaction]}
      onScrollToIndexFailed={({ index, averageItemLength }) => listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false })}
      renderItem={({ item: message }) => <View style={{borderStartWidth:highlight===message.id ? 2 : 0,borderColor:chatColors.contentBrand}}>
        <ChatMessage direction={message.direction} author={message.author} timestamp={message.timestamp} groupPosition={groupPositions.get(message.id) ?? "single"}
          {...(message.direction === "incoming" ? {avatar:<Person name={message.author}/>,avatarAction:{label:`${message.author} 프로필 보기`,onPress:()=>setMemberProfile(message.author)}} : {})}
          {...(message.photos ? {media:Array.from({length:message.photos},(_,index) => ({id:`${message.id}-${index}`,label:`보낸 사진 ${index + 1}`,preview:<Image source={require("../../shared/photos/river.jpg")} accessibilityLabel="" style={{width:"100%",height:"100%"}} />}))} : {})}
          replyAction={{label:"답장",icon:<Reply size={20} color={chatColors.text}/>,onPress:() => setReplyTarget(message)}}
          {...(message.replyTo ? {replyQuote:{title:`${message.replyTo.author}에게 답장`,excerpt:message.replyTo.text},replyLink:{label:"원문 메시지로 이동",onPress:() => jump(message.replyTo!.id)}} : {})}
          {...(message.id === "first" ? {reactions:{label:"메시지에 반응",closeLabel:"반응 닫기",menuActions:[{id:"delete-mine",label:"내 계정에서 삭제",icon:<Trash2 size={20} color={chatColors.text}/>,onPress:() => setDetail("내 계정에서 메시지를 삭제했어요.")}],reportAction:{label:"신고",icon:<MessageSquareWarning size={20} color={chatColors.danger}/>,onPress:() => setDetail("서연님의 메시지 신고를 접수했어요.")},value:reaction,onValueChange:setReaction,more:{label:"더 많은 이모지",options:extraReactions},options:[{id:"heart",emoji:"❤️",label:"좋아요"},{id:"laugh",emoji:"😂",label:"웃겨요"},{id:"wow",emoji:"😮",label:"놀라워요"},{id:"sad",emoji:"😢",label:"슬퍼요"},{id:"fire",emoji:"🔥",label:"멋져요"}]}} : {})}
          actions={message.id === "first" && reaction ? <Text>{({heart:"❤️",laugh:"😂",wow:"😮",sad:"😢",fire:"🔥"} as Record<string,string>)[reaction] ?? extraReactions.find(item => item.id === reaction)?.emoji}</Text> : null}>
          {message.text ? <Text>{message.text}</Text> : null}
        </ChatMessage></View>} />
  </ChatScreen>;
  else if (kind === "login") screen = <AuthScreenLayout hero={<AuthScreenHero mark={<Glyph name="chat"/>} eyebrow="이야기" title="당신의 일상을 이야기로 남겨요" description="사진 한 장, 짧은 한 줄로 시작하세요." />} mainCard
    {...(loginBusy ? { pendingLabel: "로그인 중" } : {})}
    main={<Stack gap="sm">{loginError ? <Notice tone="danger" title="로그인하지 못했어요" description="잠시 후 다시 시도해 주세요." /> : null}<Stack gap="xs"><AuthProviderButton descriptor={{ provider: "google", label: "Google" }} logo={<ProviderLogo provider="google" />} onPress={startLogin} /><AuthProviderButton descriptor={{ provider: "apple", label: "Apple" }} logo={<ProviderLogo provider="apple" />} onPress={startLogin} /></Stack></Stack>}
    footer={<AuthScreenFooter notice="계속하면 이용약관과 개인정보처리방침에 동의해요." links={[{ label: "이용약관", onPress: () => setDetail("이용약관 예제 · 실제 서비스의 약관을 연결하는 영역이에요.") }, { label: "개인정보처리방침", onPress: () => setDetail("개인정보처리방침 예제 · 수집 항목과 보관 기간을 안내하는 영역이에요.") }]}>{detail ? <Text variant="caption">{detail}</Text> : null}{loginBusy ? <Button tone="ghost" onPress={cancelLogin}>예제 로그인 취소</Button> : null}</AuthScreenFooter>} />;
  // The shell story shows every ScreenLayout slot: exit, one screen tool in actions, body, and the primary action in footer.
  else screen = <ScreenLayout title={screenShellExample.title} exit={back} state={state} stateAction={retry}
    actions={<IconButton size="small" hitSlop={0} label={screenShellExample.settingsLabel} tone="ghost" onPress={() => setDetail(screenShellExample.settingsDetail)}><Glyph name="settings" /></IconButton>}
    footer={state.kind === "ready" || state.kind === "empty" ? <BottomCTA primaryAction={{ label: screenShellExample.primaryLabel, onPress: () => setDetail(screenShellExample.primaryDetail) }} /> : null}>
    <Stack gap="md"><Text>{screenShellExample.intro}</Text><Stack gap="sm">{screenShellExample.items.map(item => <ListRow key={item.id} title={item.title} description={item.description} />)}</Stack></Stack>
  </ScreenLayout>;
  // Local navigation keeps the fixture reversible without changing the host router.
  // Only notification 1 belongs to the supplied Soyeon timeline; other details must not open it.
  if (atHome) screen = <ScreenLayout title="나의 공간"><Stack gap="sm">{([['settings', '설정'], ['notifications', '알림'], ['chat', '서연과의 대화']] as const).map(([target, label]) => <ListRow key={target} title={label} trailing={<Glyph name="next" />} onPress={() => { setKind(target); setAtHome(false); }} />)}</Stack></ScreenLayout>;
  else if (detail && kind !== "login") screen = <ScreenLayout title={kind === "notifications" ? "도착한 이야기" : kind === "chat" ? "대화 정보" : "상세 정보"} exit={{ kind: "back", label: "뒤로", onPress: () => setDetail(null) }}><Stack gap="lg"><Text>{detail}</Text>{kind === "notifications" && notificationDetailId === 1 ? <Button onPress={() => { setDetail(null); setKind("chat"); }}>대화 이어가기</Button> : null}</Stack></ScreenLayout>;
  const toggleCopy = kind === "chat" || kind === "notifications" ? failToggleCopy[kind] : null;
  // The route host fills the story area like a product route; a fixed 720/740 left blank space under footers (2026-10-17).
  return <PreviewRoute before={tools && toggleCopy ? <PreviewTools><PreviewToolButton selected={failNext === kind} onPress={() => setFailNext(v => v === kind ? null : kind === "chat" || kind === "notifications" ? kind : null)}>{toggleCopy[failNext === kind ? 1 : 0]}</PreviewToolButton></PreviewTools> : null}>{screen}</PreviewRoute>;
}

export function LoginScreenPreview(props: ScreenPreviewOptions) { return <ScreenPreview kind="login" {...props} />; }

export function SettingsScreenPreview(props: ScreenPreviewOptions) { return <ScreenPreview kind="settings" {...props} />; }

export function NotificationScreenPreview(props: ScreenPreviewOptions) { return <ScreenPreview kind="notifications" {...props} />; }

export function ChatScreenPreview(props: ScreenPreviewOptions) { return <ScreenPreview kind="chat" {...props} />; }

export function ScreenLayoutPreview(props: ScreenPreviewOptions) { return <ScreenPreview kind="shell" {...props} />; }


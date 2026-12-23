# ChatScreen

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.17.1
- 검토일: 2026-10-20
- 근거: [반복 화면 조합](../../screen-patterns.md), Web·Native `src/screens.tsx`·`src/screen-flows.tsx`; 기존 개별 지침을 새 규격으로 통합. 예제 스토리는 2026-10-06 사용자 승인으로 스토리북 배포([승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정)). 스토리북 배포는 API 게시가 아니다(`적용` 참고)
- 스토리북: `배포/컴포넌트/레이아웃/채팅 화면`, `배포/화면/소통/채팅`

## 언제 쓰나

DM·대화방처럼 헤더, 메시지 타임라인, 하단 작성창으로 이루어진 화면 한 장에 쓴다. `ScreenLayout`에
`composer`를 footer로 고정하고 기본 `scroll="content"`로 제품 타임라인이 스크롤을 갖게 한다.
별도 보조 기능(supplemental)이라 `/screens` subpath로만 import 한다. 새 채팅 데이터 모델이나 전송 엔진은 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 메시지 한 개 | [ChatMessage](chat-message.md) |
| 부모/답글 댓글 화면 | [CommentThreadScreen](comment-thread-screen.md) |
| 작성창이 없는 일반 화면 | [ScreenLayout](screen-layout.md) |
| 알림 목록 화면 | [NotificationInboxScreen](notification-inbox-screen.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ChatScreen` | 화면 조합 | `/screens` | `/screens` |
| `ChatMessage`, `MessageComposer`, `ScreenLayout` | 함께 쓰는 조각 | `/screens` | `/screens` |
| [`TypingIndicator`](typing-indicator.md), [`ChatDateSeparator`](chat-date-separator.md) | 타임라인 조각(입력 중 표시, 날짜 구분). 1.31.0 | `/screens` | `/screens` |

루트 barrel에는 없다. `/screens`는 optional native peer를 요구하지 않는다.

## 최소 사용 예

```tsx
// Web — host가 실제 남은 높이를 준다(예: height: 100dvh)
import { ChatMessage, ChatScreen, MessageComposer } from "@hjmds/react/screens";

<ChatScreen
  title={t("chat.title")}
  state={query.isPending ? { kind: "loading", title: t("chat.loading") } : { kind: "ready" }}
  composer={<MessageComposer value={draft} label={t("chat.input")} sendLabel={t("chat.send")}
    pending={sending} onValueChange={setDraft} onSend={send} />}
>
  <Timeline messages={messages} renderItem={m => <ChatMessage {...toMessageProps(m)}>{m.text}</ChatMessage>} />
</ChatScreen>
```

```tsx
// Native — 키보드 adapter는 하나만
import { FlatList } from "react-native";
import { KeyboardAvoiding } from "@hjmds/react-native/keyboard";
import { ChatScreen, MessageComposer } from "@hjmds/react-native/screens";

<KeyboardAvoiding>
  <ChatScreen title={t("chat.title")} composer={<MessageComposer value={draft} label={t("chat.input")}
    sendLabel={t("chat.send")} onValueChange={setDraft} onSend={send} />}>
    <FlatList inverted data={newestFirst} renderItem={renderMessage} />
  </ChatScreen>
</KeyboardAvoiding>
```

### 제품이 공급하는 것

| 슬롯·prop | 내용 | 비고 |
| --- | --- | --- |
| `title`(필수) | 지역화한 대화 제목 | `header`를 주면 Web은 `aria-label`로만 쓴다 |
| `header` / `exit` / `actions` / `description` | 기존 navigation 헤더, 또는 헤더 시작 쪽 화면 나가기 아이콘(`exit`: 뒤로·닫기)·도구 슬롯 | `header`를 주면 기본 헤더를 그리지 않는다 |
| `children` | 타임라인(가상화 목록 + `ChatMessage`). 최근 대화에서 시작해 끝에 붙는 목록으로 둔다([채팅 코드 골격](../screens/common-chat.md#코드-골격)) | 자동 스크롤·새 메시지 배지·이전 메시지 위치는 제품. 날짜·시각이 바뀌는 자리에는 `ChatDateSeparator`, 상대가 입력 중이면 마지막 메시지 뒤에 `TypingIndicator`를 둔다. 둘을 제품 caption·점 표시로 만들지 않는다 |
| `composer`(필수) | `MessageComposer` 등 작성창 | `ready`와 `empty`에서 보인다(빈 대화의 첫 메시지 입력) |
| `state` / `stateAction` | `loading`·`empty`·`error`·`restricted` + 지역화 `title` | ready 외에는 본문을 교체한다 |
| `notice` | 새로고침 실패 같은 비차단 안내 | 초안 유지가 필요하면 `state` 대신 이것 |
| `avatar` | 상대·방 사진 노드 | 미게시. 가운데 정렬 제목 앞에 놓는다. 단톡방은 인원 수를 `titleBadge`(흐린 글자)로 넘긴다. ScreenLayout `titleLeading`과 같은 자리라 ChatScreen은 `titleLeading`을 따로 받지 않는다. 기본은 장식이라 보조기술에서 숨는다(제목이 이름). `avatarAction`을 주면 이름 있는 프로필 이동 버튼이 된다 |
| `jumpToLatest` | `{ label, icon, onPress() }` | 미게시. 독자가 최신 메시지에서 벗어났을 때만 넘긴다. 작성창 위 끝 쪽에 원형 `IconButton size="small"`(secondary)로 떠 있고, 스크롤 위치 판단은 제품이 한다 |

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `initialFocus` | `first-input` · `none` | `first-input` | 페이지 진입 시 상단·본문의 첫 유효 입력 또는 `initialFocusTarget` 칸에 한 번 포커스한다. 하단 `composer`는 자동 포커스 대상에서 제외한다(checkout 변경, 미게시). 기본값·진입 한정 정책 변경은 1.33.0부터 제공. 진입 종료 뒤 단계 변경·입력 표시로 자동 포커스를 다시 시작하지 않으며 하단 시트 안에서는 자동 포커스하지 않는다. [진입 포커스](screen-layout.md#진입-포커스) |
| `composer` | `ReactNode` | 필수 | footer에 고정되는 작성창. `ready`와 `empty`에서 보인다(빈 대화의 첫 메시지 입력). Native는 `loadingPlaceholder`로 첫 로딩을 그리는 동안에도 같은 자리에 두되 누를 수 없고 보조기술에서 숨긴다. 아래에 붙는 타임라인 자리표시가 작성창 높이만큼 밀리지 않게 하기 위함이다(2026-12-12 유틸버스 DM) |
| `headerAlignment` | `"center"` · `"start"` | `"center"` | 뒤로·도구 사이에 상대 이름을 가운데 둔다(카카오톡·인스타그램 실측) |
| `scroll` | `"content"` · `"screen"` | `"content"` | 가상화 목록이 스크롤을 소유하므로 작은 예제 외에는 바꾸지 않는다 |
| `contentInset` | `"default"` · `"none"` | `"default"` | 이미 gutter를 주는 route 안에서는 `"none"`으로 이중 여백을 막는다 |
| `state` | `ScreenContentState`(`{ kind: "ready" }` 또는 `{ kind, title, description? }`) | `{ kind: "ready" }` | ready 외에는 본문을 교체한다. composer는 loading·error·restricted에서 숨긴다(`loadingPlaceholder` 로딩은 누를 수 없는 채로 남긴다) |
| `as` (Web) | `"main"` · `"section"` | `"main"` | 제품 shell이 이미 `main`이면 `"section"` |
| 나머지 | `ScreenLayout`과 같음(`footer` 제외) | — | [ScreenLayout](screen-layout.md) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 폭 최대 `layout.readingMaxWidth` 720, 가운데 정렬; 높이는 host가 준 남은 높이(Web `block-size: 100%`, Native `flex: 1`) | `screenPatternRecipe.maxWidth`, Web `.hjm-screen`, Native `ScreenLayout` |
| 간격 | 헤더·footer padding `spacing.md` 16, 타임라인 본문 좌우 `chatMessageRecipe.timelineInset` 10(미게시, 위아래는 16); 헤더 안 간격 Web 16 / Native `spacing.sm` 12; 메시지 사이 간격은 `ChatMessage`의 `groupPosition`이 소유(타임라인 목록 gap 0) | `screenPatternRecipe.padding`·`itemGap`, Web `.hjm-screen__header` |
| 순서·정렬 | 헤더 → notice → 타임라인 → composer(footer) | `ScreenLayout` 렌더 순서 |
| 고정·스크롤 | 헤더·composer 고정, 타임라인이 content 스크롤; footer 위 테두리 1, Web은 하단 safe area만큼 padding을 늘린다 | Web `.hjm-screen__footer`, Native footer `borderTopWidth` |
| 좁은 폭·큰 글자 | 제목 열 최소 폭 `headerMinWidth` 120 × 글자 배율, 모자라면 actions가 다음 줄로 내려간다; Native safe area·키보드는 host | `screenPatternRecipe.headerMinWidth` |

## 꼭 지킬 것

- 모든 문구·상태 title은 제품 i18n에서 넘긴다. ready 외 상태에 빈 title을 주면 `TypeError`가 난다.
- 전송 성공 판정과 초안 초기화는 서버 영수증을 받은 제품이 한다. `onSend`는 원문만 넘긴다.
- Native는 safe area와 탭/상단 navigation inset을 host가 먼저 뺀다. `KeyboardAvoiding`과 제품 keyboard adapter를
  동시에 감싸지 않는다.
- 가상화 목록을 `scroll="screen"` 안에 넣어 스크롤 컨테이너를 중첩하지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 배치 | `layoutStyle`, `className`(시각 override 금지) | `layoutStyle` |
| 높이 | host가 남은 높이 제공 | `flex: 1` |
| 스크롤 연결 | 없음 | `scrollRef`, `scrollProps`(`refreshControl`, `keyboardDismissMode` 등) — `scroll="screen"`이거나 상태 교체 중일 때만 ScrollView가 있다 |
| 테스트 id | 없음 | `testID` |

### 상대 프로필 이동 (2026-10-25, 개발 소스)

헤더 사진을 회원 프로필로 연결할 때 `avatarAction={{ label: t("profile.open"), onPress: () => openMember(peer.id) }}`를 준다.
Web·Native 모두 같은 계약이며 제품이 회원 ID·이동 경로·번역 문구를 소유한다. 단체방의 헤더는 방을 나타내므로
회원 한 명의 프로필로 연결하지 않는다. 메시지 작성자는 `ChatMessage.avatarAction`으로 따로 연결한다.
동작이 없으면 기존 장식 표시를 유지한다. 동작이 있으면 44px/pt 버튼으로 노출하고 장식 사진만 보조기기에서 숨긴다.
기존에는 헤더 사진 전체가 숨겨져 프로필 이동 컨트롤을 넣어도 접근할 수 없었다.
일반 `ScreenLayout`의 같은 자리는 `titleLeadingAction`을 사용한다.

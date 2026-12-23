# 채팅

- 단계: 화면
- 상태: 배포
- 지원: Web · Native
- 적용: 구성 API 지침 참조
- 검토일: 2026-10-17
- 근거: [반복 화면 조합](../../screen-patterns.md); 공통 API와 실제 Web·Native 예제의 슬롯·상태를 대조해 중복 조립 방지. 2026-10-06 사용자 승인으로 스토리북 배포(이전 `실험/화면/공통 화면/채팅`, [승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정))
- 스토리북: `배포/화면/소통/채팅`

공통 구조·배치·상태·배지의 소유권은 [화면과 구성 선택](../SELECTION.md#소유권)을 따른다. 앱은 데이터·문구·브랜드·추가 기능을 공개 슬롯과 콜백으로 연결한다. 아래 코드 골격을 앱별 기본 구조 복제의 근거로 사용하지 않는다. 전용 화면 API가 없는 제품 콘텐츠는 `ScreenLayout`의 본문에 HJM 구성을 연결한다.

## 목적

ChatScreen을 사용해 채팅 흐름을 구성한다. 제품이 데이터·권한·서버 확정·문구를 공급하며, 예제의 메모리 저장을 운영 저장으로 취급하지 않는다.

## 영역 구조

```text
host: 남은 높이·safe area·키보드
└─ 헤더 → 메시지 타임라인 → 작성창
```

| 영역 | 컴포넌트 | 위치 | 크기·간격 |
| --- | --- | --- | --- |
| 바깥 틀 | ChatScreen | route 본문 | [API 배치 규칙](../components/chat-screen.md#배치), host 남은 높이 |
| 내용 | 공개 슬롯 | 헤더 → 메시지 타임라인 → 작성창 | 화면 recipe의 sectionGap·itemGap; 슬롯 안은 각 지침 토큰 |
| 상태 | state 또는 해당 API 상태 | 본문 자리·비차단 notice | 입력 중 실패는 본문 높이와 초안을 유지 |

## 버튼과 행동 위치

| 행동 | 컴포넌트·tone | 위치 | 개수·순서 |
| --- | --- | --- | --- |
| 작업 | ChatScreen 공개 행동 슬롯 | 전송은 composer 끝; 답장은 메시지의 명시 행동과 제스처 | 같은 표면에 경쟁하는 primary 하나만 |
| 복구 | Button·secondary | 오류 근처 | 재시도할 대상과 범위를 표시 |

## 상태

| 상태 | 화면 모습 | 행동 |
| --- | --- | --- |
| 기본 | 헤더 → 메시지 타임라인 → 작성창 | 각 공개 콜백을 제품 상태에 연결 |
| 로딩 | 최초 조회는 본문 상태, 저장은 해당 행동 pending | 중복 제출 차단; 성공을 먼저 표시하지 않음 |
| 빈 | 타임라인 중앙에 첫 대화 안내, composer 유지 | 바로 첫 메시지 작성 |
| 오류 | 전송 실패는 초안과 타임라인을 유지하고 notice로 안내 | 실패 원인과 재시도 경로 제공 |


### 첫 메시지부터 실패 복구까지

| 상황 | 연결 | 유지·복구 |
| --- | --- | --- |
| 첫 메시지 | empty + composer | 미게시(1.18.0 이후): 첫 입력을 허용한다. 로딩·오류·권한 제한은 composer를 숨긴다 |
| 전송 중 | ready 또는 empty 유지, composer.pending | 입력 snapshot과 요청 식별자를 제품이 보관한다 |
| 전송 실패 | 같은 초안·첨부·답장 대상, notice | 동일 메시지 재시도와 새 메시지 전송을 구분한다 |
| 전송 확정 | receipt의 메시지 id로 목록 반영 | 확정된 초안만 비우며 사용자가 그 뒤 쓴 내용은 지우지 않는다 |

## 사용하는 지침

| 지침 | 쓰는 곳 |
| --- | --- |
| [ChatScreen](../components/chat-screen.md) | 필수 props·슬롯·플랫폼 차이 |
| [Button](../components/button.md) | 동작·로딩·보조 행동 |
| [ScreenLayout](../components/screen-layout.md) | 화면 높이·본문 교체·스크롤 소유 |

## 코드 골격

```tsx
// Web — host가 실제 남은 높이를 준다(예: height: 100dvh)
import { ChatMessage, ChatScreen, MessageComposer } from "@hjmds/react/screens";

<ChatScreen
  title={t("chat.title")}
  state={isPending ? { kind: "loading", title: t("chat.loading") } : messages.length ? { kind: "ready" } : { kind: "empty", title: t("chat.empty") }}
  composer={<MessageComposer value={draft} label={t("chat.input")} sendLabel={t("chat.send")}
    pending={sending} onValueChange={setDraft} onSend={send} />}
>
  {/* 뒤집은 열은 끝에서 멈춘다: 최근 대화에서 시작하고 새 메시지·작성창 높이 변화에도 끝에 붙어 있다 */}
  <div role="group" aria-label={t("chat.timeline")} tabIndex={0}
    style={{ display: "flex", flexDirection: "column-reverse", flex: 1, minBlockSize: 0, overflowY: "auto" }}>
    <div style={{ flexShrink: 0 }}>
      {messages.map((m) => (
        <ChatMessage key={m.id} direction={m.direction} author={m.author} timestamp={m.timestamp}
          {...(m.deliveryLabel ? { deliveryLabel: m.deliveryLabel } : {})}>
          {m.text}
        </ChatMessage>
      ))}
    </div>
  </div>
</ChatScreen>
```

```tsx
// Native — host가 safe area·키보드를 한 번 처리한다
import { FlatList } from "react-native";
import { ChatMessage, ChatScreen, MessageComposer } from "@hjmds/react-native/screens";
import { Text } from "@hjmds/react-native/primitives";

<ChatScreen
  title={t("chat.title")}
  state={isPending ? { kind: "loading", title: t("chat.loading") } : messages.length ? { kind: "ready" } : { kind: "empty", title: t("chat.empty") }}
  composer={<MessageComposer value={draft} label={t("chat.input")} sendLabel={t("chat.send")}
    pending={sending} onValueChange={setDraft} onSend={send} />}
>
  {/* 기본 scroll="content": 가상 목록이 스크롤을 소유한다. inverted라 최신 메시지가 data의 처음이다 */}
  <FlatList
    inverted
    data={newestFirst}
    keyExtractor={(m) => m.id}
    renderItem={({ item: m }) => (
      <ChatMessage direction={m.direction} author={m.author} timestamp={m.timestamp}
        {...(m.deliveryLabel ? { deliveryLabel: m.deliveryLabel } : {})}>
        <Text>{m.text}</Text>
      </ChatMessage>
    )}
  />
</ChatScreen>
```

`ChatScreen`의 `scroll` 기본값은 `"content"`다(본문은 스크롤하지 않고 자식 목록이 스크롤을 소유한다). 메시지 목록은
HJM이 제공하지 않으므로 제품이 고른다: Native는 `FlatList`, Web은 가변 높이 가상 목록 또는 짧은 기록의 뒤집은 열(`column-reverse`).
두 방식 모두 최근 대화에서 시작한다. `inverted`에서는 입력 중 표시가 `ListHeaderComponent`, 맨 위 날짜가 `ListFooterComponent`다.
HJM `Timeline`(이벤트 연표)과 `VirtualList`(고정 `rowHeight`)는 높이가 제각각인 메시지 목록용이 아니다.
`deliveryLabel`은 선택 prop이라 값이 없을 때 `undefined`를 넘기지 않고 조건부 spread로 뺀다(`exactOptionalPropertyTypes`).
콜백·데이터·지역화 함수는 제품에서 공급한다.

## 다크·좁은 폭

| 조건 | 바뀌는 것 |
| --- | --- |
| 다크 | semantic 색으로 내용과 표면을 함께 전환; 예제 브랜드 색을 제품 기본값으로 복사하지 않음 |
| 좁은 폭 | 320px부터 한 열로 읽기 순서 유지. 가상화 본문은 scroll=content, 중첩 스크롤 금지 |
| 키보드 | Native host가 safe area와 키보드를 한 번 처리; Web은 포커스된 입력과 footer 가림 확인 |

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 메시지 목록 | 제품 가변 높이 가상 목록 또는 짧은 기록의 `column-reverse` 스크롤 영역 | `FlatList` `inverted`(기본 `scroll="content"`) |
| 키보드 | 브라우저가 처리, footer 가림만 확인 | host 키보드 어댑터 또는 `KeyboardAvoidingView` 하나로 감싼다(둘 다 쓰지 않음) |

## 함정

- 대화 정보에 들어갔다 돌아와도 입력과 답장 대상을 유지한다. 원문 이동은 현재 메시지 목록에서 대상에 스크롤하고, Web은 원문 host로 초점도 옮긴다. 같은 원문을 다시 누르면 강조 시간을 다시 시작하며 언마운트 시 타이머를 정리한다.
- 전송 실패 예약은 읽음 저장 실패 예약과 구분해 다른 화면의 행동을 실패시키지 않는다.
- 전송 실패는 초안과 타임라인을 유지하고 notice로 안내.
- Storybook은 실제 서버·OS 권한·라우터 연동 증거가 아니다. 기본·다크와 실패/복구를 각각 확인한다.
- 긴 대화를 `scroll="screen"` + map으로 그리지 않는다. Native는 `FlatList`(기본 `scroll="content"`, 답장 원문 이동은 `scrollToIndex`), Web은 가변 높이 가상 목록이다. Web 예제의 뒤집은 열은 짧은 고정 기록이라서다.
- 대화를 맨 위에서 시작하지 않는다. 2026-12-23 화면 판정에서 마지막 말풍선이 작성창 위에서 잘리고 입력 중 표시가 보이지 않았다. 위로 올라가 읽다가 보내면 목록을 끝(Native `scrollToOffset({ offset: 0 })`, Web `scrollTop = 0`)으로 돌린다.
- 실패 복구 스토리(`실패와 초안 복구`)는 다음 전송 실패를 예약하는 데모 도구로 연다.

## 근거

- 첫 메시지부터 실패 복구까지 상황 표: 2026-10-13 전수 점검 — 최초 조회와 변경 요청의 상태를 같은 골격으로 설명하던 부분을 구체화했다.

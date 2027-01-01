# ContextMenu

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-17
- 근거: [ContextMenu](../../context-menu.md), [선택 어댑터](../../optional-adapters.md), recipe `menuRecipe`
- 스토리북: `배포/컴포넌트/탐색/상황별 메뉴`

## 언제 쓰나

Web에서 제품이 소유한 영역(카드·목록 행·캔버스)의 우클릭·길게 누르기·Shift+F10에 명령 목록을
띄울 때 쓴다. 같은 명령은 화면의 다른 경로(버튼·Menu)에도 있어야 한다. Native는 추가 의존성 없는
canonical `ContextMenu`(`@hjmds/react-native/context-menu`, 2026-10-16 도입)가 채팅 길게 누르기 메뉴와 같은
모양(배경 어둡게 + 누른 위치 근처 카드, 행 높이 48, 아이콘 24 칸, 위험 항목 빨간 글자)으로 연다. 대화 목록·댓글처럼
행을 길게 눌러 여는 동작 목록은 이것을 쓴다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 버튼을 눌러 여는 명령 목록 | [Menu](menu.md) |
| 앱 상단 메뉴 막대(Web) | [Menubar](menubar.md) |
| 목록 행을 밀어 나오는 행동 | [SwipeActions](swipe-actions.md) |
| 텍스트 선택·링크·이미지 위의 브라우저 기본 메뉴 대체 | 쓰지 않는다([계약](../../context-menu.md)) |
| 버튼으로 여는 Native 행동 목록 | [Menu](menu.md), [Sheet](sheet.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ContextMenu` | 기본 | `@hjmds/react`, `/context-menu` | `/context-menu` |
| `NativeContextMenu` | 지원 중단 예정(OS 메뉴 어댑터). 새로 쓰지 않고 `ContextMenu`를 쓴다 | 없음 | `/context-menu-native` |

`NativeContextMenu`는 root에서 재노출되지 않는다. `@hjmds/react-native/context-menu-native`로만 import한다.

## 최소 사용 예

```tsx
// Web
import { ContextMenu } from "@hjmds/react/context-menu";

<ContextMenu
  accessibilityLabel={t("post.actions")}
  items={[
    { id: "share", label: t("post.share"), textValue: t("post.share"), icon: <Share size={20} /> },
    { id: "delete", label: t("post.delete"), textValue: t("post.delete"), tone: "danger", icon: <Trash2 size={20} /> },
  ]}
  onAction={(id) => runPostAction(post, id)}
>
  <PostCard post={post} />
</ContextMenu>
```

```tsx
// Native canonical — 호스트 Pressable의 탭·이름은 그대로, 길게 누르기와 접근성 동작만 더한다
import { ContextMenu } from "@hjmds/react-native/context-menu";

<ContextMenu accessibilityLabel={t("chat.rowMenu")} onAction={(id) => runRowAction(room, id)}
  items={[
    { id: "unread", label: t("chat.markUnread"), icon: <MailOpen /> },
    { id: "block", label: t("chat.block"), tone: "danger", icon: <Ban /> },
  ]}>
  <Pressable accessibilityRole="link" accessibilityLabel={summary} onPress={openRoom}><ConversationRow {...row} /></Pressable>
</ContextMenu>
```

```tsx
// Native (선택 어댑터, 지원 중단 예정. 기존 코드용)
import { NativeContextMenu } from "@hjmds/react-native/context-menu-native";
import { Pressable } from "react-native";

<NativeContextMenu
  items={[
    { id: "share", label: t("post.share") },
    { id: "delete", label: t("post.delete"), tone: "danger" },
  ]}
  onAction={(id) => runPostAction(post, id)}
>
  <Pressable accessibilityRole="button" accessibilityLabel={t("post.open")}>
    <PostCardBody post={post} />
  </Pressable>
</NativeContextMenu>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| Web `items` | `{ id, label, textValue, shortcut?, disabled?, tone?: "default" \| "danger", icon? }[]` | — (필수) | `ContextMenuItem` = `MenuItemDescriptor` + `icon`. `description`은 그리지 않는다. `icon`은 장식(`aria-hidden`)이며 `currentColor`로 항목 색(위험 포함)을 따른다 |
| Native `items` | `{ id: string, label: string, disabled?, tone?: "default" \| "danger", icon? }[]` | — (필수) | 비거나 id 중복·빈 라벨이면 `TypeError`. 위험 항목의 색을 정하지 않은 HJM `Icon`은 위험색을 따르고, Lucide 아이콘은 색을 직접 넘긴다 |
| `onAction` | Web `(id: Key) => void` · Native `(id: string) => void` | — (필수) | 고른 항목 id. 메뉴는 닫힌다 |
| Web `accessibilityLabel` | `string` | — (필수) | 메뉴 이름 |
| `title` (Web · Native canonical) | `string` | 없음 | 미게시(2026-12-18). 누른 대상의 이름을 항목 위에 흐린 한 줄(`menuRecipe.title`: `label` 글자, 좌우 `spacing.md` 16 · 위아래 `spacing.xs` 8, 넘치면 말줄임)로 보인다. 항목이 아니라 눌리지 않고 키보드 이동·타이핑 검색에서도 건너뛴다. Native는 화면 읽기 도구가 머리글로 읽고, Web은 메뉴 이름(`accessibilityLabel`)이 이미 있으니 장식으로 둔다. 여러 대상이 한 화면에 있어 메뉴만 보고 무엇에 대한 행동인지 알 수 없을 때(격자의 타일·폴더) 쓴다 |
| Native `onOpenChange` | `(open: boolean) => void` | — | OS 메뉴가 열리고 닫힐 때 |
| Native canonical `open` · `anchorY` | `boolean` · `number` | 없음(비제어) | 미게시(2026-12-08). `open`을 주면 제어형이다: 자식에 `onLongPress`를 붙이지 않고 `open`·`onOpenChange`로만 여닫는다. 접근성 동작("메뉴")은 그대로 자식에 붙어 `onOpenChange(true)`를 부른다. `anchorY`는 메뉴를 여는 창 기준 y(놓은 지점), 없으면 창 가운데. 제품 제스처 host가 "들었다가 뗄 때" 메뉴를 여는 경우(유틸버스 홈 폴더 설계 H1)에 쓰며, 가짜 이벤트로 `onLongPress`를 부르지 않는다 |
| Native canonical `anchorX` | `number` | 없음(읽기 시작 쪽 여백) | 미게시(2026-12-30). 제어형 메뉴를 거는 창 기준 x. 창 가운데보다 오른쪽이면 메뉴 오른쪽 끝이, 왼쪽이면 왼쪽 끝이 그 자리에 오고 화면 여백 안에 머문다. 위쪽 끝의 ＋처럼 버튼이 여는 메뉴에 버튼의 바깥쪽 끝을 준다 |
| Web `layoutStyle` | 배치 전용 style | — | 영역 래퍼(흐름 안)에 붙는다. 떠 있는 메뉴는 배치하지 않는다 |
| Web `className` | `string` | — | 영역 래퍼 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 메뉴(Web): 최대 폭 `min(24rem, 90vw)`, 최대 높이 뷰포트 높이 − 2×`spacing.md`(16). 항목 최소 높이 `control.minTouchTarget` 44. 감싼 영역 래퍼(`.hjm-context-menu-host`)는 `min-inline-size: 0`만 가지며 크기·여백을 더하지 않는다 | `packages/react/src/styles.css` `.hjm-context-menu*` |
| 간격 | 메뉴 안쪽 여백 `spacing.xs` 8(`menuRecipe.surface.padding`, Menu와 같다. 2026-10-06까지 4, 1.13.0 변경), 항목 여백 `spacing.xs` 8 · `spacing.sm` 12, 아이콘 칸 24 · 아이콘–라벨, 라벨–단축키 간격 `spacing.sm` 12(Native canonical과 같다) | `packages/react/src/styles.css` `.hjm-context-menu__item` |
| 순서·정렬 | 항목은 `items` 배열 순서대로 위에서 아래로 그린다. 아이콘은 라벨 앞이며, 한 항목이라도 아이콘이 있으면 모든 항목이 빈 칸을 두어 라벨 시작선이 맞는다(두 플랫폼, 2027-01-01). 라벨이 남은 폭을 차지하고 단축키는 끝에 붙고 줄바꿈하지 않는다. 우클릭·길게 누르기는 누른 좌표, Shift+F10·메뉴 키는 영역의 시작 쪽 아래 모서리에 메뉴를 연다 | `packages/react/src/context-menu.tsx`, `src/context-menu.ts` |
| 고정·스크롤 | `position: fixed`로 뜨고 뷰포트 밖으로 넘치면 안쪽으로 밀어 넣는다. 최대 높이를 넘으면 메뉴 안에서 스크롤한다 | `packages/react/src/context-menu.tsx` |
| 좁은 폭·큰 글자 | 좁은 폭에서는 최대 폭이 `90vw`로 줄고 항목 라벨은 줄바꿈한다. Native `NativeContextMenu`의 위치·크기·미리보기는 OS가 정한다 | `packages/react/src/styles.css` |

```text
┌ 카드(ContextMenu 영역) ─────────────────┐
│                 ● 우클릭·길게 누른 지점   │
│                 ┌──────────────────────┐ │
│                 │ 공유          ⌘S     │ │  항목 최소 높이 44
│                 │ 삭제(danger)         │ │
│                 └──────────────────────┘ │
└──────────────────────────────────────────┘
키보드로 열면 메뉴 왼쪽 위가 영역의 왼쪽 아래 모서리에 붙는다(RTL은 시작 쪽).
```

## 꼭 지킬 것

- Native `ContextMenu`는 길게 눌러 열릴 때 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `selection`을 울린다. `open`으로 여는 제품 제스처는 제품이 울린다.
- Native 앱은 루트에 [OverlayScopeProvider](overlay-scope-provider.md)를 둔다. 메뉴를 연 화면이 바뀌면 canonical `ContextMenu`가 닫히고 고른 항목도 실행하지 않는다. OS 메뉴인 `NativeContextMenu`는 대상이 아니다.
- 메뉴 이름·항목 라벨은 i18n 키로 넣는다. 위험한 행동은 `tone: "danger"`로 표시하고 실행 전 확인은 제품이 한다.
- Web 항목은 `MenuItemDescriptor`(`id`·`label`·`textValue` 필수, `shortcut`·`disabled`·`tone` 선택)다.
  `description`은 타입에 있지만 ContextMenu는 그리지 않는다.
- Web 영역은 `tabIndex=0` 래퍼가 되어 키보드로 열 수 있다. 같은 명령을 다른 보이는 경로에도 둔다.
- Web에서 열린 메뉴의 Tab·Shift+Tab은 메뉴를 닫고 메뉴를 연 자리의 다음·이전 요소로 간다. 열린 메뉴 안을 우클릭하거나 길게 눌러도 메뉴는 그대로 있다. Alt·Ctrl·⌘를 함께 누른 방향키·Home·End는 브라우저 몫이다(Alt+← 뒤로 가기 등).
- `NativeContextMenu`의 `children`은 접근 가능한 native 요소 하나다(`asChild`로 트리거가 된다).
  항목이 비거나, id가 중복되거나, id·라벨이 비면 실행 중 `TypeError`다.
- 메뉴 색·모양은 OS(Native)와 `menuRecipe`(Web)가 소유한다. 임의 색은 지원하지 않는다.

### Native 선택 어댑터 설치 조건

- `zeego` 3.0.6이 optional peer다. zeego가 요구하는 `@react-native-menu/menu` 1.2.2,
  `react-native-ios-context-menu` 3.2.1, `react-native-ios-utilities` 5.2.0도 package.json의 optional peer로
  고정돼 있다. 이 subpath를 쓰는 앱만 설치한다. 기본 entry는 이 peer 없이 동작한다.
- native module이라 개발 클라이언트를 다시 빌드해야 하고 Expo Go로는 확인할 수 없다.
- 배포된 HJM은 workspace patch를 적용해 주지 않는다. `@hjmds/react-native/docs/patches/`의 menu·
  ios-context-menu·ios-utilities patch를 앱에 복사해 등록한 뒤 빌드한다([선택 어댑터](../../optional-adapters.md)).
- 2026-10에 optional native peer가 없는 앱에서 다른 선택 subpath(celebration·effect-surface·qr-code·
  thinking-orb·toast-liquid)가 tsc·테스트는 통과하고 기기 Metro에서 크래시를 냈다. 이 subpath도
  peer를 import하므로 기기에서 실행해 확인한다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 구현 | `ContextMenu` | `NativeContextMenu` |
| 여는 방법 | 우클릭, 터치 길게 누르기(500ms), Shift+F10·메뉴 키 | OS 길게 누르기 |
| 메뉴 접근성 이름 | `accessibilityLabel`(필수) | 없음(자식 요소가 이름을 가짐) |
| 항목 `textValue`·`shortcut` | 있음 | 없음 |
| 열림 알림 | 없음 | `onOpenChange(open)` |
| 성숙도 | stable | 선택형 어댑터 stable (canonical ContextMenu와 별도) |

Web 활성 항목은 실제 마우스 이동으로만 바꾸며(1.15.0 변경), 늦은 경계 이벤트만으로 키보드 선택을 덮지 않는다. 클릭·키보드 실행·포커스 복귀와
Native OS 어댑터는 기존 계약을 유지한다. 고정 대기 시간이 아니라 입력 의도로 구분한다.

## 근거

- 마우스 이동으로만 활성 항목 변경: 2026-10-07 Web 키보드 회귀에서 팝업이 정지한 커서 아래에 배치된 뒤 mouseenter가 활성 항목을 첫 항목으로 되돌리는 문제를 재현했다([검증 기록](../../../../../docs/qa/2026-10-07-command-records.md)).
- `title`: 2026-12-18 유틸버스 QA 15회차에서 홈 타일을 길게 눌러 연 메뉴가 「홈에서 빼기」만 보여 어느 미니앱에 대한 행동인지 알 수 없다는 지적을 받았다. 메뉴 이름(`accessibilityLabel`)은 화면 읽기 도구에만 들려서 보이는 사람에게는 대상이 없었다. iOS 상황 메뉴의 제목처럼 항목이 아닌 한 줄로 더했다.
- Web 항목 `icon`: 2026-10-17 화면 검토(S5)에서 같은 대화 목록 메뉴가 Native에서는 아이콘 24 칸과 함께, Web에서는 글자만으로 그려지는 차이를 확인해 Web ContextMenu에 같은 칸을 추가했다.

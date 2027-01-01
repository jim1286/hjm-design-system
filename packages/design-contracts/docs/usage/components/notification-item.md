# NotificationItem

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.17.1
- 검토일: 2027-01-01
- 근거: [반복 화면 조합](../../screen-patterns.md), Web·Native `src/screens.tsx`·`src/screen-flows.tsx`; 기존 개별 지침을 새 규격으로 통합. 예제 스토리는 2026-10-06 사용자 승인으로 스토리북 배포([승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정)). 스토리북 배포는 API 게시가 아니다(`적용` 참고)
- 스토리북: `배포/컴포넌트/데이터 표시/알림 목록 항목`, `배포/구성/정보 표시/알림 항목`, `배포/화면/소통/알림함`

## 언제 쓰나

알림함의 알림 한 행에 쓴다. [ListRow](list-row.md)에 읽음 여부(점)와
제목 뒤 시각을 더한 조합이다. 탭 동작·링크는 ListRow 그대로다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 알림이 아닌 일반 목록 행 | [ListRow](list-row.md) |
| 알림함 화면 전체 틀 | [NotificationInboxScreen](notification-inbox-screen.md) |
| 화면 위에 잠시 뜨는 알림 | [Toast](toast.md) |
| 화면 안에 남는 상태 안내 | [Notice](notice.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `NotificationItem` | supplemental, 루트 barrel에 없음 | `/screens` | `/screens` |

`@hjmds/react/screens`, `@hjmds/react-native/screens`로만 import한다. 추가 optional peer는 없다.

## 최소 사용 예

```tsx
// Web
import { NotificationItem } from "@hjmds/react/screens";

<NotificationItem
  read={n.read}
  statusLabel={n.read ? t("inbox.read") : t("inbox.unread")}
  timestamp={formatRelative(n.createdAt)}
  title={n.title}
  actorName={n.actor.name}
  description={n.body}
  leading={senderAvatar}
  href={n.url}
/>
```

```tsx
// Native
import { NotificationItem } from "@hjmds/react-native/screens";

<NotificationItem
  read={n.read}
  statusLabel={n.read ? t("inbox.read") : t("inbox.unread")}
  timestamp={formatRelative(n.createdAt)}
  title={n.title}
  actorName={n.actor.name}
  description={n.body}
  onPress={() => openNotification(n)}
/>
```

### 제품이 공급할 것

| prop | 내용 |
| --- | --- |
| `read` | 읽음 여부(필수). 안 읽음이면 `leading` 앞 여백에 브랜드 점 하나가 선다. 바탕색이나 굵은 제목은 없다 |
| `statusLabel` | 지역화 읽음 상태 문구(필수). 화면에 그리지 않고 접근성 이름에만 넣는다. 여기에 알림 종류를 넣던 제품은 눈에 보이는 종류를 `avatarBadge`로 옮긴다 |
| `timestamp` | 제품이 포맷한 상대·절대 시각 문자열(필수). 제목 바로 뒤에 옅은 글자로 붙는다 |
| `actorName` | 선택. 문자열 제목 안의 행위자 이름. 제목에서 이 이름만 굵다(600) |
| `avatarBadge` | 선택. `leading` 모서리의 종류 배지. [NotificationRow](notification-row.md#축과-기본값)와 같은 값이며 `leading`이 있어야 그려진다 |
| `title`, `description` | 알림 내용 |
| `unreadLabel` | 선택. 안 읽음의 지역화 이름(예: "읽지 않음"). 그리지 않고 읽어 주기만 하며, `statusLabel`이 이미 그 말을 담으면 생략한다. 빈 문자열은 `TypeError` |
| 나머지 ListRow props | `leading`·`trailing`·`density`·`disabled` 등, 이동은 `href`/`onClick`(Web), `onPress`(Native) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | ListRow 크기·density와 내용 높이를 따른다. `leading`의 아바타는 `size`와 무관하게 44다. 안 읽음 점은 행 안쪽 여백에 서므로, 목록이 화면 여백에서 잘리지 않게 `rowPresentation="preview"`로 두고 목록 콘텐츠의 좌우 여백을 `notificationRowRecipe.paddingInline`(24)으로 준다 | `ListRow`, `notificationRowRecipe.unreadDot` |
| 간격 | ListRow 내부 간격; 행을 카드 padding으로 다시 감싸지 않고, 행 사이를 띄우지 않는다 | `ListRow` |
| 순서·정렬 | leading(+배지) → 제목과 시각 → `description` → trailing | Web·Native `NotificationItem` |
| 고정·스크롤 | 목록이 스크롤; 행 자체는 고정하지 않는다 | `NotificationInboxScreen` |
| 좁은 폭·큰 글자 | 제목·설명이 줄바꿈되며 행 높이가 늘어난다. `titleLines`를 주면 제목만 잘리고 시각은 남는다 | `NotificationItem` |

## 꼭 지킬 것

- 안 읽음 점을 `trailing`에 "•" 글자나 제품 View로 다시 그리지 않는다. HJM 점이 이미 말한다.
- Native 누르는 행의 접근성 이름은 제목 → 안 읽음 이름 → 설명 → `statusLabel · timestamp` 순으로 합성된다.
- 표시·탭·스크롤이 읽음 처리를 하지 않는다. 읽음 mutation은 제품이 `onPress`/`onClick` 또는 화면 정책에서 실행하고 `read`를 갱신한다.
- `selected`는 받지 않는다(타입에서 제외). 선택 목록이 필요하면 ListRow를 쓴다.
- 시각 포맷·상대시간은 제품 i18n에서 만든다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `title`, `description` 타입 | `ReactNode` | `string` |
| 상태 문구의 자리 | 제목 안 화면 숨김 글자 | 행의 합성 접근성 이름 |
| 이동 | `href`, `onClick` | `onPress` |
| 추가 슬롯 | `className`, `layoutStyle` | `titleMetadata`, `trailingAction`, `trailingText`, `layoutStyle` |
| 제목 굵기 | 본문 400, 행위자 이름 600 | 같다. `NotificationItemProps`에는 `titleStyle`이 없다(1.13.0 변경) |

## 근거

2027-01-01 사용자 승인: 누가·무엇을 했는지가 먼저 읽히도록 이름만 굵게, 시각은 제목 뒤로, 안 읽음은 표시 하나로 정리했다. 그 표시는 같은 날 사용자 결정으로 옅은 바탕에서 `leading` 앞 점으로 바뀌었다. 굵은 제목·“상태 · 시각” 줄을 대신한다.

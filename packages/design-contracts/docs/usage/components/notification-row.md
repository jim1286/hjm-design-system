# NotificationRow

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.26.0
- 검토일: 2027-01-01
- 근거: [알림 화면](../screens/common-inbox.md), `src/screen-patterns.ts`의 `notificationRowRecipe`, 양 renderer `src/screens.tsx`
- 스토리북: `배포/컴포넌트/데이터 표시/알림 미리보기 행`

## 언제 쓰나

알림 목록에서 아바타와 종류 배지, 한 문장과 시간, 답글 내용 한 줄, 썸네일이나 작은 버튼을 나란히 배치한다. 2026-10-15 소비 앱이 같은 알림 배치를 각각 복제한 원인을 공통 구현에서 해결했다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 대화 목록 미리보기 | [ConversationRow](conversation-row.md) |
| 일반 설정·목록 행 | [ListRow](list-row.md) |
| 알림 화면 전체 틀 | [NotificationInboxScreen](notification-inbox-screen.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `NotificationRow` | 알림 한 행 표시 | `@hjmds/react/screens` | `@hjmds/react-native/screens` |

## 최소 사용 예

```tsx
// Web
import { NotificationRow } from '@hjmds/react/screens';
<NotificationRow avatar={avatar} actorName={actor.name} preview={message} metadata={timeLabel} detail={replyText}
  avatarBadge={{ tone: "danger", render: (props) => <Heart {...props} fill={props.color} /> }}
  unread={unread} unreadLabel={t("inbox.unread")} separator={index > 0}
  action={{ label: accessibleSummary, disabled: !destination, onActivate: openNotification }} />
```

```tsx
// Native
import { NotificationRow } from '@hjmds/react-native/screens';
<NotificationRow avatar={avatar} actorName={actor.name} preview={message} metadata={timeLabel} detail={replyText}
  avatarBadge={{ tone: "danger", render: (props) => <Heart {...props} fill={props.color} /> }}
  unread={unread} unreadLabel={t("inbox.unread")} separator={index > 0}
  action={{ label: accessibleSummary, disabled: !destination, onActivate: openNotification }} />
```

`action`·`separator`는 로컬 개발 중인 미게시 보완이다. 번뚝이 각 플랫폼에 클릭/비활성 host와
서로 다른 구분선 inset을 복제해 본문 시작점과 선이 어긋난 것이 계기다. 이 보완 전의 설치 패키지에서는
기존 바깥 링크/Pressable host를 사용한다. 로컬 소스에서 API를 확인한 뒤 이관한다.

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| avatar | ReactNode | 필수 | 행위자 아바타. `size`를 달리 줘도 44로 그린다(2027-01-01: 소비처마다 크기가 달라 배지가 얼굴을 덮었다) |
| preview | ReactNode | 필수 | 인라인 텍스트 콘텐츠. 상호작용 요소를 넣지 않는다 |
| actorName | string | 없음 | 문자열 `preview` 안의 행위자 이름. 문장에서 이 이름만 굵다(600). `avatarAction`이 있으면 이름을 눌러도 같은 프로필로 간다 |
| metadata | string | 필수 | 현지화된 시간. 문장 바로 뒤에 옅은 글자로 붙는다 |
| detail | string | 없음 | 답글·댓글 내용. 문장 아래 한 줄, 넘치면 말줄임 |
| avatarBadge | `{ render, tone? }` 또는 ReactNode | 없음 | 아바타 아래 끝 모서리의 종류 배지. `render`가 받은 `color`·`size`·`strokeWidth`를 Lucide 아이콘에 넘긴다. `tone`은 [Badge](badge.md)와 같고 기본 `brand`, 좋아요는 `danger`(빨간 하트) |
| thumbnail | ReactNode | 없음 | 대상 썸네일 |
| trailing | ReactNode | 없음 | 작은 팔로우 버튼처럼 행과 따로 누르는 컨트롤 하나. 눌러도 행이 열리지 않는다. `action`과 함께 쓴다 |
| unread | boolean | false | 아바타 앞 여백의 브랜드 점 하나(`notificationRowRecipe.unreadDot`). 바탕색·글자·굵은 문장은 없다 |
| unreadLabel | string | 없음 | 안 읽음의 지역화 이름. 화면에는 그리지 않고 행 이름 뒤에 읽어 준다(`action.label`에 이미 있으면 생략). 빈 문자열은 TypeError |
| action | `{ label: string, onActivate(): void, disabled?: boolean }` | 없음 | 미게시. 이동/권한은 제품이 결정하고 버튼 대상·포커스·피드백은 HJM 소유. 빈 label은 TypeError |
| separator | boolean | false | 미게시. 같은 날짜 구역의 두 번째 행부터 true. 행 위에서 미리보기 시작점에 맞춘 구분선 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 아바타·썸네일 44, 종류 배지 22(아이콘 12, 둘레 2는 행 바탕색) | `notificationRowRecipe` |
| 간격 | 가로 gap 12, 내용 gap 4, 안쪽 여백 세로 12 · 가로 28(안 읽음 점이 본문 끝선인 16에 선다, 2027-01-02) | 같은 recipe |
| 순서·정렬 | 아바타(+배지) → 문장과 시간 / 상세 한 줄 → 썸네일 → `trailing`, 세로 가운데 | 양 renderer |
| 고정·스크롤 | 바깥 목록 host 소유 | 별도 scroller 없음 |
| 좁은 폭·큰 글자 | 문장은 최대 2줄 말줄임. 시간은 잘리지 않고, 함께 들어가지 않으면 다음 줄에 선다. 아바타·썸네일은 줄지 않는다 | `previewLines: 2`, `detailLines: 1`, `flexShrink: 0` |

구분선의 시작점은 행 여백 28 + 아바타 44 + 간격 12 = 84이며 제품은 이를 다시 계산하지 않는다.

배지의 크기·자리·둘레는 HJM이 소유하고 앱은 아이콘과 색조만 고른다. 앱은 별도 행 padding을 넣지 않는다.

2027-01-01 사용자 승인: 누가·무엇을 했는지가 먼저 읽히도록 이름만 굵게, 시간은 문장 뒤로, 안 읽음은 표시 하나로 정리했다. 같은 날 사용자 결정으로 그 표시를 옅은 바탕에서 아바타 앞 점으로 바꾸고 모든 앱의 기본으로 했다(이어진 바탕이 조각난 판처럼 보였다).

## 꼭 지킬 것

`action`을 주면 바깥 버튼/링크를 추가하지 않는다. HJM이 하나의 버튼과 전체 접근성 이름을 제공하며
비활성은 콜백을 실행하지 않는다. 가상화·드래그 등 외부 target이 필요한 기존 소비자는 `action` 없이
바깥 링크/Pressable 하나에서 이동·disabled·전체 접근성 이름을 연결할 수 있다. 이때 내부는 보조 기술에 숨겨지므로 안 읽음도 바깥 이름에 넣고, `trailing`은 쓰지 않는다. `preview`는 인라인 텍스트 콘텐츠다. HJM 내부 색·간격을 제품 CSS로 덮지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 낭독 숨김 | 루트 `aria-hidden="true"` | `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"` |
| 배지 둘레 | 사진을 도려내 행 바탕이 그대로 보인다 | 화면·카드 바탕색을 칠한다 |
| 강제 색상 모드 | 안 읽음 점이 강조색으로 남는다 | 해당 없음 |

## 관련 지침

[알림 화면](../screens/common-inbox.md), [ConversationRow](conversation-row.md), [ListRow](list-row.md).

### 회원 프로필 이동 (2026-10-25)

`avatarAction={label,onPress}`는 발신자 프로필, `action`은 알림 목적지다. 두 컨트롤은 형제로 렌더링되며 프로필 누르기로 알림 읽음 처리를 실행하지 않는다. `actorName`의 이름도 같은 프로필로 간다(2026-12-31). 이름은 별도 조작으로 읽히지 않으며 보조 기술에는 사진의 동작이 대신한다.

# QuickActions

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-07
- 근거: `quickActionsRecipe`·`validateQuickActions`, 양 renderer `src/quick-actions.tsx`. 2026-12-07 Utilverse 미니앱 정보 화면의 동작 타일(좋아요 · 리믹스 · 홈에 추가 · 공유하기)을 GitHub Mobile 저장소 머리(Star · Fork · Watch)와 같은 구성으로 흡수했다.
- 스토리북: 없음

## 언제 쓰나

항목 상세 화면 머리 아래에 **대등한 동작 2~4개를 같은 폭의 타일 한 줄**로 둘 때 쓴다. 각 타일은 Lucide 글리프 위에 짧은 낱말을 둔다.
네 낱말을 글리프 옆에 두면 휴대폰 폭에 들어가지 않기 때문이다. 좋아요·홈에 추가처럼 켜고 끄는 동작은 `selected`로 상태를 알린다.

베타(개발 소스·미게시) API다. 독립 supplemental로만 내보내며 root에는 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 동작이 하나(해보기 같은 주 행동) | [Button](button.md) |
| 주 행동과 보조 행동이 위계가 다름 | `primary`·`secondary` [Button](button.md) 묶음 |
| 다섯 개 이상 또는 덜 쓰는 동작 | 더보기 [Menu](menu.md) |
| 화면 상단 막대의 아이콘 동작 | [IconButton](icon-button.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `QuickActions` | 대등한 동작 타일 줄. 베타 | `@hjmds/react/quick-actions` | `@hjmds/react-native/quick-actions` |
| `QuickAction`·`QuickActionsProps`·`QuickActionIconRenderProps` | 타입 | 같은 경로 | 같은 경로 |
| `quickActionsRecipe` | 타일 높이·간격·바탕·글리프 크기 | `@hjmds/design-contracts/recipes` | 같은 경로 |

## 최소 사용 예

```tsx
// Web
import { Heart, GitFork } from "lucide-react";
import { QuickActions } from "@hjmds/react/quick-actions";
<QuickActions label={t("miniapp.actions")} actions={[
  { id: "like", label: t("like"), selected: liked, onPress: toggleLike, renderIcon: (p) => <Heart {...p} /> },
  { id: "remix", label: t("remix"), onPress: remix, renderIcon: (p) => <GitFork {...p} /> },
]} />
```

```tsx
// Native
import Heart from "lucide-react-native/icons/heart";
import { QuickActions } from "@hjmds/react-native/quick-actions";
<QuickActions label={t("miniapp.actions")} actions={[
  { id: "like", label: t("like"), accessibilityLabel: liked ? t("unlike") : t("like"), selected: liked,
    onPress: toggleLike, renderIcon: ({ size, strokeWidth, color }) => <Heart size={size} strokeWidth={strokeWidth} color={color} /> },
  { id: "remix", label: t("remix"), onPress: remix, renderIcon: (p) => <GitFork {...p} /> },
]} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 동작 묶음 이름(toolbar 이름) |
| `actions` | `QuickAction[]` 2~4개 | 필수 | 범위 밖이면 RangeError, id 중복·빈 낱말은 TypeError |
| `QuickAction.selected` | boolean | 없음 | 켜고 끄는 동작만. 보조기술에 선택됨으로 알린다. 두 번째 바탕색은 칠하지 않는다 |
| `QuickAction.loading`·`disabled` | boolean | false | `loading`이면 바쁨으로 알리고 누름을 막는다(돌림표 없음) |

타일은 `surface` 면이다. `surface="elevated"` Sheet·Dialog 안이나 `bg`가 `surface`와 같은 흰 캔버스에서는 바탕과 같은 색이라 타일이 사라지므로, 회색으로 채우지 않고 가는 `border` 선(`quickActionsRecipe.tile.edge`, `cardEdge`, 2026-12-09 흰 캔버스 추가)으로 나눈다. 오버레이가 정하므로 제품은 따로 넘기지 않는다(2026-12-08 포트폴리오 규칙 "회색 채움을 배경색으로 쓰지 않는다", 유틸버스 미니앱 더보기 시트, 개발 소스·미게시).
| `QuickAction.renderIcon` | `({ size, strokeWidth, color }) => ReactNode` | 필수 | 크기 16, `stroke.strong`, 본문 잉크 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 타일 최소 높이 44(`control.minTouchTarget`), 안쪽 여백 `xs`/`xxs`, 글리프 16, 낱말 `label` medium 한 줄 | `quickActionsRecipe.tile` |
| 간격 | 타일 사이 `spacing.xs`, 글리프–낱말 `spacing.xxs` | 같은 recipe |
| 순서·정렬 | 제품이 준 순서. 타일은 같은 폭으로 줄을 채우고 내용은 가운데 | 같은 recipe |
| 고정·스크롤 | 화면 본문과 함께 스크롤된다 | 없음 |
| 좁은 폭 | 낱말이 한 줄 말줄임된다. 낱말은 짧게(좋아요·리믹스·홈에 추가·공유하기) | 같은 recipe |

## 꼭 지킬 것

- 타일 바탕은 테마 `surface`와 `md` 모서리다. 제품이 그라데이션·브랜드 색으로 칠하지 않는다.
- 선택 상태는 제품 글리프(채운 하트 등)와 접근성 상태로 보인다. 타일 바탕을 바꾸지 않는다.
- 동작 수가 바뀌어도 타일 폭은 같다. 한 타일만 넓히지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 묶음 | `role="toolbar"` | `accessibilityRole="toolbar"` |
| 선택·바쁨 | `aria-pressed`·`aria-busy`·`aria-disabled` | `accessibilityState { selected, busy, disabled }` |

## 함정

- Utilverse 원래 타일은 누를 때 크기가 줄었다(spring scale). QuickActions는 공통 `opacity.pressed`로 누름을 보이고, 글리프 선 두께도 2.2가 아니라 `stroke.strong`이다.

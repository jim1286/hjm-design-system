---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

유틸버스 미니앱 화면에서 제품이 따로 그리던 공통 크롬·면·행을 HJM 공개 API로 옮겼다(2026-12-07). 모두 추가 옵션이며 기존 기본값과 모양은 그대로다.

면과 숫자
- Surface `tone: "filled"`(Web·Native): 테마 `surface`로 채우고 테두리 없는 묶음 카드. radius를 생략하면 tone이 정한다(`filled` `xl`, 나머지는 기존과 같은 `lg`). Card `tone="filled"`도 `bordered`·`radius`를 생략하면 tone을 따른다.
- List `appearance: "filled"`(Web·Native): 같은 카드에 행을 담는다. `listRecipe.appearances`가 색 역할과 radius를 소유한다. 떠 있는 면(시트·대화상자 `surface="elevated"`) 안에서는 `surfaceAlt`로 칠해 면과 구분된다.
- Statistic `density: "hero"`(Web·Native): 화면의 결과 숫자 하나를 `heroNumeric` 44/52 고정폭 숫자로 그린다. `StatisticGroup`은 받지 않는다(`validateStatisticGroupDensity`). Web은 `--hjm-type-hero-numeric-size`·`-line-height` 변수를 낸다.
- StatisticGroup `arrangement: "inline"`과 `getItemAction`(Web·Native): 값 → 이름 순의 한 줄 메타 통계("7 써본 사람 · 5 팔로워"), 항목마다 선택적 누름 행동. `getItemAction`은 inline에서만 받는다.

오버레이
- Dialog·AlertDialog·Sheet `surface: "elevated"`(Web·Native): 캔버스색 어두운 화면 위에서 떠 있는 면으로 칠한다.
- Sheet `titleVisibility: "visible"`(Web·Native): 손잡이 아래 작은 시작 정렬 제목.
- ChoiceRow 시트(Web·Native): 작은 제목 아래 `List appearance="filled"` 카드 하나와 선택된 행 끝의 체크. 이미 체크된 행을 누르면 저장 없이 닫힌다. 선택 상태는 Native `selected`, Web `aria-current`.
- ChoiceRow `open`·`onOpenChange`(Web·Native, 둘 다 주거나 생략): 화면이 초점을 잃을 때 호스트가 시트를 닫을 수 있다. 생략하면 지금처럼 ChoiceRow가 열림을 소유한다.
- ChoiceRow `leadingIcon`(Web·Native): 행 표시를 ListRow `leadingIcon`으로 그려 주변 설정 행과 같은 색 판을 쓴다. `leading`과 함께 줄 수 없다.
- PhotoSourceSheet `onRemove`·`labels.remove`·`appearance: "filled"`·`surface`(Web·Native): 현재 사진 지우기 행을 마지막 카드에 따로 둔다(`validatePhotoSourceRemoval`).
- 내부 사진 보기·자르기 화면은 제품 brand palette를 이어받는다(Provider `brandPaletteMode: "extend"`).

행·링크·배지
- ListRow `leadingIcon`(Web·Native): 평면 색 판 위 흰 글리프(`plate`) 또는 판 없는 글리프(`glyph`). `leading`과 함께 줄 수 없다. 그라데이션은 없다.
- Link `tone: "neutral"`·`size: "small"`(Web·Native).
- CounterBadge `dot`(Native, Web과 같게)과 NotificationBell `indicator: "dot"`(Web·Native): 숫자 없는 점을 글리프 모서리에 둔다(`resolveIconButtonDotOffset`).
- FollowListScreen `density`(Web, Native와 같게).
- Native ToastRegion·Web ToastProvider `topOffset`: 화면 머리 높이(`screenHeaderHeight`)만큼 위쪽 알림을 내린다.

화면 크롬
- BottomNavigation `capsule`: `leadingAction`과 `configuration.primaryActionPlacement: "inline"`(`resolveBottomNavigationInlineActionIndex`·`validateBottomNavigationLeadingAction`, `bottomNavigationRecipe.leadingAction`).
- `TopBarActionGroup`(Web·Native): 끝 열 도구 2~3개를 구분선 있는 한 알약으로 묶는다(`validateTopBarActionGroup`, `topBarRecipe.actionGroup`).
- `EntryFocusBoundary`(Web·Native, `/screens`): 화면 안에 끼운 미리보기 화면이 진입 초점을 가져가지 않게 한다.

새 베타 컴포넌트(독립 하위 경로, root 아님)
- `IdentityLink`(`/identity-link`): 22 아바타와 닉네임을 한 프로필 링크로, 흐린 꼬리는 링크 밖에(`identityLinkRecipe`·`validateIdentityLink`).
- `QuickActions`(`/quick-actions`): 대등한 동작 2~4개를 같은 폭 타일 한 줄로(`quickActionsRecipe`·`validateQuickActions`).
- `ItemSummary`(`/item-summary`): 항목 상세 머리 — 56 그림, 만든 사람, 제목, 설명, 원본 링크, 통계 줄(`itemSummaryRecipe`·`validateItemSummary`).

공개 지도: 2026-11-04에 분류 없이 내보낸 `CalendarFoldHeader`를 Calendar 보조 이름으로 분류했다.

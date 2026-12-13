---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
"@hjmds/react": minor
---

유틸버스 미니앱 흡수 2차(`docs/design/utilverse/HJM_EXTENSION_DESIGN_2.md`)에 맞춰 네 컴포넌트를 추가형으로 넓혔다. 기존 공개 prop의 뜻은 바꾸지 않았다.

`CellGrid`(Native): `renderCell`이 세 번째 인자로 칸 내용 모양(`color`·`size`·`strokeWidth`)을 받고, `null`·`undefined`를 돌려준 칸은 `text`를 그린다. 판(`board`)에 칠하지 않는 `quiet` 톤, 데이터 시각화 팔레트에서 오는 `category1`~`category8` 톤(글자 대비 4.5:1 계약 테스트)을 더했다. `onCellPress`는 선택이 되어 생략하면 보기 전용 격자가 되고(키패드는 거절), 칸마다 `readOnly`를 줄 수 있다. 계약에 `resolveCellGridCategoryColors`·`resolveCellGridGlyphSize`·`cellGridCategoryTones`를 더했다.

`SwipeDeck`(Native): 버튼·접근성 행동으로 넘길 때 카드가 제자리에서 `motion.slow`로 날아가고 방향 표지가 함께 떠오르며, 다음 카드가 `motion.normal`로 커져 올라온다. 동작 줄이기에서는 그대로 즉시 바뀐다.

`SwipeActions`: Native를 Gesture Handler `Pan` + Reanimated로 다시 만들었다(`ReanimatedSwipeable` 제거). 열기·닫기·되튐 판정은 새 계약 `@hjmds/design-contracts/components/swipe-actions`의 `"worklet"` 함수가 하고, 오른쪽 행동은 글자 폭에 맞춘 평평한 칸으로 드러나며 행 끝의 `ellipsis` 버튼이 같은 행동을 연다. 선택 prop `onArmedChange`·`rowSurface`·`active`를 더했다. Web은 `actionsLabel`을 주면 같은 접힌 행동 모양(더보기 버튼·Esc 닫기·`rowId`/`openRowId`/`onOpenRowChange`·`rowSurface`)을 쓰고, 주지 않으면 지금 DOM 그대로다.

`VirtualList`(Web·Native): `height`를 생략하면 자리를 채운다(Native 첫 `onLayout`, Web `ResizeObserver`; 잰 높이 0이면 `TypeError`). `rowHeight`에 `"singleLine"`·`"twoLine"` 이름을 받고(`resolveVirtualListRowHeight`), `scrollRef`로 `VirtualListHandle`(`scrollToOffset`·`scrollToIndex`·`scrollToEnd`)을 넘긴다. Native는 `ScreenLayout scroll="content"` 본문에서 본문 여백만큼 뻗고, `scroll="screen"` 본문에서 자리를 채우려 하면 `TypeError`를 던지며, 시트 안에서는 `SheetScrollView`로 스크롤한다. `SheetScrollView`는 가로 바깥 여백을 감싸는 응답 상자로 옮긴다.

# SwipeArea

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-25
- 근거: `src/swipe-area.ts`, Native `src/swipe-area.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

판 전체를 위·아래·왼쪽·오른쪽으로 **밀어서** 움직이는 놀이(숫자 합치기, 밀어 푸는 판)에 쓴다. 손가락이 닿는 순간 손동작을
가져가므로 스크롤되는 화면 안에서도 화면이 따라 움직이지 않는다. 화면 읽기를 켜면 아래에 방향 버튼 네 개가 나온다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 칸을 눌러 두는 판 | [CellGrid](cell-grid.md)의 `onCellPress` |
| 조각 하나를 집어 다른 자리로 옮기는 판 | [PieceBoard](piece-board.md) |
| 카드를 좌우로 넘겨 고르기 | [SwipeDeck](swipe-deck.md) |
| 목록 줄을 밀어 행동 보기 | [SwipeActions](swipe-actions.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SwipeArea` | 밀기를 방향으로 알리는 영역. 베타 | 없음 | `@hjmds/react-native/swipe-area` |
| `SwipeAreaProps`·`SwipeAreaDirection` | 타입 | 없음 | 같은 경로 |
| `resolveSwipeAreaDirection` | 이동량을 방향으로 | `@hjmds/design-contracts/components/swipe-area` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { SwipeArea } from "@hjmds/react-native/swipe-area";

<SwipeArea onSwipe={move} directionLabels={{ up: "위로", down: "아래로", left: "왼쪽으로", right: "오른쪽으로" }}>
  <CellGrid label="판" columns={4} cells={cells} />
</SwipeArea>
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 안에 든 판의 크기 | `swipe-area.ts` |
| 간격 | 화면 읽기용 버튼 줄과 판 사이 `spacing.sm` | 없음 |
| 순서·정렬 | 판, 그 아래 버튼 줄 | 없음 |
| 고정·스크롤 | 영역 안에서는 화면이 스크롤되지 않는다. 점수·안내·버튼은 밖에 둔다 | 없음 |
| 좁은 폭 | 안에 든 판을 따른다 | 없음 |

## 꼭 지킬 것

- 안에는 누르는 것을 두지 않는다. 누르기와 밀기가 한 칸에서 겹치면 어느 쪽인지 사람이 알 수 없다.
- 한 번 댄 손가락은 방향 하나만 알린다. 영역 안에서는 화면이 스크롤되지 않으므로 화면 높이를 다 채우지 않는다.

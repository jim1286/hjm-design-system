# PieceBoard

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-25
- 근거: `src/piece-board.ts`(`pieceBoardRecipe`와 자리 계산), Native `src/piece-board.tsx`·`src/internal/owned-touch.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/조각 판`

## 언제 쓰나

조각을 집어 **다른 자리로 옮기는** 판에 쓴다. 블록 놓아 줄 지우기, 차 빼기, 말 옮기기, 배 놓기처럼 칸에 맞는 놀이와
축구 작전판, 방 가구 배치, 자리 배치처럼 거의 아무 데나 두는 배치를 함께 다룬다. 조각은 여러 칸을 덮을 수 있고, 아직 놓지 않은
조각은 판 아래 받침에서 기다린다. 자리는 언제나 0부터 세는 정수 칸 번호 `{ column, row }` 하나다.

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 칸을 눌러 켜고 끄거나 두는 판(오목·틱택토) | [CellGrid](cell-grid.md) |
| 판 전체를 한 방향으로 밀기(숫자 합치기) | [SwipeArea](swipe-area.md) |
| 목록의 순서 바꾸기 | [SortableCollection](sortable-collection.md) |
| 선 그리기 | [DrawingPad](drawing-pad.md) |
| 시트(`Sheet`) 안 | 화면 본문에 둔다. 아래로 끌 때 시트가 함께 움직이지 않는지 확인하지 않았다 |
| 임의 각도 회전, 두 손가락 확대, 화면보다 큰 판, 저절로 내려오는 블록 | 없음 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `PieceBoard` | 조각을 옮기는 판. 베타 | 없음 | `@hjmds/react-native/piece-board` |
| `pieceBoardCells` | 조각이 어느 자리에서 덮는 칸 | 없음 | 같은 경로 |
| `PieceBoardProps`·`PieceBoardPiece`·`PieceBoardPlace`·`PieceBoardCell`·`PieceBoardTone`·`PieceBoardLabels` | 타입 | 없음 | 같은 경로 |
| `pieceBoardRecipe`와 자리 계산 함수 | 크기·색 역할·끌기 계산 | 없음 | `@hjmds/design-contracts/components/piece-board` |

`react-native-gesture-handler`가 필요하다.

## 최소 사용 예

Web: 없음.

```tsx
// Native — 블록 놓기
import { PieceBoard, pieceBoardCells } from "@hjmds/react-native/piece-board";

<PieceBoard
  label={t("blocks.board", { score })}
  columns={8}
  rows={8}
  traySlots={3}
  pieces={waiting.map((block) => ({ ...block, at: null }))}
  filled={filled}
  labels={labels}
  onMove={(id, at) => {
    const block = waiting.find((entry) => entry.id === id);
    if (!block) return;
    setFilled(clearFullLines([...filled, ...pieceBoardCells(block, at).map((cell) => ({ ...cell, tone: block.tone ?? "brand" }))]));
    setWaiting(waiting.filter((entry) => entry.id !== id));
  }}
/>
```

```tsx
// Native — 차 빼기. 앞차에서 저절로 멈추므로 길을 따로 검사하지 않는다
<PieceBoard
  label={t("cars.board")}
  columns={6}
  rows={6}
  pieces={[
    { id: "mine", accessibilityLabel: t("cars.mine"), at: mine, width: 2, axis: "x" },
    { id: "truck", accessibilityLabel: t("cars.truck"), at: truck, height: 3, axis: "y", tone: "category2", text: "1" },
  ]}
  marked={[{ column: 5, row: 2, text: t("cars.exit") }]}
  labels={labels}
  onMove={(id, at) => moveCar(id, at)}
/>
```

`labels.position`은 `onMove`와 같은 번호를 받는다: `position: (at) => t("board.place", { row: at.row + 1, column: at.column + 1 })`.

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 판 이름. 들을 만한 형편("블록 판, 지운 줄 3개")을 담는다 |
| `columns`·`rows` | 1~40 정수 | 필수 | 벗어나면 RangeError. 칸 놀이는 12까지, 자유 배치는 20~40 |
| `pieces` | `PieceBoardPiece[]` | 필수 | 뒤의 조각이 위에 그려진다. id가 비거나 겹치면 TypeError |
| `filled` | `{ column, row, tone?, text? }[]` | 없음 | 벽, 이미 놓인 블록. `allowOverlap`이어도 놓이지 않는다 |
| `marked` | `{ column, row, tone?, text? }[]` | 없음 | 바닥에 옅게 칠하는 칸(출구, 갈 수 있는 곳). 막지 않는다 |
| `surface` | `"cells"` · `"plain"` | `"cells"` | `plain`은 칸을 그리지 않는다. 칸이 16pt보다 좁으면 `cells`여도 그리지 않는다 |
| `allowOverlap` | boolean | `false` | 조각끼리 겹쳐 놓을 수 있다(말 잡기, 선수 나란히) |
| `canPlace` | `(id: string, at: PieceBoardPlace) => boolean` | 없음 | 놀이의 규칙만 답한다. 판 밖과 겹침은 판이 이미 막았다. 끄는 동안 여러 번 불리므로 상태를 바꾸지 않는다 |
| `onMove` | `(id: string, at: PieceBoardPlace) => void` | 필수 | 새 자리에 놓였을 때 한 번. 여기서 `at`을 바꾸지 않으면 조각이 돌아간다 |
| `onRemove` | `(id: string) => void` | 없음 | 판의 조각을 받침에 놓았을 때. `at`을 `null`로 바꾼다 |
| `traySlots` | number | `0` | 비어 있어도 남겨 두는 받침 자리 |
| `pieceAction` | `{ label, onPress: (id: string) => void }` | 없음 | 고른 조각을 한 번 더 눌렀을 때(돌리기, 이름 고치기). 화면 읽기에는 사용자 지정 동작으로 나온다 |
| `labels` | `{ position, tray, blocked, place, cancel, up, down, left, right }` | 필수 | 자리 이름과 버튼 이름 |
| `renderPiece` | `(piece, appearance) => ReactNode` | 없음 | `text` 대신 그릴 내용. `null`이면 `text`. `appearance`를 Lucide 아이콘에 펼친다. 누름 대상이 아니다 |
| `disabled` | boolean | `false` | 판을 흐리게 하고 모두 막는다 |
| `children` | ReactNode | 없음 | 칸 대신 바닥에 그리는 것(경기장 선, 방 도면). 눌리지도 읽히지도 않는다 |

### 조각

| 키 | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `accessibilityLabel` | string | 필수 | 조각 이름("빨간 차"). 자리는 판이 덧붙인다 |
| `at` | `{ column, row }` · `null` | 필수 | 왼쪽 위 칸. `null`이면 받침 |
| `width`·`height` | 정수 | `1` | 덮는 칸 수. 90도 돌리기는 둘을 바꾼다 |
| `shape` | `string[]` | 없음 | `["#.", "##"]`처럼 `#`이 칸인 모양. `width`·`height`를 대신한다 |
| `tone` | `neutral` · `brand` · `category1`~`category8` | `brand` | [CellGrid](cell-grid.md)의 범주 색과 같다 |
| `text` | string | 없음 | 짧은 글자 |
| `round` | boolean | `false` | 둥근 말, 선수 |
| `axis` | `"x"` · `"y"` | 없음 | 그 줄로만 미끄러지고 앞에 있는 것에서 멈춘다 |
| `locked` | boolean | `false` | 이 조각만 옮기지 못한다. 흐려지지 않는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 칸은 정사각형이고 놓인 자리의 폭에서 내림으로 정한다. 판의 최대 폭 520, 가운데 | `resolvePieceBoardLayout` |
| 간격 | 칸 사이와 틀 안쪽 `spacing.xxs` 4, 판과 받침 `spacing.sm` 12, 판과 버튼 줄 `spacing.sm` 12 | `pieceBoardRecipe` |
| 순서·정렬 | 판, 받침, 대신하는 버튼 줄. 판과 화살표는 RTL에서도 뒤집지 않는다 | `piece-board.tsx` |
| 고정·스크롤 | 판과 받침 안에서는 화면이 스크롤되지 않는다. 점수·안내·버튼은 밖에 둔다. `layoutStyle={{ flex: 1 }}`로 높이가 묶이면 버튼 줄을 뺀 높이에 맞춰 줄어든다 | `internal/owned-touch.tsx` |
| 좁은 폭 | 칸이 줄어든다. 자유 배치의 조각은 화면에서 44pt쯤 되게 `width`·`height`를 준다(폭 343의 24열이면 3칸 42pt) | `resolvePieceBoardLayout` |

## 꼭 지킬 것

- `onMove`에서 **바로** 상태를 바꾼다. 서버 응답을 기다렸다 바꾸면 조각이 돌아갔다가 다시 간다.
- `disabled`는 지금 아무도 못 옮기는 판이라 흐려진다. 상대의 말처럼 흐리지 않고 막을 것은 조각의 `locked`다.
- 말을 잡는 놀이는 `allowOverlap`에 상대 말을 `locked`로 두고, 갈 수 있는지를 `canPlace`로 답한다. 잡힌 말은 `onMove`에서 뺀다.
- 돌리기는 `pieceAction`에서 한다. 돌린 모양이 판을 넘거나 겹치면 바꾸지 않는다.
- 색만으로 가르지 않는다. 조각에 글자나 아이콘을 함께 넣고 `accessibilityLabel`에 뜻을 담는다.
- `filled`·`marked`의 `text`는 화살표로 그 자리에 갔을 때만 읽힌다. 판 전체 형편은 `label`에 담는다.

### 움직이는 방법

- **끌기:** 받침의 조각과 88pt보다 낮은 판의 조각은 손가락 위 24pt로 떠오른다. `axis` 조각은 떠오르지 않고 자기 줄을 따라 미끄러진다. 끄는 동안 테두리가 보이면 놓이고, 없으면 돌아간다. 가장 가까운 칸이 막혔으면 0.75칸 안의 다음 칸에 놓인다.
- **눌러서 옮기기:** 조각을 누르고 갈 자리를 누른다. 고른 뒤에는 조각을 정확히 누른 때만 다른 조각으로 보고, 그 밖은 갈 자리다. 놓을 수 없는 자리를 누르면 고른 것만 풀린다.
- **버튼으로 옮기기:** 화면 읽기가 켜져 있거나 스위치 제어처럼 접근성 활성화로 골랐으면 화살표·놓기·받침·취소 버튼이 나온다. 지금 자리는 테두리로 보이고, 놓을 수 없으면 점선이다. 13열 이상에서는 `열 ÷ 12`를 내림한 칸씩 간다(24열이면 두 칸).
- 끊긴 터치, 끄는 중 사라지거나 잠기거나 다른 사람이 옮긴 조각은 콜백 없이 앱이 말한 자리로 간다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/piece-board` |
| 두 번째 손가락 | — | Android는 끌기가 취소된다. iOS는 무시하고 이어질 것으로 보나 기기에서 확인하지 않았다 |
| 화면 읽기 | — | 판은 이름을 가진 그림 하나, 조각은 저마다 버튼(잠기거나 막히면 글) |

## 함정

- **자유 배치(`surface="plain"`에 20열이 넘는 판)는 기기에서 손으로 확인하기 전이다.** 이런 판을 내보내기 전에 실제 폰에서 조각을 잡고 놓아 본다. 떠오르는 높이와 넓은 과녁은 계산으로 고른 값이다.
- **`Sheet` 안에 두지 않는다.** 확인하지 않은 자리다.
- 던지지 않고 고쳐 그리는 것: 판 밖 조각은 안으로 당기고, 판보다 큰 조각은 받침에 두고, 모르는 `tone`은 `brand`로, `#`이 없는 `shape`는 `width` × `height`로 그리고, 판 밖의 `filled`·`marked`는 그리지 않는다. 소수 자리는 반올림한다. 개발 중에는 경고가 한 번 나온다.
- `axis` 조각은 지나가는 칸이 아니라 놓을 칸만 `canPlace`에 묻는다. 길을 막는 것은 `filled`나 다른 조각으로 둔다.
- 첫 측정 전에는 판을 그리지 않는다. 테스트에서는 재는 안쪽 View의 `onLayout`을 먼저 부른다.

## 근거

- PieceBoard 추가: 2026-12-25 유틸버스 부품. 미니앱은 손끝을 잴 수 없어 블록 놓기·차 빼기·작전판을 버튼으로 옮기고 있었다.
- CellGrid를 넓히지 않은 까닭: CellGrid는 칸이 주인이고 칸마다 누름과 이름이 있다. 여기서는 여러 칸을 덮는 조각이 주인이고 칸은 바닥이다. SwipeArea는 무엇을 잡았는지 모르고, SortableCollection은 순서만 있고 자리가 없다.
- 자유 자리도 칸 번호인 까닭: 소수 좌표를 따로 두면 저장 모양, 겹침 판정, 화살표 이동이 두 벌이 된다.
- 고른 뒤의 정확한 과녁: 폭 343의 24열 판은 한 칸이 14pt라 옆 조각의 44pt 과녁이 비어 있는 옆 칸까지 덮는다.
- 눌러서 옮기기를 모두에게 둔 까닭: 끌기만으로 되는 조작에는 누르기 대안이 있어야 한다(WCAG 2.5.7).

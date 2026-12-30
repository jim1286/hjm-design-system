# CellTrace

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 2.10.0
- 검토일: 2026-12-25
- 근거: `src/cell-trace.ts`(`cellTraceRecipe`·`validateCellTrace`·`cellBox`·`cellLine`·`linkCells`), `src/cell-grid.ts`(`cellGridRecipe`·`resolveCellGridLayout`), Native `src/cell-trace.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/칸 격자`

## 언제 쓰나

손가락으로 **칸을 따라 끄는 판**에 쓴다. 한붓그리기, 미로 길 긋기, 낱말 찾기, 네모로 묶기, 이어진 칸 지우기, 쓸어 칠하기, 시간표 쓸어 고르기가 해당한다.
부품은 손을 댄 뒤 지나간 칸 번호만 알린다. 그 칸들이 무엇이 되는지와 무엇을 보여 줄지는 제품이 정한다.

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 `react-native-gesture-handler`가 있어야 한다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 칸을 하나씩 누르기만 하는 판, 길게 누르는 판 | [CellGrid](cell-grid.md) |
| 판 전체를 위·아래·왼쪽·오른쪽으로 밀기 | [SwipeArea](swipe-area.md) |
| 칸과 상관없이 자유롭게 긋는 선 | [DrawingPad](drawing-pad.md) |
| [Sheet](sheet.md) 안의 판 | 화면 본문에 둔다. Sheet 안에서 끌기가 시트보다 먼저 잡히는지 기기에서 확인하기 전이다 |
| 칸마다 색 하나뿐인 큰 도안(최대 40×40) | [PatternBoard](pattern-board.md) |
| 그 밖에 화면보다 길어 스크롤해야 하는 판 | 판을 나눈다. 판 위에서는 화면이 스크롤되지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `CellTrace` | 따라 끄는 판. 베타 | 없음 | `@hjmds/react-native/cell-trace` |
| `CellTraceProps`·`CellGridCell`·`CellGridContentAppearance` | 타입 | 없음 | 같은 경로 |
| `cellBox` | path의 첫 칸과 끝 칸을 두 귀로 하는 네모의 모든 칸 | 없음 | `@hjmds/design-contracts/components/cell-trace` |
| `cellLine` | 첫 칸에서 끝 칸 쪽으로 여덟 방향 가운데 가장 가까운 곧은 줄 | 없음 | 같은 경로 |
| `linkCells` | 이웃한 칸만 잇는 끊기지 않는 길 | 없음 | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native — 한붓그리기·미로
import { linkCells } from "@hjmds/design-contracts/components/cell-trace";
import { CellTrace } from "@hjmds/react-native/cell-trace";

const [kept, setKept] = useState<readonly number[]>([START]);
const [now, setNow] = useState<readonly number[]>([]);
const follow = (path: readonly number[]) => linkCells(COLUMNS, [...kept, ...path]);

<CellTrace
  label={t("maze.label")}
  columns={COLUMNS}
  cells={cells}
  line={follow(now)}
  onTrace={setNow}
  onTraceEnd={(path) => { setKept(follow(path)); setNow([]); }}
  doneLabel={t("maze.done")}
/>
```

`now`에는 지금 긋는 path만 두고, 저장된 판은 `onTraceEnd`에서 한 번 바꾼다. 화면은 저장된 판과 `now`로 계산한다.

```tsx
// Native — path를 모양으로 바꾸기
const word = cellLine(COLUMNS, path).map((index) => LETTERS[index]).join("");       // 낱말 찾기
const sum = cellBox(COLUMNS, path).reduce((total, index) => total + (NUMBERS[index] ?? 0), 0); // 네모로 묶기
const same = linkCells(COLUMNS, path, { diagonal: true, canEnter: (to, from) => COLORS[to] === COLORS[from] }); // 이어진 칸
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 판 이름 |
| `columns` | number | 필수 | 2~10. 범위 밖은 RangeError다. 9 이하를 권한다(아래 좁은 폭) |
| `cells` | `CellGridCell[]` 1~100개, 행 우선 | 필수 | [CellGrid](cell-grid.md)와 같은 칸. `disabled`(흐려진다)와 `readOnly`(흐려지지 않는다. 벽·제목) 칸은 path에 들어가지 않는다 |
| `renderCell` | `(cell, index, appearance) => ReactNode` | 없음 | CellGrid와 같다. 부품 밖의 함수이거나 `useCallback`이어야 한다 |
| `onTrace` | `(path: readonly number[]) => void` | 없음 | 손을 대거나 새 칸에 들어갈 때. path는 지금까지 지나간 칸 **전부**이며 비어 있지 않다 |
| `onTraceEnd` | `(path: readonly number[]) => void` | 필수 | 손을 떼거나 터치가 끊긴 때 한 번. 톡 누르면 한 칸이다. 끄는 중에 열 수나 칸 수가 바뀌면 `[]`가 온다 |
| `line` | `readonly number[]` | 없음 | 칸 가운데를 잇는 선. 판에 없는 번호는 건너뛴다 |
| `doneLabel` | string | 필수 | 화면 읽기로 고르기를 끝내는 버튼 이름("다 골랐어요") |
| `disabled` | boolean | `false` | 판 전체를 흐리게 하고 막는다. 끄던 중이면 그때까지의 path로 끝난다 |
| `linkCells`의 `diagonal` · `canEnter` | boolean · `(to: number, from: number) => boolean` | `false` · 언제나 | 대각선 이웃 · 한 칸에서 다음 칸으로 갈 수 있는지(벽, 다른 색) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | CellGrid의 틀 있는 판과 같다(정사각 칸). 선 굵기는 칸 짧은 변의 0.6 | `resolveCellGridLayout`, `cellTraceRecipe.line` |
| 간격 | 칸 사이와 틀 안쪽 `spacing.xxs` 4. 판과 끝내기 버튼 사이 `spacing.sm` | `cellGridRecipe.variants.board`, `cellTraceRecipe.gap` |
| 순서·정렬 | 판, 그 아래 끝내기 버튼. 버튼은 화면 읽기가 켜졌거나 접근성 활성화로 고르기 시작했을 때만 나온다. 판은 RTL에서도 좌표를 뒤집지 않는다 | `cell-trace.tsx` |
| 고정·스크롤 | 판 위에서는 화면이 스크롤되지 않는다. 화면 높이를 다 채우지 말고 점수·안내·버튼은 판 밖에 둔다. `layoutStyle={{ flex: 1 }}`로 높이가 묶이면 작은 쪽에 맞춘다 | `internal/owned-touch.tsx` |
| 좁은 폭 | 칸이 32보다 작아져도 멈추지 않고 줄여 그린다. 폭 328에서 9열이 32, 10열은 28이다. 폭 343에서 10열은 29다 | `belowMinimum: "shrink"` |

## 꼭 지킬 것

- path를 앞의 값에 더하지 않는다. 그대로 바꿔 넣는다. 한 번의 보고에 칸이 여러 개 들어올 수 있다.
- 네모·곧은 줄·이어진 길은 `cellBox`·`cellLine`·`linkCells`로 구한다. 행과 열을 직접 계산하면 줄 끝에서 다음 줄로 넘어가는 실수가 난다.
- `cellBox`와 `cellLine`은 열 수만 알고 칸 수는 모른다. **마지막 줄이 덜 찬 판에서는 없는 칸 번호가 나올 수 있으니** 쓰기 전에 `index < cells.length`로 거른다.
- `renderCell`은 부품 밖의 함수나 `useCallback`으로 준다. 끄는 동안 화면이 자주 다시 그려지므로 새 함수를 매번 만들면 모든 칸의 내용이 그때마다 다시 그려진다.
- 선을 쓰는 판은 선이 없을 때도 `line={[]}`를 준다. `line`이 있다가 없어지면 칸의 겹이 바뀌어 칸 내용이 새로 만들어진다.
- 색으로 채운 판(`brand`·`category`)은 `line` 대신 칸의 `selected`로 보인다. 채운 색 위에서는 선이 구분되지 않는다.
- 벽과 제목 칸은 `readOnly`, 지나갈 수 있는 칸에는 붙이지 않는다.
- 지나온 칸으로 돌아오면 path에 다시 들어간다. 되감을지는 제품이 정하며 `linkCells`는 바로 앞 칸으로 돌아오면 마지막 칸을 뺀다.
- 선은 화면 읽기가 읽지 않는다. 지금 이어진 칸은 `selected`나 `accessibilityLabel`에 담는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/cell-trace` |
| 화면 읽기·스위치 제어 | — | 칸을 활성화하면 시작하고, 다음 칸을 활성화하면 그 칸까지 곧게 이은 칸들이 붙는다. `doneLabel` 버튼이 `onTraceEnd`를 부른다. iOS는 `onAccessibilityTap`, Android는 `activate` 동작으로 받는다 |
| 두 번째 손가락 | — | Android는 끌기가 거기서 끝난다(그때까지의 path로 `onTraceEnd`). iOS는 기기에서 확인하기 전이다 |

## 함정

- 첫 측정 전에는 칸을 그리지 않는다. 테스트에서는 판 이름이 붙은 View의 `onLayout`을 먼저 부른다.
- 판 밖으로 나가면 가장자리 칸에서 멈추고, 다시 들어온 칸부터 붙는다. 밖에서 지난 만큼은 채우지 않는다.
- 전화가 오는 등으로 터치가 끊겨도 `onTraceEnd`는 그때까지의 path로 온다. 취소로 따로 알리지 않는다.
- 스크롤되는 화면과 Sheet 안에서 끌기가 먼저 잡히는지, 화면 읽기의 활성화는 아직 기기에서 확인하지 않았다.

## 근거

- CellTrace 추가: 2026-12-25 유틸버스 부품 설계. 한붓그리기·낱말 찾기 같은 부탁을 칸을 하나씩 누르는 판으로만 만들 수 있었다.
- path 전체를 주는 콜백: 빠르게 쓸면 한 번에 칸이 여럿 들어오는데, 새 칸만 잇달아 주면 `setPath([...path, index])`가 마지막 칸만 남긴다.
- CellGrid와 나눈 까닭: 끌기가 스크롤을 이기려면 선택 peer인 `react-native-gesture-handler`가 있어야 하고 `./cell-grid`는 그것 없이 게시됐다. 누르기의 뜻도 다르다(CellGrid는 칸 밖으로 나가면 취소, 여기서는 닿는 순간 시작).
- 칸을 줄여 그리는 까닭: 열 수는 번호의 뜻이라 몰래 바꿀 수 없고, 폭은 기기마다 달라 만든 사람이 미리 볼 수 없다.
- 귀 자르기 0.6: 대각선이 가로와 세로로 8pt씩 어긋나도 옆 칸이 딸려 오지 않고, 가로·세로로는 줄 가장자리로 지나도 칸이 빠지지 않는다(38pt 칸에서 계산).
- 글자 아래의 선: 글자 위에 덮으면 선 3:1과 글자 4.5:1을 함께 지키는 불투명도가 두 테마 모두 없었다.

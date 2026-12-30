# PatternBoard

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-30
- 근거: `src/pattern-board.ts`, Native `src/pattern-board.tsx`·`internal/cell-tracer.ts`·`internal/owned-touch.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/도안 판`(Native)

## 언제 쓰나

비즈·코바늘 배색·십자수처럼 **칸마다 색 하나가 든 큰 도안**(최대 40×40)을 칠하거나 보고 따라갈 때 쓴다. 위에 도안 전체를 작은 그림으로 보이고,
아래에 그 가운데 한 창(기본 8×8)을 크게 연다. 큰 칸을 손가락으로 쓸어 칠하고, 지금 줄을 두 그림에 함께 표시한다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 100칸 이하이고 한 화면에 다 들어오는 판, 칸에 글자·아이콘·상태가 있는 판 | [CellGrid](cell-grid.md)(누르기) · [CellTrace](cell-trace.md)(쓸기) |
| 칸과 상관없이 자유롭게 그리기 | [DrawingPad](drawing-pad.md) |
| 날짜마다 얼마나 했는지 보이는 칸 | [ActivityHeatmap](activity-heatmap.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `PatternBoard` | 전체 그림과 큰 창이 있는 도안 판. 베타 | 없음 | `@hjmds/react-native/pattern-board` |
| `PatternBoardProps`·`PatternBoardColor`·`PatternBoardCell`·`PatternBoardLabels`·`PatternBoardPlace`·`PatternBoardWindow` | 타입 | 없음 | 같은 경로 |
| `patternBoardRecipe`·`validatePatternBoard`·`patternBoardPaths`·`resolvePatternBoardPaint` | 크기·검증·전체 그림 path·칸 색 | `@hjmds/design-contracts/components/pattern-board` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { PatternBoard } from "@hjmds/react-native/pattern-board";

const [cells, setCells] = useState<readonly (string | null)[]>(() => Array(30 * 40).fill(null));
const [paint, setPaint] = useState<string | null>("red");
const [row, setRow] = useState(0);

<PatternBoard
  label={t("pattern.board")}
  columns={30}
  rows={40}
  cells={cells}
  colors={[{ id: "red", color: "#d94f4f", symbol: "R" }, { id: "sky", color: "category1", symbol: "S" }]}
  paint={paint}
  onPaint={(indexes, color) => setCells((now) => { const next = [...now]; for (const index of indexes) next[index] = color; return next; })}
  currentRow={row}
  labels={{
    cell: ({ column, row, color, current }) => t("pattern.cell", { row: row + 1, column: column + 1, color: color ? t(`pattern.color.${color.id}`) : t("pattern.empty"), current }),
    window: ({ column, row, columns, rows }) => t("pattern.window", { fromRow: row + 1, toRow: row + rows, fromColumn: column + 1, toColumn: column + columns }),
    up: t("pattern.up"), down: t("pattern.down"), left: t("pattern.left"), right: t("pattern.right"),
  }}
/>
<Button onPress={() => setRow((now) => Math.min(now + 1, 39))}>{t("pattern.nextRow")}</Button>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 큰 창의 접근성 이름 |
| `columns` · `rows` | 2~40 정수 | 필수 | 도안 크기. 범위 밖은 RangeError다 |
| `cells` | `(string \| null)[]`, 행 우선 | 필수 | 색 id, 빈칸은 null. 길이는 `columns × rows`와 같아야 한다(아니면 RangeError). 바꿀 때는 새 배열을 준다 |
| `colors` | `{ id, color, symbol? }[]` | 필수 | `color`는 `category1`~`category8`(테마를 따른다)이나 여섯 자리 hex(실물 실·비즈 색, 두 테마에서 같다). 다른 값은 TypeError다. `symbol`은 큰 칸에 그리는 한두 글자 |
| `onPaint` | `(indexes, color) => void` | 없음 | 한 번 쓸 때마다 손을 떼면 한 번. 지나간 칸 번호(겹치지 않음)와 쓸기 시작할 때의 `paint`. 없으면 보기만 하는 판이다 |
| `paint` | string · null | `onPaint`가 있으면 필수 | 칠할 색 id. null은 지우기다. 빠뜨리면 TypeError다 |
| `currentRow` | number · null | `null` | 지금 줄(0부터). 바뀌면 창이 그 줄을 가운데에 두도록 움직인다. 도안 밖의 번호는 아무 줄도 표시하지 않는다 |
| `windowColumns` · `windowRows` | 4~10 정수 | 8 · 8 | 창의 칸 수. 도안이 더 작으면 도안 크기다 |
| `initialWindow` | `{ column, row }` | 첫 열, 지금 줄이 가운데 | 처음 창의 왼쪽 위 칸 |
| `onWindowChange` | `(at) => void` | 없음 | 창이 움직였을 때. 보던 자리를 저장할 때 쓴다 |
| `labels` | `cell`·`window`·`up`·`down`·`left`·`right` | 필수 | 화면 읽기 문구. `cell`은 칸의 자리·색·지금 줄인지를, `window`는 창의 자리와 크기를 받는다(0부터) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 전체 그림의 긴 변은 96~200, 큰 창은 폭을 채우되 520까지. 폭 343에서 8열 칸은 38, 10열은 29 | `patternBoardRecipe.overview.side`, `maxWidth` |
| 간격 | 그림과 화살표 `spacing.md` 16, 그 아래 창까지 `spacing.sm` 12, 큰 칸 사이 `spacing.xxs` 4 | `patternBoardRecipe.gaps` |
| 순서·정렬 | 전체 그림, 그 오른쪽에 화살표 네 개, 아래에 큰 창. 색 고르기와 줄 넘기기 버튼은 제품이 판 밖에 둔다. RTL에서도 좌우를 뒤집지 않는다 | `pattern-board.tsx` |
| 고정·스크롤 | 전체 그림 위와 칠할 수 있는 큰 창 위에서는 화면이 스크롤되지 않는다. 화면 높이를 다 채우지 않는다. 보기만 하는 큰 창 위에서는 스크롤된다 | `internal/owned-touch.tsx` |
| 좁은 폭 | 폭이 약 268보다 좁으면 화살표가 전체 그림 아래로 내려간다 | `resolvePatternBoardOverviewCell` |

도안이 창보다 크지 않으면 전체 그림과 화살표 없이 큰 창만 나온다.

## 꼭 지킬 것

- `onPaint`에서 `cells`를 **바로** 바꾼다. 쓰는 동안의 색은 판이 스스로 보이다가 손을 떼면 놓는다. 저장을 기다렸다 바꾸면 그동안 옛 색이 보인다.
- 되돌리기는 `onPaint` 한 번을 한 단계로 한다.
- 이미 그 색인 칸도 번호에 들어온다. 바뀐 칸 수를 셀 때는 제품이 비교한다.
- 바탕과 비슷한 색(흰 실)이 있거나 색이 여럿이면 `symbol`을 준다. 전체 그림에서는 바탕과 비슷한 색과 빈칸이 구분되지 않는다.
- 색 이름은 `labels.cell`에 말로 넣는다. `symbol`은 화면 읽기가 읽지 않는다.
- 지금 줄이 몇 번째인지는 판 밖의 글로도 보인다. 아래에서 위로 뜨는 도안이면 제품이 번호를 거꾸로 센다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/pattern-board` |
| 화면 읽기 | — | 큰 칸을 활성화하면 그 칸 하나가 바로 칠해진다(`onPaint([index], paint)`). 화살표로 창을 옮기면 `labels.window`를 읽어 준다. iOS는 `onAccessibilityTap`, Android는 `activate` 동작이다 |
| 동작 줄이기 | — | 창은 언제나 움직임 없이 바로 옮겨진다 |

## 함정

- `cells`를 제자리에서 고치면(`cells[3] = "red"`) 전체 그림이 다시 그려지지 않는다.
- 색을 `colors`에서 지우면 그 색이던 칸은 빈칸으로 그려지고 개발 중에 한 번 경고한다. 데이터는 그대로다.
- 쓰는 중에 창이 움직이거나 도안 크기가 바뀌면 쓸기가 거기서 끝난다. 크기가 바뀐 때는 `onPaint`가 오지 않는다.
- 첫 측정 전에는 아무것도 그리지 않는다. 테스트에서는 `label`이 붙은 View의 `onLayout`을 먼저 부른다.
- 기기에서 확인하지 않은 것: 40×40에서의 그리기 속도, 스크롤되는 화면과 Sheet 안의 쓸기, 화면 읽기의 활성화, 전체 그림의 색 사이 틈.

## 근거

- 2026-12-30 유틸버스 부품: 비즈·코바늘·십자수 도안을 부탁하면 CellGrid의 10열 100칸에 막혔다.
- CellGrid·CellTrace를 넓히지 않은 까닭: 두 부품은 칸마다 누르고 읽는 View를 하나씩 두며 100칸·10열은 그래서 있는 상한이다. 창의 자리, 전체 그림, 지금 줄은
  그 부품에 없는 상태이고 칸 색도 정해진 톤뿐이라 실물 색을 받지 못한다. 칸 크기 계산(`resolveCellGridLayout`)과 손가락이 지나간 칸(`createCellTracer`)은 그대로 쓴다.
- 전체 그림: 1,600개의 View 대신 색마다 SVG path 하나로 그린다. 옆으로 이어진 같은 색을 한 네모로 묶고, 위아래로 같은 네모도 합친다.
- 손을 뗄 때 한 번만 알리는 까닭: 움직일 때마다 1,600칸 배열을 새로 만들지 않고, 쓸기 한 번이 되돌리기 한 단계가 된다.
- 빈칸의 테두리: 2026-12-08 포트폴리오 규칙(회색 채움을 바탕으로 쓰지 않는다). CellGrid 판의 가라앉은 회색 틀도 쓰지 않는다.

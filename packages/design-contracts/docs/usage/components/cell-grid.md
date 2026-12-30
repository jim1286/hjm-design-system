# CellGrid

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 2.9.0
- 검토일: 2026-12-25
- 근거: `src/cell-grid.ts`(`cellGridRecipe`·`validateCellGrid`·`resolveCellGridLayout`·`resolveCellGridTone`·`resolveCellGridCategoryColors`·`resolveCellGridGlyphSize`·`cellGridSelectionUsesContent`·`resolveCellGridSelectedInset`), `src/dataviz.ts`(`datavizSeriesPalette`), `src/foundations.ts`(`resolveInnerRadius`), Native `src/cell-grid.tsx`
- 스토리북: `배포/컴포넌트/입력/칸 격자`

## 언제 쓰나

열 수가 정해진 **칸 격자**를 그릴 때 쓴다. 보통은 누르는 격자이고, 누름 콜백을 빼면 보여 주기만 하는 격자(다음 조각 미리보기)가 된다. 판(`variant="board"`: 틱택토·스도쿠·뒤집기 퍼즐)과 키패드(`variant="keypad"`: 계산기·PIN 숫자판) 두 모양이 있다.
칸 크기는 창이 아니라 격자가 놓인 자리의 폭(높이가 묶여 있으면 높이도)에서 정하므로 미니앱 본문·시트 안에서도 맞는다.

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 root에는 없다. Web renderer는 아직 없다(D4).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 화면 폭에 따라 열 수가 바뀌는 카드·사진 목록 | [Grid](grid.md) |
| 누름이 없는 비율 틀 하나(사진·영상 하나) | [AspectRatio](aspect-ratio.md). 누르지 않는 칸 **격자**는 CellGrid(`onCellPress` 없이) |
| 날짜 격자 | [Calendar](calendar.md) |
| 대등한 동작 2~4개 | [QuickActions](quick-actions.md) |
| 손가락으로 칸을 따라 끌기(한붓그리기·낱말 찾기·쓸어 칠하기) | [CellTrace](cell-trace.md) |
| 여러 칸을 덮는 조각이나 말을 집어 다른 자리로 옮기기 | [PieceBoard](piece-board.md) |
| 칸마다 색 하나뿐인 큰 도안(비즈·코바늘·십자수, 최대 40×40) | [PatternBoard](pattern-board.md) |
| 그 밖에 칸이 100개를 넘는 그림판·지도 | 제품 캔버스 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `CellGrid` | 칸 격자. 베타 | 없음 | `@hjmds/react-native/cell-grid` |
| `CellGridProps`·`CellGridCell`·`CellGridTone`·`CellGridCategoryTone`·`CellGridContentAppearance`·`CellGridVariant`·`CellGridGap`·`CellGridSelectedEdge` | 타입 | 없음 | 같은 경로 |
| `cellGridRecipe`·`validateCellGrid`·`resolveCellGridLayout`·`resolveCellGridTone`·`resolveCellGridCategoryColors`·`resolveCellGridGlyphSize`·`cellGridSelectionUsesContent`·`resolveCellGridSelectedInset`·`isCellGridCategoryTone`·`cellGridCategoryTones` | 칸 크기·색 역할·검증 | 없음 | `@hjmds/design-contracts/components/cell-grid` |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { CellGrid } from "@hjmds/react-native/cell-grid";
<CellGrid
  label={t("board.label")}
  columns={3}
  cells={marks.map((mark, index) => ({
    id: `cell-${index}`,
    accessibilityLabel: t("board.cell", { row: Math.floor(index / 3) + 1, column: (index % 3) + 1, mark }),
    text: mark ?? undefined,
    tone: winning.includes(index) ? "success" : "neutral",
  }))}
  onCellPress={(id, index) => play(index)}
/>
```

칸 안 아이콘은 `renderCell`의 셋째 인자(`appearance`: 그 칸의 내용 색·글리프 크기·선 굵기)를 Lucide 아이콘에 그대로 펼친다. `size`·`color`를 직접 쓰지 않는다.
`renderCell`이 `null`이나 `undefined`를 돌려준 칸은 기본처럼 `text`를 그린다. 아래 예에서 지우기 키만 아이콘이고 나머지 키는 `text`가 그대로 나온다.

```tsx
// Native — 계산기 키패드
import { Delete } from "lucide-react-native";
const renderKey = useCallback<NonNullable<CellGridProps["renderCell"]>>(
  (cell, _index, appearance) => (cell.id === "back" ? <Delete {...appearance} /> : null),
  [],
);
<CellGrid
  variant="keypad"
  columns={4}
  label={t("calculator.keys")}
  cells={keys.map((key) => ({
    id: key.id,
    accessibilityLabel: key.name,
    text: key.id === "back" ? undefined : key.text,
    tone: key.id === "equals" ? "brand" : key.function ? "quiet" : "neutral",
    selected: key.id === pendingOperator,
  }))}
  renderCell={renderKey}
  onCellPress={press}
/>

// Native — 보여 주기만 하는 다음 조각 미리보기(누름 없음, 한 줄을 다 채우지 않으므로 틀 없이)
<CellGrid
  label={t("puzzle.next")}
  columns={4}
  framed={false}
  cells={next.map((piece, index) => ({ id: `next-${index}`, accessibilityLabel: piece.name, tone: piece.tone }))}
  renderCell={renderPieceShape}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 격자 이름 |
| `variant` | `"board"` · `"keypad"` | `"board"` | 판은 평면 색 타일, 키패드는 secondary 버튼 색 역할의 키 |
| `columns` | number | 필수 | 판 2~10, 키패드 3~5. 화면 크기로 바뀌지 않는다 |
| `cells` | `CellGridCell[]` 1~100개, 행 우선 | 필수 | `{ id, accessibilityLabel, text?, tone?, selected?, disabled? }`. id 중복·빈 이름은 TypeError |
| `renderCell` | `(cell, index, appearance) => ReactNode` | 없음 | 칸 가운데 내용. 누름 대상이 아니다. 내용을 돌려준 칸은 `text`를 쓰지 않고, `null`·`undefined`를 돌려준 칸은 `text`를 그린다. `appearance`는 `{ color, size, strokeWidth }`(아래 표) |
| `onCellPress` | `(id: string, index: number) => void` | 없음 | 손가락이 칸 밖으로 나가면 오지 않는다. `onCellLongPress`와 함께 생략하면 누르지 않는 격자다. 키패드는 생략할 수 없다(TypeError) |
| `onCellLongPress` | `(id: string, index: number) => void` | 없음 | 깃발 꽂기 같은 보조 행동 |
| `cellAspectRatio` | `AspectRatioValue` | 판 `"square"`, 키패드 `"landscape"`(4:3) | 칸의 폭 ÷ 높이 |
| `gap` | `"xxs"` · `"xs"` · `"sm"` | 판 `"xxs"`, 키패드 `"xs"` | 칸 사이와 틀 안쪽 여백 |
| `framed` | boolean | 판 `true`, 키패드 `false` | 칸들을 감싸는 가라앉은 틀 |
| `selectedEdge` | `"flush"` · `"inset"` | `"flush"` | 채운 tone(`brand`·`category*`)에서 고른 칸 테두리의 자리. `flush`는 칸 가장자리, `inset`은 칸 안으로 2(`stroke.strong`) 들어가 양쪽이 칸 색이다. 다른 tone은 그대로다 |
| `disabled` | boolean | `false` | 모든 칸을 막는다(차례가 아닐 때) |
| `CellGridCell.tone` | `neutral`·`quiet`·`muted`·`brand`·`success`·`warning`·`danger`·`category1`~`category8` | `neutral` | 아래 tone 표 |
| `CellGridCell.readOnly` | boolean | `false` | 이 칸만 누르지 않는다. 흐려지지 않고 눌림 층이 없다(`disabled`와 다른 점) |

### tone

| tone | 판(`board`) | 키패드(`keypad`) | 쓰는 곳 |
| --- | --- | --- | --- |
| `neutral` | 틀 안 `surface`, 틀 밖 `surfaceAlt` 판 + 본문 글자 | secondary 버튼 색 역할(흰 바탕 + 테두리) | 빈칸·숫자 키 |
| `quiet` | 칠하지 않음(틀의 가라앉은 면이 비친다) + `content.secondary` | 숫자 키와 같은 `surface.default` + `content.primary`, 더 옅은 `border.default` 선(2026-12-23. 옅은 브랜드 면은 고른 키처럼 보였다) | 판에 뚫린 자리 / 지우기·부호·% 같은 기능 키 |
| `muted` | `surface.sunken` + `content.tertiary` | 같음 | 꺼진 칸·자물쇠 |
| `brand` | `action.brand` 채움 | 같음 | 주 키 하나(`=`) |
| `success`·`warning`·`danger` | 상태 색 | 같음 | 정답·경고·오답처럼 뜻이 있는 칸 |
| `category1`~`category8` | 차트 계열 팔레트(`datavizSeriesPalette`) n번째 색 + 대비가 가장 큰 잉크 | 같음 | 뜻 없는 구분(조각 종류·팀). 앞 번호부터 쓴다 |

범주 잉크는 `onStatusFill`(흰색)·밝은 테마 `text`(#191f28)·어두운 테마 `bg`(#0d1116) 가운데 바탕과 대비가 가장 큰 것이다. 두 테마 16칸 모두 4.5:1 이상이며 계약 테스트가 확인한다(밝은 테마 청록 `#0d9488`만 어두운 잉크를 쓴다). 다섯째(보라)까지는 색상이 뚜렷이 갈리고 여섯째부터는 앞 색과 가까워진다.

### renderCell의 appearance

| 키 | 값 | 근거 |
| --- | --- | --- |
| `color` | 그 칸 tone의 내용 색(범주 tone은 위 잉크) | `resolveCellGridTone`·`resolveCellGridCategoryColors` |
| `size` | 칸 폭 44(`control.minTouchTarget`) 이상이면 `glyph.md` 24, 아니면 `glyph.sm` 20 | `resolveCellGridGlyphSize` |
| `strokeWidth` | `iconRecipe.weights.regular` 2 | `cellGridRecipe.content.weight`(`regular`)를 `iconRecipe.weights`로 푼 값 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 칸 폭 = `floor((자리 폭 − 틀 여백 × 2 − 간격 × (열 − 1)) / 열)`. 판 칸은 32 이상(44 미만 허용, D11), 키패드 키는 폭 44(`control.minTouchTarget`)·높이 56(`control.buttonHeight.large`) 이상. 모자라면 RangeError | `resolveCellGridLayout`, `cellGridRecipe.variants` |
| 간격 | 칸 사이 = 틀 안쪽 여백 = `gap`(판 `spacing.xxs` 4, 키패드 `spacing.xs` 8). 틀 반경 `radius.lg`, 칸 반경은 동심 규칙(`resolveInnerRadius("lg", gap)`; 틀 없는 판 `sm`, 키패드 `md`) | `cellGridRecipe.frame`, `resolveInnerRadius` |
| 순서·정렬 | 행 우선. 판은 RTL에서도 좌표를 뒤집지 않는다(`direction: "ltr"`), 키패드는 읽는 방향을 따른다. 내림으로 남은 폭은 양옆에 나눠 가운데 놓는다 | `cell-grid.tsx` |
| 고정·스크롤 | 본문과 함께 스크롤된다. `layoutStyle={{ flex: 1 }}`로 높이가 묶이면 폭·높이 중 작은 쪽에 맞춰 줄어 가운데 놓인다 | 첫 측정의 높이로 판정 |
| 좁은 폭 | 칸이 최소보다 작아지는 열 수는 거절한다. 9×9 판은 343pt 자리에서 칸 33pt | `resolveCellGridLayout` |

## 꼭 지킬 것

- 칸을 `Pressable` + `aspectRatio`로 직접 만들지 않는다. 칸 크기·간격·눌림·접근성은 CellGrid가 소유한다.
- 칸 이름(`accessibilityLabel`)에 위치와 상태를 함께 담는다("3행 2열, 켜짐"). 화면에 보이는 글자만으로는 낭독이 부족하다.
- 눌림은 상태 층(`stateLayer.pressed`)만 바로 켜지고 뗄 때 `motion.fast`로 사라진다. 칸 크기를 바꾸거나 튀게 하지 않는다(빈도 규칙).
- 칸 내용이 바뀌는 전환(뒤집힘·색 바뀜)이 필요하면 `renderCell` 안에서 [ContentTransition](content-transition.md)을 쓴다.
- 선택 표시는 칸 안쪽 2px 테두리(`stroke.strong`)다. 칸 크기가 바뀌지 않는다. 색은 브랜드(`content.brand`)이고, 채운 tone(`brand`·`category*`)에서는 바탕과 같은 계열이 되지 않게 그 칸의 내용 잉크다(`cellGridSelectionUsesContent`).
- 채운 칸을 고르는 새 판은 `selectedEdge="inset"`을 쓴다. 가장자리의 잉크 테두리는 판 틀과 거의 같은 색이라 고른 칸이 조금 작은 칸으로만 보인다.
- **색만으로 가르지 않는다**(WCAG 1.4.1, `datavizRedundantEncodings`와 같은 원칙): 범주 칸에는 모양(Lucide 아이콘)이나 글자를 함께 넣고, 범주의 뜻은 `accessibilityLabel`에 담는다("3행 2열, 동그라미"). HJM은 강제하지 않는다.
- 범주 tone은 성공·경고·위험의 뜻이 없는 구분에만 쓴다. 뜻이 있으면 상태 tone을 쓴다.
- `disabled`는 지금 누를 수 없는 칸(흐려진다), `readOnly`는 원래 누르지 않는 칸(흐려지지 않는다)이다.
- 한 줄을 다 채우지 않는 격자(미리보기 두 칸)는 `framed={false}`로 쓴다. 틀은 열 전체 폭으로 그려진다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음(D4, 10단계) | `@hjmds/react-native/cell-grid` |
| 누르는 칸 | — | `accessibilityRole="button"`, `accessibilityState { selected, disabled }` |
| 누르지 않는 칸(격자에 누름 콜백 없음, 또는 `readOnly`) | — | `View` + `accessible`, `accessibilityRole="text"`, 칸 이름, `accessibilityState { selected, disabled }`. 스위치 제어·키보드 초점 대상이 아니다 |

## 함정

- 첫 측정 전에는 칸을 그리지 않는다. 기기에서는 첫 페인트 전에 재므로 빈 격자가 보이지 않는다. 테스트에서 칸을 찾으려면 바깥 View의 `onLayout`을 먼저 부른다.
- 높이가 묶였는지는 첫 측정에서만 정한다. 비어 있는 자리에 높이가 있으면(부모가 `flex: 1` 등으로 준 높이) 묶인 것으로 본다.
- 칸은 `memo`로 감싸져 있다. `renderCell`을 매 렌더 새 함수로 주면 모든 칸이 다시 그려지므로 `useCallback`으로 고정한다. 칸 객체는 매 렌더 새로 만들어도 된다(값으로 비교한다, `readOnly` 포함).
- 칸 객체에 아이콘 요소를 넣는 필드는 없다. 아이콘은 `renderCell` 한 길이다(요소가 칸 비교를 매번 깬다).

## 근거

- CellGrid 추가: 2026-12-08 HJM 확장 설계 §1-4. 유틸버스 미니앱이 판·키패드를 `Pressable` + `aspectRatio`로 직접 조립하고 있었다.
- 판 칸 32pt 하한: 2026-12-08 D11 결정. 9열 판이 343pt 자리에서 약 34pt라 44pt를 지키면 9×9 판을 그릴 수 없다.
- `quiet`·`category1`~`8`·`renderCell` appearance·선택 `onCellPress`·`readOnly`: 2026-12-08 HJM 확장 설계 2 §1. 계산기 기능 키와 지우기 아이콘, 블록 퍼즐의 조각 색과 미리보기를 CellGrid로 옮기려다 막혔다. 같은 변경에서 `brand` 칸 선택 테두리가 바탕과 같은 계열이 되던 것을 내용 잉크로 고쳤다.
- `selectedEdge`: 2026-12-25 CellTrace 설계. 채운 칸의 잉크 테두리와 판 틀의 대비가 밝은 테마 1.16, 어두운 테마 1.20이었다. 안으로 들이면 양쪽이 칸 색이라 4.6 이상이다. 이미 쓰는 앱의 모양을 바꾸지 않으려고 기본은 그대로 두었다.
- 동심 반경: 2026-12-08 설계 §3-2-9. `radius.md`의 "안쪽이 바깥보다 크지 않게"만으로는 새 recipe마다 눈대중으로 값을 골랐다.

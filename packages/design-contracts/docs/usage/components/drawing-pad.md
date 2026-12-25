# DrawingPad

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-25
- 근거: `src/drawing-pad.ts`, Native `src/drawing-pad.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

입력 화면 **안에** 손으로 그리거나 쓰는 칸이 필요할 때(그림일기, 낙서, 글자 따라 쓰기, 받아쓰기, 이름 쓰기) 쓴다. 그림은 짧은 글자 하나로 저장되고
`DrawingView`가 같은 글자를 목록의 작은 그림이나 큰 그림으로 그린다. 2026-12-22 Utilverse 부품 조사에서 손끝 위치를 모두
저장한 그림일기가 기록 크기 한도를 넘는 것을 확인해, 손을 뗄 때 모양을 지키는 점만 남긴다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 사진으로 저장·업로드하는 전체 화면 그리기 | [DrawingEditor](drawing-editor.md) |
| 맞게 썼는지·획순이 맞는지 판정 | 없음. 사람이 보고 고른다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `DrawingPad`·`DrawingView` | 그리는 칸과 보여 주는 칸. 베타 | 없음 | `@hjmds/react-native/drawing-pad` |
| `DrawingPadProps`·`DrawingViewProps`·`DrawingInk`·`DrawingShape`·`DrawingGuide` | 타입 | 없음 | 같은 경로 |
| `decodeDrawing`·`encodeDrawingStroke`·`appendDrawingStroke`·`undoDrawingStroke`·`simplifyDrawingPoints`·`readDrawingShape` | 저장 글자 계산 | `@hjmds/design-contracts/components/drawing-pad` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { DrawingPad, DrawingView } from "@hjmds/react-native/drawing-pad";

<DrawingPad label="그림판" value={drawing} onValueChange={setDrawing}
  inks={[{ ink: "black", label: "검정" }, { ink: "red", label: "빨강" }]}
  labels={{ inks: "색", eraser: "지우개", undo: "되돌리기" }} onFull={tellFull} />
<DrawingView label="12월 22일 그림" value={drawing} />

// 흐린 글자 위에 따라 쓰기: 본보기 하나와 빈칸 셋
<DrawingPad label="가 쓰기 판" guide={{ kind: "letters", text: "가   " }} value={practice} onValueChange={setPractice} inks={inks} labels={labels} />
// 한 줄 이름 칸
<DrawingPad label="이름 쓰기 판" shape="strip" value={name} onValueChange={setName} inks={inks} labels={labels} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `shape` | `square` 1:1 · `wide` 2:1 · `strip` 3:1 | `square` | 틀린 값은 정사각형 |
| `guide` | `{ kind: "letters", text }` · `{ kind: "boxes", count }` · `{ kind: "grid", columns }` | 없음 | 모르는 `kind`와 빈 글자는 밑그림 없음 |
| `letters.text` | 100자까지. 빈칸은 빈 칸 하나 | 필수 | 넘는 글자는 그리지 않는다 |
| `boxes.count` | 1~100 | 필수 | 가까운 끝으로 맞추고, 숫자가 아니면 1 |
| `grid.columns` | 4~32 | 필수 | 가까운 끝으로 맞추고, 숫자가 아니면 4 |

칸 크기와 줄 수는 글자 수에서 정해진다. 쓰기 좋은 글자 수는 `square` 16자, `wide` 12자, `strip` 4자까지다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭에 맞추고 높이는 `shape`가 정한다. 최대 폭 `square` 320, `wide`·`strip` 480 | `drawing-pad.ts` |
| 간격 | 그리는 칸과 도구 줄 사이 `spacing.sm` | 없음 |
| 순서·정렬 | 그리는 칸, 그 아래 색·지우개·되돌리기 한 줄 | 없음 |
| 고정·스크롤 | 칸 안에서는 화면이 스크롤되지 않는다. 저장 버튼은 화면의 하단 버튼이 맡는다 | 없음 |
| 좁은 폭 | 색 줄이 가로로 스크롤된다 | 없음 |

## 꼭 지킬 것

- `value`를 고치거나 나누지 않고 그대로 저장한다. 빈 그림은 `""`이다. 정사각형이 아닌 판의 값은 `#2`나 `#3`으로 시작한다.
- `shape`는 빈 판에만 적용된다. 이미 그린 그림은 값에 적힌 모양을 지킨다.
- 밑그림은 저장되지 않고 지우개로 지워지지 않는다. 글자를 바꾸면 그림도 `""`로 비운다.
- 화면 읽기는 `letters`의 글자를 읽고 `boxes`·`grid`는 읽지 않는다. 받아쓰기의 답을 `label`에 넣지 않는다. 이름과 받아쓰기에는 글자로 입력하는 길도 함께 둔다.
- 따라 쓰기에는 노랑 잉크를 넣지 않는다. 흐린 글자와 구분되지 않는다.
- `disabled`는 도구를 흐리게 하고 종이는 그대로 둔다. 그린 것을 보이기만 할 때는 `DrawingView`를 쓴다.
- 저장할 수 있는 길이가 8,000자보다 짧으면 `maxLength`로 알리고 `onFull`에서 다 찼다고 말한다.
- 종이는 두 테마 모두 흰색이고 잉크 색(black·red·orange·yellow·green·blue·purple·pink·brown)도 같다. 지우개는 종이색을 칠하며 되돌리기로 돌아온다.

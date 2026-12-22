# DrawingPad

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-22
- 근거: `src/drawing-pad.ts`, Native `src/drawing-pad.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

입력 화면 **안에** 손으로 그리는 칸이 필요할 때(그림일기, 얼굴 그리기, 낙서) 쓴다. 그림은 짧은 글자 하나로 저장되고
`DrawingView`가 같은 글자를 목록의 작은 그림이나 큰 그림으로 그린다. 2026-12-22 Utilverse 부품 조사에서 손끝 위치를 모두
저장한 그림일기가 기록 크기 한도를 넘는 것을 확인해, 손을 뗄 때 모양을 지키는 점만 남긴다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 사진으로 저장·업로드하는 전체 화면 그리기 | [DrawingEditor](drawing-editor.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `DrawingPad`·`DrawingView` | 그리는 칸과 보여 주는 칸. 베타 | 없음 | `@hjmds/react-native/drawing-pad` |
| `DrawingPadProps`·`DrawingViewProps`·`DrawingInk` | 타입 | 없음 | 같은 경로 |
| `decodeDrawing`·`encodeDrawingStroke`·`appendDrawingStroke`·`undoDrawingStroke`·`simplifyDrawingPoints` | 저장 글자 계산 | `@hjmds/design-contracts/components/drawing-pad` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { DrawingPad, DrawingView } from "@hjmds/react-native/drawing-pad";

<DrawingPad label="그림판" value={drawing} onValueChange={setDrawing}
  inks={[{ ink: "black", label: "검정" }, { ink: "red", label: "빨강" }]}
  labels={{ inks: "색", eraser: "지우개", undo: "되돌리기" }} onFull={tellFull} />
<DrawingView label="12월 22일 그림" value={drawing} />
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭의 정사각형, 최대 320 | `drawing-pad.ts` |
| 간격 | 그리는 칸과 도구 줄 사이 `spacing.sm` | 없음 |
| 순서·정렬 | 그리는 칸, 그 아래 색·지우개·되돌리기 한 줄 | 없음 |
| 고정·스크롤 | 칸 안에서는 화면이 스크롤되지 않는다. 저장 버튼은 화면의 하단 버튼이 맡는다 | 없음 |
| 좁은 폭 | 색 줄이 가로로 스크롤된다 | 없음 |

## 꼭 지킬 것

- `value`를 고치거나 나누지 않고 그대로 저장한다. 빈 그림은 `""`이다.
- 저장할 수 있는 길이가 8,000자보다 짧으면 `maxLength`로 알리고 `onFull`에서 다 찼다고 말한다.
- 종이는 두 테마 모두 흰색이고 잉크 색(black·red·orange·yellow·green·blue·purple·pink·brown)도 같다. 지우개는 종이색을 칠하며 되돌리기로 돌아온다.

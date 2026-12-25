# DrawingView

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-25
- 근거: `src/drawing-pad.ts`, Native `src/drawing-pad.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

[DrawingPad](drawing-pad.md)가 저장한 그림을 목록 줄의 작은 그림이나 자세히 화면의 큰 그림으로 **보여 줄 때** 쓴다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 사진·파일 그림 | [Image](image.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `DrawingView` | 저장한 손그림 보기. 베타 | 없음 | `@hjmds/react-native/drawing-pad` |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { DrawingView } from "@hjmds/react-native/drawing-pad";

<DrawingView label="12월 22일 그림" value={entry.drawing} layoutStyle={{ width: 56 }} />
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭에 맞추고 높이는 그린 판의 모양을 따른다. `layoutStyle.width`로 줄인다 | `drawing-pad.ts` |
| 간격 | 없음 | 없음 |
| 순서·정렬 | 없음 | 없음 |
| 고정·스크롤 | 부모를 따른다 | 없음 |
| 좁은 폭 | 선 굵기도 같은 비율로 줄어든다 | 없음 |

## 꼭 지킬 것

- 읽을 수 없는 글자는 그 획만 빠진다. 빈 그림(`""`)은 빈 종이로 보이므로 그림이 없는 기록은 그리지 않는다.
- 판의 모양은 값에 들어 있으므로 따로 알리지 않는다.
- 밑그림은 기본으로 보이지 않는다. 함께 보이려면 글자를 따로 저장해 두고 그릴 때와 같은 `guide`를 준다.
- 누르는 것이 아니다. 크게 보기는 감싼 줄이 맡는다.

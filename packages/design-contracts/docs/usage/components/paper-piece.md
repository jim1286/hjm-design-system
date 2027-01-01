# PaperPiece

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.11.2 이후)
- 검토일: 2027-01-01
- 근거: `src/paper-piece.ts`(`paperPieceRecipe`, `PAPER_INSETS`, `resolvePaperOutline`). 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/시각 효과/종이 조각`

## 언제 쓰나

제품에 실제로 있는 표·우표·영수증을 그릴 때 쓴다. 절취선과 양쪽 홈, 우표 구멍, 영수증 톱니를 윤곽선 하나로 그려
바탕이 그대로 비친다. 인쇄된 내용과 색은 제품이 공급한다. 베타(개발 소스·미게시) API다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 표나 우표가 아닌 정보 묶음 | [Card](card.md) |
| 줄무늬 종이 바탕 | [PaperSurface](../compositions/paper-surface.md) |
| 목록의 평범한 행 | [ListRow](list-row.md) |
| 꾸미려고 모양만 빌리는 경우 | 쓰지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `PaperPiece` | 종이 조각. 베타 | `@hjmds/react/paper-piece` | `@hjmds/react-native/paper-piece` |
| `resolvePaperOutline` | 같은 윤곽선의 SVG 경로 | `@hjmds/design-contracts/components/paper-piece` | 같은 경로 |

## 최소 사용 예

```tsx
// Web은 @hjmds/react/paper-piece, 사용법은 같다.
import { PaperPiece } from "@hjmds/react-native/paper-piece";

<PaperPiece shape="ticket" onActivate={open} label={t("pass.open", { city })}
  head={<FlightNumber />} stub={<Seat />} stubAction={<ShareButton />}
  torn={torn} onTorn={haptic.success}>
  <Route />
</PaperPiece>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `shape` | `ticket` · `stamp` · `receipt` | 필수 | 아래 표의 나머지 칸은 `ticket` 전용이 많다 |
| `children` | 내용 | 없음 | 몸통. 조각의 크기를 정한다 |
| `head`·`headBackdrop`·`headAction` | 내용 | 없음 | `ticket` 전용. 윗머리, 그 바탕, 끝의 명령 |
| `stub`·`stubAction` | 내용 | 없음 | `ticket` 전용. 없으면 절취선과 홈도 없다 |
| `tear` | `horizontal` · `vertical` | `horizontal` | 절취선 방향. `vertical`은 끝쪽에 조각이 붙는다 |
| `torn`·`onTorn` | boolean · 콜백 | `false` | `true`로 바뀌면 30 떨어지고 -2.5도 기운다. 떨어지는 순간 한 번 부른다 |
| `onActivate`·`label`·`hint` | 콜백·문구 | 없음 | 조각 전체가 버튼 하나가 된다. `label`이 필수 |
| `fill`·`line` | 색 | `surface`·`border` | 종이와 가는 선 |
| `padding` | `default` · `none` | `default` | `none`이면 제품이 홈과 톱니를 직접 피한다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 내용이 정한다. 폭은 부모를 채운다 | `paper-piece.tsx` |
| 간격 | 모양별 안쪽 여백 `PAPER_INSETS`, 절취선 옆은 홈만큼 더 | `src/paper-piece.ts` |
| 순서·정렬 | 윗머리, 몸통, 조각 순서로 읽힌다 | `paper-piece.tsx` |
| 고정·스크롤 | 없음 | 없음 |
| 좁은 폭 | `vertical`은 조각의 폭을 먼저 쓴다. 긴 글이면 `horizontal`을 쓴다 | 없음 |

## 꼭 지킬 것

- 떨어진 조각은 자리를 더 차지하지 않는다. 아래(또는 끝쪽)에 30만큼 비워 둔다.
- `onActivate`를 쓰면 안의 글은 따로 읽히지 않는다. 필요한 내용을 `label`에 모두 넣고 버튼은 `headAction`·`stubAction`에만 둔다.
- 그림자를 붙이지 않는다. 네모 그림자가 홈을 메운다.
- `fill`에 중립 회색을 쓰지 않는다.

## 플랫폼 차이

없음. 스프링은 Web에서 `linear()` 곡선으로 옮기며 지원하지 않는 브라우저는 `easing.enter`로 떨어진다.

## 근거

Unairplane의 여행표·탑승권·우표와 유틸버스 종이 부품이 따로 그리던 윤곽선을 2027-01-01에 모았다.

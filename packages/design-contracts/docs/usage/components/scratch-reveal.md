# ScratchReveal

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-30
- 근거: `src/scratch-reveal.ts`, Native `src/scratch-reveal.tsx`·`internal/owned-touch.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/긁어서 보기`(Native)

## 언제 쓰나

덮개를 손가락으로 **문질러 벗겨서** 아래 내용을 보는 자리에 쓴다. 복권 긁기, 오늘의 운세, 벌칙·당번 공개가 여기에 든다.
기준만큼 벗기면 `onReveal`을 한 번 부르고, `revealed`가 `true`가 되면 남은 덮개가 사라진다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 눌러서 앞뒤를 뒤집는 카드 | [FlipCard](flip-card.md) |
| 손가락으로 그리거나 쓰고 그것을 남기는 판 | [DrawingPad](drawing-pad.md) |
| 이름 목록에서 하나 뽑기 | [SpinWheel](spin-wheel.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ScratchReveal` | 문질러 벗기는 덮개. 베타 | 없음 | `@hjmds/react-native/scratch-reveal` |
| `ScratchRevealProps`·`ScratchRevealTone` | 타입 | 없음 | 같은 경로 |
| `scratchRevealRecipe` | 붓 폭·기준·색 | `@hjmds/design-contracts/components/scratch-reveal` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { ScratchReveal } from "@hjmds/react-native/scratch-reveal";

const [revealed, setRevealed] = useState(false);

<ScratchReveal label={t("lucky.scratch")} accessibilityHint={t("lucky.scratchHint")} revealed={revealed} onReveal={() => setRevealed(true)}>
  <Card><Text variant="title">{prize}</Text></Card>
</ScratchReveal>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | ReactNode | 필수 | 덮개 아래 내용. 크기를 정한다 |
| `label` | string | 필수 | 덮개 가운데의 글 한 줄. 줄바꿈하지 않으며 덮개보다 길면 글자를 줄인다 |
| `revealed` | boolean | 필수 | 제품이 갖는 상태. `false`로 되돌리면 새 덮개가 덮인다 |
| `onReveal` | `() => void` | 필수 | 기준만큼 벗겼을 때 덮개마다 한 번. 화면 읽기의 활성화로도 온다. 여기서 `revealed`를 `true`로 바꾼다 |
| `revealAt` | 0 초과 1 이하 | 0.5 | 벗겨야 하는 넓이의 비율. 범위 밖은 RangeError다 |
| `tone` | `brand` · `soft` | `brand` | 덮개 색. `soft`는 브랜드의 옅은 면이다 |
| `accessibilityLabel` · `accessibilityHint` | string | `label` · 없음 | 덮개 버튼의 이름과 안내("두 번 탭하면 열려요") |
| `disabled` | boolean | `false` | 벗기기와 활성화를 막는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 폭은 부모를 채우고 높이는 `children`이 정한다. 붓 폭은 44, 작은 카드에서는 짧은 변의 0.4 | `scratchRevealRecipe.brush` |
| 간격 | 덮개는 내용 위에 빈틈없이 덮인다. 모서리는 `radius.lg`이고 내용도 그 모양으로 잘린다 | `scratch-reveal.tsx` |
| 순서·정렬 | 내용, 그 위에 덮개. 글은 가운데 | 없음 |
| 고정·스크롤 | 덮개 위에서는 화면이 스크롤되지 않는다. 화면 높이를 다 채우지 않는다 | `internal/owned-touch.tsx` |
| 좁은 폭 | 긴 글은 글자가 작아지므로 짧게 쓴다 | `resolveScratchLabelSize` |

## 꼭 지킬 것

- `onReveal`에서 `revealed`를 `true`로 바꾼다. 바꾸지 않으면 긁힌 덮개가 그대로 남고 `onReveal`은 문지르기로 다시 오지 않는다.
- 결과는 덮기 전에 정해 둔다. 가려진 동안 `children`이 커지거나 작아지면 새 크기로 새 덮개가 덮여 벗기던 자국이 없어진다.
- 내용의 그림자는 모서리에서 잘린다. 그림자 없는 면을 넣는다.
- 가려진 내용은 화면 읽기에 나오지 않는다. 결과를 덮개 밖의 글이나 `label`에 미리 적지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/scratch-reveal` |
| 화면 읽기 | — | 덮개가 버튼 하나로 읽히고 활성화하면 `onReveal`이 온다. iOS는 `onAccessibilityTap`, Android는 `activate` 동작이다 |
| 동작 줄이기 | — | 남은 덮개가 움직임 없이 바로 없어진다 |

## 함정

- 벗긴 넓이는 그림이 아니라 칸으로 센다. 칸 가운데가 붓에 닿아야 세므로 눈에 보이는 넓이와 조금 다르다.
- 테스트에서는 바깥 View의 `onLayout`을 먼저 부른다. 크기를 알기 전의 덮개는 벗겨지지 않는다.
- 기기에서 확인하지 않은 것: Android와 iOS에서 오래 문지를 때의 그리기 속도, 스크롤되는 화면과 Sheet 안의 벗기기, 화면 읽기의 활성화.

## 근거

- 2026-12-30 유틸버스 부품: 복권 긁기를 부탁하면 칸을 누르거나 버튼을 누르는 화면이 나왔다.
- 칸으로 세는 까닭: 그려진 그림의 투명한 넓이를 읽으려면 새 네이티브 모듈이 필요하다.
- 자국을 32점마다 새 path로 나누는 까닭: 한 path가 길어지면 손가락이 움직일 때마다 긴 글을 다시 보내고 다시 읽는다.

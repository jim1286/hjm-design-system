# FlapText

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.11.2 이후)
- 검토일: 2027-01-01
- 근거: `src/flap-text.ts`(`flapTextRecipe`·`resolveFlapCells`·`resolveFlapDelays`), Web·Native `src/flap-text.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/글자와 아이콘/넘어가는 글자판`

## 언제 쓰나

공항 전광판처럼 **글자판 자체가 화면의 사물인 곳**에서 짧은 값(시각·점수·편명)을 보인다. 값이 바뀌면 바뀐 칸만 앞쪽부터 차례로 떨어진다.

베타(개발 소스·미게시) API다. 표시 전용이며 입력은 받지 않는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 본문·카드 속의 보통 숫자 | [Text](text.md), [Statistic](statistic.md) |
| 오르내리는 금액·집계 | `AnimatedStatistic`([Statistic](statistic.md)) |
| 초마다 바뀌는 시계 | [TimerDisplay](timer-display.md) |
| 코드·인증번호 입력 | [OtpField](otp-field.md) |
| 문장, 열 칸이 넘는 값, 목록의 줄마다 | 쓰지 않는다. 칸은 줄바꿈하거나 줄어들지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `FlapText` | 글자판. 베타 | `@hjmds/react/flap-text` | `@hjmds/react-native/flap-text` |
| `FlapTextProps`·`FlapTextSize`·`FlapTextAppearance`·`FlapTextCell` | 타입 | 같은 경로 | 같은 경로 |
| `flapTextRecipe`·`resolveFlapCells`·`resolveFlapDelays` | 크기·색·칸과 순서 | `@hjmds/design-contracts/components/flap-text` | 같은 경로 |

필요한 peer: Native `react-native-reanimated`. Web은 없다.

## 최소 사용 예

```tsx
// Native. Web은 import 경로만 다르다.
import { FlapText } from "@hjmds/react-native/flap-text";

<FlapText value={departure} size="large" accessibilityLabel={t("departure.at", { time: departure })} />

// 제품의 글자판 색
<FlapText value="KE017" length={7} size="tiny" appearance={{ ink: board.print, leaf: board.leaf, leafUpper: board.upper, hinge: board.hinge, edge: board.edge }} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | string | 필수 | 한 글자가 한 칸. `:`은 판 사이의 두 점이며 떨어지지 않는다 |
| `length` | 정수 | 값의 길이 | 최소 칸 수. 남는 칸은 빈 판이고, 더 긴 값은 자르지 않는다 |
| `size` | `tiny` 18 · `small` 32 · `medium` 34 · `large` 44 | `medium` | 숫자는 글자 크기(px) |
| `appearance` | `{ ink, leaf, leafUpper, hinge, edge }` 색 문자열 | 테마 역할 색 | 준 것만 바뀐다 |
| `renderCell` | `({ char, index, width, height, fontSize }) => ReactNode` | 글자 | 떨어지는 글자를 제품이 그린다. 뒤의 판은 `appearance`가 칠한다. `:`에는 부르지 않는다 |
| `accessibilityLabel` | string | `value` | 판 전체의 이름 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 칸 크기 | tiny 19×28, small 33×48, medium 36×52, large 46×64 | `flapTextRecipe.sizes` |
| 간격 | 칸 사이 2·3·3·4 | 같은 곳 |
| 방향 | 언제나 왼쪽에서 오른쪽 | 시각·점수·편명은 모든 언어에서 그렇게 읽는다 |

## 꼭 지킬 것

- 글자판의 글자는 사물의 일부라 본문 글자 상한 24를 넘는다. 상한 안의 크기가 필요하면 `tiny`다. `large`는 큰 숫자(`heroNumeric`) 44와 같고 화면에 하나만 둔다.
- 자릿수를 맞춰 준다(`9:05` 대신 `09:05`). 칸은 앞에서부터 세므로 자릿수가 바뀌면 모든 칸이 떨어진다.
- 모션: 바뀐 칸만 `rotateX` -86°→0, 투명도 0.25→1, 210ms ease-out cubic, 원근 400. 바뀐 칸끼리 45ms 간격이며 여섯 칸 뒤로는 더 늦추지 않는다. 처음 나타날 때는 빈 판에서 시작해 글자가 모두 떨어진다.
- 동작 줄이기: 글자를 바로 바꾼다.
- 화면 읽기 도구에는 판 전체가 이름 하나다. 바뀐 사실을 스스로 알리지 않으므로 꼭 들려야 하면 제품이 알린다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 애니메이션 | Web Animations API | Reanimated |
| 자리 | `className`·`layoutStyle` | `layoutStyle` |

## 함정

- 글자 크기 설정을 따라 커지지 않는다. 판의 크기가 정해져 있다.
- 화면에서 확인하지 않았다(2027-01-01 개발 소스).

## 근거

- 비행중 `FlapBoard.tsx`의 수치다. 비행중의 큰 판은 52px이지만 큰 숫자 상한에 맞춰 44로 줄였고, 시각·편명 입력 칸은 제품에 남겼다.

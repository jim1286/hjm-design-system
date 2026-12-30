# RangeBar

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-30
- 근거: `src/range-bar.ts`(`rangeBarRecipe`, `resolveRangeBar`). 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/데이터 표시/범위 막대`

## 언제 쓰나

여러 줄이 **같은 눈금**을 나눠 쓰고 줄마다 최저~최고를 막대로 견줄 때 쓴다(한 주의 최저·최고 기온, 혈압 위·아래, 값의 폭).
줄 하나의 막대만 그린다. 이름, 값 글자, 아이콘, 줄의 배치는 제품이 옆에 둔다.

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 0이나 시작에서 값 하나까지 얼마나 왔는지 | [Progress](progress.md) |
| 하나의 합이 몇 부분으로 나뉘는 비율 | [ProportionBar](proportion-bar.md) |
| 축 눈금과 값 크기 비교가 필요함 | [Chart](chart.md) |
| 사용자가 값을 조절 | [Slider](slider.md) |
| 줄이 하나뿐이고 견줄 눈금이 없음 | 글자로 적는다(“3°~11°”) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `RangeBar` | 기본. 베타 | `@hjmds/react/range-bar` | `@hjmds/react-native/range-bar` |
| `resolveRangeBar`·`rangeBarRecipe` | 계약 | `@hjmds/design-contracts/components/range-bar` | 같음 |

## 최소 사용 예

```tsx
// Native
import { RangeBar } from "@hjmds/react-native/range-bar";

// 눈금은 줄마다 구하지 않고 모든 줄에서 한 번 구한다.
const domain = { min: Math.min(...days.map((day) => day.low)), max: Math.max(...days.map((day) => day.high)) };

<RangeBar label={t("weather.rangeSpoken", day)} domain={domain} low={day.low} high={day.high} marker={day.now} layoutStyle={{ flex: 1 }} />
```

<!-- usage-example: Web ../../../../../showcase/web/src/components/RangeBar.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/RangeBar.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | 문자열 | 필수 | 낭독되는 글 전체. 줄 이름, 값, 단위를 모두 담는다("월요일, 최저 3도, 최고 11도"). 값을 자동으로 붙이지 않는다 |
| `domain` | `{ min, max }` | 필수 | 공통 눈금. 견주는 모든 줄에 같은 값을 준다 |
| `low`·`high` | 숫자 | 필수 | 최저·최고. 음수도 된다 |
| `marker` | 숫자 | 없음 | 같은 눈금 위의 값 하나(지금 기온). 모르면 넣지 않는다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |
| `className` | 문자열 | 없음 | Web만 |

### 경계값

| 받은 값 | 결과 |
| --- | --- |
| `low`와 `high`가 같음 | 그 자리의 점(지름 8) |
| `domain.min`과 `domain.max`가 같음 | 모든 값이 눈금 한가운데 |
| `low`·`high`가 눈금 밖 | 눈금 끝에서 자른다. 둘 다 같은 쪽 밖이면 그 끝의 점 |
| `marker`가 눈금 밖 | 가까운 눈금 끝에 붙는다 |
| `marker`가 눈금 안이지만 `low`~`high` 밖 | 실제 자리에 그린다. 막대 끝으로 옮기지 않는다 |
| `low`가 `high`보다 큼, `domain.min`이 `domain.max`보다 큼 | `RangeError`. 뒤바꿔 그리지 않는다 |
| `NaN`·`Infinity`, 두 끝의 차이가 유한하지 않은 눈금 | `RangeError` |
| 빈 `label` | `TypeError` |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 막대 `spacing.xs` 8, 지금 값 표시 `spacing.sm` 12. 부품 높이는 표시가 없어도 12 | `rangeBarRecipe.height`·`marker.size` |
| 간격 | 눈금 양 끝에 6. 표시가 없는 줄에도 둔다 | `rangeBarRecipe.inset` |
| 순서·정렬 | 작은 값이 줄의 시작 쪽. 오른쪽에서 왼쪽으로 쓰는 언어에서는 오른쪽 | `resolveRangeBar` |
| 고정·스크롤 | 본문과 함께 | 없음 |
| 좁은 폭 | 남는 폭에 맞춰 줄어든다. 가로 줄 안에서는 `layoutStyle={{ flex: 1 }}`을 준다 | 공개 `layoutStyle` |

```text
| 이름(고정 폭) | 최저(고정 폭) | ──●━━━○━━●──── | 최고(고정 폭) |
```

## 꼭 지킬 것

- 견주는 줄은 `domain`뿐 아니라 **막대의 폭도 같아야** 한다. 옆 글자 칸은 고정 폭으로 둔다. 글자 길이에 따라 막대 폭이 달라지면 같은 값이 다른 자리에 선다.
- 최저와 최고는 막대 옆에 글자로도 보인다. 막대만으로 값을 알리지 않는다.
- `label`에 값과 단위를 담고, 옆에 보이는 같은 글자는 낭독에서 뺀다. 줄 전체를 하나로 읽는 제품은 그 줄의 낭독 이름에 값을 담는다.
- 값이 아직 없으면 0을 넣지 말고 막대를 그리지 않는다.
- 막대 뒤를 회색 면으로 채우지 않는다. 눈금은 가는 선 하나다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 낭독 | `role="img"`와 `aria-label` | `accessibilityRole="image"`와 `accessibilityLabel` |
| 고대비 | 강제 색 모드에서 막대는 `Highlight`, 선은 `CanvasText` | 없음 |

## 함정

- 둥근 끝의 중심이 값의 자리다. 그래서 막대는 값의 폭보다 양쪽으로 4씩 길게 보인다. 모든 줄이 같은 만큼 길어 비교는 그대로다.
- 막대가 가로 줄 안에서 보이지 않으면 `flex: 1`이 빠진 것이다. 자기 폭이 없는 부품이다.

## 근거

- 회색 면 금지: 2026-12-08 사용자 지시.
- 표시가 없는 줄에도 두는 끝 여백: 2026-12-30. 한 주 날씨는 오늘 줄에만 지금 기온이 있어, 여백이 표시를 따라가면 오늘만 다른 눈금이 된다.
- 별도 부품: 2026-12-30. `ProportionBar`는 합을 나누고 `Progress`는 시작에서 채우며 `BarChart`는 축과 줄을 스스로 그려, 제품의 줄 안에 막대 하나만 넣을 수 없다.

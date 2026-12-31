# RulerPicker

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-31
- 근거: `src/ruler-picker.ts`, Native `src/ruler-picker.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/눈금자 선택`(Native)

## 언제 쓰나

키·몸무게·온도처럼 **눈금자를 밀어** 값을 고를 때 쓴다. 범위가 넓고 한 칸이 작아 막대 하나로는 못 겨눌 때다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 정확한 숫자를 치는 것이 빠를 때 | [NumberField](number-field.md) |
| 대강 고르는 좁은 범위 | [Slider](slider.md) |
| 시각 | [TimePicker](time-picker.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `RulerPicker` | 눈금자 선택. 베타 | 없음 | `@hjmds/react-native/ruler-picker` |
| `RulerPickerProps` | 타입 | 없음 | 같은 경로 |
| `rulerPickerRecipe`·`resolveRulerScale` | 크기와 눈금 계산 | `@hjmds/design-contracts/components/ruler-picker` | 같은 경로 |

## 최소 사용 예

```tsx
// Native
import { RulerPicker } from "@hjmds/react-native/ruler-picker";

<RulerPicker label={t("body.height")} min={100} max={220} defaultValue={170}
  getValueText={(value) => `${value} cm`} decrementLabel={t("lower")} incrementLabel={t("raise")}
  onValueCommitted={save} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `min`·`max`·`step` | number | `step` 1 | 눈금은 10,001개까지(넘으면 RangeError). `max`가 step에 안 맞으면 그 아래 마지막 눈금에서 끝난다 |
| `value`·`defaultValue` | number | `min` | 눈금에 없는 값은 가까운 눈금에 선다 |
| `onValueChange` | `(value) => void` | 없음 | 눈금이 지날 때마다 |
| `onValueCommitted` | `(value) => void` | 없음 | 멈춰서 값이 바뀌었을 때 한 번, 화면 읽기로 올리고 내릴 때마다. 저장은 여기서 한다 |
| `getValueText` · `getTickText` | `(value) => string` | 숫자 | 위에 보이고 읽는 값 · 긴 눈금 아래 글 |
| `decrementLabel`·`incrementLabel` | string | 필수 | 화면 읽기 동작 이름 |
| `majorEvery` | 양의 정수 | 10 | 숫자가 붙는 간격. 0에서부터 센다. 5보다 작으면 이웃한 숫자가 겹칠 수 있다(글 칸 60dp, 눈금 8dp) |
| `disabled` | boolean | `false` | 밀리지 않고 흐리게 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 부모 폭, 눈금자 높이 64 | `rulerPickerRecipe.height` |
| 간격 | 눈금 사이 8dp, 값과 눈금자 사이 `spacing.xs` | `rulerPickerRecipe.tickGap` |
| 순서·정렬 | 위에 고른 값, 아래에 눈금자, 바늘은 가운데. RTL에서도 오른쪽이 큰 값 | `ruler-picker.tsx` |
| 고정·스크롤 | 세로 스크롤 안에 두어도 된다. 가로로 넘기는 화면 안에는 두지 않는다 | `ruler-picker.tsx` |
| 좁은 폭·큰 글자 | 보이는 눈금 수만 줄고 간격은 그대로다 | `resolveRulerWindow` |

## 꼭 지킬 것

- 단위는 `getValueText`에 넣는다.
- 저장·전송은 `onValueCommitted`에서 한다.
- 가로로 넘기는 화면(Carousel, 옆으로 쓸어 지우는 줄) 안에 두지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/ruler-picker` |
| 움직임 줄이기 | — | 코드로 옮길 때 미끄러지지 않고, 손을 놓으면 관성을 끈다 |

## 함정

- 기기에서 확인하지 않은 것: 처음 자리, 눈금에 달라붙기, iOS·Android의 멈춤 알림, RTL 기기, 화면 읽기, 긴 눈금 아래 글의 잘림.

## 근거

- 2026-12-31 값 범위 계산은 NumberField·Slider와 같은 `snapToStep`을 쓴다. 눈금은 화면 둘레만 그린다. `FlatList`를 쓰지 않는 까닭: 기본값이 한 번에 10칸(80dp)씩 채워 빨리 밀면 빈 자리가 보일 수 있고, 처음에는 바늘 왼쪽 눈금이 없다.

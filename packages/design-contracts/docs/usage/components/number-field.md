# NumberField

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-20
- 근거: [NumberField](../../number-field.md), [DurationField](../../compound-controls.md#durationfield), `src/number-field.ts`(`numberFieldRecipe`)
- 스토리북: `배포/컴포넌트/입력/숫자 입력`, `배포/컴포넌트/입력/소요 시간 입력`

## 언제 쓰나

범위가 정해진 **정확한 수 하나**를 입력받을 때 쓴다. 예약 인원, 수량, 글자 수 제한처럼
“이 숫자 그대로”가 중요한 입력이다. 직접 타이핑과 한 단계씩 증감하는 버튼을 함께 제공한다.
경과 시간(정수 초)은 NumberField 세 개를 합성한 `DurationField`를 쓴다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 대략적인 값을 끌어서 고름 | [Slider](slider.md) |
| 전화번호·우편번호·카드번호처럼 숫자로 된 문자열 | [Field](field.md)의 TextField |
| 인증번호 | [OtpField](otp-field.md) |
| 시각(몇 시 몇 분)·날짜 | [DatePicker](date-picker.md) |
| 수치를 보여 주기만 함 | [Statistic](statistic.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `NumberField` | 기본 | `@hjmds/react`, `/forms`, `/number-field` | `@hjmds/react-native`, `/inputs`, `/number-field` |
| `DurationField` | 시·분·초 세 칸 합성(optional-extension, 추가 peer 없음) | `/duration-field` | `/duration-field` |

## 최소 사용 예

```tsx
// Web
import { NumberField } from "@hjmds/react/number-field";

<NumberField
  label={t("booking.guests")}
  min={1}
  max={10}
  value={guests}
  onValueChange={setGuests}
  decrementLabel={t("booking.guests.decrease")}
  incrementLabel={t("booking.guests.increase")}
/>
```

```tsx
// Native
import { NumberField } from "@hjmds/react-native/number-field";

<NumberField
  label={t("booking.guests")}
  min={1}
  max={10}
  value={guests}
  onValueChange={setGuests}
  decrementLabel={t("booking.guests.decrease")}
  incrementLabel={t("booking.guests.increase")}
/>
```

```tsx
// Web — DurationField(Native도 같은 props, import는 `@hjmds/react-native/duration-field`). value는 정수 초
import { DurationField } from "@hjmds/react/duration-field";

const increaseKey = { hours: "timer.increase.hours", minutes: "timer.increase.minutes", seconds: "timer.increase.seconds" } as const;
const decreaseKey = { hours: "timer.decrease.hours", minutes: "timer.decrease.minutes", seconds: "timer.decrease.seconds" } as const;

<DurationField
  value={seconds}
  max={3 * 3600}
  onValueChange={setSeconds}
  labels={{
    label: t("timer.duration"), hours: t("unit.hours"), minutes: t("unit.minutes"), seconds: t("unit.seconds"),
    increment: (unit) => t(increaseKey[unit]), decrement: (unit) => t(decreaseKey[unit]),
  }}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` · `defaultValue` | `number \| null` | `null` | `null`은 아직 입력하지 않은 상태 |
| `onValueChange` | `(value: number \| null) => void` | — | blur 확정·증감 때 호출. 지운 채 확정하면 `null`. Native는 치는 즉시도 blur가 확정할 값으로 호출한다(격자 밖 글자는 가까운 격자 값, 미게시) |
| `onDraftValidityChange` | `(valid: boolean) => void` | — | 칸의 글자가 값이 아닐 때 `false`, 다시 값이 되거나 blur가 고치면 `true`. 바뀔 때만 부르고 처음은 `true`로 본다. 아래 [키보드를 연 채 저장하는 폼](#키보드를-연-채-저장하는-폼)(미게시, 2026-12-20) |
| `min` · `max` | 숫자 | 필수 | |
| `step` | 양수 | 1 | |
| `size` | `medium` · `large` | `medium` | |
| `decrementLabel` · `incrementLabel` | 문자열 | 필수 | 증감 버튼의 접근성 이름 |
| `getValueText` | `(value: number) => string` | — | 보조기기용 값 문구(단위·통화 등). 편집 문자열은 바꾸지 않는다 |
| `inputMode` | `decimal` · `numeric` · `text` | 자동 | 생략하면 `min < 0`이면 `text`, 정수 step이면 `numeric`, 아니면 `decimal` |
| `grouping` | `none` · `thousands` | `none` | `thousands`면 입력하는 동안에도 정수 부분에 세 자리마다 쉼표를 보인다(`100000` → `100,000`). 표시만 바뀌고 `onValueChange`는 같은 숫자다(미게시) |
| `stepperVisibility` | `visible` · `hidden` | `visible` | `hidden`이면 −/+ 버튼을 그리지 않고 값이 TextField처럼 시작 쪽에 놓인다. ↑/↓ 키와 접근성 증감 행동은 남는다(미게시) |
| `stepperStep` | `step`의 배수인 양수, `max − min` 이하 | `step` | −/+ 버튼·접근성 증감·↑/↓ 키가 한 번에 움직이는 양. 직접 적은 값은 계속 `step`에 맞춰진다. 지금 값에 더한 뒤 `step`에 맞추므로 38,500에서 +1,000은 39,500이다(1,000의 배수로 끌어가지 않는다). 어기면 `RangeError`(2026-12-18 유틸버스 HOME_WIDGETS_DESIGN §9-8: `step` 하나가 적은 값의 격자와 버튼 증감을 함께 정해, 1,000원씩 올리는 버튼이 적은 38,500을 39,000으로 바꿨다. 미게시) |
| `layoutStyle` | 배치 전용 style 객체 | — | 필드 전체 배치. Web `style`은 안쪽 input에 붙는다 |
| `value`(DurationField) | 정수 초 | 필수 | 제어형만 |
| `onValueChange`(DurationField) | `(seconds: number) => void` | 필수 | 단위 하나를 바꿔도 합친 초로 넘긴다(범위로 clamp) |
| `labels`(DurationField) | `{ label, hours, minutes, seconds, increment: (unit) => string, decrement: (unit) => string }` | 필수 | `unit`은 `"hours" \| "minutes" \| "seconds"`. 키는 위 예처럼 상수 표로 고른다 |
| `min`(DurationField) | 정수 초 | 0 | |
| `max`(DurationField) | 정수 초 | 필수 | 1시간 미만이면 시 칸이 비활성 |

타이핑은 blur에서 clamp·step snap으로 확정되고, 증감 버튼과 ↑/↓는 즉시 확정된다. Native는 blur가 확정할 값을 치는 즉시 넘기고 입력 중인 글자는 바꾸지 않는다(미게시, 2026-12-08·2026-12-19). step 0.1 칸에 `62.47`을 치면 글자는 `62.47` 그대로이고 `onValueChange`는 62.5(blur 때와 같은 가장 가까운 격자 값)를 받으며, blur하면 글자도 `62.5`가 된다. 소수 자릿수는 막지 않는다. 최댓값(음수 쪽은 최솟값)을 넘기게 되는 숫자는 입력되지 않고 치던 수가 그대로 남는다(미게시, 2026-12-30 유틸버스 QA — max 999 혈압 칸의 140에 0을 더 누르자 999로 바뀌었다). 수를 통째로 바꾸거나 빈 칸·0에 붙여 넣은 큰 수는 남길 수가 없으므로 경계로 맞춘다. HJM 화면·시트는 탭해도 키보드를 유지(`keyboardShouldPersistTaps`)해서 버튼을 눌러도 칸이 blur되지 않고, 제출 버튼이 입력 전 값을 보았다(Utilverse 미니앱 "기록하기"가 12000을 친 뒤에도 꺼져 있었고, 29회차 QA에서는 격자에 마지막으로 맞았던 62.4가 저장됐다). 그래서 저장은 칸의 글자가 아니라 `onValueChange`로 받은 값을 쓴다. 다시 치면 범위로 돌아올 수 있는 min 아래 글자(min 20 칸의 `5`, min 1 칸의 `0`)와 덜 친 글자(`-`)는 값으로 알리지 않고 blur까지 기다린다 — 한 글자마다 값이 바뀌거나 글자가 범위 끝으로 튀지 않게 하려는 것이다. 그동안 소유자가 가진 값은 그 글자 이전의 값이므로 칸은 `onDraftValidityChange(false)`로 알린다. Web은 누르기 전에 blur가 먼저 일어난다.

### 키보드를 연 채 저장하는 폼

Utilverse QA 35회차 B(2026-12-20): 수량 칸(min 1)에 `0`을 적고 키보드를 연 채 시트의 저장을 누르자 칸에는 0이 보이는데 이전 값 1이 저장됐고 아무 안내도 없었다. 칸은 그 글자를 알릴 수도(범위 밖), 범위 끝으로 맞출 수도(더 치면 범위에 들어올 수 있다) 없으므로, 저장 버튼이 있는 폼은 `onDraftValidityChange`를 받아 저장 때 확인한다.

- 저장을 누를 때 칸이 `false`면 저장하지 않고, 칸의 `error`에 범위 문구를 넣는다. 문구는 제품 i18n이 만든다(HJM은 문구를 갖지 않는다). 표시는 Field와 같은 오류 줄·빨간 틀이고 Native는 화면 읽기에 알린다.
- 치는 동안 `false`가 됐다고 바로 `error`를 켜지 않는다. min 10 칸에 `15`를 치는 중의 `1`에서 오류가 깜빡인다. 저장 버튼을 `false` 동안 꺼 두는 것도 이유를 말하지 않으므로 쓰지 않는다.
- `true`가 오면(범위 안까지 쳤거나 blur가 고쳤다) 띄운 `error`를 지운다.

```tsx
const [countPending, setCountPending] = useState(false);
const [showCountRange, setShowCountRange] = useState(false);

<NumberField label={t("gear.count")} min={1} max={99} value={count} onValueChange={setCount}
  onDraftValidityChange={(valid) => { setCountPending(!valid); if (valid) setShowCountRange(false); }}
  error={showCountRange ? t("gear.count.range", { min: 1, max: 99 }) : undefined}
  decrementLabel={t("gear.count.decrease")} incrementLabel={t("gear.count.increase")} />

<Button tone="primary" onPress={() => { if (countPending) { setShowCountRange(true); return; } save({ count }); }}>
  {t("common.save")}
</Button>
```

기본 동작은 바뀌지 않았다. 이 prop을 넘기지 않는 소비 앱은 예전과 같고, Native에서 키보드를 연 채 저장하는 폼은 이 prop을 이어야 같은 결함이 사라진다. Web은 저장 클릭 전에 blur가 글자를 범위로 고치고(`0` → `1`, 이때 `true`) 저장되는 값과 칸의 글자가 같아진다. 그래서 Web에서는 위 확인이 오류를 띄우지 않고, 교정된 값이 사용자가 볼 틈 없이 저장될 수 있다. Web blur의 범위 교정을 바꿀지는 이 변경 밖이다(미결).

빈 칸에서 증감은 빈 칸을 0으로 보고 한 번 움직인 뒤 범위에 맞춘다: 0–100 칸의 첫 +는 1, −는 0, 20–200 칸은 20(미게시, 2026-12-19 Utilverse QA 27회차 — 예전에는 +가 `min`, −가 `max`로 가서 min −100,000 점수 칸의 첫 +가 −100,000이 됐다). 그래서 빈 칸의 `placeholder`는 0이 범위 안이면 `"0"`이 맞다.

### 금액·큰 수(`grouping`·`stepperVisibility`)

금액·걸음 수처럼 자릿수가 많고 한 단위씩 올릴 일이 없는 값은 `grouping="thousands"`와 `stepperVisibility="hidden"`을 함께 쓴다
(2026-12-13 Utilverse 더치페이 QA: 총 금액 칸의 "100000"을 한눈에 못 읽었고 −/+는 1원씩만 움직였다). 인원·잔 수처럼 작은 수를
한 칸씩 고르는 값은 기본값(버튼 보임·쉼표 없음)을 둔다. 쉼표는 ASCII `,`이고 소수점은 `.`이다(계약의 locale 중립 문법 그대로).
붙여 넣은 `1,234,567`은 1234567로 읽고, 직접 친 쉼표는 무시한다. 커서는 방금 친 숫자 뒤에 남고, 쉼표 바로 뒤에서 지우면 그 앞 숫자가
지워진다. 전체를 골라 쉼표 없는 같은 숫자(`10000`)를 붙여 넣으면 숫자가 그대로 남는다. 소수 부분·지수 표기·아직 덜 친 글자(`-`)에는 쉼표를 넣지 않는다. 화면 읽기는 쉼표가 든 글자(`100,000`)를 읽는다.

```tsx
<NumberField label={t("split.total")} min={0} max={100_000_000} value={total} onValueChange={setTotal}
  grouping="thousands" stepperVisibility="hidden" placeholder="0"
  decrementLabel={t("split.total.decrease")} incrementLabel={t("split.total.increase")} />
```

## 배치

Native는 제품 프로필의 `tokens.fontFamily.ui`를 실제 텍스트/입력 host에 연결한다. 기본 UI stack은 OS 서체를 유지하고, 제품이 지정한 첫 named font의 등록·글리프 확인은 제품이 맡는다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 높이 `medium` 44(`fieldFrameContract.minHeight`) · `large` 56(`control.buttonHeight.large`). 증감 버튼을 숨기면 라벨이 틀 안에 서서 56이다([Field](field.md) 「보이는 라벨」, 2027-01-01). 버튼 사이의 값은 가운데 정렬이라 라벨을 위에 둔다. 증감 버튼 폭 44, 보이는 높이는 틀 안쪽(테두리를 뺀 42·54)이고 터치 영역은 테두리까지 덮어 44(`control.minTouchTarget`) 이상이다. 누르면 `interaction.pressed` 면(`stepper.pressedBackground`) | `numberFieldRecipe.sizes`, `.hjm-number-field__stepper` |
| 간격 | 라벨·입력·설명·오류 사이 `spacing.xs` 8. 값 좌우는 버튼이 있으면 `medium` 4 · `large` 8, 버튼을 숨기면 14. 버튼과 값 사이에 구분선은 없다. DurationField 칸 사이 `spacing.md` 16, 라벨과 칸 사이 `spacing.sm` 12 | `formSupportContract.gap`, `.hjm-number-field__input`, `duration-field.tsx` |
| 순서·정렬 | `[−] [  값  ] [+]`: 감소가 시작 쪽, 증가가 끝 쪽(RTL 반전). 값은 가운데 정렬·고정폭 숫자. DurationField는 시 → 분 → 초 | `.hjm-number-field__*`, `duration-field.tsx` |
| 고정·스크롤 | 폼 안에서 다른 Field와 같은 열. 폭은 부모를 따르고, 짧은 값이면 `layoutStyle`/`className`으로 폭을 줄여 라벨 아래에 둔다 | — |
| 좁은 폭·큰 글자 | DurationField는 줄바꿈된다(Web 칸 최소 `10ch`, Native 칸 기준 폭 `spacing.xxxl` × 3 × 글자 배율) | `duration-field.tsx`(Web·Native) |

## 꼭 지킬 것

- Native는 증감으로 값이 실제로 바뀔 때마다 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `selection`을 한 번 울린다. 길게 눌러도 같고, 최솟값·최댓값에서는 울리지 않으며 직접 입력에도 울리지 않는다.
- 값 칸이 포커스되면 스테퍼를 포함한 틀 전체가 [Field 상태별 틀](field.md#상태별-틀)을 그린다. Native는 틀이 스테퍼를 잘라 내므로 상태 겹침을 틀의 형제로 두고, 틀 테두리는 1로 남는다. 2026-12-13 전에는 포커스 때 틀 테두리를 2로 키워 칸이 2pt 커졌다.
- `decrementLabel`·`incrementLabel`은 필수이며 i18n 키로 넣는다. 화면에 보이지 않아도 접근성 이름이다.
- Native는 루트 Provider의 `keyboardDoneLabel`이 있어야 iOS 숫자 패드(`inputMode` `numeric`·`decimal`) 위에 완료 키가 붙는다. NumberField는 `submitBehavior`를 바꾸지 않으므로 누르면 return 키처럼 `onSubmitEditing` 뒤 blur하고, blur가 값을 확정한다(clamp·step snap). 칸마다 넘기는 문구 prop은 없다([DesignSystemProvider](design-system-provider.md)). `min < 0`의 기본 `text` 키보드는 자체 return 키가 있다.
- 단위·통화·소수 자릿수 표시는 만들지 않는다(`원`은 라벨이나 옆 글자로 둔다). 천 단위 쉼표만 `grouping`으로 켠다. 보조기기용 문구가 필요하면 `getValueText`로 제품이 포맷한다.
- 제어형과 비제어형을 렌더 사이에 바꾸지 않는다(`value`를 넣었다 뺐다 하면 던진다).
- `min > max`, `step ≤ 0`, 숫자가 아닌 값은 던진다. DurationField는 음수와 정수 아닌 초도 던진다.
- 범위 밖 `value`는 받은 그대로 보인다(2026-12-24 유틸버스: 시트가 닫히며 `max`가 줄자 화면이 통째로 닫혔다). 칸이 값을 스스로 고치지 않으므로 화면과 제품 상태가 같다. 그동안 `onDraftValidityChange(false)`를 알리고 Web은 `aria-invalid`를 붙이며, 사람이 적거나 증감을 누르면 범위에 맞춘다. RN에는 유효하지 않음을 전하는 속성이 없어 Native 화면 읽기에는 제품이 준 `error`로 전한다.
- `min`과 `max`가 같으면 그 수만 고를 수 있다. 값이 그 수이면 두 버튼이 꺼지고, 비었거나 범위 밖이면 그 수로 가는 버튼이 남는다.
- 색·높이를 덮지 않는다. 배치는 `layoutStyle`로 한다. Native `inputStyle`·`containerStyle`은 제거된 속성 — 높이·글꼴은 `size`, 배치는 `layoutStyle`.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 역할 | `spinbutton`, `type="text"` | 입력 + 증감 button, accessibility action |
| 증감 버튼 | [배치](#배치) 표와 같다 | Lucide `Minus`·`Plus`, 버튼과 값 사이 구분선 없음, 눌림은 색만. 400ms 누르고 있으면 100ms마다 바뀌고 50ms까지 빨라진다(`numberFieldRecipe.stepper.hold`). 손을 떼거나 끝값·비활성이 되면 멈추고, 뗄 때 한 번 더 바뀌지 않는다 |
| label·description·error 타입 | `ReactNode` | `string` |
| 추가 이름 | 없음 | `accessibilityLabel`, `accessibilityHint` |
| 클래스·스타일 | `className`, `inputClassName`, `layoutStyle`(필드 전체). `style`은 안쪽 input | `layoutStyle`(필드 전체). `inputStyle`·`containerStyle`은 제거된 속성 |
| DurationField 배치 | `className`, `layoutStyle`(fieldset) | `layoutStyle`(1.13.0 변경, 1.12.1은 감싸는 View) |

# TimePicker

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.35.0
- 검토일: 2026-10-23
- 근거: [TimePicker](../../time-picker.md), `src/time-picker.ts`의 `timePickerRecipe`, 양 renderer `src/time-picker.tsx`
- 스토리북: `배포/컴포넌트/입력/시각 선택`

## 언제 쓰나

하루 중 시각 하나를 시·분 두 열에서 고를 때 쓴다. 기본 `field`는 하나의 필드를 눌러
Web Popover / Native Sheet를 열고 명시적으로 확정한다. 기존 날짜 시트 안에서는 `inline`을 쓴다.
현재 checkout의 개발 소스에서 제공하며 npm 게시 버전은 아직 없다.

고르는 방식은 `selectionStyle`이다. iOS·Android 기본은 돌려서 고르는 `wheel`, Web 기본은 눌러서 고르는 `list`다.
손가락으로는 숫자 열을 돌리면 골라진다고 여기는데 목록은 돌려도 값이 바뀌지 않아 2026-12-23에 Native 기본을 바꿨다.
Web은 마우스로 누르고 방향키로 옮기며 스크롤 막대가 보이므로 `list`를 유지한다(React Native Web도 `list`).
휠 옵션은 2026-10-23 개발 소스에 추가한 미게시 기능이다. 값·초안·확정·취소 계약은 같으며
[도입 결정](../FINDING.md#휠-피커-검토-결과)에 따라 별도 WheelPicker 공개 API를 추가하지 않았다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 날짜 선택 | Calendar / DatePicker |
| 경과 시간 입력 | 제품의 duration 입력 |
| 시간대·서버 예약 계산 | 제품 도메인 로직 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `TimePicker` | 기본 | `@hjmds/react/time-picker` 또는 root | `@hjmds/react-native/time-picker` 또는 root |
| `TimePickerHandle` | `ref`가 받는 손잡이 타입. `settle()` 하나 | 같음 | 같음 |

필수: `value: string | null`, `onValueChange(value: string | null)`,
`labels: { label, hour, minute, placeholder, confirm, cancel }`.
선택: `presentation`(`field` 기본/`inline`), `selectionStyle`(Native 기본 `wheel`, Web 기본 `list`), `minuteStep`(1 기본), `readoutVisibility`(Native 전용·미게시, 2027-01-01 비행중. `hidden`이면 휠 위 큰 시각을 빼고 제품이 직접 그린다), `openAt`(미게시, 2026-12-30. 빈 `field` 휠이 열릴 `HH:mm`), `dayPeriod`(미게시, 2026-12-24), `isTimeUnavailable`,
`disabled`, `readOnly`, `required`(미게시, 2026-12-30. 라벨에 `*`를 붙인다. `inline`은 라벨이 없어 그리지 않는다), `description`, `error`, 외부 배치용 `layoutStyle`,
`ref: Ref<TimePickerHandle>`(미게시, 2026-12-23). `settle(): Promise<string | null>`은 휠이 멈춘 시각을 준다. 멈춰 있으면 바로 끝난다.
Native `safeAreaInsets`는 단독 Sheet에 전달한다.

## 최소 사용 예

```tsx
// Native
import { TimePicker } from '@hjmds/react-native/time-picker';
<TimePicker presentation="inline" value={time} onValueChange={setTime}
  labels={{ label: '시간', hour: '시', minute: '분', placeholder: '시간 선택', confirm: '선택 완료', cancel: '취소' }} />
```

```tsx
// Web
import { TimePicker } from '@hjmds/react/time-picker';
<TimePicker value={time} onValueChange={setTime}
  labels={{ label: '시간', hour: '시', minute: '분', placeholder: '시간 선택', confirm: '선택 완료', cancel: '취소' }} />
```

휠 예제는 양 renderer에서 같은 옵션을 쓴다. `presentation="inline"`이면 바깥 폼이 최종 확정을 소유한다.

```tsx
// Web 또는 Native
<TimePicker selectionStyle="wheel" minuteStep={5} value={time} onValueChange={setTime}
  labels={{ label: '시간', hour: '시', minute: '분', placeholder: '시간 선택', confirm: '선택 완료', cancel: '취소' }} />
```

`inline` 휠의 확인 버튼은 폼이 갖고, 휠이 멈춘 시각을 `settle()`로 받는다.

```tsx
// Web 또는 Native
const picker = useRef<TimePickerHandle>(null);
const save = async () => {
  const picked = await picker.current?.settle();
  if (picked) onSave(picked);
};
<TimePicker ref={picker} presentation="inline" selectionStyle="wheel" value={time} onValueChange={setTime} labels={labels} />
```

실행 예제: Web·Native의 `TimePicker.stories.tsx`에 `Wheel`(필드), `WheelInline`(본문 안 휠, 바깥 프리셋과 `settle()` 완료 버튼), `Empty`(같은 화면을 빈 값으로 시작),
`DayPeriod`(오전·오후 휠), `WheelReducedMotion`(동작 줄이기)이 있다. [Web 휠](https://storybook.jmstudioapps.com/?path=/story/components-inputs-time-picker--wheel)은 공개 사이트 반영 후 이용할 수 있다.

실행되는 원본은 [Web preview](https://github.com/jim1286/hjm-design-system/blob/main/showcase/web/src/components/preview-registry.tsx)의 `TimePickerPreview`,
[Native preview](https://github.com/jim1286/hjm-design-system/blob/main/showcase/native/src/component-examples.tsx)의 `TimePickerExample`이다.

## 배치

```text
시간 필드 → 하나의 Popover / Sheet
  (Web 헤더: 제목 · 닫기 / Native: 손잡이만)
  선택한 시각  14 : 30
       시          분
       13          29
      [14]        [30]
       15          31
  [       선택 완료       ]
```

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 요약 숫자 `typography.titleLarge` 20/28(2026-10-20 모바일 큰 글씨 지양 기준 반영·미게시), 행 44, 열 높이 220, Web 패널 최대 폭 360(`panelWidth`, Popover 폭과 같음). 팝오버에서는 안쪽 폭을 채워 좌우 여백이 같고, inline은 앱·다른 입력처럼 부모 폭을 채우되 360에서 멈춰 시작선에 맞춘다 | timePickerRecipe |
| 순서·정렬 | 요약 숫자 중앙 → 같은 폭 시·분 열 → field 확인 버튼. 숫자는 LTR·tabular-nums | 양 renderer |
| 입력 틀 | 라벨이 틀 안 시각 위에 선다(높이 56, 좌우 14. [Field](field.md) 「보이는 라벨」, 2027-01-01). 안쪽 면 `surface`, 테두리 `borderControl`. [DatePicker](date-picker.md)와 같은 공통 틀 | `fieldRecipe.inside`, `timePickerRecipe.frame` |
| 비활성 | 라벨과 입력만 흐리게 하고 설명·오류는 그대로 읽힌다 | `fieldRecipe.disabledScope` |
| 간격 | 열 사이 spacing.sm(12), 영역 사이 spacing.md(16) | timePickerRecipe |
| 고정·스크롤 | 제목·확인은 공통 overlay 영역, 시·분 목록만 세로 스크롤 | Popover / Sheet / TimePicker |
| 좁은 폭·큰 글자 | 좁은 폭은 두 열을 같은 폭으로 유지. 최대 글자 조건은 사용자 지침으로 범위 제외 | 포트폴리오 AGENTS.md |
| 여는 칸의 아이콘 | 앞에 `Clock`, [DatePicker](date-picker.md)의 달력과 같은 자리·크기 20·`textMuted`, 값과 `spacing.xs`(8) 간격 | 양 renderer(2026-12-23). 아이콘이 없으면 직접 타자하는 칸처럼 보인다 |
| 선택 표시 | 목록·휠 모두 테두리 `stroke.default`(1, `borderControl`)·`radius.md`·text 글자·500 굵기이고 면을 깔지 않는다. 고른 행은 `checked`로 읽힌다 | 목록의 회색 면은 2026-12-23에 휠과 같은 테두리로 통일했다 |
| 휠 중앙·끝 여백 | 행 44, 5행 높이 220, 위아래 여백 88, 중앙 테두리 stroke.default(1) | timePickerRecipe와 양 renderer. 첫 값·마지막 값도 중앙 정렬 |
| 휠 선택 표시 | 중앙 테두리만. 아직 고르지 않은 열과 간격 밖 값에는 테두리를 그리지 않는다. 고른 칸에 선택 면(`current` 채움)을 깔지 않는다 | 양 renderer. 2026-12-10 비행중 이륙 시각 시트에서 테두리 안 회색 면이 회색 선택 띠로 보인 지적(회색 채움 금지 규칙)에 따른다. 목록(`list`)은 같은 테두리를 행이 직접 그린다 |
| 설명·오류 | 입력 아래 description/error. 오류는 보조기술에도 알림 | 양 renderer |


시트 안 `inline`에는 별도 확인 버튼이나 중첩 Sheet가 생기지 않는다. 헤더·바깥 틀·safe area·초점 복귀는 공통 overlay가 소유한다.

## 꼭 지킬 것

- `HH:mm | null`을 사용한다. `""`나 `9:30`처럼 읽을 수 없는 값은 고르지 않은 것으로 그린다(미게시, Native는 개발 때 경고). `00:00`도 유효하며 날짜·시간대 변환은 제품이 담당한다.
- 12시간으로 읽는 제품은 `dayPeriod={{ label: "오전·오후", am: "오전", pm: "오후" }}`를 준다. 시 앞에 오전·오후 열이 붙고 시는 12, 1~11로 보인다. 요약·필드·보조기술도 "오후 2:30"으로 읽는다. **값은 계속 24시간 `HH:mm`**이며 `00:30`은 오전 12:30, `12:30`은 오후 12:30이다. 오전·오후를 바꾸면 시·분은 그대로 두고 12시간만 옮긴다. 빈 값은 오전에서 시작한다. 말이 시각 앞에 오는 한국어·일본어·중국어 순서이므로 영어처럼 뒤에 붙는 언어에는 쓰지 않는다. 같은 제품 안에서 다른 화면의 시각 표기와 맞춘다. 탑승권처럼 원본이 24시간이면 쓰지 않는다.
- `minuteStep`은 60의 양의 정수 약수. 기존 값을 자동 반올림하거나 불가한 분을 몰래 교체하지 않는다.
- 빈 값은 `--:--`. 두 부분을 고르기 전에는 확정하지 않는다. 닫기는 초안을 취소한다.
- 빈 `field`의 휠은 지금 시각(간격에 맞춰 내림, 고를 수 없으면 다음 가능한 시각)에서 열린다. 다른 날의 시작 시각처럼 지금 시각과 상관없는 칸은 `openAt="10:00"`으로 열 자리를 준다. 값이 아니라서 확인하기 전에는 저장되지 않고, `list`와 `inline`은 쓰지 않는다. 확인을 눌러야 그 값이 전달된다. 빈 `inline`은 돌리거나 누르기 전까지 값을 보내지 않는다.
- Native 시트는 [DatePicker](date-picker.md)와 같이 × 줄 없이 손잡이로 시작한다. 끌어내리기·배경·뒤로 가기로 닫고, 보조기술에는 손잡이와 배경이 `labels.cancel` 이름의 버튼이다(2026-12-23, × 하나만 있는 줄이 고른 시각 위를 비웠다).
- Native 휠은 첫 줄·마지막 줄에서 바깥쪽으로 끌어도 손짓을 시트 본문에 넘기지 않는다. iOS는 끝에 닿은 안쪽 스크롤의 끌기를 바깥 스크롤에 넘기므로(`transfersVerticalScrollingToParent`, React Native 미노출) 휠의 스크롤 범위에 위아래 1pt를 더 둔다. `selectionStyle="list"`에는 이 여유가 없어, 목록 끝에서 바깥쪽으로 끌면 본문이 움직인다(iOS 기본 동작, 값은 그대로).
- Native 열은 끌었다 놓은 손가락으로 칸을 고르지 않는다. 짧게 끌어도 끌기를 시작한 칸으로 되돌아가지 않고, 끌지 않고 누른 칸만 고른다.
- 휠의 초기 정렬은 선택이 아니다. 도는 동안 가운데를 지나는 시각을 차례로 고르고, 멈출 자리를 미리 짐작하지 않는다. 도는 중에도 확인할 수 있으며, 누르면 모든 열이 스스로 멈춘 뒤 멈춘 시각이 저장된다. 기다리는 동안 휠을 다시 만지거나 폼이 값을 바꾸면(프리셋 등) 그 확인은 취소되어 다시 눌러야 한다. 폼이 바꾼 값은 도는 두 열을 바로 세우고 그 시각에 놓는다. 간격 밖 외부 값은 자동 반올림하지 않는다.
- `inline` 휠을 쓰는 폼의 확인 버튼은 상태에 든 값을 바로 쓰지 말고 `ref`의 `settle()`을 기다려 받은 시각을 쓴다. 버튼을 누른 순간의 상태는 화면보다 한두 줄 늦다. `null`이면 확정하지 않는다. 기다리는 사이 화면이 닫혔는지는 폼이 확인한다.
- Web 휠은 scrollend 지원 브라우저를 대상으로 한다. 방향키·PageUp·PageDown(보이는 줄 수만큼)·Home·End와 탭 선택도 지원한다. Native 휠은 열마다 adjustable 증감 액션을 제공한다. 동작 줄이기는 Provider에서 설정한다.
- inline은 완전하고 사용 가능한 값만 문자열, 미완성·불가한 조합은 null을 전달한다. 바깥 확인 버튼은 null을 확정하지 않는다.
- 시간 선택의 공통 배치·초안·취소·키보드 처리를 앱에서 다시 조립하지 않는다. 상세 동작은 [계약](../../time-picker.md)을 따른다.
